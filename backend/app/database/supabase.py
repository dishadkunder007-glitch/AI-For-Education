"""Stateless Supabase client factory with per-user RLS scoping and layered health diagnostics."""

from __future__ import annotations

from functools import lru_cache
import logging
import re
import socket
import ssl
from typing import Any, Dict, Optional
from urllib.parse import urlparse

import httpx
from supabase import Client, ClientOptions, create_client

from app.core.config import Settings, _is_real_value, get_settings
from app.core.exceptions import ConfigurationError


logger = logging.getLogger(__name__)

_SECRET_SCRUB_PATTERNS = (
    (re.compile(r"Bearer\s+[A-Za-z0-9._\-]+", re.IGNORECASE), "Bearer [REDACTED]"),
    (re.compile(r"sb_(?:publishable|secret)_[A-Za-z0-9._\-]+", re.IGNORECASE), "[REDACTED_KEY]"),
    (re.compile(r"eyJ[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+\.[A-Za-z0-9_\-]+"), "[REDACTED_JWT]"),
    (
        re.compile(
            r"(?i)\b(api[_-]?key|authorization|password|secret)\b\s*[:=]\s*['\"]?[^\s,'\";}]+",
        ),
        r"\1=[REDACTED]",
    ),
)


def _sanitize_diagnostic_text(value: Any) -> Optional[str]:
    """Scrub tokens, API keys, passwords, and authorization values from diagnostic text."""
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    for pattern, replacement in _SECRET_SCRUB_PATTERNS:
        text = pattern.sub(replacement, text)
    return text


def _extract_sanitized_api_error(exc: Exception) -> Dict[str, Optional[str]]:
    """Extract sanitized code, message, details, and hint from PostgREST APIError or generic errors."""
    raw_dict: Dict[str, Any] = {}
    if exc.args and isinstance(exc.args[0], dict):
        raw_dict = exc.args[0]

    code = getattr(exc, "code", None) or raw_dict.get("code")
    message = getattr(exc, "message", None) or raw_dict.get("message") or str(exc)
    details = getattr(exc, "details", None) if getattr(exc, "details", None) is not None else raw_dict.get("details")
    hint = getattr(exc, "hint", None) if getattr(exc, "hint", None) is not None else raw_dict.get("hint")

    return {
        "error_type": type(exc).__name__,
        "code": _sanitize_diagnostic_text(code),
        "message": _sanitize_diagnostic_text(message),
        "details": _sanitize_diagnostic_text(details),
        "hint": _sanitize_diagnostic_text(hint),
    }


class SupabaseClientManager:
    """Provides stateless Supabase clients for anon, authenticated user (RLS), and admin tasks."""

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self.settings = settings or get_settings()

    def _ensure_public_config(self) -> None:
        if not self.settings.is_supabase_configured:
            missing = ", ".join(
                name
                for name in self.settings.missing_supabase_variables
                if name != "SUPABASE_SECRET_KEY"
            )
            raise ConfigurationError(
                f"Supabase is not configured. Check {missing or 'SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY'} "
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
        """Verify Auth API reachability and PostgreSQL database connectivity without leaking secrets."""
        missing_vars = self.settings.missing_supabase_variables
        jwt_mode = (
            "hs256_local"
            if _is_real_value(self.settings.SUPABASE_JWT_SECRET)
            else "jwks_or_auth_api"
        )

        if not self.settings.is_supabase_configured:
            if not self.settings.is_valid_supabase_url and _is_real_value(self.settings.SUPABASE_URL):
                msg = "SUPABASE_URL must be a valid HTTPS URL (e.g., https://<project-ref>.supabase.co)."
            else:
                msg = (
                    "Missing or placeholder Supabase configuration in backend/.env: "
                    + ", ".join(missing_vars)
                )
            return {
                "configured": False,
                "connected": False,
                "authentication_api_reachable": False,
                "database_reachable": False,
                "database_initialized": False,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "jwt_verification_mode": jwt_mode,
                "missing_variables": missing_vars,
                "message": msg,
            }

        auth_reachable = False
        host = urlparse(self.settings.SUPABASE_URL).hostname
        if host:
            try:
                socket.getaddrinfo(host, 443)
            except socket.gaierror:
                return {
                    "configured": True,
                    "connected": False,
                    "authentication_api_reachable": False,
                    "database_reachable": False,
                    "database_initialized": False,
                    "secret_key_configured": self.settings.has_supabase_secret_key,
                    "jwt_verification_mode": jwt_mode,
                    "missing_variables": missing_vars,
                    "message": (
                        "DNS resolution failed for the configured SUPABASE_URL hostname. "
                        "Verify the exact Project URL from Supabase Dashboard -> Project Settings -> API."
                    ),
                }

        auth_settings_url = f"{self.settings.SUPABASE_URL}/auth/v1/settings"
        try:
            auth_resp = httpx.get(
                auth_settings_url,
                headers={"apikey": self.settings.effective_publishable_key},
                timeout=5.0,
            )
            if auth_resp.status_code in (401, 403):
                return {
                    "configured": True,
                    "connected": False,
                    "authentication_api_reachable": False,
                    "database_reachable": False,
                    "database_initialized": False,
                    "secret_key_configured": self.settings.has_supabase_secret_key,
                    "jwt_verification_mode": jwt_mode,
                    "missing_variables": missing_vars,
                    "message": (
                        f"Supabase Auth API rejected SUPABASE_PUBLISHABLE_KEY (HTTP {auth_resp.status_code})."
                    ),
                }
            if auth_resp.status_code >= 400:
                return {
                    "configured": True,
                    "connected": False,
                    "authentication_api_reachable": False,
                    "database_reachable": False,
                    "database_initialized": False,
                    "secret_key_configured": self.settings.has_supabase_secret_key,
                    "jwt_verification_mode": jwt_mode,
                    "missing_variables": missing_vars,
                    "message": f"Supabase Auth API returned unexpected HTTP {auth_resp.status_code}.",
                }
            auth_reachable = True
        except httpx.TimeoutException:
            return {
                "configured": True,
                "connected": False,
                "authentication_api_reachable": False,
                "database_reachable": False,
                "database_initialized": False,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "jwt_verification_mode": jwt_mode,
                "missing_variables": missing_vars,
                "message": "Timed out connecting to Supabase Auth API over HTTPS.",
            }
        except httpx.HTTPError as exc:
            err_kind = "SSL certificate error" if isinstance(exc.__cause__, ssl.SSLError) else f"Network error ({type(exc).__name__})"
            return {
                "configured": True,
                "connected": False,
                "authentication_api_reachable": False,
                "database_reachable": False,
                "database_initialized": False,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "jwt_verification_mode": jwt_mode,
                "missing_variables": missing_vars,
                "message": f"{err_kind} reaching Supabase HTTPS endpoint.",
            }

        # Verify read-only PostgREST / PostgreSQL connectivity
        try:
            client = self.get_anon_client()
            client.table("education_levels").select("id").limit(1).execute()
            return {
                "configured": True,
                "connected": True,
                "authentication_api_reachable": auth_reachable,
                "database_reachable": True,
                "database_initialized": True,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "jwt_verification_mode": jwt_mode,
                "missing_variables": missing_vars,
                "message": "Connected to Supabase Auth and PostgreSQL database.",
            }
        except Exception as exc:
            diag = _extract_sanitized_api_error(exc)
            code = str(diag.get("code") or "")
            err_text = str(diag.get("message") or "").lower()

            logger.warning(
                "Supabase health DB check failed: type=%s code=%s message=%s details=%s hint=%s",
                diag["error_type"],
                diag["code"],
                diag["message"],
                diag["details"],
                diag["hint"],
            )

            if code in ("PGRST205", "42P01") or "could not find the table" in err_text or "does not exist" in err_text:
                return {
                    "configured": True,
                    "connected": False,
                    "authentication_api_reachable": auth_reachable,
                    "database_reachable": True,
                    "database_initialized": False,
                    "secret_key_configured": self.settings.has_supabase_secret_key,
                    "jwt_verification_mode": jwt_mode,
                    "missing_variables": missing_vars,
                    "database_error": diag,
                    "message": (
                        "Supabase Auth and REST API are reachable, but ANVIKSHA schema tables "
                        "are not initialized yet (database migrations not applied)."
                    ),
                }
            if code == "42501" or "permission denied" in err_text:
                table_exists = "permission denied for table" in err_text
                return {
                    "configured": True,
                    "connected": False,
                    "authentication_api_reachable": auth_reachable,
                    "database_reachable": True,
                    "database_initialized": table_exists,
                    "secret_key_configured": self.settings.has_supabase_secret_key,
                    "jwt_verification_mode": jwt_mode,
                    "missing_variables": missing_vars,
                    "database_error": diag,
                    "message": (
                        f"Supabase Auth and PostgreSQL REST API are reachable, but query failed "
                        f"({diag['code'] or '42501'}): {diag['message']}."
                    ),
                }
            if code in ("401", "403") or "invalid api key" in err_text or "jwt" in err_text:
                return {
                    "configured": True,
                    "connected": False,
                    "authentication_api_reachable": auth_reachable,
                    "database_reachable": False,
                    "database_initialized": False,
                    "secret_key_configured": self.settings.has_supabase_secret_key,
                    "jwt_verification_mode": jwt_mode,
                    "missing_variables": missing_vars,
                    "database_error": diag,
                    "message": "Supabase REST API rejected the configured credentials.",
                }
            return {
                "configured": True,
                "connected": False,
                "authentication_api_reachable": auth_reachable,
                "database_reachable": False,
                "database_initialized": False,
                "secret_key_configured": self.settings.has_supabase_secret_key,
                "jwt_verification_mode": jwt_mode,
                "missing_variables": missing_vars,
                "database_error": diag,
                "message": (
                    f"Supabase Auth reachable, but database query failed: "
                    f"{diag['error_type']} ({diag['code'] or 'unknown'})."
                ),
            }


@lru_cache(maxsize=1)
def get_supabase_manager() -> SupabaseClientManager:
    """Return cached SupabaseClientManager."""
    return SupabaseClientManager(get_settings())
