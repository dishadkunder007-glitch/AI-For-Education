"""AI Tutor integration endpoints connecting authenticated learners to AI/ML service."""

from typing import List

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import AuthenticatedUser, get_user_supabase_client, require_student
from app.core.config import Settings, get_settings
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.schemas.ai_tutor import (
    AITutorContextPayload,
    AITutorHistoryItem,
    AITutorQueryRequest,
    AITutorResponse,
)
from app.schemas.common import APIResponse
from app.services.ai_tutor_service import AITutorService


router = APIRouter(prefix="/ai-tutor", tags=["AI Tutor"])


def _get_ai_service(
    user_client,
    settings: Settings,
    supabase_manager: SupabaseClientManager,
) -> AITutorService:
    admin_client = (
        supabase_manager.get_admin_client() if settings.has_supabase_secret_key else user_client
    )
    return AITutorService(user_client=user_client, admin_client=admin_client, settings=settings)


@router.post(
    "/ask",
    response_model=APIResponse[AITutorResponse],
    summary="Submit a student question to the age-adapted AI Tutor service",
)
def ask_ai_tutor(
    payload: AITutorQueryRequest,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[AITutorResponse]:
    service = _get_ai_service(user_client, settings, supabase_manager)
    response = service.ask_tutor(current_user.user_id, payload)
    return APIResponse(data=response)


@router.post(
    "/context-preview",
    response_model=APIResponse[AITutorContextPayload],
    summary="Inspect assembled academic context contract for AI/ML integration",
)
def preview_ai_context(
    payload: AITutorQueryRequest,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[AITutorContextPayload]:
    service = _get_ai_service(user_client, settings, supabase_manager)
    ctx = service.build_student_context(current_user.user_id, payload)
    return APIResponse(data=ctx)


@router.get(
    "/history",
    response_model=APIResponse[List[AITutorHistoryItem]],
    summary="List authenticated student's AI Tutor interaction history (when permitted by privacy consent)",
)
def list_ai_history(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[List[AITutorHistoryItem]]:
    service = _get_ai_service(user_client, settings, supabase_manager)
    return APIResponse(data=service.list_history(current_user.user_id, limit=limit))
