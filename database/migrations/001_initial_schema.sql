-- ============================================================================
-- ANVIKSHA - 001_initial_schema.sql
-- Idempotent PostgreSQL schema for Supabase.
-- Safe to re-run: uses IF NOT EXISTS and preserves existing data.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- Shared trigger function to maintain updated_at timestamps
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Education Structure Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.education_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    experience_group TEXT NOT NULL CHECK (experience_group IN ('nursery_to_5', 'classes_6_to_10', 'puc')),
    sort_order INTEGER NOT NULL CHECK (sort_order >= 0),
    age_range TEXT,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.education_boards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.academic_streams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. User Profiles & Family Relationships
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'parent', 'admin')),
    date_of_birth DATE,
    age_range TEXT,
    preferred_language TEXT NOT NULL DEFAULT 'en',
    account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'suspended', 'pending_verification')),
    education_level_id UUID REFERENCES public.education_levels(id) ON DELETE SET NULL,
    board_id UUID REFERENCES public.education_boards(id) ON DELETE SET NULL,
    stream_id UUID REFERENCES public.academic_streams(id) ON DELETE SET NULL,
    selected_subjects TEXT[] NOT NULL DEFAULT '{}',
    parent_assisted BOOLEAN NOT NULL DEFAULT FALSE,
    avatar_path TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.parent_child_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    relationship_type TEXT NOT NULL DEFAULT 'guardian' CHECK (relationship_type IN ('mother', 'father', 'guardian', 'other')),
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending', 'verified', 'rejected', 'revoked')),
    verification_code_hash TEXT,
    verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT parent_child_distinct CHECK (parent_id <> student_id),
    CONSTRAINT parent_child_unique UNIQUE (parent_id, student_id)
);

CREATE TABLE IF NOT EXISTS public.parent_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    consent_type TEXT NOT NULL CHECK (consent_type IN ('account_creation', 'ai_tutor_usage', 'data_analytics', 'voice_learning')),
    consent_status TEXT NOT NULL DEFAULT 'pending' CHECK (consent_status IN ('pending', 'granted', 'revoked')),
    notes TEXT,
    consent_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT parent_consent_distinct CHECK (parent_id <> student_id),
    CONSTRAINT parent_consent_unique UNIQUE (parent_id, student_id, consent_type)
);

-- ----------------------------------------------------------------------------
-- 3. Courses, Subjects, Chapters, Topics
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.courses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    education_level_id UUID NOT NULL REFERENCES public.education_levels(id) ON DELETE RESTRICT,
    board_id UUID REFERENCES public.education_boards(id) ON DELETE SET NULL,
    stream_id UUID REFERENCES public.academic_streams(id) ON DELETE SET NULL,
    language TEXT NOT NULL DEFAULT 'en',
    publication_status TEXT NOT NULL DEFAULT 'published' CHECK (publication_status IN ('draft', 'pending_review', 'published', 'archived')),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    education_level_id UUID NOT NULL REFERENCES public.education_levels(id) ON DELETE RESTRICT,
    board_id UUID REFERENCES public.education_boards(id) ON DELETE SET NULL,
    stream_id UUID REFERENCES public.academic_streams(id) ON DELETE SET NULL,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    icon_name TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT subjects_unique_level_board_stream_code UNIQUE NULLS NOT DISTINCT (code, education_level_id, board_id, stream_id)
);

-- Upgrade existing subjects uniqueness constraint idempotently if created earlier without NULLS NOT DISTINCT
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_index i ON i.indexrelid = c.conindid
        WHERE c.conname = 'subjects_unique_level_board_stream_code'
          AND c.conrelid = 'public.subjects'::regclass
          AND NOT i.indnullsnotdistinct
    ) THEN
        ALTER TABLE public.subjects DROP CONSTRAINT subjects_unique_level_board_stream_code;
        ALTER TABLE public.subjects
            ADD CONSTRAINT subjects_unique_level_board_stream_code
            UNIQUE NULLS NOT DISTINCT (code, education_level_id, board_id, stream_id);
    END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    chapter_number INTEGER NOT NULL CHECK (chapter_number > 0),
    title TEXT NOT NULL,
    summary TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chapters_unique_subject_num UNIQUE (subject_id, chapter_number)
);

CREATE TABLE IF NOT EXISTS public.topics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
    topic_number INTEGER NOT NULL DEFAULT 1 CHECK (topic_number > 0),
    title TEXT NOT NULL,
    summary TEXT,
    difficulty_level TEXT NOT NULL DEFAULT 'standard' CHECK (difficulty_level IN ('beginner', 'standard', 'advanced')),
    estimated_minutes INTEGER NOT NULL DEFAULT 15 CHECK (estimated_minutes > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT topics_unique_chapter_num UNIQUE (chapter_id, topic_number)
);

-- ----------------------------------------------------------------------------
-- 4. Learning Resources & Bookmarks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resource_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL UNIQUE,
    experience_group TEXT CHECK (experience_group IN ('nursery_to_5', 'classes_6_to_10', 'puc')),
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.learning_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    education_level_id UUID NOT NULL REFERENCES public.education_levels(id) ON DELETE RESTRICT,
    board_id UUID REFERENCES public.education_boards(id) ON DELETE SET NULL,
    stream_id UUID REFERENCES public.academic_streams(id) ON DELETE SET NULL,
    course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    category_id UUID REFERENCES public.resource_categories(id) ON DELETE SET NULL,
    language TEXT NOT NULL DEFAULT 'en',
    resource_type TEXT NOT NULL CHECK (resource_type IN (
        'text_lesson', 'pdf_note', 'image', 'video', 'audio',
        'practice_questions', 'interactive_activity', 'quiz', 'flashcard',
        'phonics', 'rhyme', 'story', 'game', 'external_link'
    )),
    storage_bucket TEXT,
    storage_path TEXT,
    external_url TEXT,
    source_name TEXT,
    license_info TEXT,
    content_body TEXT,
    duration_seconds INTEGER CHECK (duration_seconds IS NULL OR duration_seconds >= 0),
    publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'pending_review', 'published', 'archived')),
    approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    approved_at TIMESTAMPTZ,
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.resource_bookmarks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    material_id UUID NOT NULL REFERENCES public.learning_materials(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT resource_bookmarks_unique UNIQUE (user_id, material_id)
);

-- ----------------------------------------------------------------------------
-- 5. Assessments, Questions, Options, Results & Answers
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    education_level_id UUID NOT NULL REFERENCES public.education_levels(id) ON DELETE RESTRICT,
    board_id UUID REFERENCES public.education_boards(id) ON DELETE SET NULL,
    stream_id UUID REFERENCES public.academic_streams(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    quiz_level TEXT NOT NULL CHECK (quiz_level IN ('nursery', 'primary', 'middle', 'high_school', 'puc')),
    quiz_mode TEXT NOT NULL DEFAULT 'standard' CHECK (quiz_mode IN ('standard', 'rapid_fire')),
    is_mock_exam BOOLEAN NOT NULL DEFAULT FALSE,
    time_limit_seconds INTEGER CHECK (time_limit_seconds IS NULL OR time_limit_seconds > 0),
    passing_score_percent NUMERIC(5,2) NOT NULL DEFAULT 40.00 CHECK (passing_score_percent >= 0 AND passing_score_percent <= 100),
    max_attempts INTEGER CHECK (max_attempts IS NULL OR max_attempts > 0),
    show_answers_after_submit BOOLEAN NOT NULL DEFAULT TRUE,
    publication_status TEXT NOT NULL DEFAULT 'draft' CHECK (publication_status IN ('draft', 'pending_review', 'published', 'archived')),
    created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.questions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    question_order INTEGER NOT NULL DEFAULT 1 CHECK (question_order > 0),
    question_type TEXT NOT NULL CHECK (question_type IN ('mcq', 'true_false', 'fill_blank', 'short_answer')),
    prompt TEXT NOT NULL,
    explanation TEXT,
    correct_answer_text TEXT,
    points NUMERIC(6,2) NOT NULL DEFAULT 1.00 CHECK (points > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.answer_options (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    option_order INTEGER NOT NULL DEFAULT 1 CHECK (option_order > 0),
    option_text TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    attempt_number INTEGER NOT NULL DEFAULT 1 CHECK (attempt_number > 0),
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'abandoned')),
    total_questions INTEGER NOT NULL DEFAULT 0 CHECK (total_questions >= 0),
    correct_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
    score_obtained NUMERIC(8,2) NOT NULL DEFAULT 0,
    max_score NUMERIC(8,2) NOT NULL DEFAULT 0,
    score_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (score_percent >= 0 AND score_percent <= 100),
    passed BOOLEAN NOT NULL DEFAULT FALSE,
    time_taken_seconds INTEGER CHECK (time_taken_seconds IS NULL OR time_taken_seconds >= 0),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT assessment_results_unique_attempt UNIQUE (assessment_id, student_id, attempt_number)
);

CREATE TABLE IF NOT EXISTS public.student_answers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    result_id UUID NOT NULL REFERENCES public.assessment_results(id) ON DELETE CASCADE,
    assessment_id UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
    question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    selected_option_id UUID REFERENCES public.answer_options(id) ON DELETE SET NULL,
    answer_text TEXT,
    is_correct BOOLEAN NOT NULL DEFAULT FALSE,
    points_awarded NUMERIC(6,2) NOT NULL DEFAULT 0,
    answered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT student_answers_unique_per_attempt UNIQUE (result_id, question_id)
);

-- ----------------------------------------------------------------------------
-- 6. Learning Progress, Mastery, Recommendations, Activity & AI Interactions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.learning_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    material_id UUID REFERENCES public.learning_materials(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed')),
    completion_percent NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (completion_percent >= 0 AND completion_percent <= 100),
    time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
    last_accessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT learning_progress_unique_material UNIQUE (student_id, material_id)
);

CREATE TABLE IF NOT EXISTS public.topic_mastery (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
    attempts_count INTEGER NOT NULL DEFAULT 0 CHECK (attempts_count >= 0),
    correct_answers_count INTEGER NOT NULL DEFAULT 0 CHECK (correct_answers_count >= 0),
    total_questions_answered INTEGER NOT NULL DEFAULT 0 CHECK (total_questions_answered >= 0),
    mastery_score NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (mastery_score >= 0 AND mastery_score <= 100),
    is_weak_topic BOOLEAN NOT NULL DEFAULT FALSE,
    last_assessed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT topic_mastery_unique_student_topic UNIQUE (student_id, topic_id)
);

CREATE TABLE IF NOT EXISTS public.ai_recommendations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    chapter_id UUID REFERENCES public.chapters(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    material_id UUID REFERENCES public.learning_materials(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    reason TEXT NOT NULL,
    priority INTEGER NOT NULL DEFAULT 1 CHECK (priority >= 1 AND priority <= 5),
    is_dismissed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.user_activity (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    activity_type TEXT NOT NULL,
    entity_type TEXT,
    entity_id UUID,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.ai_tutor_interactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    education_level_id UUID REFERENCES public.education_levels(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
    language TEXT NOT NULL DEFAULT 'en',
    question_text TEXT NOT NULL,
    response_text TEXT,
    safety_flagged BOOLEAN NOT NULL DEFAULT FALSE,
    safety_reason TEXT,
    provider_status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.platform_moderation_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key TEXT NOT NULL UNIQUE,
    setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
    description TEXT,
    updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. Indexes for Frequently Queried Paths
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_education_level ON public.profiles(education_level_id);
CREATE INDEX IF NOT EXISTS idx_parent_child_parent ON public.parent_child_relationships(parent_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_parent_child_student ON public.parent_child_relationships(student_id, verification_status);
CREATE INDEX IF NOT EXISTS idx_parent_consents_pair ON public.parent_consents(parent_id, student_id);
CREATE INDEX IF NOT EXISTS idx_subjects_level_board_stream ON public.subjects(education_level_id, board_id, stream_id);
CREATE INDEX IF NOT EXISTS idx_chapters_subject ON public.chapters(subject_id, chapter_number);
CREATE INDEX IF NOT EXISTS idx_topics_chapter ON public.topics(chapter_id, topic_number);
CREATE INDEX IF NOT EXISTS idx_materials_filters ON public.learning_materials(education_level_id, board_id, stream_id, subject_id, chapter_id, publication_status);
CREATE INDEX IF NOT EXISTS idx_materials_type ON public.learning_materials(resource_type, publication_status);
CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.resource_bookmarks(user_id);
CREATE INDEX IF NOT EXISTS idx_assessments_filters ON public.assessments(education_level_id, subject_id, quiz_level, quiz_mode, publication_status);
CREATE INDEX IF NOT EXISTS idx_questions_assessment ON public.questions(assessment_id, question_order);
CREATE INDEX IF NOT EXISTS idx_options_question ON public.answer_options(question_id, option_order);
CREATE INDEX IF NOT EXISTS idx_results_student_assessment ON public.assessment_results(student_id, assessment_id);
CREATE INDEX IF NOT EXISTS idx_student_answers_result ON public.student_answers(result_id);
CREATE INDEX IF NOT EXISTS idx_progress_student ON public.learning_progress(student_id, status);
CREATE INDEX IF NOT EXISTS idx_topic_mastery_student_weak ON public.topic_mastery(student_id, is_weak_topic);
CREATE INDEX IF NOT EXISTS idx_recommendations_student ON public.ai_recommendations(student_id, is_dismissed);
CREATE INDEX IF NOT EXISTS idx_activity_user_created ON public.user_activity(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_interactions_student ON public.ai_tutor_interactions(student_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. Updated_at Triggers
-- ----------------------------------------------------------------------------
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'education_levels', 'education_boards', 'academic_streams', 'profiles',
        'parent_child_relationships', 'parent_consents', 'courses', 'subjects',
        'chapters', 'topics', 'resource_categories', 'learning_materials',
        'assessments', 'questions', 'answer_options', 'assessment_results',
        'learning_progress', 'topic_mastery', 'ai_recommendations',
        'platform_moderation_settings'
    ]
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', tbl, tbl);
        EXECUTE format(
            'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
            tbl, tbl
        );
    END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 9. Secure Profile Auto-Creation Trigger on auth.users
-- Never grants admin role from public signup metadata!
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    requested_role TEXT;
    safe_role TEXT;
    safe_name TEXT;
    safe_lang TEXT;
BEGIN
    requested_role := lower(COALESCE(NEW.raw_user_meta_data ->> 'role', 'student'));
    IF requested_role IN ('student', 'parent') THEN
        safe_role := requested_role;
    ELSE
        -- Public signup can never self-assign admin
        safe_role := 'student';
    END IF;

    safe_name := COALESCE(
        NULLIF(trim(NEW.raw_user_meta_data ->> 'full_name'), ''),
        split_part(COALESCE(NEW.email, 'learner@anviksha.local'), '@', 1)
    );
    IF char_length(safe_name) < 2 THEN
        safe_name := 'Learner';
    END IF;

    safe_lang := COALESCE(NULLIF(trim(NEW.raw_user_meta_data ->> 'preferred_language'), ''), 'en');

    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        role,
        preferred_language,
        account_status
    )
    VALUES (
        NEW.id,
        safe_name,
        COALESCE(NEW.email, ''),
        safe_role,
        safe_lang,
        'active'
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
