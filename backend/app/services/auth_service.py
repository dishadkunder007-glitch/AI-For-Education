"""Authentication service integrating Supabase Auth and ANVIKSHA user profiles."""

from __future__ import annotations

import hmac
from typing import Any, Dict, Optional

import httpx

from app.core.config import Settings, get_settings
from app.core.exceptions import (
    AuthenticationError,
    AuthorizationError,
    ConflictError,
    ConfigurationError,
    ExternalServiceError,
    ValidationError,
)
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.models.enums import AccountStatus, UserRole
from app.repositories.profile_repo import ProfileRepository
from app.schemas.auth import (
    AdminProvisionRequest,
    AuthSessionResponse,
    AuthUserResponse,
    LoginRequest,
    ParentRegisterRequest,
    StudentRegisterRequest,
)


def _extract_auth_error_message(exc: Exception) -> str:
    return str(getattr(exc, "message", "") or str(exc))


class AuthService:
    """Centralized Supabase Auth workflow for Student, Parent, and Admin accounts."""

    def __init__(
        self,
        settings: Optional[Settings] = None,
        supabase_manager: Optional[SupabaseClientManager] = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.supabase_manager = supabase_manager or get_supabase_manager()

    def _build_auth_user(
        self,
        user_obj: Any,
        profile: Optional[Dict[str, Any]],
        fallback_role: UserRole,
        fallback_name: str,
        fallback_language: str,
    ) -> AuthUserResponse:
        user_id = str(getattr(user_obj, "id", "") or (profile or {}).get("id", ""))
        email = getattr(user_obj, "email", None) or (profile or {}).get("email", "")
        confirmed_at = getattr(user_obj, "email_confirmed_at", None) or getattr(
            user_obj, "confirmed_at", None
        )
        role_value = (profile or {}).get("role", fallback_role.value)
        status_value = (profile or {}).get("account_status", AccountStatus.ACTIVE.value)
        return AuthUserResponse(
            id=user_id,
            email=email,
            full_name=(profile or {}).get("full_name", fallback_name),
            role=UserRole(role_value),
            account_status=AccountStatus(status_value),
            preferred_language=(profile or {}).get("preferred_language", fallback_language),
            email_confirmed=bool(confirmed_at),
        )

    def _sign_up_public_account(
        self,
        *,
        email: str,
        password: str,
        full_name: str,
        role: UserRole,
        preferred_language: str,
        profile_extras: Dict[str, Any],
    ) -> AuthSessionResponse:
        if role not in (UserRole.STUDENT, UserRole.PARENT):
            raise AuthorizationError("Public registration only permits student or parent roles.")

        anon_client = self.supabase_manager.get_anon_client()
        cleaned_email = email.strip().lower()
        try:
            auth_resp = anon_client.auth.sign_up(
                {
                    "email": cleaned_email,
                    "password": password,
                    "options": {
                        "data": {
                            "full_name": full_name,
                            "role": role.value,
                            "preferred_language": preferred_language,
                        },
                        "email_redirect_to": self.settings.EMAIL_VERIFICATION_REDIRECT_URL,
                    },
                }
            )
        except Exception as exc:
            msg = _extract_auth_error_message(exc)
            lowered = msg.lower()
            if "already registered" in lowered or "already exists" in lowered:
                raise ConflictError("An account with this email already exists.") from exc
            if "password" in lowered:
                raise ValidationError(msg) from exc
            raise ExternalServiceError("Unable to register account with Supabase Auth.") from exc

        user = getattr(auth_resp, "user", None)
        session = getattr(auth_resp, "session", None)
        if user is None:
            raise ExternalServiceError("Supabase Auth did not return a user record.")

        user_id = str(getattr(user, "id"))
        profile_payload: Dict[str, Any] = {
            "id": user_id,
            "full_name": full_name,
            "email": cleaned_email,
            "role": role.value,
            "preferred_language": preferred_language,
            "account_status": AccountStatus.ACTIVE.value,
            **profile_extras,
        }
        profile_payload = {k: v for k, v in profile_payload.items() if v is not None}

        saved_profile: Optional[Dict[str, Any]] = None
        if self.settings.has_supabase_secret_key:
            admin_client = self.supabase_manager.get_admin_client()
            saved_profile = ProfileRepository(admin_client).upsert_profile(profile_payload)
        elif session and getattr(session, "access_token", None):
            user_client = self.supabase_manager.get_user_client(session.access_token)
            saved_profile = ProfileRepository(user_client).upsert_profile(profile_payload)

        auth_user = self._build_auth_user(
            user,
            saved_profile,
            fallback_role=role,
            fallback_name=full_name,
            fallback_language=preferred_language,
        )

        if session and getattr(session, "access_token", None):
            return AuthSessionResponse(
                access_token=session.access_token,
                refresh_token=getattr(session, "refresh_token", None),
                expires_in=getattr(session, "expires_in", None),
                requires_email_verification=False,
                user=auth_user,
            )

        return AuthSessionResponse(
            access_token=None,
            refresh_token=None,
            expires_in=None,
            requires_email_verification=True,
            user=auth_user,
        )

    def register_student(self, payload: StudentRegisterRequest) -> AuthSessionResponse:
        extras: Dict[str, Any] = {
            "date_of_birth": payload.date_of_birth.isoformat() if payload.date_of_birth else None,
            "age_range": payload.age_range,
            "education_level_id": str(payload.education_level_id) if payload.education_level_id else None,
            "board_id": str(payload.board_id) if payload.board_id else None,
            "stream_id": str(payload.stream_id) if payload.stream_id else None,
            "selected_subjects": payload.selected_subjects,
            "parent_assisted": payload.parent_assisted,
        }
        return self._sign_up_public_account(
            email=str(payload.email),
            password=payload.password,
            full_name=payload.full_name,
            role=UserRole.STUDENT,
            preferred_language=payload.preferred_language,
            profile_extras=extras,
        )

    def register_parent(self, payload: ParentRegisterRequest) -> AuthSessionResponse:
        return self._sign_up_public_account(
            email=str(payload.email),
            password=payload.password,
            full_name=payload.full_name,
            role=UserRole.PARENT,
            preferred_language=payload.preferred_language,
            profile_extras={},
        )

    def provision_admin_user(
        self,
        payload: AdminProvisionRequest,
        *,
        bootstrap_token: Optional[str] = None,
        is_existing_admin: bool = False,
    ) -> AuthUserResponse:
        """Create an admin account strictly via trusted admin caller or verified bootstrap secret."""
        if not is_existing_admin:
            expected_token = (self.settings.ADMIN_BOOTSTRAP_TOKEN or "").strip()
            if not expected_token or not bootstrap_token:
                raise AuthorizationError(
                    "Admin provisioning requires an authenticated admin or a valid bootstrap token."
                )
            if not hmac.compare_digest(bootstrap_token.strip(), expected_token):
                raise AuthorizationError("Invalid admin bootstrap token.")

        admin_client = self.supabase_manager.get_admin_client()
        cleaned_email = str(payload.email).strip().lower()
        try:
            created = admin_client.auth.admin.create_user(
                {
                    "email": cleaned_email,
                    "password": payload.password,
                    "email_confirm": True,
                    "user_metadata": {
                        "full_name": payload.full_name,
                        "preferred_language": payload.preferred_language,
                    },
                    "app_metadata": {"role": UserRole.ADMIN.value},
                }
            )
        except Exception as exc:
            msg = _extract_auth_error_message(exc)
            if "already" in msg.lower() or "exists" in msg.lower():
                raise ConflictError("An account with this email already exists.") from exc
            raise ExternalServiceError("Failed to provision admin user in Supabase Auth.") from exc

        user = getattr(created, "user", None)
        if user is None:
            raise ExternalServiceError("Supabase Auth Admin API did not return the created user.")

        saved_profile = ProfileRepository(admin_client).upsert_profile(
            {
                "id": str(user.id),
                "full_name": payload.full_name,
                "email": cleaned_email,
                "role": UserRole.ADMIN.value,
                "preferred_language": payload.preferred_language,
                "account_status": AccountStatus.ACTIVE.value,
            }
        )
        return self._build_auth_user(
            user,
            saved_profile,
            fallback_role=UserRole.ADMIN,
            fallback_name=payload.full_name,
            fallback_language=payload.preferred_language,
        )

    def login(self, payload: LoginRequest) -> AuthSessionResponse:
        anon_client = self.supabase_manager.get_anon_client()
        cleaned_email = str(payload.email).strip().lower()
        try:
            auth_resp = anon_client.auth.sign_in_with_password(
                {"email": cleaned_email, "password": payload.password}
            )
        except Exception as exc:
            msg = _extract_auth_error_message(exc).lower()
            if "email not confirmed" in msg:
                raise AuthenticationError("Email address is not verified yet.") from exc
            if "invalid" in msg or "credentials" in msg:
                raise AuthenticationError("Invalid email or password.") from exc
            raise AuthenticationError("Authentication failed.") from exc

        user = getattr(auth_resp, "user", None)
        session = getattr(auth_resp, "session", None)
        if not user or not session or not getattr(session, "access_token", None):
            raise AuthenticationError("Invalid email or password.")

        user_id = str(user.id)
        user_client = self.supabase_manager.get_user_client(session.access_token)
        profile = ProfileRepository(user_client).get_by_id(user_id)
        if not profile and self.settings.has_supabase_secret_key:
            admin_client = self.supabase_manager.get_admin_client()
            profile = ProfileRepository(admin_client).get_by_id(user_id)

        if profile and profile.get("account_status") == AccountStatus.SUSPENDED.value:
            raise AuthorizationError("This account is currently suspended. Contact an administrator.")

        fallback_name = (getattr(user, "user_metadata", {}) or {}).get("full_name", cleaned_email)
        fallback_lang = (getattr(user, "user_metadata", {}) or {}).get("preferred_language", "en")
        auth_user = self._build_auth_user(
            user,
            profile,
            fallback_role=UserRole.STUDENT,
            fallback_name=fallback_name,
            fallback_language=fallback_lang,
        )

        return AuthSessionResponse(
            access_token=session.access_token,
            refresh_token=getattr(session, "refresh_token", None),
            expires_in=getattr(session, "expires_in", None),
            requires_email_verification=False,
            user=auth_user,
        )

    def refresh_session(self, refresh_token: str) -> AuthSessionResponse:
        anon_client = self.supabase_manager.get_anon_client()
        try:
            auth_resp = anon_client.auth.refresh_session(refresh_token)
        except Exception as exc:
            raise AuthenticationError("Invalid or expired refresh token.") from exc

        user = getattr(auth_resp, "user", None)
        session = getattr(auth_resp, "session", None)
        if not user or not session or not getattr(session, "access_token", None):
            raise AuthenticationError("Unable to refresh session.")

        user_id = str(user.id)
        user_client = self.supabase_manager.get_user_client(session.access_token)
        profile = ProfileRepository(user_client).get_by_id(user_id)
        if not profile and self.settings.has_supabase_secret_key:
            admin_client = self.supabase_manager.get_admin_client()
            profile = ProfileRepository(admin_client).get_by_id(user_id)
        if profile and profile.get("account_status") == AccountStatus.SUSPENDED.value:
            raise AuthorizationError("This account is currently suspended. Contact an administrator.")

        auth_user = self._build_auth_user(
            user,
            profile,
            fallback_role=UserRole.STUDENT,
            fallback_name=(profile or {}).get("full_name", "Learner"),
            fallback_language=(profile or {}).get("preferred_language", "en"),
        )
        return AuthSessionResponse(
            access_token=session.access_token,
            refresh_token=getattr(session, "refresh_token", None),
            expires_in=getattr(session, "expires_in", None),
            requires_email_verification=False,
            user=auth_user,
        )

    def logout(self, access_token: str) -> None:
        if not self.settings.is_supabase_configured:
            raise ConfigurationError("Supabase is not configured.")

        if self.settings.has_supabase_secret_key:
            try:
                admin_client = self.supabase_manager.get_admin_client()
                admin_client.auth.admin.sign_out(access_token, "global")
                return
            except Exception as exc:
                raise ExternalServiceError("Failed to sign out user session.") from exc

        # Stateless Auth API call with user's Bearer token when secret key is omitted
        url = f"{self.settings.SUPABASE_URL}/auth/v1/logout"
        headers = {
            "apikey": self.settings.effective_publishable_key,
            "Authorization": f"Bearer {access_token}",
        }
        try:
            resp = httpx.post(url, headers=headers, timeout=10.0)
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Unable to contact Supabase Auth for logout.") from exc

        if resp.status_code not in (200, 204):
            raise ExternalServiceError("Supabase Auth rejected logout request.")

    def request_password_recovery(self, email: str, redirect_to: Optional[str] = None) -> None:
        anon_client = self.supabase_manager.get_anon_client()
        target_redirect = redirect_to or self.settings.PASSWORD_RESET_REDIRECT_URL
        try:
            anon_client.auth.reset_password_for_email(
                email.strip().lower(),
                options={"redirect_to": target_redirect},
            )
        except Exception as exc:
            raise ExternalServiceError("Failed to initiate Supabase password recovery email.") from exc

    def reset_password(self, access_token: str, new_password: str) -> None:
        """Update authenticated/recovery user's password via Supabase Auth REST API."""
        if not self.settings.is_supabase_configured:
            raise ConfigurationError("Supabase is not configured.")

        url = f"{self.settings.SUPABASE_URL}/auth/v1/user"
        headers = {
            "apikey": self.settings.effective_publishable_key,
            "Authorization": f"Bearer {access_token}",
            "Content-Type": "application/json",
        }
        try:
            resp = httpx.put(url, json={"password": new_password}, headers=headers, timeout=10.0)
        except httpx.HTTPError as exc:
            raise ExternalServiceError("Unable to reach Supabase Auth to update password.") from exc

        if resp.status_code == 401:
            raise AuthenticationError("Password recovery token is invalid or expired.")
        if resp.status_code not in (200, 201):
            raise ValidationError("Password could not be updated by Supabase Auth.")

    def resend_verification(self, email: str) -> None:
        anon_client = self.supabase_manager.get_anon_client()
        try:
            anon_client.auth.resend(
                {
                    "type": "signup",
                    "email": email.strip().lower(),
                    "options": {"email_redirect_to": self.settings.EMAIL_VERIFICATION_REDIRECT_URL},
                }
            )
        except Exception as exc:
            raise ExternalServiceError("Failed to resend verification email via Supabase Auth.") from exc
