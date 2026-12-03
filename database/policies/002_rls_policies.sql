-- ============================================================================
-- ANVIKSHA - 002_rls_policies.sql
-- Row Level Security (RLS), privilege-escalation guards, and Storage policies.
-- Idempotent and safe to re-run.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Security-Definer Helper Functions (search_path locked to public)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'admin'
          AND account_status = 'active'
    );
$$;

CREATE OR REPLACE FUNCTION public.is_verified_parent_of(target_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.parent_child_relationships pcr
        JOIN public.profiles parent_p ON parent_p.id = pcr.parent_id
        WHERE pcr.parent_id = auth.uid()
          AND pcr.student_id = target_student_id
          AND pcr.verification_status = 'verified'
          AND pcr.revoked_at IS NULL
          AND parent_p.role = 'parent'
          AND parent_p.account_status = 'active'
    );
$$;

-- ----------------------------------------------------------------------------
-- 2. Database Triggers Preventing Client-Side Privilege Escalation
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.role() = 'service_role' OR public.is_admin() THEN
        RETURN NEW;
    END IF;

    IF NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Unauthorized: users cannot modify their own role.';
    END IF;

    IF NEW.account_status IS DISTINCT FROM OLD.account_status THEN
        RAISE EXCEPTION 'Unauthorized: users cannot modify their own account_status.';
    END IF;

    IF NEW.email IS DISTINCT FROM OLD.email THEN
        RAISE EXCEPTION 'Unauthorized: email must be updated through Supabase Auth.';
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_sensitive ON public.profiles;
CREATE TRIGGER trg_profiles_guard_sensitive
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_profile_sensitive_columns();

CREATE OR REPLACE FUNCTION public.guard_parent_child_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    IF auth.role() = 'service_role' OR public.is_admin() THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.parent_id <> auth.uid() THEN
            RAISE EXCEPTION 'Unauthorized: parent_id must match authenticated user.';
        END IF;
        IF NEW.verification_status <> 'pending' THEN
            RAISE EXCEPTION 'Unauthorized: new parent-child links must start as pending.';
        END IF;
        IF NEW.verified_by IS NOT NULL OR NEW.verified_at IS NOT NULL THEN
            RAISE EXCEPTION 'Unauthorized: verification metadata cannot be set on creation.';
        END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF NEW.parent_id IS DISTINCT FROM OLD.parent_id THEN
            RAISE EXCEPTION 'Unauthorized: parent_id is immutable.';
        END IF;
        IF NEW.student_id IS DISTINCT FROM OLD.student_id THEN
            RAISE EXCEPTION 'Unauthorized: student_id is immutable.';
        END IF;
        IF NEW.verification_code_hash IS DISTINCT FROM OLD.verification_code_hash THEN
            RAISE EXCEPTION 'Unauthorized: verification_code_hash can only be updated by backend/admin.';
        END IF;
        IF NEW.verified_by IS DISTINCT FROM OLD.verified_by THEN
            RAISE EXCEPTION 'Unauthorized: verified_by can only be updated by backend/admin.';
        END IF;
        IF NEW.verified_at IS DISTINCT FROM OLD.verified_at THEN
            RAISE EXCEPTION 'Unauthorized: verified_at can only be updated by backend/admin.';
        END IF;
        IF OLD.parent_id = auth.uid() AND NEW.verification_status = 'verified' AND OLD.verification_status IS DISTINCT FROM 'verified' THEN
            RAISE EXCEPTION 'Unauthorized: parents cannot self-verify relationship requests.';
        END IF;
        IF NEW.verification_status = 'verified' AND OLD.verification_status IS DISTINCT FROM 'verified' THEN
            RAISE EXCEPTION 'Unauthorized: verification_status can only be verified by backend/admin.';
        END IF;
        RETURN NEW;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_parent_child_guard ON public.parent_child_relationships;
CREATE TRIGGER trg_parent_child_guard
    BEFORE INSERT OR UPDATE ON public.parent_child_relationships
    FOR EACH ROW EXECUTE FUNCTION public.guard_parent_child_verification();

-- ----------------------------------------------------------------------------
-- 3. Safe Views with security_invoker = true (strip answer keys & block anon)
-- ----------------------------------------------------------------------------
-- Because questions and answer_options enforce admin-only RLS, security_invoker = true
-- guarantees these views never bypass underlying RLS restrictions.
-- Students fetch sanitized questions through FastAPI (/api/v1/assessments/{id}/questions);
-- Admins retain full access via public.is_admin().
CREATE OR REPLACE VIEW public.public_questions
WITH (security_invoker = true) AS
SELECT
    q.id,
    q.assessment_id,
    q.topic_id,
    q.question_order,
    q.question_type,
    q.prompt,
    q.points,
    q.created_at
FROM public.questions q
JOIN public.assessments a ON a.id = q.assessment_id
WHERE a.publication_status = 'published';

CREATE OR REPLACE VIEW public.public_answer_options
WITH (security_invoker = true) AS
SELECT
    ao.id,
    ao.question_id,
    ao.option_order,
    ao.option_text
FROM public.answer_options ao
JOIN public.questions q ON q.id = ao.question_id
JOIN public.assessments a ON a.id = q.assessment_id
WHERE a.publication_status = 'published';

REVOKE ALL ON public.public_questions FROM PUBLIC, anon;
REVOKE ALL ON public.public_answer_options FROM PUBLIC, anon;
GRANT SELECT ON public.public_questions TO authenticated;
GRANT SELECT ON public.public_answer_options TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. Enable RLS on ALL Application Tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_child_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_streams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answer_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topic_mastery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tutor_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_moderation_settings ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 5. Profiles Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS profiles_select_own_or_verified_parent_or_admin ON public.profiles;
CREATE POLICY profiles_select_own_or_verified_parent_or_admin
ON public.profiles FOR SELECT
USING (
    auth.uid() = id
    OR public.is_verified_parent_of(id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS profiles_insert_self ON public.profiles;
CREATE POLICY profiles_insert_self
ON public.profiles FOR INSERT
WITH CHECK (
    auth.uid() = id
    AND role IN ('student', 'parent')
);

DROP POLICY IF EXISTS profiles_update_self_or_admin ON public.profiles;
CREATE POLICY profiles_update_self_or_admin
ON public.profiles FOR UPDATE
USING (auth.uid() = id OR public.is_admin())
WITH CHECK (auth.uid() = id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 6. Parent-Child & Consent Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS pcr_select_parties_or_admin ON public.parent_child_relationships;
CREATE POLICY pcr_select_parties_or_admin
ON public.parent_child_relationships FOR SELECT
USING (
    auth.uid() = parent_id
    OR auth.uid() = student_id
    OR public.is_admin()
);

DROP POLICY IF EXISTS pcr_insert_parent ON public.parent_child_relationships;
CREATE POLICY pcr_insert_parent
ON public.parent_child_relationships FOR INSERT
WITH CHECK (
    auth.uid() = parent_id
    AND public.current_user_role() = 'parent'
    AND verification_status = 'pending'
);

DROP POLICY IF EXISTS pcr_update_parties_or_admin ON public.parent_child_relationships;
CREATE POLICY pcr_update_parties_or_admin
ON public.parent_child_relationships FOR UPDATE
USING (
    auth.uid() = parent_id
    OR auth.uid() = student_id
    OR public.is_admin()
)
WITH CHECK (
    auth.uid() = parent_id
    OR auth.uid() = student_id
    OR public.is_admin()
);

DROP POLICY IF EXISTS consents_select_parties_or_admin ON public.parent_consents;
CREATE POLICY consents_select_parties_or_admin
ON public.parent_consents FOR SELECT
USING (
    auth.uid() = parent_id
    OR auth.uid() = student_id
    OR public.is_admin()
);

DROP POLICY IF EXISTS consents_manage_parent_or_admin ON public.parent_consents;
CREATE POLICY consents_manage_parent_or_admin
ON public.parent_consents FOR ALL
USING (
    (auth.uid() = parent_id AND public.is_verified_parent_of(student_id))
    OR public.is_admin()
)
WITH CHECK (
    (auth.uid() = parent_id AND public.is_verified_parent_of(student_id))
    OR public.is_admin()
);

-- ----------------------------------------------------------------------------
-- 7. Education Structure & Catalog Policies (Read active/published, Admin write)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS education_levels_read ON public.education_levels;
CREATE POLICY education_levels_read ON public.education_levels FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS education_levels_admin_write ON public.education_levels;
CREATE POLICY education_levels_admin_write ON public.education_levels FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS education_boards_read ON public.education_boards;
CREATE POLICY education_boards_read ON public.education_boards FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS education_boards_admin_write ON public.education_boards;
CREATE POLICY education_boards_admin_write ON public.education_boards FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS academic_streams_read ON public.academic_streams;
CREATE POLICY academic_streams_read ON public.academic_streams FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS academic_streams_admin_write ON public.academic_streams;
CREATE POLICY academic_streams_admin_write ON public.academic_streams FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS courses_read ON public.courses;
CREATE POLICY courses_read ON public.courses FOR SELECT USING (publication_status = 'published' OR public.is_admin());
DROP POLICY IF EXISTS courses_admin_write ON public.courses;
CREATE POLICY courses_admin_write ON public.courses FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS subjects_read ON public.subjects;
CREATE POLICY subjects_read ON public.subjects FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS subjects_admin_write ON public.subjects;
CREATE POLICY subjects_admin_write ON public.subjects FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS chapters_read ON public.chapters;
CREATE POLICY chapters_read ON public.chapters FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS chapters_admin_write ON public.chapters;
CREATE POLICY chapters_admin_write ON public.chapters FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS topics_read ON public.topics;
CREATE POLICY topics_read ON public.topics FOR SELECT USING (is_active = TRUE OR public.is_admin());
DROP POLICY IF EXISTS topics_admin_write ON public.topics;
CREATE POLICY topics_admin_write ON public.topics FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS resource_categories_read ON public.resource_categories;
CREATE POLICY resource_categories_read ON public.resource_categories FOR SELECT USING (TRUE);
DROP POLICY IF EXISTS resource_categories_admin_write ON public.resource_categories;
CREATE POLICY resource_categories_admin_write ON public.resource_categories FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 8. Learning Materials & Bookmarks Policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS materials_read_published_or_admin ON public.learning_materials;
CREATE POLICY materials_read_published_or_admin
ON public.learning_materials FOR SELECT
USING (publication_status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS materials_admin_write ON public.learning_materials;
CREATE POLICY materials_admin_write
ON public.learning_materials FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS bookmarks_own_or_admin ON public.resource_bookmarks;
CREATE POLICY bookmarks_own_or_admin
ON public.resource_bookmarks FOR ALL
USING (auth.uid() = user_id OR public.is_admin())
WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 9. Assessments, Questions (Key Protection!), Results & Student Answers
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS assessments_read_published_or_admin ON public.assessments;
CREATE POLICY assessments_read_published_or_admin
ON public.assessments FOR SELECT
USING (publication_status = 'published' OR public.is_admin());

DROP POLICY IF EXISTS assessments_admin_write ON public.assessments;
CREATE POLICY assessments_admin_write
ON public.assessments FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- Direct access to raw questions & answer_options is restricted to Admin/service_role
-- so students cannot fetch answer keys directly from Supabase REST API.
-- Students fetch sanitized questions through FastAPI (/api/v1/assessments/{id}/questions)
-- or public_questions / public_answer_options views.
DROP POLICY IF EXISTS questions_admin_only ON public.questions;
CREATE POLICY questions_admin_only
ON public.questions FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS answer_options_admin_only ON public.answer_options;
CREATE POLICY answer_options_admin_only
ON public.answer_options FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS results_select_own_parent_admin ON public.assessment_results;
CREATE POLICY results_select_own_parent_admin
ON public.assessment_results FOR SELECT
USING (
    auth.uid() = student_id
    OR public.is_verified_parent_of(student_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS results_admin_write ON public.assessment_results;
CREATE POLICY results_admin_write
ON public.assessment_results FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS student_answers_select_own_parent_admin ON public.student_answers;
CREATE POLICY student_answers_select_own_parent_admin
ON public.student_answers FOR SELECT
USING (
    auth.uid() = student_id
    OR public.is_verified_parent_of(student_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS student_answers_admin_write ON public.student_answers;
CREATE POLICY student_answers_admin_write
ON public.student_answers FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 10. Learning Progress, Topic Mastery, Recommendations, Activity & AI
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS learning_progress_select_own_parent_admin ON public.learning_progress;
CREATE POLICY learning_progress_select_own_parent_admin
ON public.learning_progress FOR SELECT
USING (
    auth.uid() = student_id
    OR public.is_verified_parent_of(student_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS learning_progress_write_own_or_admin ON public.learning_progress;
CREATE POLICY learning_progress_write_own_or_admin
ON public.learning_progress FOR INSERT
WITH CHECK (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS learning_progress_update_own_or_admin ON public.learning_progress;
CREATE POLICY learning_progress_update_own_or_admin
ON public.learning_progress FOR UPDATE
USING (auth.uid() = student_id OR public.is_admin())
WITH CHECK (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS topic_mastery_select_own_parent_admin ON public.topic_mastery;
CREATE POLICY topic_mastery_select_own_parent_admin
ON public.topic_mastery FOR SELECT
USING (
    auth.uid() = student_id
    OR public.is_verified_parent_of(student_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS topic_mastery_admin_write ON public.topic_mastery;
CREATE POLICY topic_mastery_admin_write
ON public.topic_mastery FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS recommendations_select_own_parent_admin ON public.ai_recommendations;
CREATE POLICY recommendations_select_own_parent_admin
ON public.ai_recommendations FOR SELECT
USING (
    auth.uid() = student_id
    OR public.is_verified_parent_of(student_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS recommendations_update_own_or_admin ON public.ai_recommendations;
CREATE POLICY recommendations_update_own_or_admin
ON public.ai_recommendations FOR UPDATE
USING (auth.uid() = student_id OR public.is_admin())
WITH CHECK (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS activity_select_own_parent_admin ON public.user_activity;
CREATE POLICY activity_select_own_parent_admin
ON public.user_activity FOR SELECT
USING (
    auth.uid() = user_id
    OR public.is_verified_parent_of(user_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS activity_insert_own_or_admin ON public.user_activity;
CREATE POLICY activity_insert_own_or_admin
ON public.user_activity FOR INSERT
WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS ai_interactions_select_own_parent_admin ON public.ai_tutor_interactions;
CREATE POLICY ai_interactions_select_own_parent_admin
ON public.ai_tutor_interactions FOR SELECT
USING (
    auth.uid() = student_id
    OR public.is_verified_parent_of(student_id)
    OR public.is_admin()
);

DROP POLICY IF EXISTS ai_interactions_insert_own_or_admin ON public.ai_tutor_interactions;
CREATE POLICY ai_interactions_insert_own_or_admin
ON public.ai_tutor_interactions FOR INSERT
WITH CHECK (auth.uid() = student_id OR public.is_admin());

DROP POLICY IF EXISTS moderation_settings_admin_only ON public.platform_moderation_settings;
CREATE POLICY moderation_settings_admin_only
ON public.platform_moderation_settings FOR ALL
USING (public.is_admin())
WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 11. Supabase Storage Buckets & Policies (Private by Default!)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    (
        'learning-materials',
        'learning-materials',
        FALSE,
        26214400,
        ARRAY['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'audio/mpeg', 'audio/wav', 'video/mp4']
    ),
    (
        'profile-avatars',
        'profile-avatars',
        FALSE,
        5242880,
        ARRAY['image/png', 'image/jpeg', 'image/webp']
    )
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS storage_learning_materials_authenticated_read ON storage.objects;
CREATE POLICY storage_learning_materials_authenticated_read
ON storage.objects FOR SELECT
USING (
    bucket_id = 'learning-materials'
    AND (
        public.is_admin()
        OR (
            auth.role() = 'authenticated'
            AND EXISTS (
                SELECT 1
                FROM public.learning_materials lm
                WHERE lm.storage_path = name
                  AND COALESCE(lm.storage_bucket, 'learning-materials') = bucket_id
                  AND lm.publication_status = 'published'
            )
        )
    )
);

DROP POLICY IF EXISTS storage_learning_materials_admin_write ON storage.objects;
CREATE POLICY storage_learning_materials_admin_write
ON storage.objects FOR ALL
USING (
    bucket_id = 'learning-materials'
    AND public.is_admin()
)
WITH CHECK (
    bucket_id = 'learning-materials'
    AND public.is_admin()
);

DROP POLICY IF EXISTS storage_profile_avatars_own_access ON storage.objects;
CREATE POLICY storage_profile_avatars_own_access
ON storage.objects FOR ALL
USING (
    bucket_id = 'profile-avatars'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
)
WITH CHECK (
    bucket_id = 'profile-avatars'
    AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin())
);
