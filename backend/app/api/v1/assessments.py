"""Assessments, quizzes, attempt start, server-side answer evaluation, and results."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import (
    AuthenticatedUser,
    get_optional_user,
    get_public_or_user_client,
    get_user_supabase_client,
    require_student,
)
from app.core.config import Settings, get_settings
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.models.enums import ExperienceGroup, QuizLevel, QuizMode
from app.schemas.assessment import (
    AssessmentAttemptStartResponse,
    AssessmentResponse,
    AssessmentResultResponse,
    AssessmentSubmitRequest,
    QuestionPublicResponse,
)
from app.schemas.common import APIResponse, PaginatedResponse, PaginationMeta
from app.services.assessment_service import AssessmentService


router = APIRouter(prefix="/assessments", tags=["Assessments & Quizzes"])


def _get_assessment_service(
    user_client,
    settings: Settings,
    supabase_manager: SupabaseClientManager,
) -> AssessmentService:
    admin_client = (
        supabase_manager.get_admin_client() if settings.has_supabase_secret_key else user_client
    )
    return AssessmentService(user_client=user_client, admin_client=admin_client)


@router.get(
    "",
    response_model=PaginatedResponse[AssessmentResponse],
    summary="List published quizzes and mock exams filtered by level, experience group, stream, subject, chapter, topic, and mode",
)
def list_assessments(
    education_level_id: Optional[UUID] = Query(default=None),
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    subject_id: Optional[UUID] = Query(default=None),
    chapter_id: Optional[UUID] = Query(default=None),
    topic_id: Optional[UUID] = Query(default=None),
    quiz_level: Optional[QuizLevel] = Query(default=None),
    quiz_mode: Optional[QuizMode] = Query(default=None),
    is_mock_exam: Optional[bool] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> PaginatedResponse[AssessmentResponse]:
    items, total = AssessmentService(client).list_assessments(
        viewer_role=optional_user.role if optional_user else None,
        education_level_id=education_level_id,
        experience_group=experience_group,
        board_id=board_id,
        stream_id=stream_id,
        subject_id=subject_id,
        chapter_id=chapter_id,
        topic_id=topic_id,
        quiz_level=quiz_level,
        quiz_mode=quiz_mode,
        is_mock_exam=is_mock_exam,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse(
        items=items,
        meta=PaginationMeta(page=page, page_size=page_size, total=total),
    )


@router.get(
    "/results/me",
    response_model=APIResponse[List[AssessmentResultResponse]],
    summary="List current student's assessment attempt history and scores",
)
def list_my_results(
    assessment_id: Optional[UUID] = Query(default=None),
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[AssessmentResultResponse]]:
    results = AssessmentService(user_client).list_my_results(
        current_user.user_id,
        assessment_id=assessment_id,
    )
    return APIResponse(data=results)


@router.get(
    "/results/{result_id}",
    response_model=APIResponse[AssessmentResultResponse],
    summary="Get an individual assessment result owned by the authenticated student",
)
def get_my_assessment_result(
    result_id: UUID,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[AssessmentResultResponse]:
    service = _get_assessment_service(user_client, settings, supabase_manager)
    return APIResponse(data=service.get_my_result(current_user.user_id, result_id))


@router.get(
    "/{assessment_id}",
    response_model=APIResponse[AssessmentResponse],
    summary="Get assessment metadata",
)
def get_assessment(
    assessment_id: UUID,
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> APIResponse[AssessmentResponse]:
    item = AssessmentService(client).get_assessment(
        assessment_id,
        viewer_role=optional_user.role if optional_user else None,
    )
    return APIResponse(data=item)


@router.get(
    "/{assessment_id}/questions",
    response_model=APIResponse[List[QuestionPublicResponse]],
    summary="Get assessment questions without answer keys",
)
def get_assessment_questions(
    assessment_id: UUID,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[List[QuestionPublicResponse]]:
    service = _get_assessment_service(user_client, settings, supabase_manager)
    return APIResponse(data=service.get_questions_for_student(assessment_id))


@router.post(
    "/{assessment_id}/start",
    response_model=APIResponse[AssessmentAttemptStartResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Start a new timed/tracked assessment attempt",
)
def start_assessment(
    assessment_id: UUID,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[AssessmentAttemptStartResponse]:
    service = _get_assessment_service(user_client, settings, supabase_manager)
    started = service.start_attempt(current_user.user_id, assessment_id)
    return APIResponse(message="Assessment attempt started.", data=started)


@router.post(
    "/{assessment_id}/submit",
    response_model=APIResponse[AssessmentResultResponse],
    summary="Submit student answers for server-side validation and scoring",
)
def submit_assessment(
    assessment_id: UUID,
    payload: AssessmentSubmitRequest,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[AssessmentResultResponse]:
    service = _get_assessment_service(user_client, settings, supabase_manager)
    result = service.submit_assessment(current_user.user_id, assessment_id, payload)
    return APIResponse(message="Assessment graded and saved.", data=result)
