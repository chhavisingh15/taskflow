from datetime import date
from typing import Literal
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, EmailStr, Field, SecretStr
from sqlalchemy import BigInteger, ForeignKey
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str]
    email: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    session_version: Mapped[int] = mapped_column(default=0)
    goal: Mapped[int] = mapped_column(default=10)


class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[str] = mapped_column(primary_key=True, default=lambda: str(uuid4()))
    owner: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str]
    description: Mapped[str]
    status: Mapped[str]
    priority: Mapped[str]
    project: Mapped[str]
    due: Mapped[date]
    completed: Mapped[date | None]
    updated: Mapped[int] = mapped_column(BigInteger)


class Event(Base):
    __tablename__ = "events"
    id: Mapped[int] = mapped_column(primary_key=True)
    owner: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str]
    action: Mapped[str]
    time: Mapped[int] = mapped_column(BigInteger)


class Credentials(BaseModel):
    email: EmailStr
    password: SecretStr = Field(min_length=10, max_length=128)


class Profile(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    name: str = Field(min_length=1, max_length=60)
    goal: int = Field(default=10, ge=1, le=500)


class Signup(Credentials):
    name: str = Field(min_length=1, max_length=60, pattern=r"\S")


class TaskInput(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    title: str = Field(min_length=1, max_length=120)
    description: str = Field(default="", max_length=2000)
    project: Literal["Website Redesign", "Mobile App", "Personal"]
    priority: Literal["Low", "Medium", "High"]
    status: Literal["To Do", "In Progress", "Completed"]
    due: date = Field(ge=date(1900, 1, 1))


class TaskView(TaskInput):
    model_config = ConfigDict(from_attributes=True)
    id: str
    completed: date | None
