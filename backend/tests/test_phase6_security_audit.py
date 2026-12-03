"""Phase 6 security audit, RBAC isolation, storage, and remediation SQL tests."""

from pathlib import Path
from types import SimpleNamespace
import uuid

from tests.conftest import make_jwt


REPO_ROOT = Path(__file__).resolve().parents[2]
AUDIT_SQL = REPO_ROOT / "database" / "audits" / "004_readonly_security_audit.sql"
REMEDIATION_SQL = REPO_ROOT / "database" / "migrations" / "004_phase6_security_hardening_remediation.sql"


def test_phase6_audit_and_remediation_sql_scripts_are_safe_and_complete():
    assert AUDIT_SQL.is_file()
    assert REMEDIATION_SQL.is_file()

    audit_text = AUDIT_SQL.read_text(encoding="utf-8")
    # Read-only audit must never execute GRANT, REVOKE, ALTER, DROP, DELETE, or TRUNCATE statements
    for forbidden in ("GRANT ", "REVOKE ", "ALTER TABLE", "DROP TABLE", "DELETE FROM", "TRUNCATE "):
        assert forbidden not in audit_text.upper()

    rem_text = REMEDIATION_SQL.read_text(encoding="utf-8")
    upper_rem = rem_text.upper()

    # Must revoke excessive privileges (including TRUNCATE/REFERENCES/TRIGGER via REVOKE ALL)
    assert "REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA PUBLIC FROM PUBLIC, ANON, AUTHENTICATED;" in upper_rem
    assert "REVOKE CREATE ON SCHEMA PUBLIC FROM PUBLIC, ANON, AUTHENTICATED;" in upper_rem
    assert "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA PUBLIC TO SERVICE_ROLE;" in upper_rem
    assert "GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA PUBLIC TO SERVICE_ROLE;" in upper_rem

    # Must NEVER contain destructive data commands
    for destructive in ("DROP TABLE", "TRUNCATE TABLE", "TRUNCATE public", "DELETE FROM"):
        assert destructive.upper() not in upper_rem

    # Sensitive tables must force RLS and stay hidden from anon
    for sensitive in (
        "profiles",
        "parent_child_relationships",
        "parent_consents",
        "questions",
        "answer_options",
        "assessment_results",
        "student_answers",
        "learning_progress",
        "topic_mastery",
        "ai_recommendations",
        "user_activity",
        "ai_tutor_interactions",
        "platform_moderation_settings",
    ):
        assert f"ALTER TABLE public.{sensitive} FORCE ROW LEVEL SECURITY;" in rem_text

    # Answer keys and moderation settings must be explicitly revoked from PUBLIC, anon, authenticated
    assert "public.questions,\n    public.answer_options,\n    public.platform_moderation_settings" in rem_text
    assert "FROM PUBLIC, anon, authenticated;" in rem_text

    # Storage helper and policy must preserve private published-only reads
    assert "CREATE OR REPLACE FUNCTION public.is_published_learning_material_object" in rem_text
    assert "SET search_path = public" in rem_text


def test_anonymous_cannot_access_private_student_parent_or_admin_routes(fake_db_and_client):
    c = fake_db_and_client.client

    # Anonymous cannot access private profiles, progress, assessments questions/results, AI tutor, or admin
    for method, path in [
        ("GET", "/api/v1/profiles/me"),
        ("GET", "/api/v1/users/me"),
        ("GET", "/api/v1/progress/me"),
        ("GET", "/api/v1/assessments/results/me"),
        ("GET", "/api/v1/parents/me/children"),
        ("GET", "/api/v1/resources/bookmarks/me"),
        ("GET", "/api/v1/admin/overview"),
        ("GET", "/api/v1/admin/users"),
    ]:
        resp = c.request(method, path)
        assert resp.status_code == 401, f"Expected 401 for anonymous {method} {path}, got {resp.status_code}"

    # Anonymous CAN query public education catalog and published resource list
    assert c.get("/api/v1/education/catalog").status_code == 200
    assert c.get("/api/v1/resources").status_code == 200


def test_student_isolation_and_answer_key_protection(fake_db_and_client):
    env = fake_db_and_client
    c = env.client
    s1_headers = {"Authorization": f"Bearer {env.tokens['student1']}"}
    s2_headers = {"Authorization": f"Bearer {env.tokens['student2']}"}
    admin_headers = {"Authorization": f"Bearer {env.tokens['admin1']}"}

    # Seed published assessment + question + option via admin
    ass = c.post(
        "/api/v1/admin/assessments",
        headers=admin_headers,
        json={
            "title": "Security Check Quiz",
            "education_level_id": env.ids["class4_id"],
            "quiz_level": "primary",
            "quiz_mode": "standard",
            "publication_status": "published",
        },
    ).json()["data"]
    q = c.post(
        f"/api/v1/admin/assessments/{ass['id']}/questions",
        headers=admin_headers,
        json={
            "question_order": 1,
            "question_type": "mcq",
            "prompt": "2 + 2 = ?",
            "correct_answer_text": "4",
            "options": [
                {"option_order": 1, "option_text": "4", "is_correct": True},
                {"option_order": 2, "option_text": "5", "is_correct": False},
            ],
        },
    ).json()["data"]

    # Student 1 gets questions without answer key
    q_resp = c.get(f"/api/v1/assessments/{ass['id']}/questions", headers=s1_headers)
    assert q_resp.status_code == 200
    assert "correct_answer_text" not in q_resp.json()["data"][0]
    for opt in q_resp.json()["data"][0]["options"]:
        assert "is_correct" not in opt

    # Student 1 completes assessment; Student 2's results remain empty (strict isolation)
    opt_id = q["options"][0]["id"]
    c.post(
        f"/api/v1/assessments/{ass['id']}/submit",
        headers=s1_headers,
        json={"answers": [{"question_id": q["id"], "selected_option_id": opt_id}]},
    )
    assert len(c.get("/api/v1/assessments/results/me", headers=s1_headers).json()["data"]) == 1
    assert len(c.get("/api/v1/assessments/results/me", headers=s2_headers).json()["data"]) == 0
    assert c.get("/api/v1/parents/student-link-requests/me", headers=s2_headers).status_code == 200

    # Student cannot self-escalate role via forged metadata or profile PATCH
    forged = make_jwt(
        user_id=env.ids["student1_id"],
        email="aarav@example.com",
        app_metadata={"role": "admin"},
        user_metadata={"role": "admin"},
    )
    assert c.get("/api/v1/admin/overview", headers={"Authorization": f"Bearer {forged}"}).status_code == 403
