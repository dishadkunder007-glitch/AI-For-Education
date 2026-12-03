-- ============================================================================
-- ANVIKSHA - 004_phase6_security_hardening_remediation_reviewed.sql
-- INDEPENDENTLY REVIEWED & CORRECTED REMEDIATION SCRIPT (Phase 6.1)
-- PREPARED FOR REVIEW ONLY — DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
--
-- Differences from 004_phase6_security_hardening_remediation.sql:
--   1. Wraps all changes in BEGIN ... COMMIT for atomic, all-or-nothing safety.
--   2. Excludes profiles, parent_child_relationships, and learning_materials
--      from FORCE ROW LEVEL SECURITY (keeps ENABLE ROW LEVEL SECURITY + explicit
--      NO FORCE ROW LEVEL SECURITY) to prevent 42P17 RLS recursion across
--      SECURITY DEFINER helpers and auth signup trigger failures (42501).
--   3. Revokes public_questions and public_answer_options (security_invoker
--      views) from PUBLIC, anon, and authenticated to match the revocation of
--      base tables questions and answer_options (eliminates broken 42501 ACLs).
--   4. Scopes storage_learning_materials_authenticated_read with TO authenticated
--      so anon Storage queries never invoke is_published_learning_material_object,
--      and hardens helper search_path, bucket, role, and traversal checks.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Harden Schema & Default Privileges (prevent future excessive default ACLs)
-- ----------------------------------------------------------------------------
REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;

-- ----------------------------------------------------------------------------
-- 2. Reset Excessive / Stale Table, View & Sequence Grants
--    (Removes TRUNCATE, REFERENCES, TRIGGER and unexpected default privileges)
-- ----------------------------------------------------------------------------
REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3. Grant Backend Service Role Full Table, Sequence & Routine Access
--    (Required because PostgreSQL BYPASSRLS does not bypass missing table GRANTs)
-- ----------------------------------------------------------------------------
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ----------------------------------------------------------------------------
-- 4. Least-Privilege Grants for anon (Public Catalog & Published Metadata Only)
--    RLS restricts rows to is_active = TRUE / publication_status = 'published'.
--    Zero INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, or TRIGGER privileges.
-- ----------------------------------------------------------------------------
GRANT SELECT ON TABLE
    public.education_levels,
    public.education_boards,
    public.academic_streams,
    public.courses,
    public.subjects,
    public.chapters,
    public.topics,
    public.resource_categories,
    public.learning_materials,
    public.assessments
TO anon;

-- ----------------------------------------------------------------------------
-- 5. Least-Privilege Grants for authenticated (Enforced by RLS + Triggers)
-- ----------------------------------------------------------------------------
-- 5a. Read-only curriculum and published resources/assessments
GRANT SELECT ON TABLE
    public.education_levels,
    public.education_boards,
    public.academic_streams,
    public.courses,
    public.subjects,
    public.chapters,
    public.topics,
    public.resource_categories,
    public.learning_materials,
    public.assessments
TO authenticated;

-- 5b. Server-computed grading & mastery tables (students/parents read-only; service_role writes)
GRANT SELECT ON TABLE
    public.assessment_results,
    public.student_answers,
    public.topic_mastery
TO authenticated;

-- 5c. User profile (trigger blocks role, account_status, and email modifications)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- 5d. Family linking & parental consent (trigger blocks self-verification & immutable fields)
GRANT SELECT, INSERT, UPDATE ON TABLE public.parent_child_relationships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.parent_consents TO authenticated;

-- 5e. Student interactive tables (RLS restricts strictly to auth.uid())
GRANT SELECT, INSERT, DELETE ON TABLE public.resource_bookmarks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.learning_progress TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.ai_recommendations TO authenticated;
GRANT SELECT, INSERT ON TABLE public.user_activity TO authenticated;
GRANT SELECT, INSERT ON TABLE public.ai_tutor_interactions TO authenticated;

-- Explicitly ensure answer keys, moderation settings, and security_invoker
-- question views remain inaccessible to PUBLIC, anon, and authenticated.
-- Students receive sanitized questions via FastAPI /api/v1/assessments/{id}/questions.
REVOKE ALL PRIVILEGES ON TABLE
    public.questions,
    public.answer_options,
    public.platform_moderation_settings
FROM PUBLIC, anon, authenticated;

REVOKE ALL PRIVILEGES ON TABLE
    public.public_questions,
    public.public_answer_options
FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. RLS Enforcement on User-Sensitive & Protected Tables
--    - Standard ENABLE ROW LEVEL SECURITY (NO FORCE) is kept on profiles,
--      parent_child_relationships, and learning_materials so SECURITY DEFINER
--      helpers and auth triggers avoid recursive RLS deadlocks or signup failure
--      if the table owner lacks BYPASSRLS.
--    - FORCE ROW LEVEL SECURITY is applied to non-helper sensitive tables.
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles NO FORCE ROW LEVEL SECURITY;

ALTER TABLE public.parent_child_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_child_relationships NO FORCE ROW LEVEL SECURITY;

ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials NO FORCE ROW LEVEL SECURITY;

ALTER TABLE public.parent_consents FORCE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks FORCE ROW LEVEL SECURITY;
ALTER TABLE public.assessments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.questions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.answer_options FORCE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results FORCE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress FORCE ROW LEVEL SECURITY;
ALTER TABLE public.topic_mastery FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tutor_interactions FORCE ROW LEVEL SECURITY;
ALTER TABLE public.platform_moderation_settings FORCE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 7. Lock Down Helper & Trigger Function EXECUTE Grants
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_profile_sensitive_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_parent_child_verification() FROM PUBLIC, anon, authenticated;

-- Restrict family-check and role-lookup RPC helpers from PUBLIC and anon
REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_verified_parent_of(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_parent_of(UUID) TO authenticated, service_role;

-- is_admin() is referenced by public catalog/published RLS policies and safely
-- returns FALSE when auth.uid() IS NULL.
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 8. Hardened Storage Helper & Policy (Fixes Cross-Bucket 42501 / Evaluation Risk)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_published_learning_material_object(object_bucket TEXT, object_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
    SELECT
        COALESCE(auth.role(), '') IN ('authenticated', 'service_role')
        AND object_bucket = 'learning-materials'
        AND NULLIF(btrim(object_name), '') IS NOT NULL
        AND position('..' in object_name) = 0
        AND EXISTS (
            SELECT 1
            FROM public.learning_materials lm
            WHERE lm.storage_path = object_name
              AND COALESCE(NULLIF(btrim(lm.storage_bucket), ''), 'learning-materials') = 'learning-materials'
              AND lm.publication_status = 'published'
        );
$$;

REVOKE ALL ON FUNCTION public.is_published_learning_material_object(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_published_learning_material_object(TEXT, TEXT) TO authenticated, service_role;

DROP POLICY IF EXISTS storage_learning_materials_authenticated_read ON storage.objects;
CREATE POLICY storage_learning_materials_authenticated_read
ON storage.objects FOR SELECT
TO authenticated
USING (
    bucket_id = 'learning-materials'
    AND (
        public.is_admin()
        OR public.is_published_learning_material_object(bucket_id, name)
    )
);

COMMIT;
