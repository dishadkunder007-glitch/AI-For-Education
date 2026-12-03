"""Student learning progress, weak-topic analytics, recommendations, and activity routes."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Body, Depends, Query, status

from app.api.dependencies import AuthenticatedUser, get_user_supabase_client, require_student
from app.schemas.common import APIResponse
from app.schemas.progress import (
    AIRecommendationResponse,
    ActivityLogCreateRequest,
    ActivityLogResponse,
    LearningProgressResponse,
    LessonProgressUpdateRequest,
    StudentProgressDashboardResponse,
    SubjectProgressDetailResponse,
    SubjectProgressSummary,
    TopicMasteryResponse,
    TopicProgressUpdateRequest,
)
from app.services.progress_service import ProgressService


router = APIRouter(prefix="/progress", tags=["Learning Progress & Analytics"])


@router.get(
    "/me",
    response_model=APIResponse[StudentProgressDashboardResponse],
    summary="Get authenticated student's complete learning progress dashboard",
)
@router.get(
    "/dashboard",
    response_model=APIResponse[StudentProgressDashboardResponse],
    summary="Get authenticated student's learning progress dashboard summary",
)
def get_my_progress_dashboard(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[StudentProgressDashboardResponse]:
    return APIResponse(data=ProgressService(user_client).get_dashboard_progress(current_user.user_id))


@router.get(
    "/subjects",
    response_model=APIResponse[List[SubjectProgressSummary]],
    summary="List subject-level learning progress summaries for the authenticated student",
)
def list_subject_progress(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[SubjectProgressSummary]]:
    return APIResponse(data=ProgressService(user_client).list_subject_progress(current_user.user_id))


@router.get(
    "/subjects/{subject_id}",
    response_model=APIResponse[SubjectProgressDetailResponse],
    summary="Get detailed learning progress and mastery for a single subject",
)
def get_subject_progress_detail(
    subject_id: UUID,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[SubjectProgressDetailResponse]:
    return APIResponse(
        data=ProgressService(user_client).get_subject_progress_detail(current_user.user_id, subject_id)
    )


@router.get(
    "/topics",
    response_model=APIResponse[List[LearningProgressResponse]],
    summary="List tracked topic completion records for the authenticated student",
)
def list_topic_progress(
    subject_id: Optional[UUID] = Query(default=None),
    chapter_id: Optional[UUID] = Query(default=None),
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[LearningProgressResponse]]:
    return APIResponse(
        data=ProgressService(user_client).list_topic_progress(
            current_user.user_id,
            subject_id=subject_id,
            chapter_id=chapter_id,
        )
    )


@router.post(
    "/topics/{topic_id}/complete",
    response_model=APIResponse[LearningProgressResponse],
    summary="Mark a curriculum topic as completed or in progress",
)
def complete_topic_progress(
    topic_id: UUID,
    payload: TopicProgressUpdateRequest = Body(default_factory=TopicProgressUpdateRequest),
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[LearningProgressResponse]:
    saved = ProgressService(user_client).complete_topic_progress(
        current_user.user_id,
        topic_id,
        payload,
    )
    return APIResponse(message="Topic progress saved.", data=saved)


@router.get(
    "/me/lessons",
    response_model=APIResponse[List[LearningProgressResponse]],
    summary="List student's lesson/material progress records",
)
def list_my_lesson_progress(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[LearningProgressResponse]]:
    return APIResponse(data=ProgressService(user_client).list_lesson_progress(current_user.user_id))


@router.post(
    "/lessons/{material_id}/complete",
    response_model=APIResponse[LearningProgressResponse],
    summary="Record or complete progress on a learning material/lesson",
)
def update_lesson_progress(
    material_id: UUID,
    payload: LessonProgressUpdateRequest,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[LearningProgressResponse]:
    saved = ProgressService(user_client).update_lesson_progress(
        current_user.user_id,
        material_id,
        payload,
    )
    return APIResponse(message="Learning progress saved.", data=saved)


@router.get(
    "/me/weak-topics",
    response_model=APIResponse[List[TopicMasteryResponse]],
    summary="Get weak topics identified from assessments",
)
def get_my_weak_topics(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[TopicMasteryResponse]]:
    return APIResponse(data=ProgressService(user_client).get_weak_topics(current_user.user_id))


@router.get(
    "/me/mastery",
    response_model=APIResponse[List[TopicMasteryResponse]],
    summary="Get full topic mastery scores",
)
def get_my_topic_mastery(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[TopicMasteryResponse]]:
    return APIResponse(data=ProgressService(user_client).get_all_topic_mastery(current_user.user_id))


@router.get(
    "/me/recommendations",
    response_model=APIResponse[List[AIRecommendationResponse]],
    summary="Get personalized learning recommendations",
)
def get_my_recommendations(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[AIRecommendationResponse]]:
    return APIResponse(data=ProgressService(user_client).list_recommendations(current_user.user_id))


@router.post(
    "/me/activity",
    response_model=APIResponse[ActivityLogResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Record a student learning activity event",
)
def record_activity(
    payload: ActivityLogCreateRequest,
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[ActivityLogResponse]:
    saved = ProgressService(user_client).log_activity(current_user.user_id, payload)
    return APIResponse(message="Activity logged.", data=saved)
