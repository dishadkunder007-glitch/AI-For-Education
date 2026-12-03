"""Profile and student academic experience schemas."""

from datetime import date, datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator

from app.core.exceptions import ValidationError
from app.models.enums import AccountStatus, ExperienceGroup, UserRole
from app.services.storage_service import sanitize_storage_path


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

    @field_validator("full_name")
    @classmethod
    def _clean_full_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned

    @field_validator("avatar_path")
    @classmethod
    def _validate_avatar_path(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            return None
        try:
            return sanitize_storage_path(cleaned)
        except ValidationError as exc:
            raise ValueError(exc.message) from exc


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
