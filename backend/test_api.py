import secrets

import pytest
from fastapi.testclient import TestClient


@pytest.fixture(scope="module")
def client(tmp_path_factory):
    db = tmp_path_factory.mktemp("db") / "test.sqlite"
    with pytest.MonkeyPatch.context() as env:
        env.setenv("DATABASE_URL", "sqlite:///" + db.as_posix())
        env.setenv("JWT_SECRET", secrets.token_hex(48))
        env.setenv("COOKIE_SECURE", "false")
        from main import app

        with TestClient(app, headers={"X-TaskFlow": "1"}) as client:
            yield client


def credentials():
    return {
        "email": secrets.token_hex(10) + "@example.com",
        "password": secrets.token_urlsafe(24),
    }


task = {
    "title": "Read notes",
    "project": "Personal",
    "priority": "High",
    "status": "To Do",
    "due": "2026-12-16",
}


def test_signup_validation_and_logout(client):
    data = credentials()
    assert client.get("/api/tasks").status_code == 401
    assert (
        client.post(
            "/api/signup", json={**data, "name": "Test"}, headers={"X-TaskFlow": "0"}
        ).status_code
        == 403
    )
    invalid = client.post("/api/signup", json={**data, "name": "  "})
    assert invalid.status_code == 422
    assert data["password"] not in invalid.text
    created = client.post("/api/signup", json={**data, "name": "Test"})
    assert created.status_code == 201
    assert client.get("/api/session").json()["email"] == data["email"]
    assert client.get("/api/tasks", headers={"X-Account": "unknown"}).status_code == 401
    assert "httponly" in created.headers["set-cookie"].lower()
    assert "password" not in created.text
    assert client.post("/api/signup", json={**data, "name": "Test"}).status_code == 409
    token = client.cookies.get("tf_session")
    assert client.post("/api/logout").status_code == 200
    assert client.get("/api/session").json() is None
    assert (
        client.get("/api/me", headers={"Cookie": "tf_session=" + token}).status_code
        == 401
    )
    assert (
        client.post(
            "/api/login", json={**data, "password": secrets.token_hex(12)}
        ).status_code
        == 401
    )
    assert client.post("/api/login", json=data).status_code == 200


def test_ownership_and_activity(client):
    first = credentials()
    client.post("/api/signup", json={**first, "name": "First"})
    assert client.post("/api/tasks", json={**task, "owner": 1}).status_code == 422
    assert client.post("/api/tasks", json={**task, "title": " "}).status_code == 422
    created = client.post("/api/tasks", json=task)
    assert created.status_code == 201
    url = "/api/tasks/" + created.json()["id"]
    client.post("/api/signup", json={**credentials(), "name": "Second"})
    assert client.get("/api/tasks").json() == []
    assert client.get("/api/activity").json() == []
    assert client.get(url).status_code == 404
    assert client.put(url, json=task).status_code == 404
    assert client.delete(url).status_code == 404
    client.post("/api/login", json=first)
    assert client.put(url, json={**task, "status": "Completed"}).json()["completed"]
    assert client.put(url, json=task).json()["completed"] is None
    assert client.delete(url).status_code == 204
    assert client.get(url).status_code == 404
    assert [e["action"] for e in client.get("/api/activity").json()] == [
        "Deleted",
        "Updated",
        "Completed",
        "Created",
    ]


def test_profile_and_limits(client):
    client.post("/api/signup", json={**credentials(), "name": "Student"})
    assert client.put("/api/me", json={"name": "Student", "goal": 0}).status_code == 422
    assert (
        client.put("/api/me", json={"name": "New name", "goal": 12}).json()["goal"]
        == 12
    )
    assert client.get("/api/me").json()["name"] == "New name"
    for i in range(52):
        assert (
            client.post("/api/tasks", json={**task, "title": str(i)}).status_code == 201
        )
    rows = client.get("/api/activity").json()
    assert len(rows) == 50 and rows[0]["title"] == "51" and rows[-1]["title"] == "2"
