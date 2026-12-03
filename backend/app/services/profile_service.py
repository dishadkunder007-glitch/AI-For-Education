"""Profile service and student educational experience routing."""

from __future__ import annotations

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.core.exceptions import NotFoundError, ValidationError
from app.models.enums import ExperienceGroup
from app.repositories.education_repo import (
    AcademicStreamRepository,
    EducationBoardRepository,
    EducationLevelRepository,
)
from app.repositories.profile_repo import ProfileRepository
from app.repositories.progress_repo import UserActivityRepository
from app.schemas.profile import (
    DashboardExperienceResponse,
    ProfileResponse,
    ProfileUpdateRequest,
    StudentAcademicUpdateRequest,
)


EXPERIENCE_FEATURES: Dict[ExperienceGroup, List[str]] = {
    ExperienceGroup.NURSERY_TO_5: [
        "phonics",
        "numbers",
        "basic_math",
        "stories",
        "rhymes",
        "basic_science",
        "language_learning",
        "interactive_quizzes",
        "voice_tutor",
    ],
    ExperienceGroup.CLASSES_6_TO_10: [
        "subject_learning",
        "chapter_notes",
        "quizzes",
        "assignments",
        "weak_topic_detection",
        "revision",
        "mock_examinations",
        "progress_tracking",
    ],
    ExperienceGroup.PUC: [
        "stream_subjects",
        "subject_resources",
        "chapter_materials",
        "mock_examinations",
        "revision",
        "ai_explanations",
        "progress_tracking",
    ],
}


class ProfileService:
    """Handles profile reads/updates and student education dashboard routing."""

    def __init__(self, client: Any) -> None:
        self.client = client
        self.profiles = ProfileRepository(client)
        self.levels = EducationLevelRepository(client)
        self.boards = EducationBoardRepository(client)
        self.streams = AcademicStreamRepository(client)
        self.activities = UserActivityRepository(client)

    def get_profile(self, user_id: UUID | str) -> ProfileResponse:
        row = self.profiles.get_by_id(user_id)
        if not row:
            raise NotFoundError("User profile not found.")
        exp_group: Optional[ExperienceGroup] = None
        if row.get("education_level_id"):
            level = self.levels.get_by_id(row["education_level_id"])
            if level and level.get("experience_group"):
                exp_group = ExperienceGroup(level["experience_group"])
        return ProfileResponse(**row, experience_group=exp_group)

    def update_profile(self, user_id: UUID | str, payload: ProfileUpdateRequest) -> ProfileResponse:
        updates = payload.model_dump(exclude_none=True)
        if "date_of_birth" in updates and updates["date_of_birth"] is not None:
            updates["date_of_birth"] = updates["date_of_birth"].isoformat()
        if not updates:
            return self.get_profile(user_id)
        # Never allow client updates to role, account_status, or email
        updates.pop("role", None)
        updates.pop("account_status", None)
        updates.pop("email", None)
        self.profiles.update_by_id(user_id, updates)
        return self.get_profile(user_id)

    def update_student_education(
        self,
        user_id: UUID | str,
        payload: StudentAcademicUpdateRequest,
    ) -> DashboardExperienceResponse:
        level = self.levels.get_by_id(payload.education_level_id)
        if not level or not level.get("is_active", True):
            raise ValidationError("Selected education level does not exist or is inactive.")

        exp_group = ExperienceGroup(level["experience_group"])

        board = None
        if payload.board_id:
            board = self.boards.get_by_id(payload.board_id)
            if not board or not board.get("is_active", True):
                raise ValidationError("Selected education board does not exist or is inactive.")

        stream = None
        if payload.stream_id:
            stream = self.streams.get_by_id(payload.stream_id)
            if not stream or not stream.get("is_active", True):
                raise ValidationError("Selected academic stream does not exist or is inactive.")
        elif exp_group == ExperienceGroup.PUC:
            raise ValidationError("PUC students must select an academic stream (Science, Commerce, or Arts).")

        updates: Dict[str, Any] = {
            "education_level_id": str(payload.education_level_id),
            "board_id": str(payload.board_id) if payload.board_id else None,
            "stream_id": str(payload.stream_id) if payload.stream_id else None,
        }
        if payload.selected_subjects is not None:
            updates["selected_subjects"] = payload.selected_subjects
        if payload.preferred_language is not None:
            updates["preferred_language"] = payload.preferred_language

        updated_profile = self.profiles.update_by_id(user_id, updates)
        self.activities.insert_one(
            {
                "user_id": str(user_id),
                "activity_type": "education_selection_updated",
                "entity_type": "education_level",
                "entity_id": str(payload.education_level_id),
                "metadata": {"experience_group": exp_group.value},
            }
        )

        return DashboardExperienceResponse(
            student_id=UUID(str(user_id)),
            experience_group=exp_group,
            education_level=level,
            board=board,
            stream=stream,
            selected_subjects=updated_profile.get("selected_subjects") or [],
            preferred_language=updated_profile.get("preferred_language", "en"),
            supported_features=EXPERIENCE_FEATURES[exp_group],
            needs_education_setup=False,
        )

    def get_dashboard_experience(self, user_id: UUID | str) -> DashboardExperienceResponse:
        profile = self.profiles.get_or_404(user_id, label="Student profile")
        level_id = profile.get("education_level_id")
        if not level_id:
            return DashboardExperienceResponse(
                student_id=UUID(str(user_id)),
                selected_subjects=profile.get("selected_subjects") or [],
                preferred_language=profile.get("preferred_language", "en"),
                needs_education_setup=True,
            )

        level = self.levels.get_by_id(level_id)
        exp_group = ExperienceGroup(level["experience_group"]) if level else None
        board = self.boards.get_by_id(profile["board_id"]) if profile.get("board_id") else None
        stream = self.streams.get_by_id(profile["stream_id"]) if profile.get("stream_id") else None

        return DashboardExperienceResponse(
            student_id=UUID(str(user_id)),
            experience_group=exp_group,
            education_level=level,
            board=board,
            stream=stream,
            selected_subjects=profile.get("selected_subjects") or [],
            preferred_language=profile.get("preferred_language", "en"),
            supported_features=EXPERIENCE_FEATURES.get(exp_group, []) if exp_group else [],
            needs_education_setup=level is None,
        )
