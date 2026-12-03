"""Learning resource discovery, filtering, bookmarking, and management service."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.core.exceptions import ConflictError, NotFoundError, ValidationError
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
from app.services.storage_service import sanitize_storage_path


_MATERIAL_UUID_FIELDS = (
    "education_level_id",
    "board_id",
    "stream_id",
    "course_id",
    "subject_id",
    "chapter_id",
    "topic_id",
    "category_id",
)


def serialize_learning_material(
    row: Dict[str, Any],
    *,
    include_storage_details: bool = False,
) -> LearningMaterialResponse:
    """Serialize material metadata, redacting private storage paths for non-admins."""
    payload = dict(row)
    has_file = bool(payload.get("storage_path"))
    payload["has_downloadable_file"] = has_file
    if not include_storage_details:
        payload["storage_bucket"] = None
        payload["storage_path"] = None
    return LearningMaterialResponse(**payload)


class ResourceService:
    """Manages learning resources, categories, and user bookmarks."""

    def __init__(self, client: Any) -> None:
        self.client = client
        self.categories = ResourceCategoryRepository(client)
        self.materials = LearningMaterialRepository(client)
        self.bookmarks = ResourceBookmarkRepository(client)
        self.levels = EducationLevelRepository(client)
        self.boards = EducationBoardRepository(client)
        self.streams = AcademicStreamRepository(client)
        self.courses = CourseRepository(client)
        self.subjects = SubjectRepository(client)
        self.chapters = ChapterRepository(client)
        self.topics = TopicRepository(client)

    def _validate_material_references(self, data: Dict[str, Any]) -> None:
        checks = (
            ("education_level_id", self.levels, "Education level"),
            ("board_id", self.boards, "Education board"),
            ("stream_id", self.streams, "Academic stream"),
            ("course_id", self.courses, "Course"),
            ("subject_id", self.subjects, "Subject"),
            ("chapter_id", self.chapters, "Chapter"),
            ("topic_id", self.topics, "Topic"),
            ("category_id", self.categories, "Resource category"),
        )
        for field, repo, label in checks:
            ref_id = data.get(field)
            if ref_id is not None and not repo.get_by_id(ref_id):
                raise ValidationError(f"Referenced {label.lower()} does not exist.")

    def list_categories(
        self,
        experience_group: Optional[str] = None,
        *,
        page: int = 1,
        page_size: int = 100,
    ) -> List[ResourceCategoryResponse]:
        rows = self.categories.list_all(experience_group, page=page, page_size=page_size)
        return [ResourceCategoryResponse(**row) for row in rows]

    def list_materials(
        self,
        *,
        viewer_role: Optional[UserRole] = None,
        education_level_id: Optional[UUID] = None,
        experience_group: Optional[ExperienceGroup] = None,
        board_id: Optional[UUID] = None,
        stream_id: Optional[UUID] = None,
        course_id: Optional[UUID] = None,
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
        is_admin = viewer_role == UserRole.ADMIN
        # Non-admins can only view published materials
        effective_status: Optional[str] = PublicationStatus.PUBLISHED.value
        if is_admin:
            effective_status = publication_status.value if publication_status else None

        level_ids: Optional[List[str]] = None
        if experience_group is not None:
            level_ids = [
                str(lvl["id"])
                for lvl in self.levels.list_active(experience_group.value, page=1, page_size=100)
            ]
            if education_level_id and str(education_level_id) not in level_ids:
                return [], 0

        rows, total = self.materials.search_materials(
            education_level_id=education_level_id,
            education_level_ids=level_ids,
            board_id=board_id,
            stream_id=stream_id,
            course_id=course_id,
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
        return [
            serialize_learning_material(row, include_storage_details=is_admin)
            for row in rows
        ], total

    def _get_raw_material(
        self,
        material_id: UUID,
        *,
        viewer_role: Optional[UserRole] = None,
    ) -> Dict[str, Any]:
        row = self.materials.get_or_404(material_id, label="Learning material")
        if viewer_role != UserRole.ADMIN and row.get("publication_status") != PublicationStatus.PUBLISHED.value:
            raise NotFoundError("Learning material not found.")
        return row

    def get_material(
        self,
        material_id: UUID,
        *,
        viewer_role: Optional[UserRole] = None,
    ) -> LearningMaterialResponse:
        row = self._get_raw_material(material_id, viewer_role=viewer_role)
        return serialize_learning_material(
            row,
            include_storage_details=(viewer_role == UserRole.ADMIN),
        )

    def get_material_storage_target(
        self,
        material_id: UUID,
        *,
        viewer_role: Optional[UserRole] = None,
    ) -> Tuple[Optional[str], str]:
        row = self._get_raw_material(material_id, viewer_role=viewer_role)
        storage_path = row.get("storage_path")
        if not storage_path:
            raise NotFoundError("This resource does not have an attached storage file.")
        return row.get("storage_bucket"), storage_path

    def create_material(
        self,
        creator_id: UUID | str,
        payload: LearningMaterialCreateRequest,
    ) -> LearningMaterialResponse:
        sanitized_path = (
            sanitize_storage_path(payload.storage_path)
            if payload.storage_path is not None
            else None
        )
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
            "storage_path": sanitized_path,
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
        self._validate_material_references(data)
        saved = self.materials.insert_one(data)
        return serialize_learning_material(saved, include_storage_details=True)

    def update_material(
        self,
        material_id: UUID,
        payload: LearningMaterialUpdateRequest,
        *,
        reviewer_id: Optional[UUID | str] = None,
    ) -> LearningMaterialResponse:
        self.materials.get_or_404(material_id, label="Learning material")
        updates = payload.model_dump(exclude_none=True)
        for uuid_field in _MATERIAL_UUID_FIELDS:
            if uuid_field in updates:
                updates[uuid_field] = str(updates[uuid_field])
        if "resource_type" in updates:
            rt = updates["resource_type"]
            updates["resource_type"] = rt.value if hasattr(rt, "value") else rt
        if "storage_path" in updates:
            updates["storage_path"] = sanitize_storage_path(updates["storage_path"])
        if "external_url" in updates:
            updates["external_url"] = str(updates["external_url"])
        if "publication_status" in updates:
            pub = updates["publication_status"]
            pub_val = pub.value if isinstance(pub, PublicationStatus) else pub
            updates["publication_status"] = pub_val
            if pub_val == PublicationStatus.PUBLISHED.value and reviewer_id:
                updates["approved_by"] = str(reviewer_id)
                updates["approved_at"] = datetime.now(timezone.utc).isoformat()
            elif pub_val == PublicationStatus.DRAFT.value:
                updates["approved_by"] = None
                updates["approved_at"] = None
        if not updates:
            return self.get_material(material_id, viewer_role=UserRole.ADMIN)
        self._validate_material_references(updates)
        saved = self.materials.update_by_id(material_id, updates)
        return serialize_learning_material(saved, include_storage_details=True)

    def delete_material(self, material_id: UUID) -> bool:
        deleted = self.materials.delete_by_id(material_id)
        if not deleted:
            raise NotFoundError("Learning material not found.")
        return True

    def list_bookmarks(
        self,
        user_id: UUID | str,
        *,
        page: int = 1,
        page_size: int = 100,
    ) -> List[BookmarkResponse]:
        rows = self.bookmarks.list_for_user(user_id, page=page, page_size=page_size)
        return [BookmarkResponse(**row) for row in rows]

    def _find_bookmark(self, user_id: UUID | str, material_id: UUID) -> Optional[BookmarkResponse]:
        existing = [
            b for b in self.bookmarks.list_for_user(user_id) if str(b["material_id"]) == str(material_id)
        ]
        return BookmarkResponse(**existing[0]) if existing else None

    def add_bookmark(self, user_id: UUID | str, material_id: UUID) -> BookmarkResponse:
        # Enforce published-only access (returns 404 for draft/archived/missing)
        self._get_raw_material(material_id, viewer_role=None)
        existing = self._find_bookmark(user_id, material_id)
        if existing:
            return existing
        try:
            saved = self.bookmarks.insert_one(
                {"user_id": str(user_id), "material_id": str(material_id)}
            )
        except ConflictError:
            existing = self._find_bookmark(user_id, material_id)
            if existing:
                return existing
            raise
        return BookmarkResponse(**saved)

    def remove_bookmark(self, user_id: UUID | str, material_id: UUID) -> None:
        removed = self.bookmarks.remove_bookmark(user_id, material_id)
        if not removed:
            raise NotFoundError("Bookmark not found.")
