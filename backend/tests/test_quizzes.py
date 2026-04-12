import uuid

from fastapi.testclient import TestClient


def _register_teacher(client: TestClient) -> str:
    r = client.post(
        "/api/v1/auth/register",
        json={
            "email": "t-quiz@example.com",
            "password": "secretpass1",
            "first_name": "T",
            "last_name": "Q",
            "role": "teacher",
        },
    )
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def test_quiz_crud(client: TestClient):
    token = _register_teacher(client)
    headers = {"Authorization": f"Bearer {token}"}

    create = client.post(
        "/api/v1/quizzes",
        headers=headers,
        json={
            "title": "Capitals",
            "class_name": "10A",
            "description": "EU capitals",
            "objects": [
                {"name": "Paris", "latitude": 48.8566, "longitude": 2.3522, "order_index": 0},
                {"name": "Berlin", "latitude": 52.52, "longitude": 13.405, "order_index": 1},
            ],
        },
    )
    assert create.status_code == 201, create.text
    quiz_id = create.json()["id"]
    assert len(create.json()["objects"]) == 2

    lst = client.get("/api/v1/quizzes", headers=headers)
    assert lst.status_code == 200
    assert len(lst.json()) == 1
    assert lst.json()[0]["object_count"] == 2

    one = client.get(f"/api/v1/quizzes/{quiz_id}", headers=headers)
    assert one.status_code == 200
    assert one.json()["title"] == "Capitals"

    upd = client.put(
        f"/api/v1/quizzes/{quiz_id}",
        headers=headers,
        json={"title": "Capitals v2", "objects": []},
    )
    assert upd.status_code == 200
    assert upd.json()["title"] == "Capitals v2"
    assert upd.json()["objects"] == []

    bad = client.get(f"/api/v1/quizzes/{uuid.uuid4()}", headers=headers)
    assert bad.status_code == 404

    dele = client.delete(f"/api/v1/quizzes/{quiz_id}", headers=headers)
    assert dele.status_code == 204

    gone = client.get(f"/api/v1/quizzes/{quiz_id}", headers=headers)
    assert gone.status_code == 404
