-- ============================================================================
-- ANVIKSHA - 004_phase6_security_hardening_remediation.sql
-- PREPARED FOR REVIEW ONLY — DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
--
-- Idempotent, least-privilege remediation script for Phase 6 findings:
--   1. Revokes excessive privileges (including TRUNCATE, REFERENCES, TRIGGER)
--      from PUBLIC, anon, and authenticated across all public tables & defaults.
--   2. Grants service_role full table/sequence/routine privileges required by
--      backend admin, auth provisioning, grading, and analytics workflows.
--   3. Grants anon strict SELECT-only access to public curriculum/catalog tables
--      and published materials/assessments (filtered by RLS).
--   4. Grants authenticated users least-privilege DML strictly matching RLS and
--      application workflows (no direct writes to scores, answer keys, or mastery).
--   5. Enforces FORCE ROW LEVEL SECURITY on user-sensitive tables.
--   6. Locks down helper RPC execution and fixes Storage cross-bucket check.
-- ============================================================================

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
-- 2. Reset Excessive / Stale Table & View Grants (removes TRUNCATE/REFERENCES/TRIGGER)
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
--    Row Level Security continues filtering rows to is_active = TRUE / published.
--    ZERO INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER privileges!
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
-- 5a. Read-only curriculum, published resources, and safe views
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
    public.assessments,
    public.public_questions,
    public.public_answer_options
TO authenticated;

-- 5b. Server-computed grading & mastery tables (students/parents read-only; backend service_role writes)
GRANT SELECT ON TABLE
    public.assessment_results,
    public.student_answers,
    public.topic_mastery
TO authenticated;

-- 5c. User profile (trigger blocks role, account_status, email changes)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- 5d. Family linking & parental consent (trigger blocks self-verification & immutable column edits)
GRANT SELECT, INSERT, UPDATE ON TABLE public.parent_child_relationships TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.parent_consents TO authenticated;

-- 5e. Student interactive tables (RLS restricts strictly to auth.uid())
GRANT SELECT, INSERT, DELETE ON TABLE public.resource_bookmarks TO authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.learning_progress TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.ai_recommendations TO authenticated;
GRANT SELECT, INSERT ON TABLE public.user_activity TO authenticated;
GRANT SELECT, INSERT ON TABLE public.ai_tutor_interactions TO authenticated;

-- Explicitly ensure answer keys and admin moderation settings stay inaccessible to anon & authenticated
REVOKE ALL PRIVILEGES ON TABLE
    public.questions,
    public.answer_options,
    public.platform_moderation_settings
FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. Force RLS on User-Sensitive & Protected Tables
--    (service_role retains BYPASSRLS; table-owner non-bypass roles cannot skip RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.parent_child_relationships FORCE ROW LEVEL SECURITY;
ALTER TABLE public.parent_consents FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials FORCE ROW LEVEL SECURITY;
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
-- 7. Function Execution Privileges & Safe Storage Material Helper
-- ----------------------------------------------------------------------------
-- Trigger functions should not be callable as general RPCs by anon/authenticated
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_profile_sensitive_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_parent_child_verification() FROM PUBLIC, anon, authenticated;

-- Restrict family-check and role-lookup RPC helpers from anon
REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.is_verified_parent_of(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_verified_parent_of(UUID) TO authenticated, service_role;

-- is_admin() is referenced inside public catalog RLS policies evaluated during anon SELECTs;
-- it safely checks auth.uid() and returns FALSE for anon without exposing any data.
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- Safe Storage helper so profile-avatars queries by authenticated/anon never trip over
-- learning_materials table privileges when PostgreSQL evaluates storage.objects policies.
CREATE OR REPLACE FUNCTION public.is_published_learning_material_object(object_bucket TEXT, object_name TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.learning_materials lm
        WHERE lm.storage_path = object_name
          AND COALESCE(lm.storage_bucket, 'learning-materials') = object_bucket
          AND lm.publication_status = 'published'
    );
$$;

REVOKE ALL ON FUNCTION public.is_published_learning_material_object(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_published_learning_material_object(TEXT, TEXT) TO authenticated, service_role;

DROP POLICY IF EXISTS storage_learning_materials_authenticated_read ON storage.objects;
CREATE POLICY storage_learning_materials_authenticated_read
ON storage.objects FOR SELECT
USING (
    bucket_id = 'learning-materials'
    AND (
        public.is_admin()
        OR (
            auth.role() = 'authenticated'
            AND public.is_published_learning_material_object(bucket_id, name)
        )
    )
);
