"""Repositories for education levels, boards, streams, courses, subjects, chapters, and topics."""

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.repositories.base import BaseRepository


class EducationLevelRepository(BaseRepository):
    table_name = "education_levels"

    def list_active(self, experience_group: Optional[str] = None) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"is_active": True}
        if experience_group:
            filters["experience_group"] = experience_group
        rows, _ = self.list_rows(filters=filters, order_by="sort_order", page_size=100)
        return rows


class EducationBoardRepository(BaseRepository):
    table_name = "education_boards"

    def list_active(self) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(filters={"is_active": True}, order_by="name", page_size=100)
        return rows


class AcademicStreamRepository(BaseRepository):
    table_name = "academic_streams"

    def list_active(self) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(filters={"is_active": True}, order_by="name", page_size=100)
        return rows


class CourseRepository(BaseRepository):
    table_name = "courses"


class SubjectRepository(BaseRepository):
    table_name = "subjects"

    def list_filtered(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
    ) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"is_active": True}
        if education_level_id:
            filters["education_level_id"] = education_level_id
        if board_id:
            filters["board_id"] = board_id
        if stream_id:
            filters["stream_id"] = stream_id
        rows, _ = self.list_rows(filters=filters, order_by="sort_order", page_size=100)
        return rows


class ChapterRepository(BaseRepository):
    table_name = "chapters"

    def list_by_subject(self, subject_id: UUID) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"subject_id": subject_id, "is_active": True},
            order_by="chapter_number",
            page_size=100,
        )
        return rows


class TopicRepository(BaseRepository):
    table_name = "topics"

    def list_by_chapter(self, chapter_id: UUID) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"chapter_id": chapter_id, "is_active": True},
            order_by="topic_number",
            page_size=100,
        )
        return rows
