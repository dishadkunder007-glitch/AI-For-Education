"""Parent-child linking, verification, consent management, and verified child progress endpoints."""

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import (
    AuthenticatedUser,
    get_current_user,
    get_user_supabase_client,
    require_parent,
    require_student,
)
from app.core.config import Settings, get_settings
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.schemas.assessment import AssessmentResultResponse
from app.schemas.common import APIResponse
from app.schemas.parent import (
    ChildLinkDecisionRequest,
    ChildLinkRequestCreate,
    ChildLinkVerifyRequest,
    ParentChildRelationshipResponse,
    ParentConsentResponse,
    ParentConsentUpsertRequest,
)
from app.schemas.progress import StudentProgressDashboardResponse, TopicMasteryResponse
from app.services.assessment_service import AssessmentService
from app.services.parent_service import ParentService
from app.services.progress_service import ProgressService


router = APIRouter(prefix="/parents", tags=["Parents & Child Linking"])


def _build_parent_service(
    user_client,
    settings: Settings,
    supabase_manager: SupabaseClientManager,
) -> ParentService:
    admin_client = (
        supabase_manager.get_admin_client() if settings.has_supabase_secret_key else user_client
    )
    return ParentService(user_client=user_client, admin_client=admin_client)


@router.get(
    "/me/children",
    response_model=APIResponse[List[ParentChildRelationshipResponse]],
    summary="List linked children for the authenticated parent",
)
def list_my_children(
    only_verified: bool = Query(default=False),
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[List[ParentChildRelationshipResponse]]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    return APIResponse(
        data=service.list_parent_children(current_user.user_id, only_verified=only_verified)
    )


@router.post(
    "/child-link-requests",
    response_model=APIResponse[ParentChildRelationshipResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Parent initiates a verified link request to a student account",
)
def create_child_link_request(
    payload: ChildLinkRequestCreate,
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[ParentChildRelationshipResponse]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    rel = service.request_child_link(current_user.user_id, payload)
    return APIResponse(
        message="Child link request created. Share the verification code with the student or admin to verify.",
        data=rel,
    )


@router.get(
    "/student-link-requests/me",
    response_model=APIResponse[List[ParentChildRelationshipResponse]],
    summary="Student views pending/active parent link requests for their account",
)
def list_student_link_requests(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[ParentChildRelationshipResponse]]:
    return APIResponse(data=ParentService(user_client).list_student_link_requests(current_user.user_id))


@router.post(
    "/child-link-requests/verify-code",
    response_model=APIResponse[ParentChildRelationshipResponse],
    summary="Verify a parent-child relationship using the one-time verification code",
)
def verify_child_link_with_code(
    payload: ChildLinkVerifyRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[ParentChildRelationshipResponse]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    rel = service.verify_child_link_with_code(current_user.user_id, current_user.role, payload)
    return APIResponse(message="Parent-child relationship verified.", data=rel)


@router.patch(
    "/child-link-requests/{relationship_id}",
    response_model=APIResponse[ParentChildRelationshipResponse],
    summary="Approve, reject, or revoke a parent-child relationship",
)
def decide_child_link(
    relationship_id: UUID,
    payload: ChildLinkDecisionRequest,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[ParentChildRelationshipResponse]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    rel = service.decide_relationship(
        current_user.user_id,
        current_user.role,
        relationship_id,
        payload.action,
    )
    return APIResponse(message=f"Relationship action '{payload.action}' completed.", data=rel)


@router.get(
    "/children/{student_id}/progress",
    response_model=APIResponse[StudentProgressDashboardResponse],
    summary="Parent retrieves verified linked child's learning progress dashboard",
)
def get_linked_child_progress(
    student_id: UUID,
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[StudentProgressDashboardResponse]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    service.ensure_verified_parent_of(current_user.user_id, student_id)
    dashboard = ProgressService(user_client).get_dashboard_progress(student_id)
    return APIResponse(data=dashboard)


@router.get(
    "/children/{student_id}/assessments",
    response_model=APIResponse[List[AssessmentResultResponse]],
    summary="Parent retrieves verified linked child's assessment results",
)
def get_linked_child_assessments(
    student_id: UUID,
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[List[AssessmentResultResponse]]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    service.ensure_verified_parent_of(current_user.user_id, student_id)
    results = AssessmentService(user_client).list_my_results(student_id)
    return APIResponse(data=results)


@router.get(
    "/children/{student_id}/weak-topics",
    response_model=APIResponse[List[TopicMasteryResponse]],
    summary="Parent retrieves verified linked child's weak topics",
)
def get_linked_child_weak_topics(
    student_id: UUID,
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[List[TopicMasteryResponse]]:
    service = _build_parent_service(user_client, settings=settings, supabase_manager=supabase_manager)
    service.ensure_verified_parent_of(current_user.user_id, student_id)
    return APIResponse(data=ProgressService(user_client).get_weak_topics(student_id))


@router.put(
    "/consents",
    response_model=APIResponse[ParentConsentResponse],
    summary="Create or update parental consent for a verified child",
)
def upsert_parent_consent(
    payload: ParentConsentUpsertRequest,
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[ParentConsentResponse]:
    consent = ParentService(user_client).upsert_consent(current_user.user_id, payload)
    return APIResponse(message="Parental consent saved.", data=consent)


@router.get(
    "/children/{student_id}/consents",
    response_model=APIResponse[List[ParentConsentResponse]],
    summary="List parental consent records for a verified child",
)
def list_child_consents(
    student_id: UUID,
    current_user: AuthenticatedUser = Depends(require_parent),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[ParentConsentResponse]]:
    return APIResponse(data=ParentService(user_client).list_consents(current_user.user_id, student_id))
