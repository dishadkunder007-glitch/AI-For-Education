"""Application settings loaded safely from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import List
from urllib.parse import urlparse

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BACKEND_DIR / ".env"

_PLACEHOLDER_MARKERS = (
    "your-project-ref",
    "your-project",
    "your_project",
    "your_key_here",
    "your_key",
    "your-key",
    "your_anon",
    "your_secret",
    "replace-me",
    "placeholder",
    "example.supabase.co",
)


def _is_real_value(value: str | None) -> bool:
    """Return True if an environment string is non-empty and not a template placeholder."""
    if not value:
        return False
    cleaned = value.strip()
    if not cleaned:
        return False
    lowered = cleaned.lower()
    return not any(marker in lowered for marker in _PLACEHOLDER_MARKERS)


def _is_valid_supabase_key(value: str | None) -> bool:
    """Return True if a Supabase key is non-placeholder and meets minimum realistic key length."""
    if not _is_real_value(value):
        return False
    cleaned = (value or "").strip()
    # Both modern (sb_publishable_/sb_secret_) and legacy JWT (eyJ...) Supabase keys exceed 20 chars
    return len(cleaned) >= 20


class Settings(BaseSettings):
    """Centralized configuration for the ANVIKSHA FastAPI backend."""

    model_config = SettingsConfigDict(
        env_file=str(ENV_FILE_PATH),
        env_file_encoding="utf-8-sig",
        extra="ignore",
        case_sensitive=False,
    )

    # Application metadata
    APP_NAME: str = "ANVIKSHA API"
    APP_VERSION: str = "1.0.0"
    APP_ENV: str = "development"
    DEBUG: bool = False

    # Frontend & CORS
    FRONTEND_URL: str = "http://localhost:5173"
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Supabase configuration (supports both modern publishable/secret and legacy anon/service_role names)
    SUPABASE_URL: str = ""
    SUPABASE_PUBLISHABLE_KEY: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SECRET_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""

    # Supabase storage
    SUPABASE_STORAGE_BUCKET: str = "learning-materials"
    SUPABASE_AVATARS_BUCKET: str = "profile-avatars"
    MAX_UPLOAD_SIZE_MB: int = Field(default=10, ge=1, le=50)

    # Auth redirects
    PASSWORD_RESET_REDIRECT_URL: str = "http://localhost:5173/reset-password"
    EMAIL_VERIFICATION_REDIRECT_URL: str = "http://localhost:5173/auth/callback"

    # AI Tutor backend-only service contract
    AI_SERVICE_URL: str = ""
    AI_PROVIDER_API_KEY: str = ""
    AI_SERVICE_TIMEOUT_SECONDS: int = Field(default=30, ge=5, le=120)
    AI_RATE_LIMIT_PER_MINUTE: int = Field(default=20, ge=1, le=200)

    # Optional server-side bootstrap token for initial admin provisioning
    ADMIN_BOOTSTRAP_TOKEN: str = ""

    @field_validator("SUPABASE_URL", mode="before")
    @classmethod
    def _strip_trailing_slash(cls, v: str | None) -> str:
        return (v or "").strip().rstrip("/")

    @property
    def effective_publishable_key(self) -> str:
        """Return configured publishable/anon key (preferring SUPABASE_PUBLISHABLE_KEY)."""
        if _is_valid_supabase_key(self.SUPABASE_PUBLISHABLE_KEY):
            return self.SUPABASE_PUBLISHABLE_KEY.strip()
        if _is_valid_supabase_key(self.SUPABASE_ANON_KEY):
            return self.SUPABASE_ANON_KEY.strip()
        return ""

    @property
    def effective_secret_key(self) -> str:
        """Return configured secret/service-role key (preferring SUPABASE_SECRET_KEY)."""
        if _is_valid_supabase_key(self.SUPABASE_SECRET_KEY):
            return self.SUPABASE_SECRET_KEY.strip()
        if _is_valid_supabase_key(self.SUPABASE_SERVICE_ROLE_KEY):
            return self.SUPABASE_SERVICE_ROLE_KEY.strip()
        return ""

    @property
    def is_valid_supabase_url(self) -> bool:
        """True when SUPABASE_URL is a non-placeholder HTTPS URL with a valid hostname."""
        if not _is_real_value(self.SUPABASE_URL):
            return False
        parsed = urlparse(self.SUPABASE_URL)
        return parsed.scheme == "https" and bool(parsed.hostname)

    @property
    def missing_supabase_variables(self) -> List[str]:
        """Return exact names of missing/invalid Supabase configuration variables (never values)."""
        missing: List[str] = []
        if not self.is_valid_supabase_url:
            missing.append("SUPABASE_URL")
        if not self.effective_publishable_key:
            missing.append("SUPABASE_PUBLISHABLE_KEY")
        if not self.effective_secret_key:
            missing.append("SUPABASE_SECRET_KEY")
        return missing

    @property
    def is_supabase_configured(self) -> bool:
        """True when valid HTTPS SUPABASE_URL and publishable/anon key are configured."""
        return self.is_valid_supabase_url and bool(self.effective_publishable_key)

    @property
    def has_supabase_secret_key(self) -> bool:
        """True when Supabase secret/service-role key is configured."""
        return self.is_supabase_configured and bool(self.effective_secret_key)

    @property
    def is_ai_configured(self) -> bool:
        """True when external AI tutor service URL is configured."""
        return _is_real_value(self.AI_SERVICE_URL)

    @property
    def is_production(self) -> bool:
        """True when running in production environment."""
        return self.APP_ENV.strip().lower() == "production"

    @property
    def allowed_origins_list(self) -> List[str]:
        """Return deduplicated list of explicit CORS origins (never wildcard in production)."""
        origins: List[str] = []
        raw_items = [item.strip().rstrip("/") for item in self.ALLOWED_ORIGINS.split(",")]
        for item in raw_items:
            if not item:
                continue
            if item == "*" and self.is_production:
                continue
            if item not in origins:
                origins.append(item)
        frontend = self.FRONTEND_URL.strip().rstrip("/")
        if frontend and frontend != "*" and frontend not in origins:
            origins.append(frontend)
        return origins or ["http://localhost:5173"]

    @property
    def max_upload_bytes(self) -> int:
        """Maximum allowed upload payload size in bytes."""
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
