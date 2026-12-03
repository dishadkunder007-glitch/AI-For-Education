"""Phase K comprehensive automated tests for the ANVIKSHA Student Dashboard backend."""

from unittest.mock import patch
import uuid

import httpx

from tests.conftest import make_jwt


def test_student_auth_aliases_refresh_and_user_profile_routes(fake_db_and_client):
    env = fake_db_and_client
    c = env.client

    # Canonical registration rejects weak password failing custom validator cleanly with 422 JSON
    weak_custom = c.post(
        "/api/v1/auth/register",
        json={"full_name": "Valid Name", "email": "weakp@example.com", "password": "onlyletters"},
    )
    assert weak_custom.status_code == 422

    # 1. Canonical POST /api/v1/auth/register creates student role ONLY (ignores attempted role escalation)
    reg = c.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Rohan Student",
            "email": "rohan@example.com",
            "password": "Password123",
            "role": "admin",
            "education_level_id": env.ids["class8_id"],
            "board_id": env.ids["cbse_id"],
            "preferred_language": "en",
        },
    )
    assert reg.status_code == 201
    user_data = reg.json()["data"]["user"]
    assert user_data["role"] == "student"
    token = reg.json()["data"]["access_token"]
    refresh_tok = reg.json()["data"]["refresh_token"]
    assert token and refresh_tok

    # Refresh succeeds for active student
    ref = c.post("/api/v1/auth/refresh", json={"refresh_token": refresh_tok})
    assert ref.status_code == 200
    assert ref.json()["data"]["user"]["role"] == "student"

    # Refresh blocked for suspended student -> 403
    ref_susp = c.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": f"fake-refresh-{env.ids['suspended_id']}"},
    )
    assert ref_susp.status_code == 403

    # Forgot-password and reset-password canonical aliases work
    forgot = c.post("/api/v1/auth/forgot-password", json={"email": "rohan@example.com"})
    assert forgot.status_code == 200
    assert "rohan@example.com" in env.manager.auth.recovery_calls

    with patch("app.services.auth_service.httpx.put") as mock_put:
        mock_put.return_value = type("Resp", (), {"status_code": 200})()
        reset = c.post(
            "/api/v1/auth/reset-password",
            headers={"Authorization": f"Bearer {env.tokens['student1']}"},
            json={"new_password": "NewPassword456"},
        )
        assert reset.status_code == 200

    # 2. GET & PATCH /api/v1/users/me + input validation & anti-tampering
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    bad_name = c.patch("/api/v1/users/me", headers=s1_headers, json={"full_name": "   "})
    assert bad_name.status_code == 422

    bad_avatar = c.patch("/api/v1/users/me", headers=s1_headers, json={"avatar_path": "../secret/avatar.png"})
    assert bad_avatar.status_code == 422

    ok_upd = c.patch(
        "/api/v1/users/me",
        headers=s1_headers,
        json={
            "full_name": "Aarav Verma",
            "preferred_language": "hi",
            "avatar_path": f"{env.ids['student1_id']}/avatar.png",
            "role": "admin",
            "account_status": "suspended",
            "email": "hijack@example.com",
        },
    )
    assert ok_upd.status_code == 200
    prof = ok_upd.json()["data"]
    assert prof["full_name"] == "Aarav Verma"
    assert prof["preferred_language"] == "hi"
    assert prof["avatar_path"] == f"{env.ids['student1_id']}/avatar.png"
    assert prof["role"] == "student"
    assert prof["account_status"] == "active"
    assert prof["email"] == "aarav@example.com"


def test_assessments_unanswered_duplicates_and_result_detail_isolation(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    s2_headers = {"Authorization": f"Bearer {env.tokens['student2']}"}
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    # Create assessment with show_answers_after_submit=True and 1 question
    ass_resp = c.post(
        "/api/v1/admin/assessments",
        headers=admin_headers,
        json={
            "title": "Math Quick Check",
            "description": "Answer carefully within time.",
            "education_level_id": env.ids["class4_id"],
            "subject_id": env.ids["subj_math_id"],
            "topic_id": env.ids["topic1_id"],
            "quiz_level": "primary",
            "quiz_mode": "standard",
            "max_attempts": 3,
            "show_answers_after_submit": True,
            "publication_status": "published",
        },
    )
    assert ass_resp.status_code == 201
    ass_id = ass_resp.json()["data"]["id"]

    q = c.post(
        f"/api/v1/admin/assessments/{ass_id}/questions",
        headers=admin_headers,
        json={
            "topic_id": env.ids["topic1_id"],
            "question_order": 1,
            "question_type": "true_false",
            "prompt": "1/2 equals 2/4.",
            "explanation": "Multiplying numerator and denominator by 2 gives 2/4.",
            "points": 5.0,
            "options": [
                {"option_order": 1, "option_text": "True", "is_correct": True},
                {"option_order": 2, "option_text": "False", "is_correct": False},
            ],
        },
    ).json()["data"]
    q_id = q["id"]
    true_opt_id = q["options"][0]["id"]

    # Filter assessments by experience_group and topic_id
    filtered = c.get(f"/api/v1/assessments?experience_group=nursery_to_5&topic_id={env.ids['topic1_id']}")
    assert filtered.status_code == 200
    assert [a["id"] for a in filtered.json()["items"]] == [ass_id]

    # Unanswered auto-submit (answers: []) succeeds cleanly with 0% score
    start1 = c.post(f"/api/v1/assessments/{ass_id}/start", headers=s1_headers)
    assert start1.status_code == 201
    r1_id = start1.json()["data"]["result_id"]

    empty_sub = c.post(
        f"/api/v1/assessments/{ass_id}/submit",
        headers=s1_headers,
        json={"result_id": r1_id, "time_taken_seconds": 60, "answers": []},
    )
    assert empty_sub.status_code == 200
    assert empty_sub.json()["data"]["score_percent"] == 0.0
    assert empty_sub.json()["data"]["passed"] is False

    # Duplicate question_id in answers rejected cleanly -> 422
    start2 = c.post(f"/api/v1/assessments/{ass_id}/start", headers=s1_headers)
    r2_id = start2.json()["data"]["result_id"]
    dup_sub = c.post(
        f"/api/v1/assessments/{ass_id}/submit",
        headers=s1_headers,
        json={
            "result_id": r2_id,
            "answers": [
                {"question_id": q_id, "selected_option_id": true_opt_id},
                {"question_id": q_id, "selected_option_id": true_opt_id},
            ],
        },
    )
    assert dup_sub.status_code == 422

    # Valid submit on attempt 2 -> 100%, and GET /assessments/results/{result_id} returns feedback
    ok_sub = c.post(
        f"/api/v1/assessments/{ass_id}/submit",
        headers=s1_headers,
        json={
            "result_id": r2_id,
            "time_taken_seconds": 12,
            "answers": [{"question_id": q_id, "selected_option_id": true_opt_id}],
        },
    )
    assert ok_sub.status_code == 200
    assert ok_sub.json()["data"]["score_percent"] == 100.0

    detail = c.get(f"/api/v1/assessments/results/{r2_id}", headers=s1_headers)
    assert detail.status_code == 200
    assert detail.json()["data"]["score_percent"] == 100.0
    assert len(detail.json()["data"]["feedback"]) == 1
    assert detail.json()["data"]["feedback"][0]["explanation"] is not None

    # Result isolation: student2 and parent cannot read student1's /results/{result_id}
    assert c.get(f"/api/v1/assessments/results/{r2_id}", headers=s2_headers).status_code == 403
    assert c.get(f"/api/v1/assessments/results/{r2_id}", headers=parent_headers).status_code == 403
    assert c.get(f"/api/v1/assessments/results/{uuid.uuid4()}", headers=s1_headers).status_code == 404


def test_topic_and_subject_progress_and_consolidated_student_dashboard(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    s2_headers = {"Authorization": f"Bearer {env.tokens['student2']}"}
    parent_headers = {"Authorization": f"Bearer {env.tokens['parent1']}"}

    # Seed published Class 4 resource (with private storage path) & bookmark for Student 1
    mat = c.post(
        "/api/v1/admin/resources",
        headers=admin_headers,
        json={
            "title": "Class 4 Fractions Guide",
            "education_level_id": env.ids["class4_id"],
            "subject_id": env.ids["subj_math_id"],
            "chapter_id": env.ids["chap1_id"],
            "topic_id": env.ids["topic1_id"],
            "resource_type": "pdf_note",
            "storage_bucket": "learning-materials",
            "storage_path": "class4/fractions_guide.pdf",
            "publication_status": "published",
        },
    ).json()["data"]
    assert c.post(f"/api/v1/resources/{mat['id']}/bookmark", headers=s1_headers).status_code == 201

    # Topic progress: first in_progress, then updated idempotently to completed (no duplicate row)
    tp1 = c.post(
        f"/api/v1/progress/topics/{env.ids['topic1_id']}/complete",
        headers=s1_headers,
        json={"status": "in_progress", "completion_percent": 40, "time_spent_seconds": 90},
    )
    assert tp1.status_code == 200
    assert tp1.json()["data"]["status"] == "in_progress"

    tp2 = c.post(
        f"/api/v1/progress/topics/{env.ids['topic1_id']}/complete",
        headers=s1_headers,
        json={"status": "completed", "completion_percent": 100, "time_spent_seconds": 210},
    )
    assert tp2.status_code == 200
    assert tp2.json()["data"]["status"] == "completed"

    topics_list = c.get(f"/api/v1/progress/topics?subject_id={env.ids['subj_math_id']}", headers=s1_headers)
    assert topics_list.status_code == 200
    assert len(topics_list.json()["data"]) == 1
    assert topics_list.json()["data"][0]["status"] == "completed"

    # Subject list & detail
    subjs = c.get("/api/v1/progress/subjects", headers=s1_headers)
    assert subjs.status_code == 200
    assert len(subjs.json()["data"]) == 1
    assert subjs.json()["data"][0]["subject_name"] == "Mathematics"
    assert subjs.json()["data"][0]["completed_topics"] == 1

    subj_det = c.get(f"/api/v1/progress/subjects/{env.ids['subj_math_id']}", headers=s1_headers)
    assert subj_det.status_code == 200
    assert subj_det.json()["data"]["completed_topics"] == 1
    assert subj_det.json()["data"]["chapters_count"] == 1
    assert subj_det.json()["data"]["total_topics"] == 1
    assert c.get(f"/api/v1/progress/subjects/{uuid.uuid4()}", headers=s1_headers).status_code == 404

    # Progress dashboard endpoint reflects real metrics
    pdash = c.get("/api/v1/progress/dashboard", headers=s1_headers)
    assert pdash.status_code == 200
    assert pdash.json()["data"]["total_subjects"] == 1
    assert pdash.json()["data"]["completed_topics_count"] == 1
    assert pdash.json()["data"]["topics_in_progress_count"] == 0

    # Consolidated GET /api/v1/student/dashboard returns full student state cleanly
    sdash = c.get(f"/api/v1/student/dashboard?student_id={env.ids['student2_id']}", headers=s1_headers)
    assert sdash.status_code == 200
    body = sdash.json()["data"]
    assert body["profile"]["id"] == env.ids["student1_id"]
    assert body["experience_group"] == "nursery_to_5"
    assert body["needs_education_setup"] is False
    assert [s["name"] for s in body["available_subjects"]] == ["Mathematics"]
    assert body["progress_summary"]["completed_topics_count"] == 1
    assert len(body["bookmarks"]) == 1
    assert len(body["recommended_resources"]) == 1
    assert body["recommended_resources"][0]["has_downloadable_file"] is True
    assert body["recommended_resources"][0]["storage_path"] is None

    # Isolation: Student 2 sees own PUC Science subjects and zero Student 1 topics/bookmarks
    s2_dash = c.get("/api/v1/student/dashboard", headers=s2_headers)
    assert s2_dash.status_code == 200
    s2_body = s2_dash.json()["data"]
    assert s2_body["profile"]["id"] == env.ids["student2_id"]
    assert s2_body["experience_group"] == "puc"
    assert [s["name"] for s in s2_body["available_subjects"]] == ["Physics"]
    assert s2_body["bookmarks"] == []
    assert s2_body["progress_summary"]["completed_topics_count"] == 0

    # Unconfigured student dashboard handles missing education_level_id gracefully
    empty_reg = c.post(
        "/api/v1/auth/register",
        json={"full_name": "Fresh Learner", "email": "fresh@example.com", "password": "Password123"},
    )
    assert empty_reg.status_code == 201
    fresh_uid = empty_reg.json()["data"]["user"]["id"]
    fresh_jwt = make_jwt(user_id=fresh_uid, email="fresh@example.com", role="student")
    fresh_headers = {"Authorization": f"Bearer {fresh_jwt}"}
    fresh_dash = c.get("/api/v1/student/dashboard", headers=fresh_headers)
    assert fresh_dash.status_code == 200
    assert fresh_dash.json()["data"]["needs_education_setup"] is True
    assert fresh_dash.json()["data"]["available_subjects"] == []

    # Non-students & unauthenticated denied
    assert c.get("/api/v1/student/dashboard").status_code == 401
    assert c.get("/api/v1/student/dashboard", headers=parent_headers).status_code == 403
    assert c.get("/api/v1/student/dashboard", headers=admin_headers).status_code == 403


def test_ai_tutor_timeout_error_handling_and_history_privacy(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    s2_headers = {"Authorization": f"Bearer {env.tokens['student2']}"}

    env.settings.AI_SERVICE_URL = "https://ai.anviksha.internal/v1/tutor"
    env.settings.AI_PROVIDER_API_KEY = "backend-secret-key"

    # Timeout -> clean 504 AI_SERVICE_TIMEOUT without leaking internal secrets
    with patch("app.services.ai_tutor_service.httpx.post", side_effect=httpx.ReadTimeout("timeout")):
        timed = c.post("/api/v1/ai-tutor/ask", headers=s1_headers, json={"question": "Explain equivalent fractions"})
        assert timed.status_code == 504
        assert timed.json()["error"]["code"] == "AI_SERVICE_TIMEOUT"
        assert "backend-secret-key" not in timed.text

    # HTTP 500 upstream -> 502 EXTERNAL_SERVICE_ERROR
    with patch(
        "app.services.ai_tutor_service.httpx.post",
        return_value=type("Resp", (), {"status_code": 500})(),
    ):
        err = c.post("/api/v1/ai-tutor/ask", headers=s1_headers, json={"question": "Explain fractions"})
        assert err.status_code == 502
        assert err.json()["error"]["code"] == "EXTERNAL_SERVICE_ERROR"

    # Successful ask records interaction visible ONLY to owning student via GET /ai-tutor/history
    with patch("app.services.ai_tutor_service.httpx.post") as mock_post:
        mock_post.return_value = type(
            "Resp",
            (),
            {
                "status_code": 200,
                "json": lambda self: {"answer": "1/2 equals 2/4!", "suggested_follow_ups": ["Try 1/3"]},
            },
        )()
        ok = c.post(
            "/api/v1/ai-tutor/ask",
            headers=s1_headers,
            json={"question": "What is 1/2?", "subject_id": env.ids["subj_math_id"], "language": "en"},
        )
        assert ok.status_code == 200

    hist1 = c.get("/api/v1/ai-tutor/history", headers=s1_headers)
    assert hist1.status_code == 200
    assert len(hist1.json()["data"]) == 1
    assert hist1.json()["data"][0]["response_text"] == "1/2 equals 2/4!"

    assert c.get("/api/v1/ai-tutor/history", headers=s2_headers).json()["data"] == []

    # Revoked ai_tutor_usage consent prevents storing new AI history & hides stored history
    env.manager.db["parent_consents"].append(
        {
            "id": str(uuid.uuid4()),
            "parent_id": env.ids["parent1_id"],
            "student_id": env.ids["student1_id"],
            "consent_type": "ai_tutor_usage",
            "consent_status": "revoked",
        }
    )
    with patch("app.services.ai_tutor_service.httpx.post") as mock_post:
        mock_post.return_value = type(
            "Resp",
            (),
            {"status_code": 200, "json": lambda self: {"answer": "Transient answer", "suggested_follow_ups": []}},
        )()
        res_no_store = c.post("/api/v1/ai-tutor/ask", headers=s1_headers, json={"question": "What is 2+2?"})
        assert res_no_store.status_code == 200
        assert res_no_store.json()["data"]["interaction_id"] is None

    assert c.get("/api/v1/ai-tutor/history", headers=s1_headers).json()["data"] == []


def test_openapi_includes_all_final_student_backend_routes(fake_db_and_client):
    c = fake_db_and_client.client
    schema = c.get("/openapi.json")
    assert schema.status_code == 200
    paths = schema.json()["paths"]

    for expected in (
        "/api/v1/auth/register",
        "/api/v1/auth/login",
        "/api/v1/auth/logout",
        "/api/v1/auth/refresh",
        "/api/v1/auth/forgot-password",
        "/api/v1/auth/reset-password",
        "/api/v1/users/me",
        "/api/v1/student/dashboard",
        "/api/v1/assessments/results/{result_id}",
        "/api/v1/progress/me",
        "/api/v1/progress/dashboard",
        "/api/v1/progress/subjects",
        "/api/v1/progress/subjects/{subject_id}",
        "/api/v1/progress/topics",
        "/api/v1/progress/topics/{topic_id}/complete",
        "/api/v1/ai-tutor/ask",
        "/api/v1/ai-tutor/history",
    ):
        assert expected in paths, f"Missing OpenAPI route: {expected}"
    assert "patch" in paths["/api/v1/users/me"]
