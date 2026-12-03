"""Application startup, root, health, configuration, and OpenAPI documentation tests."""

from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.main import create_app
import main as root_main
from tests.conftest import TEST_PUBLISHABLE_KEY, TEST_SUPABASE_URL, make_test_settings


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
    app.dependency_overrides[get_supabase_manager] = lambda: SupabaseClientManager(unconfigured)

    with TestClient(app) as client:
        health = client.get("/health/supabase")
        assert health.status_code == 200
        body = health.json()
        assert body["configured"] is False
        assert body["connected"] is False
        assert body["authentication_api_reachable"] is False
        assert body["database_reachable"] is False
        assert "SUPABASE_URL" in body["missing_variables"]
        assert "SUPABASE_PUBLISHABLE_KEY" in body["missing_variables"]

        # Protected auth endpoint returns 503 SERVICE_NOT_CONFIGURED instead of crashing
        res = client.post(
            "/api/v1/auth/login",
            json={"email": "test@example.com", "password": "Password123"},
        )
        assert res.status_code == 503
        assert res.json()["error"]["code"] == "SERVICE_NOT_CONFIGURED"


def test_invalid_http_supabase_url_rejected_and_utf8_bom_env_supported(tmp_path):
    bad_url = make_test_settings(SUPABASE_URL="http://insecure.supabase.co")
    assert bad_url.is_valid_supabase_url is False
    assert bad_url.is_supabase_configured is False
    assert "SUPABASE_URL" in bad_url.missing_supabase_variables

    # UTF-8 BOM at start of .env file must still parse first key cleanly
    bom_env = tmp_path / ".env"
    bom_env.write_bytes(
        "\ufeffSUPABASE_URL=https://sample-proj.supabase.co\nSUPABASE_PUBLISHABLE_KEY=sb_publishable_abc123\n".encode(
            "utf-8"
        )
    )
    loaded = Settings(_env_file=str(bom_env), _env_file_encoding="utf-8-sig")
    assert loaded.is_supabase_configured is True


def test_short_dummy_keys_and_dns_failure_diagnostics():
    dummy = make_test_settings(
        SUPABASE_URL=TEST_SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY="test_key",
        SUPABASE_SECRET_KEY="short_sec",
    )
    assert dummy.is_supabase_configured is False
    assert "SUPABASE_PUBLISHABLE_KEY" in dummy.missing_supabase_variables
    assert "SUPABASE_SECRET_KEY" in dummy.missing_supabase_variables

    import socket

    valid = make_test_settings(
        SUPABASE_URL=TEST_SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY=TEST_PUBLISHABLE_KEY,
    )
    manager = SupabaseClientManager(valid)
    with patch("app.database.supabase.socket.getaddrinfo", side_effect=socket.gaierror("NXDOMAIN")):
        dns_res = manager.check_connection()
        assert dns_res["configured"] is True
        assert dns_res["connected"] is False
        assert dns_res["authentication_api_reachable"] is False
        assert "dns resolution failed" in dns_res["message"].lower()


def test_health_supabase_endpoint_mocked_http_scenarios():
    import httpx
    from tests.conftest import TEST_SECRET_KEY

    settings = make_test_settings(
        SUPABASE_URL=TEST_SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY=TEST_PUBLISHABLE_KEY,
        SUPABASE_SECRET_KEY=TEST_SECRET_KEY,
    )
    manager = SupabaseClientManager(settings)
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_supabase_manager] = lambda: manager

    class OkClient:
        def table(self, _name):
            return self

        def select(self, _cols):
            return self

        def limit(self, _n):
            return self

        def execute(self):
            return type("Res", (), {"data": [{"id": "1"}]})()

    with TestClient(app) as client:
        # Route must appear in OpenAPI / Swagger alongside / and /health
        schema = client.get("/openapi.json").json()
        assert "/health/supabase" in schema["paths"]
        assert client.get("/").status_code == 200
        assert client.get("/health").status_code == 200

        # 1. Mocked healthy Auth + healthy DB; verify secret key is NEVER used or leaked
        with patch("app.database.supabase.socket.getaddrinfo", return_value=[]), patch(
            "app.database.supabase.httpx.get"
        ) as mock_get, patch.object(manager, "get_anon_client", return_value=OkClient()):
            mock_get.return_value = type("Resp", (), {"status_code": 200})()
            res = client.get("/health/supabase")
            assert res.status_code == 200
            body = res.json()
            assert body["configured"] is True
            assert body["authentication_api_reachable"] is True
            assert body["database_reachable"] is True
            assert body["database_initialized"] is True
            assert body["connected"] is True
            sent_headers = mock_get.call_args.kwargs["headers"]
            assert sent_headers["apikey"] == TEST_PUBLISHABLE_KEY
            assert TEST_SECRET_KEY not in str(sent_headers)
            assert TEST_PUBLISHABLE_KEY not in res.text
            assert TEST_SECRET_KEY not in res.text

        # 2. Mocked timeout
        with patch("app.database.supabase.socket.getaddrinfo", return_value=[]), patch(
            "app.database.supabase.httpx.get",
            side_effect=httpx.TimeoutException("timed out"),
        ):
            res_timeout = client.get("/health/supabase")
            assert res_timeout.status_code == 200
            assert res_timeout.json()["authentication_api_reachable"] is False
            assert res_timeout.json()["connected"] is False

        # 3. Mocked 500 Supabase Auth server error
        with patch("app.database.supabase.socket.getaddrinfo", return_value=[]), patch(
            "app.database.supabase.httpx.get"
        ) as mock_get:
            mock_get.return_value = type("Resp", (), {"status_code": 500})()
            res_500 = client.get("/health/supabase")
            assert res_500.status_code == 200
            assert res_500.json()["authentication_api_reachable"] is False
            assert res_500.json()["connected"] is False


def test_supabase_health_captures_sanitized_api_error_diagnostics(caplog):
    settings = make_test_settings(
        SUPABASE_URL=TEST_SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY=TEST_PUBLISHABLE_KEY,
    )
    manager = SupabaseClientManager(settings)
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_supabase_manager] = lambda: manager

    class FakePermissionAPIError(Exception):
        code = "42501"
        message = (
            "permission denied for table education_levels "
            "(apikey=sb_publishable_secretleak123 Authorization=Bearer eyJhbGciOiJIUzI1NiJ9.aaa.bbb)"
        )
        details = "secret=top_secret_password"
        hint = "Grant the required privileges to the current role."

    class FailingAnonClient:
        def table(self, _name):
            return self

        def select(self, _cols):
            return self

        def limit(self, _n):
            return self

        def execute(self):
            raise FakePermissionAPIError()

    with TestClient(app) as client, patch("app.database.supabase.socket.getaddrinfo", return_value=[]), patch(
        "app.database.supabase.httpx.get"
    ) as mock_get, patch.object(manager, "get_anon_client", return_value=FailingAnonClient()):
        mock_get.return_value = type("Resp", (), {"status_code": 200})()
        with caplog.at_level("WARNING"):
            res = client.get("/health/supabase")

    assert res.status_code == 200
    body = res.json()
    assert body["configured"] is True
    assert body["authentication_api_reachable"] is True
    assert body["database_reachable"] is True
    assert body["database_initialized"] is True
    assert body["connected"] is False
    assert body["database_error"]["code"] == "42501"
    assert body["database_error"]["hint"] == "Grant the required privileges to the current role."
    assert "42501" in body["message"]

    # Must NEVER expose keys, JWTs, passwords, or auth headers in HTTP response or logs
    combined = res.text + "\n" + caplog.text
    assert "sb_publishable_secretleak123" not in combined
    assert "eyJhbGciOiJIUzI1NiJ9" not in combined
    assert "top_secret_password" not in combined
    assert "[REDACTED" in body["database_error"]["message"]


def test_supabase_health_distinguishes_uninitialized_schema_and_auth_failure():
    settings = make_test_settings(
        SUPABASE_URL=TEST_SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY=TEST_PUBLISHABLE_KEY,
    )
    manager = SupabaseClientManager(settings)

    # Case 1: Auth API rejects invalid publishable key (401)
    with patch("app.database.supabase.socket.getaddrinfo", return_value=[]), patch(
        "app.database.supabase.httpx.get"
    ) as mock_get:
        mock_get.return_value = type("Resp", (), {"status_code": 401})()
        status_401 = manager.check_connection()
        assert status_401["configured"] is True
        assert status_401["connected"] is False
        assert status_401["authentication_api_reachable"] is False

    # Case 2: Auth API reachable (200), but database schema tables not yet created (PGRST205)
    class FakeUninitializedError(Exception):
        code = "PGRST205"
        message = "Could not find the table 'public.education_levels' in the schema cache"

    class FakeClient:
        def table(self, _name):
            return self

        def select(self, _cols):
            return self

        def limit(self, _n):
            return self

        def execute(self):
            raise FakeUninitializedError()

    with patch("app.database.supabase.socket.getaddrinfo", return_value=[]), patch(
        "app.database.supabase.httpx.get"
    ) as mock_get, patch.object(manager, "get_anon_client", return_value=FakeClient()):
        mock_get.return_value = type("Resp", (), {"status_code": 200})()
        status_uninit = manager.check_connection()
        assert status_uninit["configured"] is True
        assert status_uninit["authentication_api_reachable"] is True
        assert status_uninit["database_reachable"] is True
        assert status_uninit["database_initialized"] is False
        assert status_uninit["connected"] is False
