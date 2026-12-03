"""Stateless Supabase client factory with per-user RLS scoping and connection health checks."""

from __future__ import annotations

from functools import lru_cache
from typing import Any, Dict, Optional

from supabase import Client, ClientOptions, create_client

from app.core.config import Settings, get_settings
from app.core.exceptions import ConfigurationError


class SupabaseClientManager:
    """Provides stateless Supabase clients for anon, authenticated user (RLS), and admin tasks."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def _ensure_public_config(self) -> None:
        if not self.settings.is_supabase_configured:
            raise ConfigurationError(
                "Supabase is not configured. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY "
                "in backend/.env before calling this endpoint."
            )

    def _ensure_secret_config(self) -> None:
        self._ensure_public_config()
        if not self.settings.has_supabase_secret_key:
            raise ConfigurationError(
                "Supabase secret key is not configured. Set SUPABASE_SECRET_KEY in backend/.env "
                "for server-side administrative operations."
            )

    def get_anon_client(self) -> Client:
        """Return a stateless client using the publishable key (anon RLS context)."""
        self._ensure_public_config()
        options = ClientOptions(
            auto_refresh_token=False,
            persist_session=False,
        )
        return create_client(
            self.settings.SUPABASE_URL,
            self.settings.effective_publishable_key,
            options=options,
        )

    def get_user_client(self, access_token: str) -> Client:
        """Return a stateless client bound to a user's Bearer JWT so PostgreSQL RLS enforces auth.uid()."""
        self._ensure_public_config()
        options = ClientOptions(
            auto_refresh_token=False,
            persist_session=False,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        return create_client(
            self.settings.SUPABASE_URL,
            self.settings.effective_publishable_key,
            options=options,
        )

    def get_admin_client(self) -> Client:
        """Return a stateless server-side client using SUPABASE_SECRET_KEY.

        Use ONLY after verifying authorization in FastAPI for operations that require
        elevated privileges (e.g., Auth Admin API, grading answer keys, cross-user analytics).
        """
        self._ensure_secret_config()
        options = ClientOptions(
            auto_refresh_token=False,
            persist_session=False,
        )
        return create_client(
            self.settings.SUPABASE_URL,
            self.settings.effective_secret_key,
            options=options,
        )

    def check_connection(self) -> Dict[str, Any]:
        """Run a real lightweight query against Supabase PostgreSQL without inventing status."""
        if not self.settings.is_supabase_configured:
            return {
                "configured": False,
                "connected": False,
                "secret_key_configured": False,
                "message": "SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY is missing.",
            }

        try:
            client = self.get_anon_client()
            client.table("education_levels").select("id").limit(1).execute()
            return {
                "configured": True,
                "connected": True,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "message": "Connected to Supabase PostgreSQL.",
            }
        except Exception as exc:
            return {
                "configured": True,
                "connected": False,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "message": f"Supabase configured, but live query failed: {type(exc).__name__}",
            }


@lru_cache(maxsize=1)
def get_supabase_manager() -> SupabaseClientManager:
    """Return cached SupabaseClientManager."""
    return SupabaseClientManager(get_settings())
