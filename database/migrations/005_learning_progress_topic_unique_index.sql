-- ============================================================================
-- ANVIKSHA - 005_learning_progress_topic_unique_index.sql
-- PREPARED FOR REVIEW ONLY — DO NOT EXECUTE WITHOUT EXPLICIT APPROVAL.
--
-- Purpose:
--   Add a partial unique index on public.learning_progress (student_id, topic_id)
--   where material_id IS NULL AND topic_id IS NOT NULL so topic-level progress
--   tracking (/api/v1/progress/topics/{topic_id}/complete) is guaranteed unique
--   per student and topic at the database layer alongside the existing
--   learning_progress_unique_material (student_id, material_id) constraint.
--
-- Safety:
--   - Additive, idempotent (IF NOT EXISTS), non-destructive.
--   - Wrapped in BEGIN ... COMMIT.
--   - Preserves all existing RLS policies and grants on public.learning_progress.
-- ============================================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS uq_learning_progress_student_topic_only
    ON public.learning_progress (student_id, topic_id)
    WHERE material_id IS NULL AND topic_id IS NOT NULL;

COMMIT;

-- ============================================================================
-- ROLLBACK SQL (run only if reverting 005)
-- ============================================================================
-- BEGIN;
-- DROP INDEX IF EXISTS public.uq_learning_progress_student_topic_only;
-- COMMIT;

-- ============================================================================
-- VERIFICATION SQL (read-only after execution)
-- ============================================================================
-- SELECT indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public'
--   AND tablename = 'learning_progress'
--   AND indexname = 'uq_learning_progress_student_topic_only';
