"""Repositories for learning materials, categories, and bookmarks."""

from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.repositories.base import BaseRepository


class ResourceCategoryRepository(BaseRepository):
    table_name = "resource_categories"

    def list_all(self, experience_group: Optional[str] = None) -> List[Dict[str, Any]]:
        filters = {"experience_group": experience_group} if experience_group else None
        rows, _ = self.list_rows(filters=filters, order_by="sort_order", page_size=100)
        return rows


class LearningMaterialRepository(BaseRepository):
    table_name = "learning_materials"

    def search_materials(
        self,
        *,
        education_level_id: Optional[UUID] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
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
        filters: Dict[str, Any] = {}
        for key, value in (
            ("education_level_id", education_level_id),
            ("board_id", board_id),
            ("stream_id", stream_id),
            ("subject_id", subject_id),
            ("chapter_id", chapter_id),
            ("topic_id", topic_id),
            ("category_id", category_id),
            ("language", language),
            ("resource_type", resource_type),
            ("publication_status", publication_status),
        ):
            if value is not None:
                filters[key] = value
        ilike = {"title": search_query} if search_query else None
        return self.list_rows(
            filters=filters,
            ilike_filters=ilike,
            order_by="created_at",
            desc=True,
            page=page,
            page_size=page_size,
            count_exact=True,
        )


class ResourceBookmarkRepository(BaseRepository):
    table_name = "resource_bookmarks"

    def list_for_user(self, user_id: UUID | str) -> List[Dict[str, Any]]:
        rows, _ = self.list_rows(
            filters={"user_id": str(user_id)},
            order_by="created_at",
            desc=True,
            page_size=100,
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
