"""Repositories for education levels, boards, streams, courses, subjects, chapters, and topics."""

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.repositories.base import BaseRepository


class EducationLevelRepository(BaseRepository):
    table_name = "education_levels"

    def list_active(
        self,
        experience_group: Optional[str] = None,
        *,
        page: int = 1,
        page_size: int = 100,
    ) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"is_active": True}
        if experience_group:
            filters["experience_group"] = experience_group
        rows, _ = self.list_rows(
            filters=filters,
            order_by="sort_order",
            page=page,
            page_size=page_size,
        )
        return rows


class EducationBoardRepository(BaseRepository):
    table_name = "education_boards"

    def list_active(self, *, page: int = 1, page_size: int = 100) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"is_active": True},
            order_by="name",
            page=page,
            page_size=page_size,
        )
        return rows


class AcademicStreamRepository(BaseRepository):
    table_name = "academic_streams"

    def list_active(self, *, page: int = 1, page_size: int = 100) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"is_active": True},
            order_by="name",
            page=page,
            page_size=page_size,
        )
        return rows


class CourseRepository(BaseRepository):
    table_name = "courses"

    def list_filtered(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        education_level_ids: Optional[List[str]] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        language: Optional[str] = None,
        search_query: Optional[str] = None,
        publication_status: Optional[str] = "published",
        page: int = 1,
        page_size: int = 50,
    ) -> List[Dict[str, Any]]:
        query = self.client.table(self.table_name).select("*")
        if publication_status:
            query = query.eq("publication_status", publication_status)
        if education_level_id:
            query = query.eq("education_level_id", str(education_level_id))
        elif education_level_ids is not None:
            if not education_level_ids:
                return []
            query = query.in_("education_level_id", education_level_ids)
        if board_id:
            query = query.eq("board_id", str(board_id))
        if stream_id:
            query = query.eq("stream_id", str(stream_id))
        if language:
            query = query.eq("language", language)
        if search_query:
            query = query.ilike("title", f"%{search_query}%")
        offset = (page - 1) * page_size
        query = query.order("title").range(offset, offset + page_size - 1)
        resp = self._execute(query, f"listing {self.table_name}")
        return list(resp.data or [])


class SubjectRepository(BaseRepository):
    table_name = "subjects"

    def list_filtered(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        education_level_ids: Optional[List[str]] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        course_id: Optional[UUID] = None,
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> List[Dict[str, Any]]:
        query = self.client.table(self.table_name).select("*").eq("is_active", True)
        if education_level_id:
            query = query.eq("education_level_id", str(education_level_id))
        elif education_level_ids is not None:
            if not education_level_ids:
                return []
            query = query.in_("education_level_id", education_level_ids)
        if board_id:
            query = query.eq("board_id", str(board_id))
        if stream_id:
            query = query.eq("stream_id", str(stream_id))
        if course_id:
            query = query.eq("course_id", str(course_id))
        if search_query:
            query = query.ilike("name", f"%{search_query}%")
        offset = (page - 1) * page_size
        query = query.order("sort_order").range(offset, offset + page_size - 1)
        resp = self._execute(query, f"listing {self.table_name}")
        return list(resp.data or [])


class ChapterRepository(BaseRepository):
    table_name = "chapters"

    def list_by_subject(
        self,
        subject_id: UUID,
        *,
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"subject_id": subject_id, "is_active": True},
            ilike_filters={"title": search_query} if search_query else None,
            order_by="chapter_number",
            page=page,
            page_size=page_size,
        )
        return rows


class TopicRepository(BaseRepository):
    table_name = "topics"

    def list_by_chapter(
        self,
        chapter_id: UUID,
        *,
        difficulty_level: Optional[str] = None,
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 100,
    ) -> List[Dict[str, Any]]:
        filters: Dict[str, Any] = {"chapter_id": chapter_id, "is_active": True}
        if difficulty_level:
            filters["difficulty_level"] = difficulty_level
        rows, _ = self.list_rows(
            filters=filters,
            ilike_filters={"title": search_query} if search_query else None,
            order_by="topic_number",
            page=page,
            page_size=page_size,
        )
        return rows
