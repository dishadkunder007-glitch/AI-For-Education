"""Education hierarchy endpoints (levels, boards, streams, courses, subjects, chapters, topics)."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import get_public_or_user_client
from app.models.enums import ExperienceGroup
from app.schemas.common import APIResponse
from app.schemas.education import (
    AcademicStreamResponse,
    ChapterResponse,
    CourseResponse,
    EducationBoardResponse,
    EducationCatalogResponse,
    EducationLevelResponse,
    SubjectResponse,
    TopicResponse,
)
from app.services.education_service import EducationService


router = APIRouter(prefix="/education", tags=["Education Structure"])


@router.get(
    "/catalog",
    response_model=APIResponse[EducationCatalogResponse],
    summary="Get complete catalog of levels, boards, and streams",
)
def get_catalog(client=Depends(get_public_or_user_client)) -> APIResponse[EducationCatalogResponse]:
    return APIResponse(data=EducationService(client).get_catalog())


@router.get(
    "/levels",
    response_model=APIResponse[List[EducationLevelResponse]],
    summary="List education levels (optionally filtered by Nursery-5, Classes 6-10, or PUC)",
)
def list_levels(
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[EducationLevelResponse]]:
    return APIResponse(data=EducationService(client).list_levels(experience_group))


@router.get(
    "/boards",
    response_model=APIResponse[List[EducationBoardResponse]],
    summary="List curriculum boards (Karnataka State Board, CBSE, ICSE, Other)",
)
def list_boards(client=Depends(get_public_or_user_client)) -> APIResponse[List[EducationBoardResponse]]:
    return APIResponse(data=EducationService(client).list_boards())


@router.get(
    "/streams",
    response_model=APIResponse[List[AcademicStreamResponse]],
    summary="List PUC academic streams (Science, Commerce, Arts / Humanities)",
)
def list_streams(client=Depends(get_public_or_user_client)) -> APIResponse[List[AcademicStreamResponse]]:
    return APIResponse(data=EducationService(client).list_streams())


@router.get(
    "/courses",
    response_model=APIResponse[List[CourseResponse]],
    summary="List published courses filtered by level, board, and stream",
)
def list_courses(
    education_level_id: Optional[UUID] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[CourseResponse]]:
    data = EducationService(client).list_courses(
        education_level_id=education_level_id,
        board_id=board_id,
        stream_id=stream_id,
    )
    return APIResponse(data=data)


@router.get(
    "/subjects",
    response_model=APIResponse[List[SubjectResponse]],
    summary="List active subjects filtered by level, board, and stream",
)
def list_subjects(
    education_level_id: Optional[UUID] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[SubjectResponse]]:
    data = EducationService(client).list_subjects(
        education_level_id=education_level_id,
        board_id=board_id,
        stream_id=stream_id,
    )
    return APIResponse(data=data)


@router.get(
    "/subjects/{subject_id}/chapters",
    response_model=APIResponse[List[ChapterResponse]],
    summary="List chapters for a subject",
)
def list_chapters(
    subject_id: UUID,
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[ChapterResponse]]:
    return APIResponse(data=EducationService(client).list_chapters(subject_id))


@router.get(
    "/chapters/{chapter_id}/topics",
    response_model=APIResponse[List[TopicResponse]],
    summary="List topics for a chapter",
)
def list_topics(
    chapter_id: UUID,
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[TopicResponse]]:
    return APIResponse(data=EducationService(client).list_topics(chapter_id))
