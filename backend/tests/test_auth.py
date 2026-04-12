from fastapi.testclient import TestClient


def test_register_login_me_flow(client: TestClient):
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "teacher@example.com",
            "password": "secretpass1",
            "first_name": "Ada",
            "last_name": "Lovelace",
            "role": "teacher",
        },
    )
    assert reg.status_code == 200, reg.text
    tokens = reg.json()
    assert "access_token" in tokens and "refresh_token" in tokens

    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "teacher@example.com",
            "password": "otherpass12",
            "first_name": "X",
            "last_name": "Y",
        },
    )
    assert dup.status_code == 400

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "teacher@example.com", "password": "secretpass1"},
    )
    assert login.status_code == 200
    access = login.json()["access_token"]

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {access}"},
    )
    assert me.status_code == 200
    body = me.json()
    assert body["email"] == "teacher@example.com"
    assert body["first_name"] == "Ada"
    assert body["role"] == "teacher"

    refresh = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": login.json()["refresh_token"]},
    )
    assert refresh.status_code == 200
    assert refresh.json()["access_token"]
