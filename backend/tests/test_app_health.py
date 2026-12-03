"""Application startup, root, health, and OpenAPI documentation tests."""

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import create_app
import main as root_main
from tests.conftest import make_test_settings


def test_root_main_exports_working_app():
    assert root_main.app is not None
    with TestClient(root_main.app) as client:
        root_resp = client.get("/")
        assert root_resp.status_code == 200
        body = root_resp.json()
        assert body["message"] == "Welcome to ANVIKSHA API"
        assert body["status"] == "Backend is running successfully"

        health_resp = client.get("/health")
        assert health_resp.status_code == 200
        assert health_resp.json()["status"] == "healthy"


def test_docs_and_openapi_schema_load():
    with TestClient(root_main.app) as client:
        docs_resp = client.get("/docs")
        assert docs_resp.status_code == 200
        assert "SwaggerUIBundle" in docs_resp.text

        openapi_resp = client.get("/openapi.json")
        assert openapi_resp.status_code == 200
        schema = openapi_resp.json()
        assert schema["info"]["title"] == "ANVIKSHA API"
        assert "/api/v1/auth/login" in schema["paths"]
        assert "/api/v1/assessments/{assessment_id}/submit" in schema["paths"]


def test_unconfigured_supabase_returns_honest_health_and_503():
    get_settings.cache_clear()
    unconfigured = make_test_settings(
        SUPABASE_URL="",
        SUPABASE_PUBLISHABLE_KEY="",
        SUPABASE_SECRET_KEY="",
        SUPABASE_JWT_SECRET="",
    )
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: unconfigured

    with TestClient(app) as client:
        health = client.get("/health/supabase")
        assert health.status_code == 200
        assert health.json()["configured"] is False
        assert health.json()["connected"] is False

        # Protected auth endpoint returns 503 SERVICE_NOT_CONFIGURED instead of crashing
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "test@example.com", "password": "Password123"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "SERVICE_NOT_CONFIGURED"
