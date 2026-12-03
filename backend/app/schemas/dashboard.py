"""Consolidated Student Dashboard response schema."""

from typing import List, Optional

from pydantic import BaseModel, Field

from app.models.enums import ExperienceGroup
from app.schemas.assessment import AssessmentResponse, AssessmentResultResponse
from app.schemas.education import (
    AcademicStreamResponse,
    EducationBoardResponse,
    EducationLevelResponse,
    SubjectResponse,
)
from app.schemas.profile import ProfileResponse
from app.schemas.progress import (
    AIRecommendationResponse,
    ActivityLogResponse,
    StudentProgressDashboardResponse,
)
from app.schemas.resource import BookmarkResponse, LearningMaterialResponse


class StudentDashboardResponse(BaseModel):
    profile: ProfileResponse
    experience_group: Optional[ExperienceGroup] = None
    education_level: Optional[EducationLevelResponse] = None
    board: Optional[EducationBoardResponse] = None
    stream: Optional[AcademicStreamResponse] = None
    needs_education_setup: bool = False
    supported_features: List[str] = Field(default_factory=list)
    available_subjects: List[SubjectResponse] = Field(default_factory=list)
    progress_summary: StudentProgressDashboardResponse
    recent_activity: List[ActivityLogResponse] = Field(default_factory=list)
    recommended_resources: List[LearningMaterialResponse] = Field(default_factory=list)
    available_assessments: List[AssessmentResponse] = Field(default_factory=list)
    recent_assessment_results: List[AssessmentResultResponse] = Field(default_factory=list)
    bookmarks: List[BookmarkResponse] = Field(default_factory=list)
    ai_recommendations: List[AIRecommendationResponse] = Field(default_factory=list)
