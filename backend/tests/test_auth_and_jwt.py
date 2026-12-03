"""Authentication, registration, password recovery, and cryptographic JWT tests."""

from datetime import timedelta
from unittest.mock import patch

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
import jwt
import pytest

from app.core.exceptions import AuthenticationError
from app.core.security import SupabaseJWTVerifier
from tests.conftest import TEST_BOOTSTRAP_TOKEN, TEST_SUPABASE_URL, make_jwt, make_test_settings


def test_student_and_parent_registration_and_login(fake_db_and_client):
    env = fake_db_and_client
    c = env.client

    # Register student
    reg_s = c.post(
        "/api/v1/auth/register/student",
        json={
            "full_name": "Kiran Learner",
            "email": "kiran@example.com",
            "password": "Password123",
            "education_level_id": env.ids["class4_id"],
            "board_id": env.ids["cbse_id"],
            "preferred_language": "en",
        },
    )
    assert reg_s.status_code == 201
    data_s = reg_s.json()["data"]
    assert data_s["user"]["role"] == "student"
    assert data_s["access_token"] is not None

    # Duplicate email rejected cleanly
    dup = c.post(
        "/api/v1/auth/register/student",
        json={
            "full_name": "Kiran Dup",
            "email": "kiran@example.com",
            "password": "Password123",
        },
    )
    assert dup.status_code == 409

    # Register parent
    reg_p = c.post(
        "/api/v1/auth/register/parent",
        json={
            "full_name": "Lata Guardian",
            "email": "lata@example.com",
            "password": "Password123",
        },
    )
    assert reg_p.status_code == 201
    assert reg_p.json()["data"]["user"]["role"] == "parent"

    # Login valid & invalid
    ok_login = c.post(
        "/api/v1/auth/login",
        json={"email": "kiran@example.com", "password": "Password123"},
    )
    assert ok_login.status_code == 200
    assert ok_login.json()["data"]["user"]["email"] == "kiran@example.com"

    bad_login = c.post(
        "/api/v1/auth/login",
        json={"email": "kiran@example.com", "password": "WrongPassword99"},
    )
    assert bad_login.status_code == 401


def test_weak_password_and_invalid_email_rejected(fake_db_and_client):
    c = fake_db_and_client.client
    res = c.post(
        "/api/v1/auth/register/student",
        json={
            "full_name": "Test User",
            "email": "not-an-email",
            "password": "weak",
        },
    )
    assert res.status_code == 422


def test_jwt_validation_edge_cases(fake_db_and_client):
    env = fake_db_and_client
    c = env.client

    # Missing token
    assert c.get("/api/v1/auth/me").status_code == 401

    # Malformed token
    assert c.get("/api/v1/auth/me", headers={"Authorization": "Bearer not-a-jwt"}).status_code == 401

    # Wrong signing secret
    bad_sig = make_jwt(user_id=env.ids["student1_id"], email="a@example.com", secret="wrong-secret-key-00000000000000000000")
    assert c.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {bad_sig}"}).status_code == 401

    # Expired token
    expired = make_jwt(
        user_id=env.ids["student1_id"],
        email="aarav@example.com",
        exp_delta=timedelta(minutes=-10),
    )
    res_exp = c.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired}"})
    assert res_exp.status_code == 401
    assert "expired" in res_exp.json()["error"]["message"].lower()

    # Wrong audience
    wrong_aud = make_jwt(user_id=env.ids["student1_id"], email="aarav@example.com", aud="anon")
    assert c.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {wrong_aud}"}).status_code == 401

    # Valid token
    ok = c.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {env.tokens['student1']}"})
    assert ok.status_code == 200
    assert ok.json()["data"]["role"] == "student"


def test_asymmetric_jwks_verification_rs256():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    pem_private = private_key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )

    token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "email": "jwks@example.com",
            "aud": "authenticated",
            "iss": f"{TEST_SUPABASE_URL}/auth/v1",
            "exp": 4102444800,
        },
        pem_private,
        algorithm="RS256",
        headers={"kid": "test-kid-1"},
    )

    verifier = SupabaseJWTVerifier(settings=make_test_settings(SUPABASE_JWT_SECRET=""))
    fake_jwk_client = type("FakeJWKClient", (), {"get_signing_key_from_jwt": lambda self, _t: type("K", (), {"key": public_key})()})()
    with patch.object(verifier, "_get_jwk_client", return_value=fake_jwk_client):
        claims = verifier.verify_access_token(token)
        assert claims.user_id == "11111111-1111-1111-1111-111111111111"
        assert claims.email == "jwks@example.com"

    # alg=none must always fail
    unsigned = jwt.encode({"sub": "123"}, "", algorithm="none")
    with pytest.raises(AuthenticationError):
        verifier.verify_access_token(unsigned)


def test_password_recovery_and_reset_and_logout(fake_db_and_client):
    env = fake_db_and_client
    c = env.client

    rec = c.post("/api/v1/auth/password-recovery", json={"email": "aarav@example.com"})
    assert rec.status_code == 200
    assert "aarav@example.com" in env.manager.auth.recovery_calls

    # If Supabase recovery call raises, endpoint must report failure (never assume success)
    with patch.object(env.manager.auth, "reset_password_for_email", side_effect=RuntimeError("SMTP failure")):
        rec_fail = c.post("/api/v1/auth/password-recovery", json={"email": "aarav@example.com"})
        assert rec_fail.status_code == 502

    with patch("app.services.auth_service.httpx.put") as mock_put:
        mock_put.return_value = type("Resp", (), {"status_code": 200})()
        reset = c.post(
            "/api/v1/auth/password-reset",
            headers={"Authorization": f"Bearer {env.tokens['student1']}"},
            json={"new_password": "NewStrongPassword9"},
        )
        assert reset.status_code == 200

    logout = c.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {env.tokens['student1']}"},
    )
    assert logout.status_code == 200


def test_admin_bootstrap_requires_valid_token(fake_db_and_client):
    c = fake_db_and_client.client

    # Missing bootstrap header -> 403
    no_tok = c.post(
        "/api/v1/auth/admin/bootstrap",
        json={"full_name": "Root Admin", "email": "root@example.com", "password": "SuperSecurePassword123"},
    )
    assert no_tok.status_code == 403

    # Wrong token -> 403
    bad_tok = c.post(
        "/api/v1/auth/admin/bootstrap",
        headers={"X-Admin-Bootstrap-Token": "wrong-token"},
        json={"full_name": "Root Admin", "email": "root@example.com", "password": "SuperSecurePassword123"},
    )
    assert bad_tok.status_code == 403

    # Valid bootstrap token -> 201 Admin
    ok_tok = c.post(
        "/api/v1/auth/admin/bootstrap",
        headers={"X-Admin-Bootstrap-Token": TEST_BOOTSTRAP_TOKEN},
        json={"full_name": "Root Admin", "email": "root@example.com", "password": "SuperSecurePassword123"},
    )
    assert ok_tok.status_code == 201
    assert ok_tok.json()["data"]["role"] == "admin"
