"""FastAPI authentication, RBAC authorization, and Supabase client dependencies."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable, Dict, Optional
from uuid import UUID

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.exceptions import AuthenticationError, AuthorizationError
from app.core.security import SupabaseJWTVerifier, VerifiedTokenClaims
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.models.enums import AccountStatus, UserRole
from app.repositories.profile_repo import ProfileRepository


bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class AuthenticatedUser:
    """Verified caller identity and authoritative database role."""

    user_id: UUID
    email: str
    full_name: str
    role: UserRole
    account_status: AccountStatus
    preferred_language: str
    access_token: str
    profile: Dict[str, Any]


def get_jwt_verifier(settings: Settings = Depends(get_settings)) -> SupabaseJWTVerifier:
    return SupabaseJWTVerifier(settings=settings)


def _resolve_authenticated_user(
    token: str,
    settings: Settings,
    supabase_manager: SupabaseClientManager,
    jwt_verifier: SupabaseJWTVerifier,
) -> AuthenticatedUser:
    anon_client = supabase_manager.get_anon_client()
    claims: VerifiedTokenClaims = jwt_verifier.verify_access_token(
        token,
        supabase_client=anon_client,
    )

    user_client = supabase_manager.get_user_client(claims.access_token)
    profile = ProfileRepository(user_client).get_by_id(claims.user_id)
    if not profile and settings.has_supabase_secret_key:
        admin_client = supabase_manager.get_admin_client()
        profile = ProfileRepository(admin_client).get_by_id(claims.user_id)

    if profile:
        role = UserRole(profile["role"])
        status_val = AccountStatus(profile.get("account_status", AccountStatus.ACTIVE.value))
        full_name = profile.get("full_name", "")
        email = profile.get("email") or claims.email or ""
        preferred_language = profile.get("preferred_language", "en")
    else:
        # Never elevate to admin from unverified client metadata
        app_role = claims.app_metadata.get("role")
        meta_role = claims.user_metadata.get("role")
        if app_role == UserRole.ADMIN.value:
            role = UserRole.ADMIN
        elif meta_role in (UserRole.STUDENT.value, UserRole.PARENT.value):
            role = UserRole(meta_role)
        else:
            role = UserRole.STUDENT
        status_val = AccountStatus.ACTIVE
        full_name = claims.user_metadata.get("full_name", claims.email or "Learner")
        email = claims.email or ""
        preferred_language = claims.user_metadata.get("preferred_language", "en")
        profile = {
            "id": claims.user_id,
            "full_name": full_name,
            "email": email,
            "role": role.value,
            "account_status": status_val.value,
            "preferred_language": preferred_language,
        }

    if status_val == AccountStatus.SUSPENDED:
        raise AuthorizationError("Account is suspended. Contact an administrator.")

    return AuthenticatedUser(
        user_id=UUID(claims.user_id),
        email=email,
        full_name=full_name,
        role=role,
        account_status=status_val,
        preferred_language=preferred_language,
        access_token=claims.access_token,
        profile=profile,
    )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
    jwt_verifier: SupabaseJWTVerifier = Depends(get_jwt_verifier),
) -> AuthenticatedUser:
    if credentials is None or not credentials.credentials:
        raise AuthenticationError("Authentication credentials were not provided.")
    return _resolve_authenticated_user(
        credentials.credentials,
        settings=settings,
        supabase_manager=supabase_manager,
        jwt_verifier=jwt_verifier,
    )


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
    jwt_verifier: SupabaseJWTVerifier = Depends(get_jwt_verifier),
) -> Optional[AuthenticatedUser]:
    if credentials is None or not credentials.credentials:
        return None
    return _resolve_authenticated_user(
        credentials.credentials,
        settings=settings,
        supabase_manager=supabase_manager,
        jwt_verifier=jwt_verifier,
    )


def require_roles(*allowed_roles: UserRole) -> Callable[..., AuthenticatedUser]:
    """Build a FastAPI dependency enforcing server-side role-based access control."""

    def _checker(current_user: AuthenticatedUser = Depends(get_current_user)) -> AuthenticatedUser:
        if current_user.role not in allowed_roles:
            allowed_names = ", ".join(r.value for r in allowed_roles)
            raise AuthorizationError(
                f"Access denied. Required role: {allowed_names}."
            )
        return current_user

    return _checker


require_student = require_roles(UserRole.STUDENT)
require_parent = require_roles(UserRole.PARENT)
require_admin = require_roles(UserRole.ADMIN)
require_student_or_admin = require_roles(UserRole.STUDENT, UserRole.ADMIN)


def get_user_supabase_client(
    current_user: AuthenticatedUser = Depends(get_current_user),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> Any:
    return supabase_manager.get_user_client(current_user.access_token)


def get_public_or_user_client(
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> Any:
    if optional_user is not None:
        return supabase_manager.get_user_client(optional_user.access_token)
    return supabase_manager.get_anon_client()


def get_admin_supabase_client(
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> Any:
    return supabase_manager.get_admin_client()
