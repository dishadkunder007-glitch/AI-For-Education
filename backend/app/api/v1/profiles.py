"""Profile management and student education-level dashboard routing endpoints."""

from fastapi import APIRouter, Depends

from app.api.dependencies import (
    AuthenticatedUser,
    get_current_user,
    get_user_supabase_client,
    require_student,
)
from app.schemas.common import APIResponse
from app.schemas.profile import (
    DashboardExperienceResponse,
    ProfileResponse,
    ProfileUpdateRequest,
    StudentAcademicUpdateRequest,
)
from app.services.profile_service import ProfileService


router = APIRouter(prefix="/profiles", tags=["Profiles & Dashboard Routing"])


@router.get(
    "/me",
    response_model=APIResponse[ProfileResponse],
    summary="Get own profile",
)
def get_my_profile(
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[ProfileResponse]:
    return APIResponse(data=ProfileService(user_client).get_profile(current_user.user_id))


@router.patch(
    "/me",
    response_model=APIResponse[ProfileResponse],
    summary="Update permitted personal profile fields (never role or account status)",
)
def update_my_profile(
    payload: ProfileUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[ProfileResponse]:
    updated = ProfileService(user_client).update_profile(current_user.user_id, payload)
    return APIResponse(message="Profile updated.", data=updated)


@router.get(
    "/me/education-experience",
    response_model=APIResponse[DashboardExperienceResponse],
    summary="Get saved student education selection and dashboard routing category",
)
def get_student_education_experience(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[DashboardExperienceResponse]:
    exp = ProfileService(user_client).get_dashboard_experience(current_user.user_id)
    return APIResponse(data=exp)


@router.patch(
    "/me/education-experience",
    response_model=APIResponse[DashboardExperienceResponse],
    summary="Save or advance student education level, board, stream, and subjects",
)
def update_student_education_experience(
    payload: StudentAcademicUpdateRequest,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[DashboardExperienceResponse]:
    exp = ProfileService(user_client).update_student_education(current_user.user_id, payload)
    return APIResponse(message="Academic selection saved.", data=exp)
