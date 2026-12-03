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
from app.models.enums import ExperienceGroup, ResourceType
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


def _query_published_resources(
    *,
    optional_user: Optional[AuthenticatedUser],
    client: object,
    education_level_id: Optional[UUID],
    experience_group: Optional[ExperienceGroup],
    board_id: Optional[UUID],
    stream_id: Optional[UUID],
    course_id: Optional[UUID],
    subject_id: Optional[UUID],
    chapter_id: Optional[UUID],
    topic_id: Optional[UUID],
    category_id: Optional[UUID],
    language: Optional[str],
    resource_type: Optional[ResourceType],
    q: Optional[str],
    page: int,
    page_size: int,
) -> PaginatedResponse[LearningMaterialResponse]:
    items, total = ResourceService(client).list_materials(
        viewer_role=optional_user.role if optional_user else None,
        education_level_id=education_level_id,
        experience_group=experience_group,
        board_id=board_id,
        stream_id=stream_id,
        course_id=course_id,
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
    "/categories",
    response_model=APIResponse[List[ResourceCategoryResponse]],
    summary="List resource categories (phonics, rhymes, chapter notes, mock exams, etc.)",
)
def list_categories(
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    client=Depends(get_public_or_user_client),
) -> APIResponse[List[ResourceCategoryResponse]]:
    return APIResponse(
        data=ResourceService(client).list_categories(
            experience_group.value if experience_group else None,
            page=page,
            page_size=page_size,
        )
    )


@router.get(
    "/search",
    response_model=PaginatedResponse[LearningMaterialResponse],
    summary="Search published learning resources with full curriculum and category filters",
)
def search_resources(
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    education_level_id: Optional[UUID] = Query(default=None),
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    course_id: Optional[UUID] = Query(default=None),
    subject_id: Optional[UUID] = Query(default=None),
    chapter_id: Optional[UUID] = Query(default=None),
    topic_id: Optional[UUID] = Query(default=None),
    category_id: Optional[UUID] = Query(default=None),
    language: Optional[str] = Query(default=None),
    resource_type: Optional[ResourceType] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    optional_user: Optional[AuthenticatedUser] = Depends(get_optional_user),
    client=Depends(get_public_or_user_client),
) -> PaginatedResponse[LearningMaterialResponse]:
    return _query_published_resources(
        optional_user=optional_user,
        client=client,
        education_level_id=education_level_id,
        experience_group=experience_group,
        board_id=board_id,
        stream_id=stream_id,
        course_id=course_id,
        subject_id=subject_id,
        chapter_id=chapter_id,
        topic_id=topic_id,
        category_id=category_id,
        language=language,
        resource_type=resource_type,
        q=q,
        page=page,
        page_size=page_size,
    )


@router.get(
    "",
    response_model=PaginatedResponse[LearningMaterialResponse],
    summary="List and filter published learning resources",
)
def list_resources(
    education_level_id: Optional[UUID] = Query(default=None),
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    board_id: Optional[UUID] = Query(default=None),
    stream_id: Optional[UUID] = Query(default=None),
    course_id: Optional[UUID] = Query(default=None),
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
    return _query_published_resources(
        optional_user=optional_user,
        client=client,
        education_level_id=education_level_id,
        experience_group=experience_group,
        board_id=board_id,
        stream_id=stream_id,
        course_id=course_id,
        subject_id=subject_id,
        chapter_id=chapter_id,
        topic_id=topic_id,
        category_id=category_id,
        language=language,
        resource_type=resource_type,
        q=q,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/bookmarks/me",
    response_model=APIResponse[List[BookmarkResponse]],
    summary="List current user's bookmarked resources",
)
def list_my_bookmarks(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[List[BookmarkResponse]]:
    return APIResponse(
        data=ResourceService(user_client).list_bookmarks(
            current_user.user_id,
            page=page,
            page_size=page_size,
        )
    )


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
    expires_in: int = Query(default=300, ge=60, le=3600),
    current_user: AuthenticatedUser = Depends(get_current_user),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[StorageSignedUrlResponse]:
    bucket, object_path = ResourceService(user_client).get_material_storage_target(
        material_id,
        viewer_role=current_user.role,
    )
    signed = StorageService(user_client).create_signed_download_url(
        bucket=bucket,
        object_path=object_path,
        expires_in_seconds=expires_in,
    )
    return APIResponse(data=signed)
