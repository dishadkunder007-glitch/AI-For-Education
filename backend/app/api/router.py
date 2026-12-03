"""API v1 router assembling all ANVIKSHA domain modules."""

from fastapi import APIRouter

from app.api.v1 import (
    admin,
    ai_tutor,
    assessments,
    auth,
    education,
    parents,
    profiles,
    progress,
    resources,
    student,
    users,
)


api_v1_router = APIRouter(prefix="/api/v1")

api_v1_router.include_router(auth.router)
api_v1_router.include_router(users.router)
api_v1_router.include_router(profiles.router)
api_v1_router.include_router(student.router)
api_v1_router.include_router(education.router)
api_v1_router.include_router(parents.router)
api_v1_router.include_router(resources.router)
api_v1_router.include_router(assessments.router)
api_v1_router.include_router(progress.router)
api_v1_router.include_router(ai_tutor.router)
api_v1_router.include_router(admin.router)
