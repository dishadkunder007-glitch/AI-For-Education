"""Role-based access control (RBAC) and privilege-escalation defense tests."""

from tests.conftest import make_jwt


def test_student_cannot_access_admin_or_parent_endpoints(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    headers = {"Authorization": f"Bearer {env.tokens['student1']}"}

    assert c.get("/api/v1/admin/overview", headers=headers).status_code == 403
    assert c.get("/api/v1/admin/users", headers=headers).status_code == 403
    assert c.get("/api/v1/parents/me/children", headers=headers).status_code == 403


def test_student_cannot_escalate_role_via_profile_update_or_jwt_metadata(fake_db_and_client):
    env = fake_db_and_client
    c = env.client

    # Even if client sends role='admin' in PATCH /profiles/me, role stays 'student'
    res = c.patch(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {env.tokens['student1']}"},
        json={"full_name": "Aarav Updated", "role": "admin", "account_status": "suspended"},
    )
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["full_name"] == "Aarav Updated"
    assert data["role"] == "student"
    assert data["account_status"] == "active"

    # Even if a JWT carries user_metadata={"role": "admin"}, authoritative DB profile role governs
    forged_meta_token = make_jwt(
        user_id=env.ids["student1_id"],
        email="aarav@example.com",
        user_metadata={"role": "admin"},
    )
    admin_attempt = c.get(
        "/api/v1/admin/overview",
        headers={"Authorization": f"Bearer {forged_meta_token}"},
    )
    assert admin_attempt.status_code == 403


def test_suspended_account_is_blocked(fake_db_and_client):
    env = fake_db_and_client
    res = env.client.get(
        "/api/v1/profiles/me",
        headers={"Authorization": f"Bearer {env.tokens['suspended']}"},
    )
    assert res.status_code == 403


def test_parent_cannot_access_admin_or_student_only_routes(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    assert c.get("/api/v1/admin/overview", headers=headers).status_code == 403
    assert c.get("/api/v1/progress/me", headers=headers).status_code == 403
    # Unrelated student progress must be forbidden
    assert c.get(f"/api/v1/parents/children/{env.ids['student1_id']}/progress", headers=headers).status_code == 403


def test_admin_can_access_admin_endpoints_but_cannot_self_demote(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}

    ov = c.get("/api/v1/admin/overview", headers=headers)
    assert ov.status_code == 200
    assert ov.json()["data"]["total_users"] == 5

    demote = c.patch(
        f"/api/v1/admin/users/{env.ids['admin1_id']}/role",
        headers=headers,
        json={"role": "student"},
    )
    assert demote.status_code == 422
