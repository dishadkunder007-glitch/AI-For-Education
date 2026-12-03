"""Current user identity and account endpoints."""

from fastapi import APIRouter, Depends

from app.api.dependencies import AuthenticatedUser, get_current_user, get_user_supabase_client
from app.schemas.common import APIResponse
from app.schemas.profile import ProfileResponse, ProfileUpdateRequest
from app.services.profile_service import ProfileService


router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/me",
    response_model=APIResponse[ProfileResponse],
    summary="Get full authenticated user record",
)
def get_current_user_record(
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[ProfileResponse]:
    profile = ProfileService(user_client).get_profile(current_user.user_id)
    return APIResponse(data=profile)


@router.patch(
    "/me",
    response_model=APIResponse[ProfileResponse],
    summary="Update authenticated user's permitted personal profile fields",
)
def update_current_user_record(
    payload: ProfileUpdateRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[ProfileResponse]:
    updated = ProfileService(user_client).update_profile(current_user.user_id, payload)
    return APIResponse(message="Profile updated.", data=updated)
