"""Admin management, approval, moderation, and analytics schemas."""

from datetime import datetime
from typing import Any, Dict, Optional
from uuid import UUID

from pydantic import BaseModel, Field

from app.models.enums import AccountStatus, PublicationStatus, UserRole


class AdminUserSummaryResponse(BaseModel):
    id: UUID
    full_name: str
    email: str
    role: UserRole
    account_status: AccountStatus
    preferred_language: str = "en"
    education_level_id: Optional[UUID] = None
    created_at: Optional[datetime] = None


class AdminUserRoleUpdateRequest(BaseModel):
    role: UserRole


class AdminUserStatusUpdateRequest(BaseModel):
    account_status: AccountStatus


class AdminResourceApprovalRequest(BaseModel):
    publication_status: PublicationStatus
    notes: Optional[str] = Field(default=None, max_length=500)


class ModerationSettingResponse(BaseModel):
    id: UUID
    setting_key: str
    setting_value: Dict[str, Any]
    description: Optional[str] = None
    updated_at: Optional[datetime] = None


class ModerationSettingUpdateRequest(BaseModel):
    setting_value: Dict[str, Any]
    description: Optional[str] = Field(default=None, max_length=300)


class PlatformAnalyticsResponse(BaseModel):
    total_users: int
    users_by_role: Dict[str, int]
    total_published_resources: int
    total_pending_resources: int
    total_published_assessments: int
    total_assessment_attempts: int
    verified_parent_links: int
