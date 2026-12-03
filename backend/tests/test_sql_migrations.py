"""Static validation tests for PostgreSQL migrations, RLS policies, and seed SQL."""

from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
SCHEMA_SQL = REPO_ROOT / "database" / "migrations" / "001_initial_schema.sql"
RLS_SQL = REPO_ROOT / "database" / "policies" / "002_rls_policies.sql"
SEED_SQL = REPO_ROOT / "database" / "seed" / "003_seed_education_structure.sql"


REQUIRED_TABLES = [
    "profiles",
    "parent_child_relationships",
    "parent_consents",
    "education_levels",
    "education_boards",
    "academic_streams",
    "courses",
    "subjects",
    "chapters",
    "topics",
    "resource_categories",
    "learning_materials",
    "resource_bookmarks",
    "assessments",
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
]


def test_migration_files_exist():
    assert SCHEMA_SQL.is_file()
    assert RLS_SQL.is_file()
    assert SEED_SQL.is_file()


def test_all_required_tables_and_idempotency_present():
    sql = SCHEMA_SQL.read_text(encoding="utf-8")
    for table in REQUIRED_TABLES:
        assert f"CREATE TABLE IF NOT EXISTS public.{table}" in sql, f"Missing table: {table}"
    assert "CREATE OR REPLACE FUNCTION public.handle_new_auth_user()" in sql
    assert "safe_role := 'student';" in sql
    assert "SET search_path = public" in sql
    # Fix 1: PostgreSQL 15+ NULLS NOT DISTINCT uniqueness on subjects
    assert "UNIQUE NULLS NOT DISTINCT (code, education_level_id, board_id, stream_id)" in sql
    assert "NOT i.indnullsnotdistinct" in sql


def test_rls_enabled_on_every_table_and_escalation_guards_exist():
    rls = RLS_SQL.read_text(encoding="utf-8")
    for table in REQUIRED_TABLES:
        assert f"ALTER TABLE public.{table} ENABLE ROW LEVEL SECURITY;" in rls, f"Missing RLS on {table}"
    assert "CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()" in rls
    assert "NEW.email IS DISTINCT FROM OLD.email" in rls
    assert "CREATE OR REPLACE FUNCTION public.guard_parent_child_verification()" in rls

    # Fix 2: security_invoker views, anon revoked, SELECT granted only to authenticated
    assert "CREATE OR REPLACE VIEW public.public_questions\nWITH (security_invoker = true) AS" in rls
    assert "CREATE OR REPLACE VIEW public.public_answer_options\nWITH (security_invoker = true) AS" in rls
    assert "REVOKE ALL ON public.public_questions FROM PUBLIC, anon;" in rls
    assert "REVOKE ALL ON public.public_answer_options FROM PUBLIC, anon;" in rls
    assert "GRANT SELECT ON public.public_questions TO authenticated;" in rls
    assert "GRANT SELECT ON public.public_answer_options TO authenticated;" in rls
    assert "CREATE POLICY questions_admin_only" in rls
    assert "CREATE POLICY answer_options_admin_only" in rls

    # Fix 3: Parent-child immutable column protection
    for immutable_col in (
        "NEW.parent_id IS DISTINCT FROM OLD.parent_id",
        "NEW.student_id IS DISTINCT FROM OLD.student_id",
        "NEW.verification_code_hash IS DISTINCT FROM OLD.verification_code_hash",
        "NEW.verified_by IS DISTINCT FROM OLD.verified_by",
        "NEW.verified_at IS DISTINCT FROM OLD.verified_at",
    ):
        assert immutable_col in rls, f"Missing immutable guard for {immutable_col}"

    normalized = " ".join(rls.split())
    # Private storage buckets by default
    assert "( 'learning-materials', 'learning-materials', FALSE," in normalized
    assert "( 'profile-avatars', 'profile-avatars', FALSE," in normalized
    # Fix 4: Storage read requires published learning_materials row or Admin
    assert "lm.publication_status = 'published'" in rls
    assert "public.is_admin()" in rls


def test_seed_covers_three_learning_experiences_and_no_fake_urls():
    seed = SEED_SQL.read_text(encoding="utf-8")
    for code in ("NURSERY", "LKG", "UKG", "CLASS_1", "CLASS_5", "CLASS_6", "CLASS_10", "PUC_1", "PUC_2"):
        assert f"'{code}'" in seed
    for stream in ("SCIENCE", "COMMERCE", "ARTS"):
        assert f"'{stream}'" in seed
    # Fix 1: Seed subjects explicitly conflict against the NULLS NOT DISTINCT constraint
    assert seed.count("ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING;") == 8
    assert "http://" not in seed.lower() and "https://" not in seed.lower()


def test_sql_structural_sanity_and_migration_order():
    for path in (SCHEMA_SQL, RLS_SQL, SEED_SQL):
        text = path.read_text(encoding="utf-8")
        # Balanced $$ dollar-quote blocks and parentheses sanity
        assert text.count("$$") % 2 == 0, f"Unbalanced $$ block in {path.name}"
        assert text.count("(") == text.count(")"), f"Unbalanced parentheses in {path.name}"
    # Migration ordering: 001 defines tables/triggers before 002 references them and 003 seeds them
    schema_text = SCHEMA_SQL.read_text(encoding="utf-8")
    rls_text = RLS_SQL.read_text(encoding="utf-8")
    seed_text = SEED_SQL.read_text(encoding="utf-8")
    assert "CREATE TABLE IF NOT EXISTS public.subjects" in schema_text
    assert "CREATE POLICY materials_read_published_or_admin" in rls_text
    assert "INSERT INTO public.education_levels" in seed_text
