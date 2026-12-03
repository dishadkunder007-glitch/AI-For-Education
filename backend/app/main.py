"""FastAPI application factory, CORS, exception handling, and health endpoints."""

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_v1_router
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.database.supabase import SupabaseClientManager, get_supabase_manager


def create_app() -> FastAPI:
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        description="Backend API for the ANVIKSHA AI Education Platform (Discover. Learn. Grow.)",
        version=settings.APP_VERSION,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Admin-Bootstrap-Token"],
    )

    @application.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": exc.error_code,
                    "message": exc.message,
                    "details": exc.details,
                },
            },
        )

    @application.exception_handler(RequestValidationError)
    async def handle_validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            content={
                "success": False,
                "error": {
                    "code": "REQUEST_VALIDATION_ERROR",
                    "message": "Invalid request payload or query parameters.",
                    "details": jsonable_encoder(
                        exc.errors(),
                        custom_encoder={Exception: lambda err: str(err)},
                    ),
                },
            },
        )

    @application.exception_handler(HTTPException)
    async def handle_http_exception(_request: Request, exc: HTTPException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "success": False,
                "error": {
                    "code": "HTTP_ERROR",
                    "message": str(exc.detail),
                    "details": None,
                },
            },
        )

    @application.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, _exc: Exception) -> JSONResponse:
        # Never leak stack traces or environment secrets to API callers
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={
                "success": False,
                "error": {
                    "code": "INTERNAL_SERVER_ERROR",
                    "message": "An unexpected internal server error occurred.",
                    "details": None,
                },
            },
        )

    @application.get("/", tags=["System"])
    def home():
        return {
            "message": "Welcome to ANVIKSHA API",
            "status": "Backend is running successfully",
            "version": settings.APP_VERSION,
            "docs": "/docs",
        }

    @application.get("/health", tags=["System"])
    def health_check():
        return {
            "status": "healthy",
            "environment": settings.APP_ENV,
            "supabase_configured": settings.is_supabase_configured,
            "ai_service_configured": settings.is_ai_configured,
        }

    @application.get("/health/supabase", tags=["System"])
    def supabase_health_check(
        supabase_manager: SupabaseClientManager = Depends(get_supabase_manager),
    ):
        return supabase_manager.check_connection()

    application.include_router(api_v1_router)
    return application


app = create_app()
