"""Repositories for learning materials, categories, and bookmarks."""

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.repositories.base import BaseRepository


class ResourceCategoryRepository(BaseRepository):
    table_name = "resource_categories"

    def list_all(
        self,
        experience_group: Optional[str] = None,
        *,
        page: int = 1,
        page_size: int = 100,
    ) -> List[Dict[str, Any]]:
        filters = {"experience_group": experience_group} if experience_group else None
        rows, _ = self.list_rows(
            filters=filters,
            order_by="sort_order",
            page=page,
            page_size=page_size,
        )
        return rows


class LearningMaterialRepository(BaseRepository):
    table_name = "learning_materials"

    def search_materials(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        education_level_ids: Optional[List[str]] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        course_id: Optional[UUID] = None,
        subject_id: Optional[UUID] = None,
        chapter_id: Optional[UUID] = None,
        topic_id: Optional[UUID] = None,
        category_id: Optional[UUID] = None,
        language: Optional[str] = None,
        resource_type: Optional[str] = None,
        publication_status: Optional[str] = "published",
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[Dict[str, Any]], Optional[int]]:
        if education_level_ids is not None and not education_level_id and not education_level_ids:
            return [], 0

        query = self.client.table(self.table_name).select("*", count="exact")
        if education_level_id:
            query = query.eq("education_level_id", str(education_level_id))
        elif education_level_ids:
            query = query.in_("education_level_id", education_level_ids)

        for key, value in (
            ("board_id", board_id),
            ("stream_id", stream_id),
            ("course_id", course_id),
            ("subject_id", subject_id),
            ("chapter_id", chapter_id),
            ("topic_id", topic_id),
            ("category_id", category_id),
            ("language", language),
            ("resource_type", resource_type),
            ("publication_status", publication_status),
        ):
            if value is not None:
                query = query.eq(key, str(value) if isinstance(value, UUID) else value)

        if search_query:
            query = query.ilike("title", f"%{search_query}%")

        offset = (page - 1) * page_size
        query = query.order("created_at", desc=True).range(offset, offset + page_size - 1)
        resp = self._execute(query, f"listing {self.table_name}")
        return list(resp.data or []), getattr(resp, "count", None)


class ResourceBookmarkRepository(BaseRepository):
    table_name = "resource_bookmarks"

    def list_for_user(
        self,
        user_id: UUID | str,
        *,
        page: int = 1,
        page_size: int = 100,
    ) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"user_id": str(user_id)},
            order_by="created_at",
            desc=True,
            page=page,
            page_size=page_size,
        )
        return rows

    def remove_bookmark(self, user_id: UUID | str, material_id: UUID | str) -> bool:
        query = (
            self.client.table(self.table_name)
            .delete()
            .eq("user_id", str(user_id))
            .eq("material_id", str(material_id))
        )
        resp = self._execute(query, "removing bookmark")
        return bool(resp.data)
