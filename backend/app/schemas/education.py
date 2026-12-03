"""Education structure schemas (levels, boards, streams, courses, subjects, chapters, topics)."""

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import ExperienceGroup, PublicationStatus


class EducationLevelResponse(BaseModel):
    id: UUID
    code: str
    name: str
    experience_group: ExperienceGroup
    sort_order: int
    age_range: Optional[str] = None
    description: Optional[str] = None
    is_active: bool = True


class EducationLevelCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    name: str = Field(min_length=2, max_length=80)
    experience_group: ExperienceGroup
    sort_order: int = Field(ge=0, le=100)
    age_range: Optional[str] = Field(default=None, max_length=32)
    description: Optional[str] = Field(default=None, max_length=500)


class EducationBoardResponse(BaseModel):
    id: UUID
    code: str
    name: str
    description: Optional[str] = None
    is_active: bool = True


class EducationBoardCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    name: str = Field(min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)


class AcademicStreamResponse(BaseModel):
    id: UUID
    code: str
    name: str
    description: Optional[str] = None
    is_active: bool = True


class AcademicStreamCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=40)
    name: str = Field(min_length=2, max_length=100)
    description: Optional[str] = Field(default=None, max_length=500)


class CourseResponse(BaseModel):
    id: UUID
    title: str
    slug: str
    description: Optional[str] = None
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    language: str = "en"
    publication_status: PublicationStatus = PublicationStatus.PUBLISHED


class CourseCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=150)
    slug: str = Field(min_length=2, max_length=150)
    description: Optional[str] = Field(default=None, max_length=1000)
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    language: str = Field(default="en", max_length=16)
    publication_status: PublicationStatus = PublicationStatus.PUBLISHED


class SubjectResponse(BaseModel):
    id: UUID
    code: str
    name: str
    description: Optional[str] = None
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    course_id: Optional[UUID] = None
    icon_name: Optional[str] = None
    sort_order: int = 0
    is_active: bool = True


class SubjectCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=500)
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    course_id: Optional[UUID] = None
    icon_name: Optional[str] = Field(default=None, max_length=60)
    sort_order: int = Field(default=0, ge=0)


class ChapterResponse(BaseModel):
    id: UUID
    subject_id: UUID
    chapter_number: int
    title: str
    summary: Optional[str] = None
    is_active: bool = True


class ChapterCreateRequest(BaseModel):
    subject_id: UUID
    chapter_number: int = Field(gt=0)
    title: str = Field(min_length=2, max_length=200)
    summary: Optional[str] = Field(default=None, max_length=1000)


class TopicResponse(BaseModel):
    id: UUID
    chapter_id: UUID
    topic_number: int
    title: str
    summary: Optional[str] = None
    difficulty_level: str = "standard"
    estimated_minutes: int = 15
    is_active: bool = True
    created_at: Optional[datetime] = None


class TopicCreateRequest(BaseModel):
    chapter_id: UUID
    topic_number: int = Field(default=1, gt=0)
    title: str = Field(min_length=2, max_length=200)
    summary: Optional[str] = Field(default=None, max_length=1000)
    difficulty_level: str = Field(default="standard", pattern="^(beginner|standard|advanced)$")
    estimated_minutes: int = Field(default=15, gt=0, le=300)


class EducationCatalogResponse(BaseModel):
    levels: List[EducationLevelResponse]
    boards: List[EducationBoardResponse]
    streams: List[AcademicStreamResponse]
