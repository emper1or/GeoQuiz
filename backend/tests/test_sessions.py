"""Tests for session, answer, and results APIs."""

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def teacher_token(client: TestClient):
    """Register a teacher and return auth headers."""
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "teacher@example.com",
            "password": "password123",
            "role": "teacher",
        },
    )
    resp = client.post(
        "/api/v1/auth/login",
        json={
            "email": "teacher@example.com",
            "password": "password123",
        },
    )
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def student_token(client: TestClient):
    """Register a student and return auth headers."""
    client.post(
        "/api/v1/auth/register",
        json={
            "email": "student@example.com",
            "password": "password123",
            "role": "student",
        },
    )
    resp = client.post(
        "/api/v1/auth/login",
        json={
            "email": "student@example.com",
            "password": "password123",
        },
    )
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def quiz_id(client: TestClient, teacher_token):
    """Create a quiz with objects and return its ID."""
    payload = {
        "title": "Test Quiz",
        "description": "For testing",
        "class_name": "9A",
        "error_radius_km": 50.0,
        "time_limit_sec": 60,
        "objects": [
            {
                "name": "Moscow",
                "latitude": 55.7558,
                "longitude": 37.6173,
                "error_radius_km": 50.0,
                "order_index": 0,
            },
            {
                "name": "London",
                "latitude": 51.5074,
                "longitude": -0.1278,
                "error_radius_km": 50.0,
                "order_index": 1,
            },
        ],
    }
    resp = client.post("/api/v1/quizzes", json=payload, headers=teacher_token)
    return resp.json()["id"]


@pytest.fixture
def session_id(client: TestClient, quiz_id, teacher_token):
    """Create a session and return its ID."""
    resp = client.post(
        "/api/v1/sessions",
        json={"quiz_id": quiz_id, "code": "ABCDEF"},
        headers=teacher_token,
    )
    return resp.json()["id"]


def test_session_crud(client: TestClient, teacher_token, quiz_id):
    # Create
    resp = client.post(
        "/api/v1/sessions",
        json={"quiz_id": quiz_id, "code": "TEST01"},
        headers=teacher_token,
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["code"] == "TEST01"
    session_id = data["id"]

    # List
    resp = client.get("/api/v1/sessions", headers=teacher_token)
    assert resp.status_code == 200
    assert len(resp.json()) >= 1

    # Get detail
    resp = client.get(f"/api/v1/sessions/{session_id}", headers=teacher_token)
    assert resp.status_code == 200
    assert resp.json()["code"] == "TEST01"

    # Start
    resp = client.post(f"/api/v1/sessions/{session_id}/start", headers=teacher_token)
    assert resp.status_code == 200
    assert resp.json()["status"] == "active"

    # End
    resp = client.post(f"/api/v1/sessions/{session_id}/end", headers=teacher_token)
    assert resp.status_code == 200
    assert resp.json()["status"] == "ended"


def test_join_session_and_submit_answer(
    client: TestClient, session_id, teacher_token, student_token
):
    # Start session
    client.post(f"/api/v1/sessions/{session_id}/start", headers=teacher_token)

    # Get session detail to get quiz_id
    resp = client.get(f"/api/v1/sessions/{session_id}", headers=teacher_token)
    quiz_id = resp.json()["quiz_id"]

    # Student joins by code
    resp = client.post("/api/v1/sessions/join/ABCDEF", headers=student_token)
    assert resp.status_code == 200

    # Get quiz objects
    resp = client.get(f"/api/v1/quizzes/{quiz_id}", headers=teacher_token)
    objects = resp.json()["objects"]
    assert len(objects) == 2

    # Submit answer
    obj = objects[0]
    resp = client.post(
        "/api/v1/answers",
        json={
            "session_id": session_id,
            "object_id": obj["id"],
            "latitude": obj["latitude"],
            "longitude": obj["longitude"],
        },
        headers=student_token,
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["is_correct"] is True
    assert data["distance_km"] < 0.01


def test_session_students(client: TestClient, session_id, teacher_token, student_token):
    # Start session
    client.post(f"/api/v1/sessions/{session_id}/start", headers=teacher_token)

    # Student joins
    client.post("/api/v1/sessions/join/ABCDEF", headers=student_token)

    # Get students list
    resp = client.get(f"/api/v1/sessions/{session_id}/students", headers=teacher_token)
    assert resp.status_code == 200
    assert len(resp.json()) >= 1
    assert resp.json()[0]["email"] == "student@example.com"


def test_results_export(client: TestClient, session_id, teacher_token, student_token):
    # Start session
    client.post(f"/api/v1/sessions/{session_id}/start", headers=teacher_token)

    # Student joins first
    client.post("/api/v1/sessions/join/ABCDEF", headers=student_token)

    # Student submits answer
    resp = client.get(f"/api/v1/sessions/{session_id}", headers=teacher_token)
    quiz_id = resp.json()["quiz_id"]

    resp = client.get(f"/api/v1/quizzes/{quiz_id}", headers=teacher_token)
    obj = resp.json()["objects"][0]

    client.post(
        "/api/v1/answers",
        json={
            "session_id": session_id,
            "object_id": obj["id"],
            "latitude": obj["latitude"],
            "longitude": obj["longitude"],
        },
        headers=student_token,
    )

    # Get results
    resp = client.get(f"/api/v1/sessions/{session_id}/results", headers=teacher_token)
    assert resp.status_code == 200
    data = resp.json()
    assert data["session_id"] == session_id
    assert len(data["answers"]) >= 1
    assert len(data["student_summaries"]) >= 1

    # Export CSV
    resp = client.get(
        f"/api/v1/sessions/{session_id}/results/export", headers=teacher_token
    )
    assert resp.status_code == 200
    assert "text/csv" in resp.headers["content-type"]
