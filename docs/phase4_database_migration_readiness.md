# ANVIKSHA – Phase 4: Supabase Database Migration Readiness Audit

**Migration Readiness:** **READY** *(SQL scripts are idempotent, non-destructive, PostgreSQL 15+ compatible, and verified by static SQL checks and backend tests. Not applied yet per Phase 4 instructions.)*

---

## 1. Migration Files Audited & Exact Execution Order

Execute these three files in **Supabase Dashboard -> SQL Editor** (database owner context) in the following strict order:

1. `database/migrations/001_initial_schema.sql` — Extensions, `set_updated_at()`, all 24 tables, constraints, indexes, `updated_at` triggers, and `on_auth_user_created` auth trigger.
2. `database/policies/002_rls_policies.sql` — Security-definer helper functions, anti-escalation triggers, `security_invoker` safe views, RLS enablement & policies across all 24 tables, and private Storage buckets + policies.
3. `database/seed/003_seed_education_structure.sql` — Idempotent seed data for Nursery–Class 5, Classes 6–10, 1st/2nd PUC, boards, streams, resource categories, representative subjects, and default moderation settings (no fabricated URLs).

---

## 2. All 24 Expected Tables & Structural Verification

| Group | Tables Verified (`CREATE TABLE IF NOT EXISTS`) | Keys, Constraints & Indexes |
| :--- | :--- | :--- |
| **User & Family (3)** | `profiles`, `parent_child_relationships`, `parent_consents` | `profiles.id` PK -> `auth.users(id) ON DELETE CASCADE`; unique `email`; `parent_child_distinct` & `parent_consent_distinct`; `UNIQUE(parent_id, student_id)`; `UNIQUE(parent_id, student_id, consent_type)`; indexes on `role`, `education_level_id`, `parent_id`, `student_id`. |
| **Education Hierarchy (7)** | `education_levels`, `education_boards`, `academic_streams`, `courses`, `subjects`, `chapters`, `topics` | UUID PKs; `experience_group` check (`nursery_to_5`, `classes_6_to_10`, `puc`); `subjects` uses `UNIQUE NULLS NOT DISTINCT (code, education_level_id, board_id, stream_id)`; ordered chapter/topic unique constraints; indexes on `(education_level_id, board_id, stream_id)`, `subject_id`, `chapter_id`. |
| **Learning Resources (3)** | `resource_categories`, `learning_materials`, `resource_bookmarks` | Enum checks for `resource_type` and `publication_status`; `UNIQUE(user_id, material_id)`; filter indexes on `(education_level_id, board_id, stream_id, subject_id, chapter_id, publication_status)`. |
| **Assessments (5)** | `assessments`, `questions`, `answer_options`, `assessment_results`, `student_answers` | `quiz_level` (`nursery`, `primary`, `middle`, `high_school`, `puc`) and `quiz_mode` (`standard`, `rapid_fire`) checks; `UNIQUE(assessment_id, student_id, attempt_number)`; `UNIQUE(result_id, question_id)`; indexes on filters, `assessment_id`, `question_id`, `student_id`, `result_id`. |
| **Progress, AI & Moderation (6)** | `learning_progress`, `topic_mastery`, `ai_recommendations`, `user_activity`, `ai_tutor_interactions`, `platform_moderation_settings` | `UNIQUE(student_id, material_id)`; `UNIQUE(student_id, topic_id)`; `priority` check `1..5`; `JSONB` defaults; indexes on `student_id`, `is_weak_topic`, `user_id`, `created_at DESC`. |

All 20 mutable tables attach `BEFORE UPDATE` triggers calling `public.set_updated_at()`.

---

## 3. Security Audit Findings

1. **Public Signup Cannot Create Admin (`001_initial_schema.sql`):**
   - `public.handle_new_auth_user()` (`AFTER INSERT ON auth.users`, `SECURITY DEFINER`, `SET search_path = public`) coerces any role other than `'student'` or `'parent'` in `raw_user_meta_data` to `'student'`.
   - `profiles_insert_self` policy enforces `role IN ('student', 'parent')`.
   - Admin accounts can only be provisioned server-side (`service_role`) or by an existing active Admin.
2. **Row Level Security Coverage (`002_rls_policies.sql`):**
   - `ENABLE ROW LEVEL SECURITY` is enabled on **all 24 tables**.
   - **Students:** Read/update only own `profiles` (blocked from changing `role`, `account_status`, or `email`), read/write own `learning_progress`, `resource_bookmarks`, `user_activity`, `ai_tutor_interactions`, and read own `assessment_results`, `student_answers`, `topic_mastery`, `ai_recommendations`.
   - **Parents:** Can only read linked child data when `public.is_verified_parent_of(student_id)` is `TRUE` (`verification_status = 'verified' AND revoked_at IS NULL` and parent profile is `active`). Unrelated students and pending/rejected/revoked links are blocked.
   - **Parent-Child Verification Tampering Guard:** `guard_parent_child_verification()` blocks non-admins from setting `verified_by`/`verified_at` on `INSERT`, blocks modifying immutable columns (`parent_id`, `student_id`, `verification_code_hash`, `verified_by`, `verified_at`) on `UPDATE`, blocks parent self-verification, and restricts setting `verification_status = 'verified'` to `service_role` or active Admins.
   - **Admins:** `public.is_admin()` checks `role = 'admin' AND account_status = 'active'` in `profiles` (`SECURITY DEFINER`, `SET search_path = public`).
3. **Question & Answer-Key Security (`002_rls_policies.sql`):**
   - `questions` (holds `correct_answer_text`, `explanation`) and `answer_options` (holds `is_correct`) enforce `questions_admin_only` and `answer_options_admin_only` policies so students/parents cannot read answer keys directly through Supabase PostgREST.
   - `public.public_questions` and `public.public_answer_options` exclude answer-key columns, use `WITH (security_invoker = true)`, revoke all access from `PUBLIC, anon`, and grant `SELECT` only to `authenticated`.
4. **Private Storage Buckets & Publication Guard (`002_rls_policies.sql`):**
   - Both `learning-materials` and `profile-avatars` are created with `public = FALSE` (`file_size_limit` and `allowed_mime_types` enforced).
   - `storage_learning_materials_authenticated_read` allows non-admin authenticated reads only when an associated `public.learning_materials` row has `publication_status = 'published'`.
   - `storage_profile_avatars_own_access` restricts avatar object access to the owner's `{auth.uid()}/...` folder or Admins.
5. **Destructive SQL & Idempotency Check:**
   - **Zero** `DROP TABLE`, `TRUNCATE`, or `DELETE` statements exist in `001`, `002`, or `003`.
   - `DROP TRIGGER IF EXISTS` / `DROP POLICY IF EXISTS` are immediately paired with `CREATE TRIGGER` / `CREATE POLICY` so scripts can be safely re-run without deleting user data.
   - `003_seed_education_structure.sql` safely handles re-runs via `ON CONFLICT ... DO UPDATE` / `DO NOTHING` and `ON CONFLICT ON CONSTRAINT subjects_unique_level_board_stream_code DO NOTHING` (preventing duplicate Nursery–Class 10 rows when `stream_id IS NULL`).

---

## 4. PostgreSQL Compatibility Notes

- **PostgreSQL 15+ Required Features (Supported by Supabase):**
  - `UNIQUE NULLS NOT DISTINCT` on `public.subjects` (PostgreSQL 15+).
  - `WITH (security_invoker = true)` on `public_questions` and `public_answer_options` (PostgreSQL 15+).
- **Supabase Auth & Storage Execution Context:**
  - `001_initial_schema.sql` attaches `on_auth_user_created` to `auth.users`, and `002_rls_policies.sql` creates buckets/policies on `storage.buckets` and `storage.objects`. Both must be executed from **Supabase Dashboard -> SQL Editor** (project owner role), not through the restricted `anon`/`authenticated` PostgREST API.

---

## 5. Required Corrections Found & Fixed Locally in Phase 4

1. **`public.set_updated_at()` search_path hardening (`database/migrations/001_initial_schema.sql`):**
   - Added `SET search_path = public` to `public.set_updated_at()` so Supabase Security Advisor does not flag `function_search_path_mutable`.
2. **Preventing direct PostgREST email spoofing (`database/policies/002_rls_policies.sql`):**
   - Added `IF NEW.email IS DISTINCT FROM OLD.email THEN RAISE EXCEPTION ...` inside `guard_profile_sensitive_columns()` for non-admin/non-`service_role` callers so `profiles.email` cannot diverge from `auth.users.email`.

---

## 6. Post-Migration Verification Steps (Run Only After Applying SQL in Supabase)

1. **In Supabase SQL Editor (verify tables, RLS, functions, and seed counts):**
   ```sql
   -- Confirm all 24 tables exist and have RLS enabled
   SELECT tablename, rowsecurity
   FROM pg_tables
   WHERE schemaname = 'public'
   ORDER BY tablename;

   -- Confirm seed data counts (expect 15 levels, 4 boards, 3 streams, 10 categories, 8 subjects)
   SELECT
       (SELECT count(*) FROM public.education_levels) AS levels,
       (SELECT count(*) FROM public.education_boards) AS boards,
       (SELECT count(*) FROM public.academic_streams) AS streams,
       (SELECT count(*) FROM public.resource_categories) AS categories,
       (SELECT count(*) FROM public.subjects) AS subjects;

   -- Confirm private buckets exist (expect public = false for both)
   SELECT id, name, public FROM storage.buckets
   WHERE id IN ('learning-materials', 'profile-avatars');
   ```
2. **In Backend (`backend/` after setting real keys in `backend/.env` and restarting Uvicorn):**
   ```powershell
   .\.venv\Scripts\python.exe -m pytest -v -m integration
   ```
   And check `http://127.0.0.1:8000/health/supabase` — expected: `configured: true`, `authentication_api_reachable: true`, `database_reachable: true`, `database_initialized: true`, `connected: true`.
