"""Live Supabase integration tests (explicitly skipped unless real credentials exist)."""

import httpx
import pytest

from app.core.config import get_settings
from app.database.supabase import SupabaseClientManager


pytestmark = pytest.mark.integration


def test_live_supabase_connection_and_auth_endpoints_when_configured():
    get_settings.cache_clear()
    settings = get_settings()
    if not settings.is_supabase_configured:
        pytest.skip(
            "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are still missing or placeholders in backend/.env."
        )

    # 1. Verify Auth settings endpoint with configured publishable key
    auth_resp = httpx.get(
        f"{settings.SUPABASE_URL}/auth/v1/settings",
        headers={"apikey": settings.effective_publishable_key},
        timeout=10.0,
    )
    assert auth_resp.status_code == 200, f"Auth settings returned HTTP {auth_resp.status_code}"

    # 2. Inspect JWKS endpoint to verify JWT signing configuration
    jwks_resp = httpx.get(
        f"{settings.SUPABASE_URL}/auth/v1/.well-known/jwks.json",
        timeout=10.0,
    )
    assert jwks_resp.status_code == 200

    # 3. Verify layered SupabaseClientManager connection health check
    status_info = SupabaseClientManager(settings).check_connection()
    assert status_info["configured"] is True
    assert status_info["authentication_api_reachable"] is True
    assert status_info["database_reachable"] is True, status_info["message"]
    assert status_info["connected"] is True, status_info["message"]
