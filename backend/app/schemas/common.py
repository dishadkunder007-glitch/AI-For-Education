"""Common envelope, pagination, and message schemas."""

from typing import Generic, List, Optional, TypeVar
from pydantic import BaseModel, Field


T = TypeVar("T")


class PaginationMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1, le=100)
    total: Optional[int] = None


class APIResponse(BaseModel, Generic[T]):
    success: bool = True
    message: Optional[str] = None
    data: T


class PaginatedResponse(BaseModel, Generic[T]):
    success: bool = True
    items: List[T]
    meta: PaginationMeta


class MessageResponse(BaseModel):
    success: bool = True
    message: str
