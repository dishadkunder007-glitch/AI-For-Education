"""Pytest fixtures and test helpers for ANVIKSHA backend tests."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from typing import Any, Dict
import uuid

from fastapi.testclient import TestClient
import jwt
import pytest

from app.api.dependencies import get_admin_supabase_client, get_jwt_verifier
from app.core.config import Settings, get_settings
from app.core.rate_limit import rate_limiter
from app.core.security import SupabaseJWTVerifier
from app.database.supabase import get_supabase_manager
from app.main import create_app
from tests.fakes import FakeSupabaseManager


TEST_SUPABASE_URL = "https://anviksha-test.supabase.co"
TEST_PUBLISHABLE_KEY = "sb_publishable_test_key_12345"
TEST_SECRET_KEY = "sb_secret_test_key_12345"
TEST_JWT_SECRET = "super-secret-hs256-jwt-signing-key-for-tests-only-123456"
TEST_BOOTSTRAP_TOKEN = "bootstrap-admin-token-987654"


def make_test_settings(**overrides: Any) -> Settings:
    defaults = {
        "APP_ENV": "test",
        "SUPABASE_URL": TEST_SUPABASE_URL,
        "SUPABASE_PUBLISHABLE_KEY": TEST_PUBLISHABLE_KEY,
        "SUPABASE_SECRET_KEY": TEST_SECRET_KEY,
        "SUPABASE_JWT_SECRET": TEST_JWT_SECRET,
        "ADMIN_BOOTSTRAP_TOKEN": TEST_BOOTSTRAP_TOKEN,
        "AI_SERVICE_URL": "",
        "AI_PROVIDER_API_KEY": "",
        "AI_RATE_LIMIT_PER_MINUTE": 5,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def make_jwt(
    *,
    user_id: str,
    email: str,
    role: str = "student",
    secret: str = TEST_JWT_SECRET,
    aud: str = "authenticated",
    iss: str = f"{TEST_SUPABASE_URL}/auth/v1",
    exp_delta: timedelta = timedelta(hours=1),
    user_metadata: Dict[str, Any] | None = None,
    app_metadata: Dict[str, Any] | None = None,
) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "email": email,
        "role": "authenticated",
        "aud": aud,
        "iss": iss,
        "iat": int(now.timestamp()),
        "exp": int((now + exp_delta).timestamp()),
        "user_metadata": user_metadata or {"role": role},
        "app_metadata": app_metadata or {},
    }
    return jwt.encode(payload, secret, algorithm="HS256")


@pytest.fixture()
def fake_db_and_client():
    """Return (TestClient, FakeSupabaseManager, Settings) with pre-seeded education & users."""
    rate_limiter.clear()
    settings = make_test_settings()
    manager = FakeSupabaseManager()

    # Seed education structure
    nursery_id = str(uuid.uuid4())
    class4_id = str(uuid.uuid4())
    class8_id = str(uuid.uuid4())
    puc1_id = str(uuid.uuid4())
    cbse_id = str(uuid.uuid4())
    sci_stream_id = str(uuid.uuid4())
    subj_math_id = str(uuid.uuid4())
    subj_phy_id = str(uuid.uuid4())
    chap1_id = str(uuid.uuid4())
    topic1_id = str(uuid.uuid4())
    cat_phonics_id = str(uuid.uuid4())

    manager.db["education_levels"].extend(
        [
            {"id": nursery_id, "code": "NURSERY", "name": "Nursery", "experience_group": "nursery_to_5", "sort_order": 1, "is_active": True},
            {"id": class4_id, "code": "CLASS_4", "name": "Class 4", "experience_group": "nursery_to_5", "sort_order": 7, "is_active": True},
            {"id": class8_id, "code": "CLASS_8", "name": "Class 8", "experience_group": "classes_6_to_10", "sort_order": 11, "is_active": True},
            {"id": puc1_id, "code": "PUC_1", "name": "1st PUC", "experience_group": "puc", "sort_order": 14, "is_active": True},
        ]
    )
    manager.db["education_boards"].append(
        {"id": cbse_id, "code": "CBSE", "name": "CBSE", "is_active": True}
    )
    manager.db["academic_streams"].append(
        {"id": sci_stream_id, "code": "SCIENCE", "name": "Science", "is_active": True}
    )
    manager.db["subjects"].extend(
        [
            {"id": subj_math_id, "code": "C4_MATH", "name": "Mathematics", "education_level_id": class4_id, "board_id": cbse_id, "stream_id": None, "sort_order": 1, "is_active": True},
            {"id": subj_phy_id, "code": "PUC1_PHY", "name": "Physics", "education_level_id": puc1_id, "board_id": cbse_id, "stream_id": sci_stream_id, "sort_order": 1, "is_active": True},
        ]
    )
    manager.db["chapters"].append(
        {"id": chap1_id, "subject_id": subj_math_id, "chapter_number": 1, "title": "Fractions", "is_active": True}
    )
    manager.db["topics"].append(
        {"id": topic1_id, "chapter_id": chap1_id, "topic_number": 1, "title": "Equivalent Fractions", "difficulty_level": "beginner", "estimated_minutes": 15, "is_active": True}
    )
    manager.db["resource_categories"].append(
        {"id": cat_phonics_id, "code": "PHONICS", "name": "Phonics", "experience_group": "nursery_to_5", "sort_order": 1}
    )

    # Seed sample users: student_1, student_2, parent_1, admin_1, suspended_student
    student1_id = str(uuid.uuid4())
    student2_id = str(uuid.uuid4())
    parent1_id = str(uuid.uuid4())
    admin1_id = str(uuid.uuid4())
    suspended_id = str(uuid.uuid4())

    manager.db["profiles"].extend(
        [
            {
                "id": student1_id,
                "full_name": "Aarav Student",
                "email": "aarav@example.com",
                "role": "student",
                "preferred_language": "en",
                "account_status": "active",
                "education_level_id": class4_id,
                "board_id": cbse_id,
                "stream_id": None,
                "selected_subjects": ["Mathematics"],
            },
            {
                "id": student2_id,
                "full_name": "Diya Student",
                "email": "diya@example.com",
                "role": "student",
                "preferred_language": "kn",
                "account_status": "active",
                "education_level_id": puc1_id,
                "board_id": cbse_id,
                "stream_id": sci_stream_id,
                "selected_subjects": ["Physics"],
            },
            {
                "id": parent1_id,
                "full_name": "Meera Parent",
                "email": "meera@example.com",
                "role": "parent",
                "preferred_language": "en",
                "account_status": "active",
            },
            {
                "id": admin1_id,
                "full_name": "ANVIKSHA Admin",
                "email": "admin@example.com",
                "role": "admin",
                "preferred_language": "en",
                "account_status": "active",
            },
            {
                "id": suspended_id,
                "full_name": "Suspended User",
                "email": "suspended@example.com",
                "role": "student",
                "preferred_language": "en",
                "account_status": "suspended",
            },
        ]
    )

    app = create_app()
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_supabase_manager] = lambda: manager
    app.dependency_overrides[get_admin_supabase_client] = lambda: manager.get_admin_client()
    app.dependency_overrides[get_jwt_verifier] = lambda: SupabaseJWTVerifier(settings=settings)

    ids = {
        "nursery_id": nursery_id,
        "class4_id": class4_id,
        "class8_id": class8_id,
        "puc1_id": puc1_id,
        "cbse_id": cbse_id,
        "sci_stream_id": sci_stream_id,
        "subj_math_id": subj_math_id,
        "subj_phy_id": subj_phy_id,
        "chap1_id": chap1_id,
        "topic1_id": topic1_id,
        "cat_phonics_id": cat_phonics_id,
        "student1_id": student1_id,
        "student2_id": student2_id,
        "parent1_id": parent1_id,
        "admin1_id": admin1_id,
        "suspended_id": suspended_id,
    }
    tokens = {
        "student1": make_jwt(user_id=student1_id, email="aarav@example.com", role="student"),
        "student2": make_jwt(user_id=student2_id, email="diya@example.com", role="student"),
        "parent1": make_jwt(user_id=parent1_id, email="meera@example.com", role="parent"),
        "admin1": make_jwt(user_id=admin1_id, email="admin@example.com", role="admin", app_metadata={"role": "admin"}),
        "suspended": make_jwt(user_id=suspended_id, email="suspended@example.com", role="student"),
    }

    with TestClient(app) as client:
        yield SimpleNamespace(
            client=client,
            app=app,
            manager=manager,
            settings=settings,
            ids=ids,
            tokens=tokens,
        )
