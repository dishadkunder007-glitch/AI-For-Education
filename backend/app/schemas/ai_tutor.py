"""AI Tutor integration contract and safety moderation schemas."""

from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import ExperienceGroup


class AITutorQueryRequest(BaseModel):
    question: str = Field(min_length=2, max_length=1500)
    subject_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    language: Optional[str] = Field(default=None, min_length=2, max_length=16)
    voice_mode: bool = False


class AITutorContextPayload(BaseModel):
    """Structured contract sent from ANVIKSHA Backend -> AI/ML Service."""

    student_id: UUID
    experience_group: Optional[ExperienceGroup] = None
    education_level: Optional[str] = None
    board: Optional[str] = None
    stream: Optional[str] = None
    subject: Optional[str] = None
    topic: Optional[str] = None
    preferred_language: str = "en"
    weak_topics: List[str] = Field(default_factory=list)
    response_style: str
    voice_learning_enabled: bool = False
    child_safe_mode: bool = True


class SafetyCheckResult(BaseModel):
    allowed: bool
    flagged: bool = False
    reason: Optional[str] = None


class AITutorResponse(BaseModel):
    interaction_id: Optional[UUID] = None
    answer: str
    context_used: AITutorContextPayload
    safety_checked: bool = True
    provider_connected: bool = True
    suggested_follow_ups: List[str] = Field(default_factory=list)
