"""Consolidated Student Dashboard service aggregating profile, catalog, progress, resources, and assessments."""

from __future__ import annotations

from typing import Any, Dict, List, Optional
from uuid import UUID

from app.models.enums import ExperienceGroup, UserRole
from app.repositories.assessment_repo import AssessmentResultRepository
from app.repositories.education_repo import (
    AcademicStreamRepository,
    EducationBoardRepository,
    EducationLevelRepository,
    SubjectRepository,
)
from app.schemas.assessment import AssessmentResultResponse
from app.schemas.dashboard import StudentDashboardResponse
from app.schemas.education import (
    AcademicStreamResponse,
    EducationBoardResponse,
    EducationLevelResponse,
    SubjectResponse,
)
from app.services.assessment_service import AssessmentService
from app.services.profile_service import EXPERIENCE_FEATURES, ProfileService
from app.services.progress_service import ProgressService
from app.services.resource_service import ResourceService


class StudentDashboardService:
    """Assembles the unified student dashboard strictly for the authenticated student."""

    def __init__(self, user_client: Any, admin_client: Optional[Any] = None) -> None:
        self.user_client = user_client
        self.profiles = ProfileService(user_client)
        self.levels = EducationLevelRepository(user_client)
        self.boards = EducationBoardRepository(user_client)
        self.streams = AcademicStreamRepository(user_client)
        self.subjects = SubjectRepository(user_client)
        self.progress = ProgressService(user_client)
        self.resources = ResourceService(user_client)
        self.assessments = AssessmentService(user_client, admin_client or user_client)
        self.results = AssessmentResultRepository(user_client)

    def get_dashboard(self, student_id: UUID | str) -> StudentDashboardResponse:
        profile = self.profiles.get_profile(student_id)

        level_row: Optional[Dict[str, Any]] = None
        board_row: Optional[Dict[str, Any]] = None
        stream_row: Optional[Dict[str, Any]] = None
        exp_group: Optional[ExperienceGroup] = profile.experience_group

        if profile.education_level_id:
            level_row = self.levels.get_by_id(profile.education_level_id)
            if level_row and level_row.get("experience_group"):
                exp_group = ExperienceGroup(level_row["experience_group"])
        if profile.board_id:
            board_row = self.boards.get_by_id(profile.board_id)
        if profile.stream_id:
            stream_row = self.streams.get_by_id(profile.stream_id)

        needs_setup = level_row is None
        supported_features = EXPERIENCE_FEATURES.get(exp_group, []) if exp_group else []

        subject_rows: List[Dict[str, Any]] = []
        if profile.education_level_id:
            subject_rows = self.subjects.list_filtered(
                education_level_id=profile.education_level_id,
                board_id=profile.board_id,
                stream_id=profile.stream_id,
                page=1,
                page_size=100,
            )
        subjects_by_id = {str(s["id"]): s for s in subject_rows}
        available_subjects = [SubjectResponse(**s) for s in subject_rows]

        progress_summary = self.progress.get_dashboard_progress(
            student_id,
            subjects_by_id=subjects_by_id,
        )

        resources, _ = self.resources.list_materials(
            viewer_role=UserRole.STUDENT,
            education_level_id=profile.education_level_id,
            stream_id=profile.stream_id,
            page=1,
            page_size=10,
        )
        assessments, _ = self.assessments.list_assessments(
            viewer_role=UserRole.STUDENT,
            education_level_id=profile.education_level_id,
            stream_id=profile.stream_id,
            page=1,
            page_size=10,
        )
        recent_results = [
            AssessmentResultResponse(**r)
            for r in self.results.list_student_results(student_id)[:10]
        ]
        bookmarks = self.resources.list_bookmarks(student_id, page=1, page_size=20)

        return StudentDashboardResponse(
            profile=profile,
            experience_group=exp_group,
            education_level=EducationLevelResponse(**level_row) if level_row else None,
            board=EducationBoardResponse(**board_row) if board_row else None,
            stream=AcademicStreamResponse(**stream_row) if stream_row else None,
            needs_education_setup=needs_setup,
            supported_features=supported_features,
            available_subjects=available_subjects,
            progress_summary=progress_summary,
            recent_activity=progress_summary.recent_activity,
            recommended_resources=resources,
            available_assessments=assessments,
            recent_assessment_results=recent_results,
            bookmarks=bookmarks,
            ai_recommendations=progress_summary.recommendations,
        )
