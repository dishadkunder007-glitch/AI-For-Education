"""Administrative operations: users, curriculum CRUD, content approval, moderation, analytics."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from uuid import UUID

from app.core.exceptions import NotFoundError, ValidationError
from app.models.enums import AccountStatus, PublicationStatus, UserRole
from app.repositories.assessment_repo import AssessmentRepository, AssessmentResultRepository
from app.repositories.education_repo import (
    AcademicStreamRepository,
    ChapterRepository,
    CourseRepository,
    EducationBoardRepository,
    EducationLevelRepository,
    SubjectRepository,
    TopicRepository,
)
from app.repositories.parent_repo import ParentChildRepository
from app.repositories.profile_repo import ProfileRepository
from app.repositories.progress_repo import ModerationSettingsRepository
from app.repositories.resource_repo import LearningMaterialRepository
from app.schemas.admin import (
    AdminResourceApprovalRequest,
    AdminUserSummaryResponse,
    ModerationSettingResponse,
    ModerationSettingUpdateRequest,
    PlatformAnalyticsResponse,
)
from app.schemas.education import (
    AcademicStreamCreateRequest,
    AcademicStreamResponse,
    ChapterCreateRequest,
    ChapterResponse,
    CourseCreateRequest,
    CourseResponse,
    EducationBoardCreateRequest,
    EducationBoardResponse,
    EducationLevelCreateRequest,
    EducationLevelResponse,
    SubjectCreateRequest,
    SubjectResponse,
    TopicCreateRequest,
    TopicResponse,
)
from app.schemas.resource import LearningMaterialResponse


class AdminService:
    """Server-side administrative service restricted strictly to verified Admin users."""

    def __init__(self, admin_client: Any) -> None:
        self.client = admin_client
        self.profiles = ProfileRepository(admin_client)
        self.levels = EducationLevelRepository(admin_client)
        self.boards = EducationBoardRepository(admin_client)
        self.streams = AcademicStreamRepository(admin_client)
        self.courses = CourseRepository(admin_client)
        self.subjects = SubjectRepository(admin_client)
        self.chapters = ChapterRepository(admin_client)
        self.topics = TopicRepository(admin_client)
        self.materials = LearningMaterialRepository(admin_client)
        self.assessments = AssessmentRepository(admin_client)
        self.results = AssessmentResultRepository(admin_client)
        self.relationships = ParentChildRepository(admin_client)
        self.moderation = ModerationSettingsRepository(admin_client)

    def list_users(
        self,
        *,
        role: Optional[UserRole] = None,
        account_status: Optional[AccountStatus] = None,
        search: Optional[str] = None,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[AdminUserSummaryResponse], Optional[int]]:
        rows, total = self.profiles.list_users(
            role=role.value if role else None,
            account_status=account_status.value if account_status else None,
            search=search,
            page=page,
            page_size=page_size,
        )
        return [AdminUserSummaryResponse(**row) for row in rows], total

    def update_user_role(
        self,
        acting_admin_id: UUID | str,
        target_user_id: UUID,
        new_role: UserRole,
    ) -> AdminUserSummaryResponse:
        if str(acting_admin_id) == str(target_user_id) and new_role != UserRole.ADMIN:
            raise ValidationError("Administrators cannot demote their own active admin role.")
        self.profiles.get_or_404(target_user_id, label="User")
        updated = self.profiles.update_by_id(target_user_id, {"role": new_role.value})
        return AdminUserSummaryResponse(**updated)

    def update_user_status(
        self,
        acting_admin_id: UUID | str,
        target_user_id: UUID,
        new_status: AccountStatus,
    ) -> AdminUserSummaryResponse:
        if str(acting_admin_id) == str(target_user_id) and new_status == AccountStatus.SUSPENDED:
            raise ValidationError("Administrators cannot suspend their own account.")
        self.profiles.get_or_404(target_user_id, label="User")
        updated = self.profiles.update_by_id(target_user_id, {"account_status": new_status.value})
        return AdminUserSummaryResponse(**updated)

    def create_level(self, payload: EducationLevelCreateRequest) -> EducationLevelResponse:
        data = payload.model_dump()
        data["experience_group"] = payload.experience_group.value
        return EducationLevelResponse(**self.levels.insert_one(data))

    def create_board(self, payload: EducationBoardCreateRequest) -> EducationBoardResponse:
        return EducationBoardResponse(**self.boards.insert_one(payload.model_dump()))

    def create_stream(self, payload: AcademicStreamCreateRequest) -> AcademicStreamResponse:
        return AcademicStreamResponse(**self.streams.insert_one(payload.model_dump()))

    def create_course(self, admin_id: UUID | str, payload: CourseCreateRequest) -> CourseResponse:
        data = payload.model_dump(exclude_none=True)
        for field in ("education_level_id", "board_id", "stream_id"):
            if field in data:
                data[field] = str(data[field])
        data["publication_status"] = payload.publication_status.value
        data["created_by"] = str(admin_id)
        return CourseResponse(**self.courses.insert_one(data))

    def create_subject(self, payload: SubjectCreateRequest) -> SubjectResponse:
        data = payload.model_dump(exclude_none=True)
        for field in ("education_level_id", "board_id", "stream_id", "course_id"):
            if field in data:
                data[field] = str(data[field])
        return SubjectResponse(**self.subjects.insert_one(data))

    def create_chapter(self, payload: ChapterCreateRequest) -> ChapterResponse:
        self.subjects.get_or_404(payload.subject_id, label="Subject")
        data = payload.model_dump()
        data["subject_id"] = str(payload.subject_id)
        return ChapterResponse(**self.chapters.insert_one(data))

    def create_topic(self, payload: TopicCreateRequest) -> TopicResponse:
        self.chapters.get_or_404(payload.chapter_id, label="Chapter")
        data = payload.model_dump()
        data["chapter_id"] = str(payload.chapter_id)
        return TopicResponse(**self.topics.insert_one(data))

    def approve_material(
        self,
        admin_id: UUID | str,
        material_id: UUID,
        payload: AdminResourceApprovalRequest,
    ) -> LearningMaterialResponse:
        updates: Dict[str, Any] = {"publication_status": payload.publication_status.value}
        if payload.publication_status == PublicationStatus.PUBLISHED:
            updates["approved_by"] = str(admin_id)
            updates["approved_at"] = datetime.now(timezone.utc).isoformat()
        saved = self.materials.update_by_id(material_id, updates)
        return LearningMaterialResponse(**saved)

    def list_moderation_settings(self) -> List[ModerationSettingResponse]:
        return [ModerationSettingResponse(**row) for row in self.moderation.list_all()]

    def update_moderation_setting(
        self,
        admin_id: UUID | str,
        setting_key: str,
        payload: ModerationSettingUpdateRequest,
    ) -> ModerationSettingResponse:
        query = self.client.table("platform_moderation_settings").upsert(
            {
                "setting_key": setting_key,
                "setting_value": payload.setting_value,
                "description": payload.description,
                "updated_by": str(admin_id),
            },
            on_conflict="setting_key",
        )
        resp = self.moderation._execute(query, "updating moderation setting")
        rows = resp.data or []
        if not rows:
            raise NotFoundError("Moderation setting could not be updated.")
        return ModerationSettingResponse(**rows[0])

    def get_platform_analytics(self) -> PlatformAnalyticsResponse:
        users, total_users = self.profiles.list_rows(page=1, page_size=1000, count_exact=True)
        role_counts = {"student": 0, "parent": 0, "admin": 0}
        for u in users:
            r = u.get("role")
            if r in role_counts:
                role_counts[r] += 1

        _, pub_res = self.materials.list_rows(
            filters={"publication_status": PublicationStatus.PUBLISHED.value},
            page=1,
            page_size=1,
            count_exact=True,
        )
        _, pend_res = self.materials.list_rows(
            filters={"publication_status": PublicationStatus.PENDING_REVIEW.value},
            page=1,
            page_size=1,
            count_exact=True,
        )
        _, pub_ass = self.assessments.list_rows(
            filters={"publication_status": PublicationStatus.PUBLISHED.value},
            page=1,
            page_size=1,
            count_exact=True,
        )
        _, attempts = self.results.list_rows(page=1, page_size=1, count_exact=True)
        _, verified_links = self.relationships.list_rows(
            filters={"verification_status": "verified"},
            page=1,
            page_size=1,
            count_exact=True,
        )

        return PlatformAnalyticsResponse(
            total_users=total_users if total_users is not None else len(users),
            users_by_role=role_counts,
            total_published_resources=pub_res or 0,
            total_pending_resources=pend_res or 0,
            total_published_assessments=pub_ass or 0,
            total_assessment_attempts=attempts or 0,
            verified_parent_links=verified_links or 0,
        )
