"""Protected Administrative APIs for users, curriculum, resources, assessments, and analytics."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, UploadFile, status

from app.api.dependencies import AuthenticatedUser, get_admin_supabase_client, require_admin
from app.core.config import Settings, get_settings
from app.database.supabase import SupabaseClientManager, get_supabase_manager
from app.models.enums import AccountStatus, ExperienceGroup, PublicationStatus, ResourceType, UserRole
from app.schemas.admin import (
    AdminResourceApprovalRequest,
    AdminUserRoleUpdateRequest,
    AdminUserStatusUpdateRequest,
    AdminUserSummaryResponse,
    ModerationSettingResponse,
    ModerationSettingUpdateRequest,
    PlatformAnalyticsResponse,
)
from app.schemas.assessment import (
    AssessmentCreateRequest,
    AssessmentResponse,
    QuestionAdminResponse,
    QuestionCreate,
)
from app.schemas.auth import AdminProvisionRequest, AuthUserResponse
from app.schemas.common import APIResponse, MessageResponse, PaginatedResponse, PaginationMeta
from app.schemas.education import (
    AcademicStreamCreateRequest,
    AcademicStreamResponse,
    ChapterCreateRequest,
    ChapterResponse,
    CourseCreateRequest,
    CourseResponse,
    EducationBoardCreateRequest,
    EducationBoardResponse,
    EducationLevelCreateRequest,
    EducationLevelResponse,
    SubjectCreateRequest,
    SubjectResponse,
    TopicCreateRequest,
    TopicResponse,
)
from app.schemas.resource import (
    LearningMaterialCreateRequest,
    LearningMaterialResponse,
    LearningMaterialUpdateRequest,
    ResourceCategoryCreateRequest,
    ResourceCategoryResponse,
    ResourceCategoryUpdateRequest,
    StorageUploadResponse,
)
from app.services.admin_service import AdminService
from app.services.assessment_service import AssessmentService
from app.services.auth_service import AuthService
from app.services.resource_service import ResourceService
from app.services.storage_service import StorageService


router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)


@router.get(
    "/overview",
    response_model=APIResponse[PlatformAnalyticsResponse],
    summary="Get platform analytics overview",
)
def get_platform_overview(admin_client=Depends(get_admin_supabase_client)) -> APIResponse[PlatformAnalyticsResponse]:
    return APIResponse(data=AdminService(admin_client).get_platform_analytics())


@router.get(
    "/users",
    response_model=PaginatedResponse[AdminUserSummaryResponse],
    summary="List platform users with role and status filters",
)
def list_users(
    role: Optional[UserRole] = Query(default=None),
    account_status: Optional[AccountStatus] = Query(default=None),
    q: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin_client=Depends(get_admin_supabase_client),
) -> PaginatedResponse[AdminUserSummaryResponse]:
    items, total = AdminService(admin_client).list_users(
        role=role,
        account_status=account_status,
        search=q,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse(
        items=items,
        meta=PaginationMeta(page=page, page_size=page_size, total=total),
    )


@router.post(
    "/users/provision-admin",
    response_model=APIResponse[AuthUserResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Create a new Admin account through trusted Admin authorization",
)
def provision_admin(
    payload: AdminProvisionRequest,
    settings: Settings = Depends(get_settings),
    supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
) -> APIResponse[AuthUserResponse]:
    admin_user = AuthService(settings=settings, supabase_manager=supabase_manager).provision_admin_user(
        payload,
        is_existing_admin=True,
    )
    return APIResponse(message="Admin user created.", data=admin_user)


@router.patch(
    "/users/{user_id}/role",
    response_model=APIResponse[AdminUserSummaryResponse],
    summary="Update a user's role",
)
def update_user_role(
    user_id: UUID,
    payload: AdminUserRoleUpdateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
) -> APIResponse[AdminUserSummaryResponse]:
    updated = AdminService(admin_client).update_user_role(current_admin.user_id, user_id, payload.role)
    return APIResponse(message="User role updated.", data=updated)


@router.patch(
    "/users/{user_id}/status",
    response_model=APIResponse[AdminUserSummaryResponse],
    summary="Update a user's account status",
)
def update_user_status(
    user_id: UUID,
    payload: AdminUserStatusUpdateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
) -> APIResponse[AdminUserSummaryResponse]:
    updated = AdminService(admin_client).update_user_status(
        current_admin.user_id,
        user_id,
        payload.account_status,
    )
    return APIResponse(message="Account status updated.", data=updated)


@router.post("/education/levels", response_model=APIResponse[EducationLevelResponse], status_code=status.HTTP_201_CREATED)
def create_level(payload: EducationLevelCreateRequest, admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(message="Education level created.", data=AdminService(admin_client).create_level(payload))


@router.post("/education/boards", response_model=APIResponse[EducationBoardResponse], status_code=status.HTTP_201_CREATED)
def create_board(payload: EducationBoardCreateRequest, admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(message="Education board created.", data=AdminService(admin_client).create_board(payload))


@router.post("/education/streams", response_model=APIResponse[AcademicStreamResponse], status_code=status.HTTP_201_CREATED)
def create_stream(payload: AcademicStreamCreateRequest, admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(message="Academic stream created.", data=AdminService(admin_client).create_stream(payload))


@router.post("/education/courses", response_model=APIResponse[CourseResponse], status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    return APIResponse(
        message="Course created.",
        data=AdminService(admin_client).create_course(current_admin.user_id, payload),
    )


@router.post("/education/subjects", response_model=APIResponse[SubjectResponse], status_code=status.HTTP_201_CREATED)
def create_subject(payload: SubjectCreateRequest, admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(message="Subject created.", data=AdminService(admin_client).create_subject(payload))


@router.post("/education/chapters", response_model=APIResponse[ChapterResponse], status_code=status.HTTP_201_CREATED)
def create_chapter(payload: ChapterCreateRequest, admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(message="Chapter created.", data=AdminService(admin_client).create_chapter(payload))


@router.post("/education/topics", response_model=APIResponse[TopicResponse], status_code=status.HTTP_201_CREATED)
def create_topic(payload: TopicCreateRequest, admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(message="Topic created.", data=AdminService(admin_client).create_topic(payload))


@router.get("/resource-categories", response_model=APIResponse[List[ResourceCategoryResponse]])
def admin_list_resource_categories(
    experience_group: Optional[ExperienceGroup] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=100, ge=1, le=100),
    admin_client=Depends(get_admin_supabase_client),
):
    items = AdminService(admin_client).list_resource_categories(
        experience_group=experience_group.value if experience_group else None,
        page=page,
        page_size=page_size,
    )
    return APIResponse(data=items)


@router.post(
    "/resource-categories",
    response_model=APIResponse[ResourceCategoryResponse],
    status_code=status.HTTP_201_CREATED,
)
def admin_create_resource_category(
    payload: ResourceCategoryCreateRequest,
    admin_client=Depends(get_admin_supabase_client),
):
    created = AdminService(admin_client).create_resource_category(payload)
    return APIResponse(message="Resource category created.", data=created)


@router.patch("/resource-categories/{category_id}", response_model=APIResponse[ResourceCategoryResponse])
def admin_update_resource_category(
    category_id: UUID,
    payload: ResourceCategoryUpdateRequest,
    admin_client=Depends(get_admin_supabase_client),
):
    updated = AdminService(admin_client).update_resource_category(category_id, payload)
    return APIResponse(message="Resource category updated.", data=updated)


@router.delete("/resource-categories/{category_id}", response_model=MessageResponse)
def admin_delete_resource_category(
    category_id: UUID,
    admin_client=Depends(get_admin_supabase_client),
):
    AdminService(admin_client).delete_resource_category(category_id)
    return MessageResponse(message="Resource category deleted.")


@router.get("/resources", response_model=PaginatedResponse[LearningMaterialResponse])
def admin_list_resources(
    publication_status: Optional[PublicationStatus] = Query(default=None),
    education_level_id: Optional[UUID] = Query(default=None),
    subject_id: Optional[UUID] = Query(default=None),
    chapter_id: Optional[UUID] = Query(default=None),
    topic_id: Optional[UUID] = Query(default=None),
    category_id: Optional[UUID] = Query(default=None),
    resource_type: Optional[ResourceType] = Query(default=None),
    q: Optional[str] = Query(default=None, min_length=1, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    admin_client=Depends(get_admin_supabase_client),
):
    items, total = ResourceService(admin_client).list_materials(
        viewer_role=UserRole.ADMIN,
        publication_status=publication_status,
        education_level_id=education_level_id,
        subject_id=subject_id,
        chapter_id=chapter_id,
        topic_id=topic_id,
        category_id=category_id,
        resource_type=resource_type.value if resource_type else None,
        search_query=q,
        page=page,
        page_size=page_size,
    )
    return PaginatedResponse(items=items, meta=PaginationMeta(page=page, page_size=page_size, total=total))


@router.get("/resources/{material_id}", response_model=APIResponse[LearningMaterialResponse])
def admin_get_resource(
    material_id: UUID,
    admin_client=Depends(get_admin_supabase_client),
):
    material = ResourceService(admin_client).get_material(material_id, viewer_role=UserRole.ADMIN)
    return APIResponse(data=material)


@router.post("/resources", response_model=APIResponse[LearningMaterialResponse], status_code=status.HTTP_201_CREATED)
def admin_create_resource(
    payload: LearningMaterialCreateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    created = ResourceService(admin_client).create_material(current_admin.user_id, payload)
    return APIResponse(message="Learning resource created.", data=created)


@router.patch("/resources/{material_id}", response_model=APIResponse[LearningMaterialResponse])
def admin_update_resource(
    material_id: UUID,
    payload: LearningMaterialUpdateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    updated = ResourceService(admin_client).update_material(
        material_id,
        payload,
        reviewer_id=current_admin.user_id,
    )
    return APIResponse(message="Learning resource updated.", data=updated)


@router.patch("/resources/{material_id}/approval", response_model=APIResponse[LearningMaterialResponse])
def admin_approve_resource(
    material_id: UUID,
    payload: AdminResourceApprovalRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    updated = AdminService(admin_client).approve_material(current_admin.user_id, material_id, payload)
    return APIResponse(message="Resource publication status updated.", data=updated)


@router.patch("/resources/{material_id}/publish", response_model=APIResponse[LearningMaterialResponse])
def admin_publish_resource(
    material_id: UUID,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    updated = AdminService(admin_client).approve_material(
        current_admin.user_id,
        material_id,
        AdminResourceApprovalRequest(publication_status=PublicationStatus.PUBLISHED),
    )
    return APIResponse(message="Learning resource published.", data=updated)


@router.patch("/resources/{material_id}/unpublish", response_model=APIResponse[LearningMaterialResponse])
def admin_unpublish_resource(
    material_id: UUID,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    updated = AdminService(admin_client).approve_material(
        current_admin.user_id,
        material_id,
        AdminResourceApprovalRequest(publication_status=PublicationStatus.DRAFT),
    )
    return APIResponse(message="Learning resource unpublished.", data=updated)


@router.patch("/resources/{material_id}/archive", response_model=APIResponse[LearningMaterialResponse])
def admin_archive_resource(
    material_id: UUID,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    updated = AdminService(admin_client).approve_material(
        current_admin.user_id,
        material_id,
        AdminResourceApprovalRequest(publication_status=PublicationStatus.ARCHIVED),
    )
    return APIResponse(message="Learning resource archived.", data=updated)


@router.delete("/resources/{material_id}", response_model=MessageResponse)
def admin_delete_resource(material_id: UUID, admin_client=Depends(get_admin_supabase_client)):
    ResourceService(admin_client).delete_material(material_id)
    return MessageResponse(message="Learning resource deleted.")


@router.post(
    "/resources/upload",
    response_model=APIResponse[StorageUploadResponse],
    status_code=status.HTTP_201_CREATED,
    summary="Upload validated educational material file to private Supabase Storage",
)
async def admin_upload_resource_file(
    file: UploadFile = File(...),
    folder: str = Form(default="materials"),
    admin_client=Depends(get_admin_supabase_client),
    settings: Settings = Depends(get_settings),
) -> APIResponse[StorageUploadResponse]:
    content = await file.read()
    uploaded = StorageService(admin_client, settings=settings).upload_learning_material(
        filename=file.filename or "",
        content_type=file.content_type,
        content=content,
        folder=folder,
    )
    return APIResponse(message="File uploaded securely to private storage.", data=uploaded)


@router.post("/assessments", response_model=APIResponse[AssessmentResponse], status_code=status.HTTP_201_CREATED)
def admin_create_assessment(
    payload: AssessmentCreateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    created = AssessmentService(admin_client, admin_client).create_assessment(current_admin.user_id, payload)
    return APIResponse(message="Assessment created.", data=created)


@router.post(
    "/assessments/{assessment_id}/questions",
    response_model=APIResponse[QuestionAdminResponse],
    status_code=status.HTTP_201_CREATED,
)
def admin_add_question(
    assessment_id: UUID,
    payload: QuestionCreate,
    admin_client=Depends(get_admin_supabase_client),
):
    created = AssessmentService(admin_client, admin_client).add_question(assessment_id, payload)
    return APIResponse(message="Question added.", data=created)


@router.get("/moderation-settings", response_model=APIResponse[List[ModerationSettingResponse]])
def list_moderation_settings(admin_client=Depends(get_admin_supabase_client)):
    return APIResponse(data=AdminService(admin_client).list_moderation_settings())


@router.put("/moderation-settings/{setting_key}", response_model=APIResponse[ModerationSettingResponse])
def update_moderation_setting(
    setting_key: str,
    payload: ModerationSettingUpdateRequest,
    current_admin: AuthenticatedUser = Depends(require_admin),
    admin_client=Depends(get_admin_supabase_client),
):
    saved = AdminService(admin_client).update_moderation_setting(
        current_admin.user_id,
        setting_key,
        payload,
    )
    return APIResponse(message="Moderation setting updated.", data=saved)
