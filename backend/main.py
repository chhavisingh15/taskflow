import os
import time
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Annotated

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from models import (
    Base,
    Credentials,
    Event,
    Profile,
    Signup,
    Task,
    TaskInput,
    TaskView,
    User,
)
from sqlalchemy import create_engine, delete, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

secret = os.environ["JWT_SECRET"]
if len(secret) < 32:
    raise RuntimeError("Set JWT_SECRET to at least 32 random characters")
database_url = os.environ["DATABASE_URL"]
for scheme in ("postgres://", "postgresql://"):
    if database_url.startswith(scheme):
        database_url = "postgresql+psycopg://" + database_url.removeprefix(scheme)
        break
engine = create_engine(database_url, pool_pre_ping=True)
hasher = PasswordHasher()
dummy = hasher.hash(os.urandom(32))
cookie = "tf_session"


@asynccontextmanager
async def lifespan(app):
    Base.metadata.create_all(engine)
    yield
    engine.dispose()


app = FastAPI(
    title="TaskFlow",
    lifespan=lifespan,
    description="Use X-TaskFlow = 1 for writes. Sign in to set the session cookie.",
)


def write_header(x_taskflow: Annotated[str, Header()] = "1"):
    """Expose the required browser request header in Swagger UI."""


@app.middleware("http")
async def protect(request: Request, call_next):
    if (
        request.method not in ("GET", "HEAD", "OPTIONS")
        and request.headers.get("x-taskflow") != "1"
    ):
        return JSONResponse(
            {"detail": "Include X-TaskFlow header with value 1"}, status_code=403
        )
    response = await call_next(request)
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(RequestValidationError)
async def invalid(request, error):
    field = error.errors()[0]["loc"][-1]
    return JSONResponse(
        {"detail": f"Invalid {field}. Check your input."}, status_code=422
    )


def session():
    with Session(engine, expire_on_commit=False) as db:
        yield db


DB = Annotated[Session, Depends(session)]


def current(request: Request, db: DB):
    try:
        claims = jwt.decode(
            request.cookies.get(cookie, ""),
            secret,
            algorithms=["HS256"],
            options={"require": ["exp", "sub", "v"]},
        )
        user = db.get(User, int(claims["sub"]))
        if user and user.session_version == claims["v"]:
            if request.headers.get("x-account", str(user.id)) != str(user.id):
                raise HTTPException(401, "Account changed. Reload your workspace.")
            return user
    except (jwt.InvalidTokenError, ValueError, TypeError):
        pass
    raise HTTPException(401, "Please sign in again.")


Account = Annotated[User, Depends(current)]


def profile(user):
    return {"id": user.id, "email": user.email, "name": user.name, "goal": user.goal}


def sign_in(user, response):
    token = jwt.encode(
        {
            "sub": str(user.id),
            "v": user.session_version,
            "exp": int(time.time()) + 28800,
        },
        secret,
        algorithm="HS256",
    )
    response.set_cookie(
        cookie,
        token,
        httponly=True,
        secure=os.getenv("COOKIE_SECURE", "true") == "true",
        samesite="strict",
        max_age=28800,
        path="/api",
    )
    return profile(user)


@app.get("/api/health")
def health(db: DB):
    db.execute(text("SELECT 1"))
    return {"status": "ok", "database": engine.dialect.name}


@app.get("/api/session")
def session_info(request: Request, db: DB):
    try:
        return profile(current(request, db))
    except HTTPException as exc:
        if exc.status_code != 401:
            raise
        return None


@app.post("/api/signup", status_code=201, dependencies=[Depends(write_header)])
def signup(data: Signup, db: DB, response: Response):
    user = User(
        name=data.name.strip(),
        email=data.email.lower(),
        password_hash=hasher.hash(data.password.get_secret_value()),
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(409, "Email already registered.")
    return sign_in(user, response)


@app.post("/api/login", dependencies=[Depends(write_header)])
def login(data: Credentials, db: DB, response: Response):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    try:
        hasher.verify(
            user.password_hash if user else dummy, data.password.get_secret_value()
        )
    except VerifyMismatchError:
        raise HTTPException(401, "Invalid email or password.")
    if not user:
        raise HTTPException(401, "Invalid email or password.")
    return sign_in(user, response)


@app.post("/api/logout", dependencies=[Depends(write_header)])
def logout(response: Response, db: DB, user: Account):
    user.session_version += 1
    db.commit()
    response.delete_cookie(cookie, path="/api")
    return {"ok": True}


@app.get("/api/me")
def me(user: Account):
    return profile(user)


@app.put("/api/me", dependencies=[Depends(write_header)])
def update(data: Profile, db: DB, user: Account):
    user.name, user.goal = data.name, data.goal
    db.commit()
    return profile(user)


@app.get("/api/tasks", response_model=list[TaskView])
def tasks(db: DB, user: Account):
    return db.scalars(
        select(Task).where(Task.owner == user.id).order_by(Task.updated.desc())
    ).all()


@app.get("/api/activity")
def activity(db: DB, user: Account):
    rows = db.scalars(
        select(Event).where(Event.owner == user.id).order_by(Event.id.desc()).limit(50)
    )
    return [{"title": e.title, "action": e.action, "time": e.time} for e in rows]


def owned(db, user, task_id):
    task = db.scalar(select(Task).where(Task.owner == user.id, Task.id == task_id))
    if not task:
        raise HTTPException(404, "Task not found.")
    return task


def record(db, user, task, action):
    task.updated = int(time.time() * 1000)
    db.add(Event(owner=user.id, title=task.title, action=action, time=task.updated))
    db.flush()
    stale = (
        select(Event.id)
        .where(Event.owner == user.id)
        .order_by(Event.id.desc())
        .offset(50)
    )
    db.execute(
        delete(Event)
        .where(Event.id.in_(stale))
        .execution_options(synchronize_session=False)
    )
    db.commit()


Offset = Annotated[int, Header(alias="X-Timezone-Offset", ge=-840, le=840)]


def apply(task, data, offset):
    for key, value in data.model_dump().items():
        setattr(task, key, value)
    if task.status != "Completed":
        task.completed = None
    elif not task.completed:
        task.completed = datetime.now(timezone(timedelta(minutes=-offset))).date()


@app.post(
    "/api/tasks",
    response_model=TaskView,
    status_code=201,
    dependencies=[Depends(write_header)],
)
def create(data: TaskInput, db: DB, user: Account, offset: Offset = 0):
    task = Task(owner=user.id)
    apply(task, data, offset)
    db.add(task)
    record(db, user, task, "Created")
    return task


@app.get("/api/tasks/{task_id}", response_model=TaskView)
def read(task_id: str, db: DB, user: Account):
    return owned(db, user, task_id)


@app.put(
    "/api/tasks/{task_id}",
    response_model=TaskView,
    dependencies=[Depends(write_header)],
)
def replace(task_id: str, data: TaskInput, db: DB, user: Account, offset: Offset = 0):
    task = owned(db, user, task_id)
    completed = task.completed
    apply(task, data, offset)
    record(
        db, user, task, "Completed" if task.completed and not completed else "Updated"
    )
    return task


@app.delete(
    "/api/tasks/{task_id}", status_code=204, dependencies=[Depends(write_header)]
)
def remove(task_id: str, db: DB, user: Account):
    task = owned(db, user, task_id)
    db.delete(task)
    record(db, user, task, "Deleted")


dist = Path(__file__).resolve().parents[1] / "frontend" / "dist"
if (dist / "index.html").exists():
    app.mount("/assets", StaticFiles(directory=dist / "assets"))

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str):
        if path.startswith("api/"):
            raise HTTPException(404)
        return FileResponse(
            dist / ("taskflow.svg" if path == "taskflow.svg" else "index.html")
        )
