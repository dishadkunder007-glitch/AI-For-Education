-- Minimal additive extension to existing StudentProgress for APEX concept-level mastery history
ALTER TABLE "student_progress"
  ADD COLUMN IF NOT EXISTS "apexMasteryHistory" JSONB NOT NULL DEFAULT '[]'::jsonb;
