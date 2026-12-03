"""Education catalog and curriculum structure service."""

from __future__ import annotations

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.core.exceptions import NotFoundError
from app.models.enums import ExperienceGroup, PublicationStatus, UserRole
from app.repositories.education_repo import (
    AcademicStreamRepository,
    ChapterRepository,
    CourseRepository,
    EducationBoardRepository,
    EducationLevelRepository,
    SubjectRepository,
    TopicRepository,
)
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


class EducationService:
    """Provides levels, boards, streams, courses, subjects, chapters, and topics."""

    def __init__(self, client: Any) -> None:
        self.levels = EducationLevelRepository(client)
        self.boards = EducationBoardRepository(client)
        self.streams = AcademicStreamRepository(client)
        self.courses = CourseRepository(client)
        self.subjects = SubjectRepository(client)
        self.chapters = ChapterRepository(client)
        self.topics = TopicRepository(client)

    def _resolve_level_ids(
        self,
        *,
        experience_group: Optional[ExperienceGroup],
        education_level_id: Optional[UUID],
    ) -> Optional[List[str]]:
        if not experience_group:
            return None
        level_ids = [
            str(row["id"])
            for row in self.levels.list_active(experience_group.value, page=1, page_size=100)
        ]
        if education_level_id and str(education_level_id) not in level_ids:
            return []
        return level_ids

    def get_catalog(self) -> EducationCatalogResponse:
        return EducationCatalogResponse(
            levels=[EducationLevelResponse(**row) for row in self.levels.list_active()],
            boards=[EducationBoardResponse(**row) for row in self.boards.list_active()],
            streams=[AcademicStreamResponse(**row) for row in self.streams.list_active()],
        )

    def list_levels(
        self,
        experience_group: Optional[ExperienceGroup] = None,
        *,
        page: int = 1,
        page_size: int = 100,
    ) -> List[EducationLevelResponse]:
        group_val = experience_group.value if experience_group else None
        rows = self.levels.list_active(group_val, page=page, page_size=page_size)
        return [EducationLevelResponse(**row) for row in rows]

    def list_boards(self, *, page: int = 1, page_size: int = 100) -> List[EducationBoardResponse]:
        return [EducationBoardResponse(**row) for row in self.boards.list_active(page=page, page_size=page_size)]

    def list_streams(self, *, page: int = 1, page_size: int = 100) -> List[AcademicStreamResponse]:
        return [AcademicStreamResponse(**row) for row in self.streams.list_active(page=page, page_size=page_size)]

    def list_courses(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        experience_group: Optional[ExperienceGroup] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        language: Optional[str] = None,
        search_query: Optional[str] = None,
        viewer_role: Optional[UserRole] = None,
        page: int = 1,
        page_size: int = 50,
    ) -> List[CourseResponse]:
        level_ids = self._resolve_level_ids(
            experience_group=experience_group,
            education_level_id=education_level_id,
        )
        if level_ids is not None and not level_ids:
            return []
        pub_status = None if viewer_role == UserRole.ADMIN else PublicationStatus.PUBLISHED.value
        rows = self.courses.list_filtered(
            education_level_id=education_level_id,
            education_level_ids=level_ids,
            board_id=board_id,
            stream_id=stream_id,
            language=language,
            search_query=search_query,
            publication_status=pub_status,
            page=page,
            page_size=page_size,
        )
        return [CourseResponse(**row) for row in rows]

    def list_subjects(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        experience_group: Optional[ExperienceGroup] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        course_id: Optional[UUID] = None,
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> List[SubjectResponse]:
        level_ids = self._resolve_level_ids(
            experience_group=experience_group,
            education_level_id=education_level_id,
        )
        if level_ids is not None and not level_ids:
            return []
        rows = self.subjects.list_filtered(
            education_level_id=education_level_id,
            education_level_ids=level_ids,
            board_id=board_id,
            stream_id=stream_id,
            course_id=course_id,
            search_query=search_query,
            page=page,
            page_size=page_size,
        )
        return [SubjectResponse(**row) for row in rows]

    def list_chapters(
        self,
        subject_id: UUID,
        *,
        search_query: Optional[str] = None,
        viewer_role: Optional[UserRole] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> List[ChapterResponse]:
        subject = self.subjects.get_or_404(subject_id, label="Subject")
        if viewer_role != UserRole.ADMIN and not subject.get("is_active", True):
            raise NotFoundError("Subject not found.")
        rows = self.chapters.list_by_subject(
            subject_id,
            search_query=search_query,
            page=page,
            page_size=page_size,
        )
        return [ChapterResponse(**row) for row in rows]

    def list_topics(
        self,
        chapter_id: UUID,
        *,
        difficulty_level: Optional[str] = None,
        search_query: Optional[str] = None,
        viewer_role: Optional[UserRole] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> List[TopicResponse]:
        chapter = self.chapters.get_or_404(chapter_id, label="Chapter")
        if viewer_role != UserRole.ADMIN and not chapter.get("is_active", True):
            raise NotFoundError("Chapter not found.")
        rows = self.topics.list_by_chapter(
            chapter_id,
            difficulty_level=difficulty_level,
            search_query=search_query,
            page=page,
            page_size=page_size,
        )
        return [TopicResponse(**row) for row in rows]
