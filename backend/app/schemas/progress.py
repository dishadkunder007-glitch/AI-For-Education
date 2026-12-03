"""Learning progress, topic mastery, recommendations, and activity schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import ProgressStatus


class LessonProgressUpdateRequest(BaseModel):
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    status: ProgressStatus = ProgressStatus.COMPLETED
    completion_percent: float = Field(default=100.0, ge=0, le=100)
    time_spent_seconds: int = Field(default=0, ge=0)


class TopicProgressUpdateRequest(BaseModel):
    status: ProgressStatus = ProgressStatus.COMPLETED
    completion_percent: float = Field(default=100.0, ge=0, le=100)
    time_spent_seconds: int = Field(default=0, ge=0)


class LearningProgressResponse(BaseModel):
    id: UUID
    student_id: UUID
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    material_id: Optional[UUID] = None
    status: ProgressStatus
    completion_percent: float
    time_spent_seconds: int
    last_accessed_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None


class TopicMasteryResponse(BaseModel):
    id: UUID
    student_id: UUID
    subject_id: Optional[UUID] = None
    topic_id: UUID
    attempts_count: int
    correct_answers_count: int
    total_questions_answered: int
    mastery_score: float
    is_weak_topic: bool
    last_assessed_at: Optional[datetime] = None


class SubjectProgressSummary(BaseModel):
    subject_id: Optional[UUID] = None
    subject_name: Optional[str] = None
    total_materials_tracked: int = 0
    completed_materials: int = 0
    total_topics_tracked: int = 0
    completed_topics: int = 0
    average_completion_percent: float = 0.0
    total_time_spent_seconds: int = 0
    weak_topics_count: int = 0
    average_mastery_score: float = 0.0


class SubjectProgressDetailResponse(BaseModel):
    student_id: UUID
    subject_id: UUID
    subject_name: str
    summary: SubjectProgressSummary
    chapters_count: int = 0
    total_topics: int = 0
    completed_topics: int = 0
    topic_progress: List[LearningProgressResponse] = Field(default_factory=list)
    lesson_progress: List[LearningProgressResponse] = Field(default_factory=list)
    topic_mastery: List[TopicMasteryResponse] = Field(default_factory=list)


class ActivityLogCreateRequest(BaseModel):
    activity_type: str = Field(min_length=2, max_length=80)
    entity_type: Optional[str] = Field(default=None, max_length=80)
    entity_id: Optional[UUID] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class ActivityLogResponse(BaseModel):
    id: UUID
    user_id: UUID
    activity_type: str
    entity_type: Optional[str] = None
    entity_id: Optional[UUID] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: Optional[datetime] = None


class AIRecommendationResponse(BaseModel):
    id: UUID
    student_id: UUID
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    material_id: Optional[UUID] = None
    title: str
    reason: str
    priority: int
    is_dismissed: bool = False
    created_at: Optional[datetime] = None


class StudentProgressDashboardResponse(BaseModel):
    student_id: UUID
    total_subjects: int = 0
    completed_topics_count: int = 0
    topics_in_progress_count: int = 0
    overall_completion_percent: float
    completed_lessons_count: int
    total_assessments_completed: int
    average_quiz_score_percent: float
    subject_summaries: List[SubjectProgressSummary]
    weak_topics: List[TopicMasteryResponse]
    recommendations: List[AIRecommendationResponse]
    recent_activity: List[ActivityLogResponse]
