"""Consistent application exception hierarchy and HTTP error mapping."""

from typing import Any, Optional
from fastapi import status


class AppError(Exception):
    """Base structured exception for ANVIKSHA API."""

    status_code: int = status.HTTP_500_INTERNAL_SERVER_ERROR
    error_code: str = "INTERNAL_ERROR"

    def __init__(
        self,
        message: str,
        *,
        status_code: Optional[int] = None,
        error_code: Optional[str] = None,
        details: Optional[Any] = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        if error_code is not None:
            self.error_code = error_code
        self.details = details


class ConfigurationError(AppError):
    """Raised when required server configuration (e.g., Supabase, AI URL) is missing."""

    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    error_code = "SERVICE_NOT_CONFIGURED"


class AuthenticationError(AppError):
    """Raised when authentication fails or token is missing, invalid, or expired."""

    status_code = status.HTTP_401_UNAUTHORIZED
    error_code = "AUTHENTICATION_FAILED"


class AuthorizationError(AppError):
    """Raised when an authenticated user lacks permission for a resource or action."""

    status_code = status.HTTP_403_FORBIDDEN
    error_code = "FORBIDDEN"


class NotFoundError(AppError):
    """Raised when a requested record does not exist or is hidden from caller."""

    status_code = status.HTTP_404_NOT_FOUND
    error_code = "NOT_FOUND"


class ConflictError(AppError):
    """Raised when a write conflicts with existing state or unique constraints."""

    status_code = status.HTTP_409_CONFLICT
    error_code = "CONFLICT"


class ValidationError(AppError):
    """Raised when domain or business input validation fails."""

    status_code = status.HTTP_422_UNPROCESSABLE_CONTENT
    error_code = "VALIDATION_ERROR"


class RateLimitError(AppError):
    """Raised when a user exceeds permitted request frequency."""

    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    error_code = "RATE_LIMIT_EXCEEDED"


class ExternalServiceError(AppError):
    """Raised when an upstream service (Supabase or AI service) returns an error."""

    status_code = status.HTTP_502_BAD_GATEWAY
    error_code = "EXTERNAL_SERVICE_ERROR"
