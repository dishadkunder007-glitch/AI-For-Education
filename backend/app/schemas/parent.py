"""Parent-child relationship and parental consent schemas."""

from datetime import datetime
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field

from app.models.enums import ConsentStatus, RelationshipStatus


class ChildLinkRequestCreate(BaseModel):
    student_email: EmailStr
    relationship_type: Literal["mother", "father", "guardian", "other"] = "guardian"


class ChildLinkVerifyRequest(BaseModel):
    relationship_id: UUID
    verification_code: str = Field(min_length=6, max_length=32)


class ChildLinkDecisionRequest(BaseModel):
    action: Literal["verify", "reject", "revoke"]


class ParentChildRelationshipResponse(BaseModel):
    id: UUID
    parent_id: UUID
    student_id: UUID
    relationship_type: str
    verification_status: RelationshipStatus
    verified_at: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    student_name: Optional[str] = None
    student_email: Optional[str] = None
    # Verification code is returned ONLY once on creation when generated for child/guardian verification
    verification_code: Optional[str] = None


class ParentConsentUpsertRequest(BaseModel):
    student_id: UUID
    consent_type: Literal["account_creation", "ai_tutor_usage", "data_analytics", "voice_learning"]
    consent_status: ConsentStatus
    notes: Optional[str] = Field(default=None, max_length=500)


class ParentConsentResponse(BaseModel):
    id: UUID
    parent_id: UUID
    student_id: UUID
    consent_type: str
    consent_status: ConsentStatus
    notes: Optional[str] = None
    consent_date: Optional[datetime] = None
    revoked_at: Optional[datetime] = None
