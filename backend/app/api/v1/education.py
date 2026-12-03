"""Education hierarchy endpoints (levels, boards, streams, courses, subjects, chapters, topics)."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query

from app.api.dependencies import AuthenticatedUser, get_optional_user, get_public_or_user_client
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
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[EducationLevelResponse]]:
    return APIResponse(
        data=EducationService(client).list_levels(
            experience_group,
            page=page,
            page_size=page_size,
        )
    )


@router.get(
    "/boards",
    response_model=APIResponse[List[EducationBoardResponse]],
    summary="List curriculum boards (Karnataka State Board, CBSE, ICSE, Other)",
)
def list_boards(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[EducationBoardResponse]]:
    return APIResponse(data=EducationService(client).list_boards(page=page, page_size=page_size))


@router.get(
    "/streams",
    response_model=APIResponse[List[AcademicStreamResponse]],
    summary="List PUC academic streams (Science, Commerce, Arts / Humanities)",
)
def list_streams(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[AcademicStreamResponse]]:
    return APIResponse(data=EducationService(client).list_streams(page=page, page_size=page_size))


@router.get(
    "/courses",
    response_model=APIResponse[List[CourseResponse]],
    summary="List published courses filtered by level, experience group, board, stream, and search query",
)
def list_courses(
    education_level_id: Optional[UUID] = Query(default=None),
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    language: Optional[str] = Query(default=None, min_length=2, max_length=16),
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=50, ge=1, le=100),
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[CourseResponse]]:
    data = EducationService(client).list_courses(
        education_level_id=education_level_id,
        experience_group=experience_group,
        board_id=board_id,
        stream_id=stream_id,
        language=language,
        search_query=q,
        viewer_role=optional_user.role if optional_user else None,
        page=page,
        page_size=page_size,
    )
    return APIResponse(data=data)


@router.get(
    "/subjects",
    response_model=APIResponse[List[SubjectResponse]],
    summary="List active subjects filtered by level, experience group, board, stream, and course",
)
def list_subjects(
    education_level_id: Optional[UUID] = Query(default=None),
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    course_id: Optional[UUID] = Query(default=None),
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[SubjectResponse]]:
    data = EducationService(client).list_subjects(
        education_level_id=education_level_id,
        experience_group=experience_group,
        board_id=board_id,
        stream_id=stream_id,
        course_id=course_id,
        search_query=q,
        page=page,
        page_size=page_size,
    )
    return APIResponse(data=data)


@router.get(
    "/subjects/{subject_id}/chapters",
    response_model=APIResponse[List[ChapterResponse]],
    summary="List chapters for a subject",
)
def list_chapters(
    subject_id: UUID,
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[ChapterResponse]]:
    data = EducationService(client).list_chapters(
        subject_id,
        search_query=q,
        viewer_role=optional_user.role if optional_user else None,
        page=page,
        page_size=page_size,
    )
    return APIResponse(data=data)


@router.get(
    "/chapters/{chapter_id}/topics",
    response_model=APIResponse[List[TopicResponse]],
    summary="List topics for a chapter",
)
def list_topics(
    chapter_id: UUID,
    difficulty_level: Optional[str] = Query(default=None, pattern="^(beginner|standard|advanced)$"),
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[TopicResponse]]:
    data = EducationService(client).list_topics(
        chapter_id,
        difficulty_level=difficulty_level,
        search_query=q,
        viewer_role=optional_user.role if optional_user else None,
        page=page,
        page_size=page_size,
    )
    return APIResponse(data=data)
