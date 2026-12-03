"""Education catalog and curriculum structure service."""

from __future__ import annotations

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.models.enums import ExperienceGroup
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

    def get_catalog(self) -> EducationCatalogResponse:
        return EducationCatalogResponse(
            levels=[EducationLevelResponse(**row) for row in self.levels.list_active()],
            boards=[EducationBoardResponse(**row) for row in self.boards.list_active()],
            streams=[AcademicStreamResponse(**row) for row in self.streams.list_active()],
        )

    def list_levels(self, experience_group: Optional[ExperienceGroup] = None) -> List[EducationLevelResponse]:
        group_val = experience_group.value if experience_group else None
        return [EducationLevelResponse(**row) for row in self.levels.list_active(group_val)]

    def list_boards(self) -> List[EducationBoardResponse]:
        return [EducationBoardResponse(**row) for row in self.boards.list_active()]

    def list_streams(self) -> List[AcademicStreamResponse]:
        return [AcademicStreamResponse(**row) for row in self.streams.list_active()]

    def list_courses(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
    ) -> List[CourseResponse]:
        filters: Dict[str, Any] = {"publication_status": "published"}
        if education_level_id:
            filters["education_level_id"] = education_level_id
        if board_id:
            filters["board_id"] = board_id
        if stream_id:
            filters["stream_id"] = stream_id
        rows, _ = self.courses.list_rows(filters=filters, order_by="title", page_size=100)
        return [CourseResponse(**row) for row in rows]

    def list_subjects(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
    ) -> List[SubjectResponse]:
        rows = self.subjects.list_filtered(
            education_level_id=education_level_id,
            board_id=board_id,
            stream_id=stream_id,
        )
        return [SubjectResponse(**row) for row in rows]

    def list_chapters(self, subject_id: UUID) -> List[ChapterResponse]:
        self.subjects.get_or_404(subject_id, label="Subject")
        return [ChapterResponse(**row) for row in self.chapters.list_by_subject(subject_id)]

    def list_topics(self, chapter_id: UUID) -> List[TopicResponse]:
        self.chapters.get_or_404(chapter_id, label="Chapter")
        return [TopicResponse(**row) for row in self.topics.list_by_chapter(chapter_id)]
