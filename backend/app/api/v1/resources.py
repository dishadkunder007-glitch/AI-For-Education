"""Learning resources, search, filtering, bookmarking, and private storage URLs."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.dependencies import (
    AuthenticatedUser,
    get_current_user,
    get_optional_user,
    get_public_or_user_client,
    get_user_supabase_client,
)
from app.core.exceptions import NotFoundError
from app.models.enums import ResourceType
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse, PaginationMeta
from app.schemas.resource import (
    BookmarkResponse,
    LearningMaterialResponse,
    ResourceCategoryResponse,
    StorageSignedUrlResponse,
)
from app.services.resource_service import ResourceService
from app.services.storage_service import StorageService


router = APIRouter(prefix="/resources", tags=["Learning Resources"])


@router.get(
    "/categories",
    response_model=APIResponse[List[ResourceCategoryResponse]],
    summary="List resource categories (phonics, rhymes, chapter notes, mock exams, etc.)",
)
def list_categories(
    experience_group: Optional[str] = Query(default=None),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[ResourceCategoryResponse]]:
    return APIResponse(data=ResourceService(client).list_categories(experience_group))


@router.get(
    "",
    response_model=PaginatedResponse[LearningMaterialResponse],
    summary="List and filter published learning resources",
)
def list_resources(
    education_level_id: Optional[UUID] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    subject_id: Optional[UUID] = Query(default=None),
    chapter_id: Optional[UUID] = Query(default=None),
    topic_id: Optional[UUID] = Query(default=None),
    category_id: Optional[UUID] = Query(default=None),
    language: Optional[str] = Query(default=None),
    resource_type: Optional[ResourceType] = Query(default=None),
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> PaginatedResponse[LearningMaterialResponse]:
    items, total = ResourceService(client).list_materials(
        viewer_role=optional_user.role if optional_user else None,
        education_level_id=education_level_id,
        board_id=board_id,
        stream_id=stream_id,
        subject_id=subject_id,
        chapter_id=chapter_id,
        topic_id=topic_id,
        category_id=category_id,
        language=language,
        resource_type=resource_type.value if resource_type else None,
        search_query=q,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse(
        items=items,
        meta=PaginationMeta(page=page, page_size=page_size, total=total),
    )


@router.get(
    "/bookmarks/me",
    response_model=APIResponse[List[BookmarkResponse]],
    summary="List current user's bookmarked resources",
)
def list_my_bookmarks(
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[BookmarkResponse]]:
    return APIResponse(data=ResourceService(user_client).list_bookmarks(current_user.user_id))


@router.post(
    "/{material_id}/bookmark",
    response_model=APIResponse[BookmarkResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Bookmark a learning material",
)
def add_bookmark(
    material_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[BookmarkResponse]:
    bookmark = ResourceService(user_client).add_bookmark(current_user.user_id, material_id)
    return APIResponse(message="Resource bookmarked.", data=bookmark)


@router.delete(
    "/{material_id}/bookmark",
    response_model=MessageResponse,
    summary="Remove a bookmarked learning material",
)
def remove_bookmark(
    material_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> MessageResponse:
    ResourceService(user_client).remove_bookmark(current_user.user_id, material_id)
    return MessageResponse(message="Bookmark removed.")


@router.get(
    "/{material_id}",
    response_model=APIResponse[LearningMaterialResponse],
    summary="Get individual published resource details",
)
def get_resource_detail(
    material_id: UUID,
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> APIResponse[LearningMaterialResponse]:
    material = ResourceService(client).get_material(
        material_id,
        viewer_role=optional_user.role if optional_user else None,
    )
    return APIResponse(data=material)


@router.get(
    "/{material_id}/download-url",
    response_model=APIResponse[StorageSignedUrlResponse],
    summary="Generate short-lived signed download URL for private stored material",
)
def get_material_download_url(
    material_id: UUID,
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[StorageSignedUrlResponse]:
    material = ResourceService(user_client).get_material(
        material_id,
        viewer_role=current_user.role,
    )
    if not material.storage_path:
        raise NotFoundError("This resource does not have an attached storage file.")
    signed = StorageService(user_client).create_signed_download_url(
        bucket=material.storage_bucket,
        object_path=material.storage_path,
    )
    return APIResponse(data=signed)
