"""Consolidated Student Dashboard API routes."""

from fastapi import APIRouter, Depends

from app.api.dependencies import AuthenticatedUser, get_user_supabase_client, require_student
from app.schemas.common import APIResponse
from app.schemas.dashboard import StudentDashboardResponse
from app.services.student_dashboard_service import StudentDashboardService


router = APIRouter(prefix="/student", tags=["Student Dashboard"])


@router.get(
    "/dashboard",
    response_model=APIResponse[StudentDashboardResponse],
    summary="Get consolidated student dashboard data for the authenticated student",
)
def get_student_dashboard(
    current_user: AuthenticatedUser = Depends(require_student),
    user_client=Depends(get_user_supabase_client),
) -> APIResponse[StudentDashboardResponse]:
    dashboard = StudentDashboardService(user_client=user_client).get_dashboard(current_user.user_id)
    return APIResponse(data=dashboard)
