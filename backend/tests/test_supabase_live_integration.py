"""Live Supabase integration tests (explicitly skipped unless real credentials exist)."""

import pytest

from app.core.config import get_settings
from app.database.supabase import SupabaseClientManager


pytestmark = pytest.mark.integration


def test_live_supabase_connection_when_configured():
    get_settings.cache_clear()
    settings = get_settings()
    if not settings.is_supabase_configured:
        pytest.skip("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are not configured in backend/.env.")

    status_info = SupabaseClientManager(settings).check_connection()
    assert status_info["configured"] is True
    assert status_info["connected"] is True, status_info["message"]
