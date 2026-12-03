"""Profile and student academic experience schemas."""

from datetime import date, datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import AccountStatus, ExperienceGroup, UserRole


class ProfileResponse(BaseModel):
    id: UUID
    full_name: str
    email: str
    role: UserRole
    date_of_birth: Optional[date] = None
    age_range: Optional[str] = None
    preferred_language: str = "en"
    account_status: AccountStatus = AccountStatus.ACTIVE
    education_level_id: Optional[UUID] = None
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    selected_subjects: List[str] = Field(default_factory=list)
    parent_assisted: bool = False
    avatar_path: Optional[str] = None
    experience_group: Optional[ExperienceGroup] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class ProfileUpdateRequest(BaseModel):
    """Fields users are permitted to update on their own profile (never role or account_status)."""

    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    date_of_birth: Optional[date] = None
    age_range: Optional[str] = Field(default=None, max_length=32)
    preferred_language: Optional[str] = Field(default=None, min_length=2, max_length=16)
    avatar_path: Optional[str] = Field(default=None, max_length=300)


class StudentAcademicUpdateRequest(BaseModel):
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    selected_subjects: Optional[List[str]] = Field(default=None, max_length=20)
    preferred_language: Optional[str] = Field(default=None, min_length=2, max_length=16)


class DashboardExperienceResponse(BaseModel):
    student_id: UUID
    experience_group: Optional[ExperienceGroup] = None
    education_level: Optional[Dict[str, Any]] = None
    board: Optional[Dict[str, Any]] = None
    stream: Optional[Dict[str, Any]] = None
    selected_subjects: List[str] = Field(default_factory=list)
    preferred_language: str = "en"
    supported_features: List[str] = Field(default_factory=list)
    needs_education_setup: bool = False
