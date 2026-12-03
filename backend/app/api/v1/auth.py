"""Authentication routes powered by Supabase Auth."""

from typing import Optional

from fastapi import APIRouter, Depends, Header, status

from app.api.dependencies import AuthenticatedUser, get_current_user
from app.core.config import Settings, get_settings
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.schemas.auth import (
    AdminProvisionRequest,
    AuthSessionResponse,
    AuthUserResponse,
    LoginRequest,
    ParentRegisterRequest,
    PasswordRecoveryRequest,
    PasswordResetRequest,
    RefreshTokenRequest,
    ResendVerificationRequest,
    StudentRegisterRequest,
)
from app.schemas.common import APIResponse, MessageResponse
from app.services.auth_service import AuthService


router = APIRouter(prefix="/auth", tags=["Authentication"])


def _get_auth_service(
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> AuthService:
    return AuthService(settings=settings, supabase_manager=supabase_manager)


def _build_student_register_response(
    payload: StudentRegisterRequest,
    auth_service: AuthService,
) -> APIResponse[AuthSessionResponse]:
    session_data = auth_service.register_student(payload)
    msg = (
        "Student registered. Please verify your email before logging in."
        if session_data.requires_email_verification
        else "Student registered successfully."
    )
    return APIResponse(message=msg, data=session_data)


@router.post(
    "/register",
    response_model=APIResponse[AuthSessionResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register a Student account",
)
def register(
    payload: StudentRegisterRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> APIResponse[AuthSessionResponse]:
    return _build_student_register_response(payload, auth_service)


@router.post(
    "/register/student",
    response_model=APIResponse[AuthSessionResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register a Student account",
)
def register_student(
    payload: StudentRegisterRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> APIResponse[AuthSessionResponse]:
    return _build_student_register_response(payload, auth_service)


@router.post(
    "/register/parent",
    response_model=APIResponse[AuthSessionResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Register a Parent account",
)
def register_parent(
    payload: ParentRegisterRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> APIResponse[AuthSessionResponse]:
    session_data = auth_service.register_parent(payload)
    msg = (
        "Parent registered. Please verify your email before logging in."
        if session_data.requires_email_verification
        else "Parent registered successfully."
    )
    return APIResponse(message=msg, data=session_data)


@router.post(
    "/login",
    response_model=APIResponse[AuthSessionResponse],
    summary="Login with email and password (Student, Parent, or Admin)",
)
def login(
    payload: LoginRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> APIResponse[AuthSessionResponse]:
    session_data = auth_service.login(payload)
    return APIResponse(message="Login successful.", data=session_data)


@router.post(
    "/refresh",
    response_model=APIResponse[AuthSessionResponse],
    summary="Refresh access token using Supabase refresh token",
)
def refresh_token(
    payload: RefreshTokenRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> APIResponse[AuthSessionResponse]:
    session_data = auth_service.refresh_session(payload.refresh_token)
    return APIResponse(message="Session refreshed.", data=session_data)


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Logout and revoke active session",
)
def logout(
    current_user: AuthenticatedUser = Depends(get_current_user),
    auth_service: AuthService = Depends(_get_auth_service),
) -> MessageResponse:
    auth_service.logout(current_user.access_token)
    return MessageResponse(message="Logged out successfully.")


@router.get(
    "/me",
    response_model=APIResponse[AuthUserResponse],
    summary="Validate access token and return authenticated identity",
)
def get_me(current_user: AuthenticatedUser = Depends(get_current_user)) -> APIResponse[AuthUserResponse]:
    return APIResponse(
        data=AuthUserResponse(
            id=current_user.user_id,
            email=current_user.email,
            full_name=current_user.full_name,
            role=current_user.role,
            account_status=current_user.account_status,
            preferred_language=current_user.preferred_language,
            email_confirmed=True,
        )
    )


@router.post(
    "/password-recovery",
    response_model=MessageResponse,
    summary="Send Supabase password recovery email",
)
@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    summary="Request password reset instructions via email",
)
def password_recovery(
    payload: PasswordRecoveryRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> MessageResponse:
    auth_service.request_password_recovery(str(payload.email), redirect_to=payload.redirect_to)
    return MessageResponse(
        message="Password recovery instructions requested via Supabase Auth."
    )


@router.post(
    "/password-reset",
    response_model=MessageResponse,
    summary="Reset password using an authenticated recovery access token",
)
@router.post(
    "/reset-password",
    response_model=MessageResponse,
    summary="Reset password for the authenticated recovery session",
)
def password_reset(
    payload: PasswordResetRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    auth_service: AuthService = Depends(_get_auth_service),
) -> MessageResponse:
    auth_service.reset_password(current_user.access_token, payload.new_password)
    return MessageResponse(message="Password updated successfully.")


@router.post(
    "/resend-verification",
    response_model=MessageResponse,
    summary="Resend email verification link",
)
def resend_verification(
    payload: ResendVerificationRequest,
    auth_service: AuthService = Depends(_get_auth_service),
) -> MessageResponse:
    auth_service.resend_verification(str(payload.email))
    return MessageResponse(message="Verification email resent via Supabase Auth.")


@router.post(
    "/admin/bootstrap",
    response_model=APIResponse[AuthUserResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Trusted server-side Admin provisioning via ADMIN_BOOTSTRAP_TOKEN",
)
def bootstrap_admin(
    payload: AdminProvisionRequest,
    x_admin_bootstrap_token: Optional[str] = Header(default=None),
    auth_service: AuthService = Depends(_get_auth_service),
) -> APIResponse[AuthUserResponse]:
    created_admin = auth_service.provision_admin_user(
        payload,
        bootstrap_token=x_admin_bootstrap_token,
        is_existing_admin=False,
    )
    return APIResponse(message="Administrator account provisioned.", data=created_admin)
