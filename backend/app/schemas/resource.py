"""Learning resource, bookmark, and storage schemas."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, Field, HttpUrl

from app.models.enums import ExperienceGroup, PublicationStatus, ResourceType


class ResourceCategoryResponse(BaseModel):
    id: UUID
    code: str
    name: str
    experience_group: Optional[str] = None
    description: Optional[str] = None
    sort_order: int = 0


class ResourceCategoryCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=120)
    experience_group: Optional[ExperienceGroup] = None
    description: Optional[str] = Field(default=None, max_length=500)
    sort_order: int = Field(default=0, ge=0, le=1000)


class ResourceCategoryUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    experience_group: Optional[ExperienceGroup] = None
    description: Optional[str] = Field(default=None, max_length=500)
    sort_order: Optional[int] = Field(default=None, ge=0, le=1000)


class LearningMaterialResponse(BaseModel):
    id: UUID
    title: str
    description: Optional[str] = None
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    course_id: Optional[UUID] = None
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    category_id: Optional[UUID] = None
    language: str = "en"
    resource_type: ResourceType
    has_downloadable_file: bool = False
    storage_bucket: Optional[str] = None
    storage_path: Optional[str] = None
    external_url: Optional[str] = None
    source_name: Optional[str] = None
    license_info: Optional[str] = None
    content_body: Optional[str] = None
    duration_seconds: Optional[int] = None
    publication_status: PublicationStatus = PublicationStatus.DRAFT
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class LearningMaterialCreateRequest(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    education_level_id: UUID
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    course_id: Optional[UUID] = None
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    category_id: Optional[UUID] = None
    language: str = Field(default="en", min_length=2, max_length=16)
    resource_type: ResourceType
    storage_bucket: Optional[str] = Field(default=None, max_length=100)
    storage_path: Optional[str] = Field(default=None, max_length=500)
    external_url: Optional[HttpUrl] = None
    source_name: Optional[str] = Field(default=None, max_length=120)
    license_info: Optional[str] = Field(default=None, max_length=250)
    content_body: Optional[str] = Field(default=None, max_length=50000)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    publication_status: PublicationStatus = PublicationStatus.DRAFT


class LearningMaterialUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    education_level_id: Optional[UUID] = None
    board_id: Optional[UUID] = None
    stream_id: Optional[UUID] = None
    course_id: Optional[UUID] = None
    subject_id: Optional[UUID] = None
    chapter_id: Optional[UUID] = None
    topic_id: Optional[UUID] = None
    category_id: Optional[UUID] = None
    language: Optional[str] = Field(default=None, min_length=2, max_length=16)
    resource_type: Optional[ResourceType] = None
    storage_bucket: Optional[str] = Field(default=None, max_length=100)
    storage_path: Optional[str] = Field(default=None, max_length=500)
    external_url: Optional[HttpUrl] = None
    source_name: Optional[str] = Field(default=None, max_length=120)
    license_info: Optional[str] = Field(default=None, max_length=250)
    content_body: Optional[str] = Field(default=None, max_length=50000)
    duration_seconds: Optional[int] = Field(default=None, ge=0)
    publication_status: Optional[PublicationStatus] = None


class BookmarkResponse(BaseModel):
    id: UUID
    user_id: UUID
    material_id: UUID
    created_at: Optional[datetime] = None


class StorageUploadResponse(BaseModel):
    bucket: str
    path: str
    content_type: str
    size_bytes: int


class StorageSignedUrlResponse(BaseModel):
    bucket: str
    path: str
    signed_url: str
    expires_in_seconds: int
