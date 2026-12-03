"""Learning resource discovery, filtering, bookmarking, and management service."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.models.enums import PublicationStatus, UserRole
from app.repositories.resource_repo import (
    LearningMaterialRepository,
    ResourceBookmarkRepository,
    ResourceCategoryRepository,
)
from app.schemas.resource import (
    BookmarkResponse,
    LearningMaterialCreateRequest,
    LearningMaterialResponse,
    LearningMaterialUpdateRequest,
    ResourceCategoryResponse,
)


class ResourceService:
    """Manages learning resources, categories, and user bookmarks."""

    def __init__(self, client: Any) -> None:
        self.client = client
        self.categories = ResourceCategoryRepository(client)
        self.materials = LearningMaterialRepository(client)
        self.bookmarks = ResourceBookmarkRepository(client)

    def list_categories(self, experience_group: Optional[str] = None) -> List[ResourceCategoryResponse]:
        return [ResourceCategoryResponse(**row) for row in self.categories.list_all(experience_group)]

    def list_materials(
        self,
        *,
        viewer_role: Optional[UserRole] = None,
        education_level_id: Optional[UUID] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        subject_id: Optional[UUID] = None,
        chapter_id: Optional[UUID] = None,
        topic_id: Optional[UUID] = None,
        category_id: Optional[UUID] = None,
        language: Optional[str] = None,
        resource_type: Optional[str] = None,
        publication_status: Optional[PublicationStatus] = None,
        search_query: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[LearningMaterialResponse], Optional[int]]:
        # Non-admins can only view published materials
        effective_status: Optional[str] = PublicationStatus.PUBLISHED.value
        if viewer_role == UserRole.ADMIN:
            effective_status = publication_status.value if publication_status else None

        rows, total = self.materials.search_materials(
            education_level_id=education_level_id,
            board_id=board_id,
            stream_id=stream_id,
            subject_id=subject_id,
            chapter_id=chapter_id,
            topic_id=topic_id,
            category_id=category_id,
            language=language,
            resource_type=resource_type,
            publication_status=effective_status,
            search_query=search_query,
            page=page,
            page_size=page_size,
        )
        return [LearningMaterialResponse(**row) for row in rows], total

    def get_material(
        self,
        material_id: UUID,
        *,
        viewer_role: Optional[UserRole] = None,
    ) -> LearningMaterialResponse:
        row = self.materials.get_or_404(material_id, label="Learning material")
        if viewer_role != UserRole.ADMIN and row.get("publication_status") != PublicationStatus.PUBLISHED.value:
            raise NotFoundError("Learning material not found.")
        return LearningMaterialResponse(**row)

    def create_material(
        self,
        creator_id: UUID | str,
        payload: LearningMaterialCreateRequest,
    ) -> LearningMaterialResponse:
        data: Dict[str, Any] = {
            "title": payload.title,
            "description": payload.description,
            "education_level_id": str(payload.education_level_id),
            "board_id": str(payload.board_id) if payload.board_id else None,
            "stream_id": str(payload.stream_id) if payload.stream_id else None,
            "course_id": str(payload.course_id) if payload.course_id else None,
            "subject_id": str(payload.subject_id) if payload.subject_id else None,
            "chapter_id": str(payload.chapter_id) if payload.chapter_id else None,
            "topic_id": str(payload.topic_id) if payload.topic_id else None,
            "category_id": str(payload.category_id) if payload.category_id else None,
            "language": payload.language,
            "resource_type": payload.resource_type.value,
            "storage_bucket": payload.storage_bucket,
            "storage_path": payload.storage_path,
            "external_url": str(payload.external_url) if payload.external_url else None,
            "source_name": payload.source_name,
            "license_info": payload.license_info,
            "content_body": payload.content_body,
            "duration_seconds": payload.duration_seconds,
            "publication_status": payload.publication_status.value,
            "created_by": str(creator_id),
        }
        if payload.publication_status == PublicationStatus.PUBLISHED:
            data["approved_by"] = str(creator_id)
            data["approved_at"] = datetime.now(timezone.utc).isoformat()
        data = {k: v for k, v in data.items() if v is not None}
        saved = self.materials.insert_one(data)
        return LearningMaterialResponse(**saved)

    def update_material(
        self,
        material_id: UUID,
        payload: LearningMaterialUpdateRequest,
        *,
        reviewer_id: Optional[UUID | str] = None,
    ) -> LearningMaterialResponse:
        updates = payload.model_dump(exclude_none=True)
        if "external_url" in updates:
            updates["external_url"] = str(updates["external_url"])
        if "publication_status" in updates:
            pub = updates["publication_status"]
            updates["publication_status"] = pub.value if isinstance(pub, PublicationStatus) else pub
            if updates["publication_status"] == PublicationStatus.PUBLISHED.value and reviewer_id:
                updates["approved_by"] = str(reviewer_id)
                updates["approved_at"] = datetime.now(timezone.utc).isoformat()
        if not updates:
            return self.get_material(material_id, viewer_role=UserRole.ADMIN)
        saved = self.materials.update_by_id(material_id, updates)
        return LearningMaterialResponse(**saved)

    def delete_material(self, material_id: UUID) -> bool:
        deleted = self.materials.delete_by_id(material_id)
        if not deleted:
            raise NotFoundError("Learning material not found.")
        return True

    def list_bookmarks(self, user_id: UUID | str) -> List[BookmarkResponse]:
        return [BookmarkResponse(**row) for row in self.bookmarks.list_for_user(user_id)]

    def add_bookmark(self, user_id: UUID | str, material_id: UUID) -> BookmarkResponse:
        material = self.materials.get_or_404(material_id, label="Learning material")
        if material.get("publication_status") != PublicationStatus.PUBLISHED.value:
            raise ValidationError("Only published learning materials can be bookmarked.")
        try:
            saved = self.bookmarks.insert_one(
                {"user_id": str(user_id), "material_id": str(material_id)}
            )
        except ConflictError:
            existing = [
                b for b in self.bookmarks.list_for_user(user_id) if str(b["material_id"]) == str(material_id)
            ]
            if existing:
                return BookmarkResponse(**existing[0])
            raise
        return BookmarkResponse(**saved)

    def remove_bookmark(self, user_id: UUID | str, material_id: UUID) -> None:
        removed = self.bookmarks.remove_bookmark(user_id, material_id)
        if not removed:
            raise NotFoundError("Bookmark not found.")
