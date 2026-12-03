# ANVIKSHA – Phase 6 Supabase Database Security Audit & Remediation Report

**Audit Scope:** All 24 `public` tables, 2 `public` views (`public_questions`, `public_answer_options`), `public` & `auth` functions/triggers, and Supabase Storage buckets/policies (`learning-materials`, `profile-avatars`).  
**Remediation Status:** **PREPARED ONLY — NOT APPLIED TO LIVE DATABASE** (awaiting your explicit approval of [004_phase6_security_hardening_remediation.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql)).

---

## 1. Investigation of Known Finding (`SELECT, TRUNCATE, REFERENCES, TRIGGER` on `education_levels`)

- Running `GRANT SELECT ON TABLE public.education_levels TO anon;` only adds `SELECT`. PostgreSQL `GRANT SELECT` cannot create `TRUNCATE`, `REFERENCES`, or `TRIGGER`.
- **Actual Root Cause:** Those three extra privileges (`TRUNCATE`, `REFERENCES`, `TRIGGER`) came from Supabase's project/schema **default privileges (`pg_default_acl`)** or partial privilege revocation during project initialization (where DML privileges `INSERT/UPDATE/DELETE` were withheld/revoked, leaving `TRUNCATE`, `REFERENCES`, and `TRIGGER` attached to `anon`).
- **Why it is dangerous:** `TRUNCATE` **bypasses Row Level Security (`DELETE` policies do not stop `TRUNCATE`)**. If left unrevoked, `anon` holds a table-level privilege that ignores RLS.

---

## 2. Live Read-Only Audit Findings (Classified by Severity)

### Finding 1 — CRITICAL: Missing Table Grants for `service_role` & `authenticated` Across `public.*`
- **Live Evidence Observed:**
  - Probing `service_role` (`SUPABASE_SECRET_KEY`) against `education_levels`, `education_boards`, `academic_streams`, `resource_categories`, `subjects`, `platform_moderation_settings`, and `profiles` returned `APIError 42501: permission denied for table ...` on all 7 probed tables.
  - Probing `anon` returned `42501 permission denied` on 23/24 tables and both views (`public_questions`, `public_answer_options`), and succeeded (`rows=1`) only on `education_levels` because of the earlier manual `GRANT SELECT`.
- **Root Cause:** In PostgreSQL, `BYPASSRLS` on `service_role` only bypasses RLS policies — it does **not** bypass missing table-level `GRANT` permissions. Because `001`–`003` did not include explicit `GRANT` statements and this Supabase project's `pg_default_acl` does not grant DML to `service_role` or `authenticated`, every live authenticated/backend write fails with `42501` until explicit least-privilege grants are applied.
- **Impact of Fix:** `GRANT ALL ON ALL TABLES/SEQUENCES/FUNCTIONS ... TO service_role` + scoped least-privilege `GRANT`s for `authenticated` and `anon` unlocks all backend APIs while preserving strict RLS isolation.

### Finding 2 — HIGH: Excessive `TRUNCATE, REFERENCES, TRIGGER` Privileges on `education_levels` for `anon`
- **Root Cause:** Inherited from default ACLs / partial grant state before `GRANT SELECT`.
- **Risk:** `TRUNCATE` bypasses RLS completely; `REFERENCES` allows schema/foreign-key inference; `TRIGGER` is unnecessary on client roles.
- **Impact of Fix:** `REVOKE ALL PRIVILEGES ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;` plus `ALTER DEFAULT PRIVILEGES ... REVOKE ALL ...` removes `TRUNCATE`, `REFERENCES`, and `TRIGGER` permanently, re-granting only `SELECT` on public catalog tables to `anon`.

### Finding 3 — MEDIUM: Storage Policy Cross-Table Evaluation Error (`permission denied for table learning_materials`)
- **Live Evidence Observed:** Listing `learning-materials` AND even `profile-avatars` via Storage API returned `StorageApiError 403: permission denied for table learning_materials` because PostgreSQL evaluates all `SELECT` policies on `storage.objects`, triggering `EXISTS (SELECT 1 FROM public.learning_materials ...)` for roles lacking `SELECT` on `learning_materials`.
- **Risk:** Breaks `profile-avatars` / signed URL access for valid users if unaddressed.
- **Impact of Fix:** Introducing `SECURITY DEFINER` helper `public.is_published_learning_material_object(bucket, name)` (with `SET search_path = public`) + `SELECT` grant on `learning_materials` for `authenticated` evaluates published status cleanly without leaking unpublished files or breaking `profile-avatars`.

### Finding 4 — MEDIUM: Public `EXECUTE` Default on Helper Functions (`current_user_role`, `is_verified_parent_of`, Trigger Functions)
- **Live Evidence Observed:** `anon.rpc('current_user_role')`, `anon.rpc('is_admin')`, and `anon.rpc('is_verified_parent_of', ...)` all returned `200 OK` (`None` / `False`) instead of being denied to `anon`.
- **Root Cause:** PostgreSQL grants `EXECUTE` on newly created functions to `PUBLIC` by default.
- **Impact of Fix:** Revokes `EXECUTE` from `PUBLIC` and `anon` on trigger functions, `current_user_role()`, and `is_verified_parent_of(UUID)`, granting `EXECUTE` only to `authenticated, service_role`. (`is_admin()` retains `anon` `EXECUTE` because public catalog RLS policies evaluate `OR public.is_admin()`, safely returning `FALSE` when `auth.uid()` is `NULL`.)

### Finding 5 — LOW (Defense-in-Depth): `FORCE ROW LEVEL SECURITY` Not Enabled on Sensitive Tables
- **Status:** All 24 tables have `ENABLE ROW LEVEL SECURITY` (`002_rls_policies.sql`), and both views use `WITH (security_invoker = true)`.
- **Impact of Fix:** Adding `ALTER TABLE ... FORCE ROW LEVEL SECURITY` on all 16 user-sensitive/admin tables ensures even non-`BYPASSRLS` table-owning roles cannot bypass RLS (`service_role` retains `BYPASSRLS`).

### Finding 6 — LOW: `CREATE` Privilege & Default ACL Hardening on Schema `public`
- **Impact of Fix:** `REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;` ensures client roles cannot create tables/views/functions in `public`.

---

## 3. Complete Least-Privilege Table Matrix (After Remediation SQL)

| Table / View | `PUBLIC` | `anon` | `authenticated` (RLS-enforced) | `service_role` |
| :--- | :--- | :--- | :--- | :--- |
| `education_levels`, `education_boards`, `academic_streams`, `courses`, `subjects`, `chapters`, `topics`, `resource_categories` | None | `SELECT` | `SELECT` | `ALL` |
| `learning_materials`, `assessments` | None | `SELECT` (published only) | `SELECT` (published only) | `ALL` |
| `public_questions`, `public_answer_options` (views, `security_invoker=true`) | None | None | `SELECT` (blocked by underlying admin-only RLS unless admin) | `ALL` |
| `profiles` | None | None | `SELECT, INSERT, UPDATE` (trigger blocks `role`, `account_status`, `email`) | `ALL` |
| `parent_child_relationships`, `parent_consents` | None | None | `SELECT, INSERT, UPDATE` (trigger blocks self-verify & immutable fields) | `ALL` |
| `resource_bookmarks` | None | None | `SELECT, INSERT, DELETE` (own rows only) | `ALL` |
| `learning_progress` | None | None | `SELECT, INSERT, UPDATE` (own rows; verified parent read-only) | `ALL` |
| `ai_recommendations` | None | None | `SELECT, UPDATE` (own rows; verified parent read-only) | `ALL` |
| `user_activity`, `ai_tutor_interactions` | None | None | `SELECT, INSERT` (own rows; verified parent read-only) | `ALL` |
| `assessment_results`, `student_answers`, `topic_mastery` | None | None | `SELECT` (server-side grading writes via `service_role` only) | `ALL` |
| `questions`, `answer_options`, `platform_moderation_settings` | None | None | None (Admin/backend `service_role` only) | `ALL` |

---

## 4. Storage Security Audit (`storage.buckets` & `storage.objects`)

- **Live Buckets Verified:**
  - `learning-materials`: `public = False`, `file_size_limit = 26214400` (25 MB), allowed MIME types `['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'audio/mpeg', 'audio/wav', 'video/mp4']`.
  - `profile-avatars`: `public = False`, `file_size_limit = 5242880` (5 MB), allowed MIME types `['image/png', 'image/jpeg', 'image/webp']`.
- **Policies Verified:** Both buckets remain private (`public = False`). Reading `learning-materials` requires Admin or a matching published `learning_materials` record; `profile-avatars` restricts read/write to `{auth.uid()}/...` or Admin.

---

## 5. SQL Script Inventory (Safe Separation)

1. **Read-Only Audit Queries:** [004_readonly_security_audit.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/audits/004_readonly_security_audit.sql)
2. **Idempotent Remediation Script (Awaiting Approval):** [004_phase6_security_hardening_remediation.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql)
