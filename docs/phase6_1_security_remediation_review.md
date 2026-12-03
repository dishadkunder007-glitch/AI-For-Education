# ANVIKSHA – Phase 6.1 Independent Supabase Security Remediation Review

**Reviewer Role:** Independent PostgreSQL Database Security Engineer & Supabase Architect  
**Scope Reviewed:**
- Original Remediation SQL: [004_phase6_security_hardening_remediation.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql)
- Corrected Remediation SQL: [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql)
- Phase 6 Audit Report & Read-Only Queries: [phase6_supabase_security_audit_and_remediation.md](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/docs/phase6_supabase_security_audit_and_remediation.md), [004_readonly_security_audit.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/audits/004_readonly_security_audit.sql)
- Baseline Migrations & Policies (Untouched): [001_initial_schema.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/001_initial_schema.sql), [002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql), [003_seed_education_structure.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/seed/003_seed_education_structure.sql)
- FastAPI Backend & Tests: `backend/app/**`, [test_sql_migrations.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_sql_migrations.py), [test_phase6_security_audit.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_phase6_security_audit.py)

> **Read-Only Constraint Confirmation:** Zero live database queries or DDL statements were executed against Supabase during this review, `.env` and migrations `001`–`003` were not modified, and no Git commit or push was executed.

---

## 1. Executive Security Assessment

The original remediation script ([004_phase6_security_hardening_remediation.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql)) correctly identifies the missing `service_role` and `authenticated` table privileges, the accidental `TRUNCATE/REFERENCES/TRIGGER` grants on `education_levels`, and the need to constrain RPC `EXECUTE` and cross-table Storage reads.

However, **the original migration 004 is NOT SAFE to execute verbatim** because independent PostgreSQL/Supabase verification uncovered four concrete defects:

1. **HIGH — `FORCE ROW LEVEL SECURITY` on `profiles` and `parent_child_relationships` ([lines 124–125](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L124-L125)):** Both tables are queried/written inside `SECURITY DEFINER` helpers and triggers (`public.is_admin()`, `public.current_user_role()`, `public.is_verified_parent_of()`, `public.handle_new_auth_user()`). If the table/function owner lacks `BYPASSRLS`, forcing RLS causes **infinite RLS recursion (`42P17`)** across virtually every policy in the database and causes **`42501` signup failures** (`auth.uid()` is `NULL` when `on_auth_user_created` fires). If the owner *does* possess `BYPASSRLS`, `FORCE RLS` has no security effect on that owner anyway. `learning_materials` ([line 127](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L127)) similarly serves `is_published_learning_material_object()` (`SECURITY DEFINER`) and should stay on standard `ENABLE ROW LEVEL SECURITY`.
2. **MEDIUM — Contradictory `security_invoker = true` View Grants ([lines 88–89](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L88-L89) vs [lines 114–118](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L114-L118)):** Granting `SELECT` on `public.public_questions` and `public.public_answer_options` to `authenticated` while revoking `SELECT` on base tables `public.questions` and `public.answer_options` causes `42501 permission denied` for every `authenticated` caller (even Admin JWTs), because `security_invoker = true` evaluates base-table ACLs under the invoking role. Backend code already reads `questions` and `answer_options` strictly via `service_role` in [assessment_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/assessment_service.py#L45-L121).
3. **MEDIUM — Unscoped Storage `SELECT` Policy & Helper Input Validation ([lines 164–195](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L164-L195)):** `storage_learning_materials_authenticated_read` omits `TO authenticated`, exposing `anon` Storage queries to PostgreSQL predicate reordering that can evaluate `is_published_learning_material_object()` (revoked from `anon`) and fail with `42501`. The helper also lacked explicit `auth.role()`, `object_bucket = 'learning-materials'`, empty-string, and `..` path checks, plus `pg_temp` search-path protection.
4. **MEDIUM — Missing Transaction Wrapper:** Original `004` executes `REVOKE ALL` (lines 44–45) outside a `BEGIN; ... COMMIT;` block, risking partial-failure lockout of `anon`, `authenticated`, and `service_role`.

All four defects are resolved in [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql).

**Secret-Key Isolation Confirmed:** Code inspection across [config.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/config.py#L74-L147), [supabase.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/database/supabase.py#L22-L161), [main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/main.py#L76-L89), [dependencies.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/dependencies.py#L53-L174), and `backend/app/api/v1/**` confirms `SUPABASE_SECRET_KEY` / `get_admin_client()` is never returned in API payloads, error diagnostics, or frontend bundles (`frontend/` and `ai-services/` currently have no files).

---

## 2. Verified Findings vs Unverified Assumptions

| Category | Item | Classification | Evidence Source / Reason |
|---|---|---|---|
| **Schema & Objects** | 24 `public` tables, 0 `public` sequences (all PKs `UUID DEFAULT gen_random_uuid()`), 2 `security_invoker=true` views, 8 `public` functions, 20 `updated_at` triggers + `on_auth_user_created` + 2 escalation-guard triggers | **Verified (Static SQL)** | Directly inspected [001_initial_schema.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/001_initial_schema.sql) and [002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql). |
| **RLS Coverage in SQL** | `ENABLE ROW LEVEL SECURITY` on all 24 tables + storage policies (`learning-materials`, `profile-avatars`, both `public = FALSE`) | **Verified (Static SQL)** | Directly inspected [002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql#L191-L571). |
| **Backend Client & Route Usage** | Which routes/services use `anon_client`, `user_client` (`authenticated`), or `admin_client` (`service_role`), and secret-key scrubbing | **Verified (Code Audit)** | Directly inspected all routers (`backend/app/api/v1/*.py`), services (`backend/app/services/*.py`), and repositories (`backend/app/repositories/*.py`). |
| **`FORCE RLS` & View Conflicts** | `FORCE RLS` recursion/trigger risk on `profiles` & `parent_child_relationships`; `public_questions` / `public_answer_options` `42501` conflict | **Verified (PG Mechanics + Code)** | Directly derived from PostgreSQL `security_invoker`, `SECURITY DEFINER`, `BYPASSRLS`, and `002`/`004` policy definitions. |
| **Audit Script Missing** | `backend/audit_live.py` referenced in prompt | **Not Present on Disk** | File inventory across `backend/` shows no `audit_live.py` file exists in the workspace. |
| **Prior Live Findings** | `service_role` `42501` on 7 tables; `anon` `TRUNCATE/REFERENCES/TRIGGER` on `education_levels`; `anon` RPC `200 OK`; `storage` `403 permission denied for table learning_materials` | **Reported in Phase 6 (Not Re-Executed in 6.1)** | Documented in [phase6_supabase_security_audit_and_remediation.md](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/docs/phase6_supabase_security_audit_and_remediation.md); live re-query barred by Phase 6.1 read-only rules. |
| **Live Table Owners (`relowner`)** | Tables & functions assumed owned by `postgres` via SQL Editor execution | **Inferred (Unverified Live)** | Standard for Supabase Dashboard SQL Editor migrations per [phase4_database_migration_readiness.md](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/docs/phase4_database_migration_readiness.md#L9-L14); must verify via Query 4/5 in Section 9 before applying. |
| **Live Role `rolbypassrls` & `pg_default_acl`** | Exact `rolbypassrls` on `postgres`/`service_role`/`supabase_auth_admin` and exact grants across all 24 live tables prior to `004` | **Unverified Live** | Cannot run live SQL in Phase 6.1; included in Section 9 verification SQL. |
| **Live Workflow Behavior** | Live runtime behavior after applying remediation (signup, login, progress, assessments, admin, Storage signed URLs) | **Unverified Live (Simulated in Unit Tests Only)** | Cannot verify live Supabase permissions until approved SQL is executed and integration tests run. |

### Why `service_role` Returned `42501` in Live Probes
In PostgreSQL, `service_role` holds `BYPASSRLS`, which skips row-level `USING` / `WITH CHECK` policy checks—it does **not** bypass missing SQL `GRANT` privileges (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) on relations. Because migrations `001`–`003` contained no explicit `GRANT` statements and the Supabase project's `pg_default_acl` did not auto-grant table privileges to `service_role`, requests authenticated with `SUPABASE_SECRET_KEY` failed with `42501 permission denied for table ...`.

---

## 3. Full Privilege Matrix (All 24 Tables + 2 Views)

> Legend: **NONE** = zero privileges (`SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER` all revoked, including `PUBLIC`). For every table below, `TRUNCATE`, `REFERENCES`, and `TRIGGER` are **NONE** for `PUBLIC`, `anon`, and `authenticated` in Reviewed `004`, and **ALL** includes those for `service_role` only.

| # | Object (`public.*`) | `anon` (Required / Original 004 / Reviewed 004) | `authenticated` (Required / Original 004 / Reviewed 004) | `service_role` (Required / Original 004 / Reviewed 004) | RLS Status (`Reviewed 004`) | Security & Workflow Notes |
|---|---|---|---|---|---|---|
| 1 | `education_levels` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Fixes stale `anon` `TRUNCATE/REFERENCES/TRIGGER`; RLS filters `is_active = TRUE OR is_admin()`. |
| 2 | `education_boards` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Read via `get_public_or_user_client`; admin writes via `service_role`. |
| 3 | `academic_streams` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Read via `get_public_or_user_client`; admin writes via `service_role`. |
| 4 | `courses` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | RLS restricts non-admins to `publication_status = 'published'`. |
| 5 | `subjects` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Read active subjects in education routes & AI context builder. |
| 6 | `chapters` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Read active chapters; admin writes via `service_role`. |
| 7 | `topics` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Read active topics in education routes & AI context builder. |
| 8 | `resource_categories` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` | Public catalog lookup (`USING (TRUE)`). |
| 9 | `learning_materials` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE` (`NO FORCE`) | RLS restricts to `publication_status = 'published'`; `NO FORCE` keeps `SECURITY DEFINER` Storage helper clean. |
| 10 | `assessments` | `SELECT` / `SELECT` / `SELECT` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | RLS restricts to `publication_status = 'published'`; contains no answer keys. |
| 11 | `profiles` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT, UPDATE` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE` (`NO FORCE`) | `INSERT, UPDATE` needed for `user_client.upsert_profile` fallback & `/profiles/me`; trigger blocks `role`/`account_status`/`email`; `NO FORCE` avoids recursion/signup breaks. |
| 12 | `parent_child_relationships` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT, UPDATE` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE` (`NO FORCE`) | `INSERT` needed for parent link requests; trigger blocks self-verification & immutable fields; `NO FORCE` avoids `is_verified_parent_of` recursion. |
| 13 | `parent_consents` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT, UPDATE` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | `INSERT + UPDATE` required for `.upsert()` in `ParentConsentRepository`; `DELETE` withheld to retain audit trail. |
| 14 | `resource_bookmarks` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT, DELETE` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Own rows (`auth.uid() = user_id`) only. |
| 15 | `learning_progress` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT, UPDATE` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Student `.upsert()` own material progress; verified parent `SELECT`-only. |
| 16 | `ai_recommendations` | `NONE` / `NONE` / `NONE` | `SELECT, UPDATE` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Student/parent `SELECT`; student `UPDATE` (`is_dismissed` etc.); backend `service_role` creates records during grading. |
| 17 | `user_activity` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Required by `ProfileService` & `ProgressService` (`user_client` inserts) + verified parent reads. |
| 18 | `ai_tutor_interactions` | `NONE` / `NONE` / `NONE` | `SELECT, INSERT` / same / same | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Needed for fallback `user_client` in [ai_tutor.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/ai_tutor.py#L21-L24) & `service_role` in primary path. |
| 19 | `assessment_results` | `NONE` / `NONE` / `NONE` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Read-only to students/parents; grading writes strictly via `service_role`. |
| 20 | `student_answers` | `NONE` / `NONE` / `NONE` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Read-only to students/parents; writes strictly via `service_role`. |
| 21 | `topic_mastery` | `NONE` / `NONE` / `NONE` | `SELECT` / `SELECT` / `SELECT` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Read-only to students/parents; mastery computation writes strictly via `service_role`. |
| 22 | `questions` | `NONE` / `NONE` / `NONE` | `NONE` / `NONE` / `NONE` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Holds `correct_answer_text` and `explanation`; accessible only via backend `service_role`. |
| 23 | `answer_options` | `NONE` / `NONE` / `NONE` | `NONE` / `NONE` / `NONE` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Holds `is_correct`; accessible only via backend `service_role`. |
| 24 | `platform_moderation_settings` | `NONE` / `NONE` / `NONE` | `NONE` / `NONE` / `NONE` | `ALL` / `ALL` / `ALL` | `ENABLE + FORCE` | Admin/backend `service_role` only. |
| V1 | `public_questions` *(view, `security_invoker=true`)* | `NONE` / `NONE` / `NONE` | `NONE` *(unused)* / **`SELECT` (broken `42501`)** / `NONE` | `ALL` / `ALL` / `ALL` | Base-table RLS (`questions`) | Unused by FastAPI; revoking from `authenticated` prevents broken `42501` grant while base `questions` stays locked. |
| V2 | `public_answer_options` *(view, `security_invoker=true`)* | `NONE` / `NONE` / `NONE` | `NONE` *(unused)* / **`SELECT` (broken `42501`)** / `NONE` | `ALL` / `ALL` / `ALL` | Base-table RLS (`answer_options`) | Unused by FastAPI; revoking from `authenticated` prevents broken `42501` grant while base `answer_options` stays locked. |

---

## 4. Workflow Compatibility Matrix (With Reviewed Migration 004)

| # | Application Workflow | Code Path Verified | Role / Client Used | Tables / Auth / Storage Touched | Original 004 Status | Reviewed 004 Compatibility |
|---|---|---|---|---|---|---|
| 1 | **Student signup & profile creation** | `/api/v1/auth/register/student` ([auth.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/auth.py#L36-L52), [auth_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/auth_service.py#L72-L178)) | `anon` (Auth), `handle_new_auth_user()` trigger, `service_role` (or fallback `authenticated` upsert) | `auth.users`, `profiles` (`INSERT, UPDATE`) | **AT RISK** (`FORCE RLS` on `profiles` breaks signup trigger if owner lacks `BYPASSRLS`) | **Compatible** (subject to `service_role` & live verify) |
| 2 | **Parent signup & profile creation** | `/api/v1/auth/register/parent` ([auth.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/auth.py#L55-L71), [auth_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/auth_service.py#L180-L188)) | `anon` (Auth), `handle_new_auth_user()` trigger, `service_role` (or fallback `authenticated`) | `auth.users`, `profiles` (`INSERT, UPDATE`) | **AT RISK** (same `FORCE RLS` trigger hazard) | **Compatible** |
| 3 | **Login, refresh & logout** | `/api/v1/auth/login`, `/refresh`, `/logout` ([auth_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/auth_service.py#L250-L351)) | Supabase Auth API + `authenticated` (`SELECT` on `profiles`) + `service_role` fallback | `auth.users`, `profiles` (`SELECT`) | **AT RISK** (if `profiles` `FORCE RLS` causes `42P17` recursion) | **Compatible** |
| 4 | **Password recovery & reset / resend verification** | `/api/v1/auth/password-recovery`, `/password-reset`, `/resend-verification` ([auth.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/auth.py#L132-L171), [auth_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/auth_service.py#L353-L396)) | Supabase Auth HTTP API (`anon` / user Bearer JWT); `/password-reset` resolves user via `get_current_user` -> `profiles` `SELECT` | Supabase Auth, `profiles` (`SELECT` for JWT dependency) | **AT RISK** (profile lookup in `get_current_user`) | **Compatible** |
| 5 | **Student profile updates & academic routing** | `/api/v1/profiles/me`, `/me/education-experience`, `/api/v1/users/me` ([profiles.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/profiles.py#L24-L74), [profile_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/profile_service.py#L70-L177)) | `authenticated` (`user_client`) | `profiles` (`SELECT, UPDATE`), `education_levels/boards/streams` (`SELECT`), `user_activity` (`INSERT`) | **AT RISK** (`FORCE RLS` on `profiles` + `guard_profile_sensitive_columns` trigger) | **Compatible** (anti-escalation trigger still protects `role`, `account_status`, `email`) |
| 6 | **Parent-child linking & consent** | `/api/v1/parents/*` ([parents.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/parents.py#L47-L215), [parent_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/parent_service.py#L42-L219)) | `authenticated` (`user_client`) + `service_role` (`admin_client` for email lookup, verification, revoke, profile join) | `parent_child_relationships`, `parent_consents`, `profiles`, `learning_progress`, `topic_mastery`, `assessment_results`, `ai_recommendations`, `user_activity` | **AT RISK** (`FORCE RLS` on `profiles` & `parent_child_relationships` threatens `is_verified_parent_of()` recursion) | **Compatible** |
| 7 | **Learning resource browsing & bookmarks** | `/api/v1/education/*`, `/api/v1/resources/*` ([education.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/education.py), [resources.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/resources.py#L31-L140)) | `anon` or `authenticated` (`get_public_or_user_client`) for catalog/materials; `authenticated` for bookmarks | 7 education tables, `resource_categories`, `learning_materials` (`SELECT`); `resource_bookmarks` (`SELECT, INSERT, DELETE`) | **Compatible** | **Compatible** |
| 8 | **Assessment delivery & submission** | `/api/v1/assessments/*` ([assessments.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/assessments.py#L43-L158), [assessment_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/assessment_service.py#L53-L210)) | `anon`/`authenticated` (`assessments` list/get); `authenticated` + `service_role` (`/questions`, `/start`, `/submit`) | `assessments` (`SELECT`), `questions` / `answer_options` (`service_role` `SELECT`) | **Partial** (`public_questions` grant to `authenticated` fails `42501`; FastAPI itself uses `service_role`) | **Compatible** (revokes broken unused views; answer keys stay strictly hidden) |
| 9 | **Grading & result storage** | `submit_assessment`, `/results/me` ([assessment_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/assessment_service.py#L211-L404)) | `service_role` for grading writes; `authenticated` (`SELECT` only for results) | `questions`, `answer_options`, `assessment_results`, `student_answers`, `topic_mastery`, `ai_recommendations`, `user_activity` | **Compatible** | **Compatible** |
| 10 | **Progress tracking & AI Tutor** | `/api/v1/progress/*`, `/api/v1/ai-tutor/*` ([progress_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/progress_service.py), [ai_tutor_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/ai_tutor_service.py)) | `authenticated` (`user_client`) + `service_role` (`ai_tutor_interactions`, `user_activity` in AI Tutor) | `learning_progress`, `topic_mastery`, `ai_recommendations`, `user_activity`, `ai_tutor_interactions`, `learning_materials` | **Compatible** | **Compatible** |
| 11 | **Admin user & content management** | `/api/v1/admin/*`, `/api/v1/auth/admin/bootstrap` ([admin.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/admin.py), [admin_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/admin_service.py)) | `Depends(require_admin)` + `service_role` (`get_admin_supabase_client`) | All 24 `public` tables (`GRANT ALL TO service_role`) + Supabase Auth Admin API | **AT RISK** (`is_admin()`/`profiles` `FORCE RLS` risk during admin auth lookup & moderation analytics) | **Compatible** |
| 12 | **Private file uploads & signed URLs** | `POST /api/v1/admin/resources/upload` ([admin.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/admin.py#L252-L271)), `GET /api/v1/resources/{id}/download-url` ([resources.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/resources.py#L143-L163)) | `service_role` (upload); `authenticated` (`user_client` signed download URL) | `storage.objects`, `learning_materials` (`is_published_learning_material_object`) | **AT RISK** (`anon` Storage reads can hit `42501` on helper function due to missing `TO authenticated`) | **Compatible** |

---

## 5. Deep Reviews (Tasks D, E, F & G)

### Review D – `FORCE ROW LEVEL SECURITY` Analysis

In PostgreSQL, `ENABLE ROW LEVEL SECURITY` already enforces RLS on `anon` and `authenticated` because neither role owns any table. `FORCE ROW LEVEL SECURITY` only removes RLS exemption from the **table owner** (inferred as `postgres` from SQL Editor migrations) when that owner does **not** have `SUPERUSER` or `BYPASSRLS`.

1. **Unsafe / Must Exclude (`NO FORCE ROW LEVEL SECURITY`, keep `ENABLE ROW LEVEL SECURITY`):**
   - **`public.profiles`**: Read by `SECURITY DEFINER` helpers `is_admin()`, `current_user_role()`, `is_verified_parent_of()`, written by `on_auth_user_created` (`handle_new_auth_user()`, where `auth.uid()` is `NULL`), and guarded by `guard_profile_sensitive_columns()` (`calls public.is_admin()`). If owner lacks `BYPASSRLS`, `FORCE RLS` causes immediate **`42P17: infinite recursion`** across almost all policies and **`42501` signup failure**.
   - **`public.parent_child_relationships`**: Read by `is_verified_parent_of()`, while its own `pcr_select_parties_or_admin` policy calls `is_admin()` and `profiles` calls `is_verified_parent_of()`. Mutual recursion hazard under non-`BYPASSRLS` owner.
   - **`public.learning_materials`**: Read by `is_published_learning_material_object()` (`SECURITY DEFINER`). Keeping `NO FORCE` prevents unnecessary recursive policy evaluation (`materials_read_published_or_admin` -> `is_admin()` -> `profiles`) inside Storage access checks.
2. **Safe / Justified with `FORCE ROW LEVEL SECURITY` (13 tables):**
   - `parent_consents`, `resource_bookmarks`, `assessments`, `questions`, `answer_options`, `assessment_results`, `student_answers`, `learning_progress`, `topic_mastery`, `ai_recommendations`, `user_activity`, `ai_tutor_interactions`, `platform_moderation_settings`.
   - None of these 13 are queried by `SECURITY DEFINER` functions or DML triggers (`updated_at` trigger only mutates `NEW.updated_at`).
   - Backend operations use `service_role` (`BYPASSRLS`) for administrative/grading writes (`questions`, `answer_options`, `assessment_results`, `student_answers`, `topic_mastery`, `ai_recommendations`, `platform_moderation_settings`, `ai_tutor_interactions`, `user_activity`).
   - **Condition:** Note that if `postgres` in SQL Editor lacks `BYPASSRLS`, manual SQL Editor DML as `postgres` on `platform_moderation_settings` (such as re-running [003_seed_education_structure.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/seed/003_seed_education_structure.sql#L127-L139) lines 127–139) would fail unless run with `service_role` or `postgres` holds `BYPASSRLS`. Section 9 Pre-Flight Query 4 explicitly checks `postgres.rolbypassrls`.

### Review E – Database Functions & Triggers

| Function | `SECURITY` | `search_path` | `PUBLIC` / `anon` / `authenticated` / `service_role` | Security Verification |
|---|---|---|---|---|
| `public.set_updated_at()` | `INVOKER` | `public` | Revoked `PUBLIC, anon, authenticated`; `service_role` has `EXECUTE` | Safe. Trigger execution does not check runtime caller `EXECUTE`. |
| `public.handle_new_auth_user()` | `DEFINER` | `public` | Revoked `PUBLIC, anon, authenticated`; `service_role` has `EXECUTE` | Safe. Coerces unknown/admin signup roles to `'student'`; ignores client `role='admin'`. |
| `public.guard_profile_sensitive_columns()` | `DEFINER` | `public` | Revoked `PUBLIC, anon, authenticated`; `service_role` has `EXECUTE` | Safe. Blocks self-updates to `role`, `account_status`, `email` for non-admin/non-`service_role`. |
| `public.guard_parent_child_verification()` | `DEFINER` | `public` | Revoked `PUBLIC, anon, authenticated`; `service_role` has `EXECUTE` | Safe. Enforces `pending` creation, blocks self-verification and edits to `parent_id`, `student_id`, `verification_code_hash`, `verified_by`, `verified_at`. |
| `public.current_user_role()` | `DEFINER` | `public` | Revoked `PUBLIC, anon`; granted `authenticated, service_role` | Safe. Only called inside `pcr_insert_parent` (`authenticated` only). |
| `public.is_verified_parent_of(UUID)` | `DEFINER` | `public` | Revoked `PUBLIC, anon`; granted `authenticated, service_role` | Safe. Only checks `pcr.parent_id = auth.uid()` and active `'parent'` profile; blocked for `anon`. |
| `public.is_admin()` | `DEFINER` | `public` | Revoked `PUBLIC`; granted `anon, authenticated, service_role` | Safe & needed by catalog policies (`OR public.is_admin()`). For `anon`, `auth.uid()` is `NULL`, returning `FALSE` with zero PII/row leakage. |
| `public.is_published_learning_material_object(TEXT, TEXT)` | `DEFINER` | `public, pg_temp` *(Reviewed 004)* | Revoked `PUBLIC, anon`; granted `authenticated, service_role` | Hardened in Reviewed `004`: checks `auth.role()`, `object_bucket = 'learning-materials'`, non-empty path, no `..`, and `publication_status = 'published'`. |

### Review F – Storage Buckets & Policies Verification

- **Private Buckets ([002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql#L511-L527)):** Both `learning-materials` (`public = FALSE`, 25 MiB limit, PDF/PNG/JPEG/WEBP/MP3/WAV/MP4) and `profile-avatars` (`public = FALSE`, 5 MiB limit, PNG/JPEG/WEBP) are private. Backend [storage_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/storage_service.py#L15-L82) adds stricter 10 MiB material cap, extension-to-MIME consistency check, and path-traversal rejection (`sanitize_storage_path`).
- **Upload Restrictions:** `storage_learning_materials_admin_write` restricts `learning-materials` writes strictly to `public.is_admin()` (and `service_role` in `admin.py`). `storage_profile_avatars_own_access` restricts `profile-avatars` access strictly to `{auth.uid()}/...` or `public.is_admin()`.
- **Published vs Unpublished Protection & Cross-Bucket Fix:**
  - Original `002` caused `permission denied for table learning_materials` even on `profile-avatars` because PostgreSQL evaluated all `SELECT` policies on `storage.objects` inline against `public.learning_materials`.
  - Reviewed `004` isolates the lookup inside `SECURITY DEFINER` `public.is_published_learning_material_object()` **and** adds `TO authenticated` on `storage_learning_materials_authenticated_read`, guaranteeing:
    1. `anon` requests to `profile-avatars` or `learning-materials` never trigger `storage_learning_materials_authenticated_read` or `is_published_learning_material_object()` (prevents planner-reordered `42501` errors).
    2. `authenticated` students/parents can generate signed download URLs **only** for objects matching a `published` `learning_materials` row (unpublished `draft`/`pending_review`/`archived` files are denied).
    3. Authenticated Admins (`public.is_admin()`) retain read/signed-URL access across all `learning-materials`.
    4. Cross-bucket probing via RPC cannot inspect `profile-avatars` because `object_bucket = 'learning-materials'` is enforced inside the helper.

### Review G – Migration Safety

- **Idempotency:** Yes (`REVOKE`, `GRANT`, `ALTER DEFAULT PRIVILEGES`, `CREATE OR REPLACE FUNCTION`, `DROP POLICY IF EXISTS`, `CREATE POLICY`, `ALTER TABLE ...`).
- **Transaction Safety:** Original `004` lacked `BEGIN; ... COMMIT;` (**unsafe**); Reviewed `004` wraps all DDL/DCL inside `BEGIN; ... COMMIT;`. (None of the statements in `004` are non-transactional in PostgreSQL.)
- **PostgreSQL 15+ Compatibility:** Verified (`UNIQUE NULLS NOT DISTINCT` and `security_invoker = true` are PG 15+; Reviewed `004` removes the `security_invoker` `42501` conflict on `public_questions` / `public_answer_options`).
- **Data Preservation:** Zero `DROP TABLE`, `TRUNCATE`, or `DELETE` statements.

---

## 6. Safe SQL Statements (From Original `004`)

- [lines 21–39](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L21-L39): Revoking `CREATE ON SCHEMA public`, granting `USAGE`/`ALL`, and tightening `ALTER DEFAULT PRIVILEGES` for current user and `postgres`.
- [lines 44–53](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L44-L53): Resetting table/view/sequence privileges for `PUBLIC, anon, authenticated` and granting full table/sequence/function access to `service_role` *(safe once wrapped in `BEGIN; ... COMMIT;`)*.
- [lines 60–71](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L60-L71): `anon` `SELECT`-only grants on the 10 public/published tables.
- [lines 77–87](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L77-L87), [lines 93–118](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L93-L118): `authenticated` table privileges + explicit `REVOKE ALL` on `questions`, `answer_options`, `platform_moderation_settings`.
- [lines 126, 128–139](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L126): `FORCE ROW LEVEL SECURITY` on the 13 non-helper sensitive tables.
- [lines 145–160](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L145-L160): Trigger function `EXECUTE` revocations (`set_updated_at`, `handle_new_auth_user`, `guard_profile_sensitive_columns`, `guard_parent_child_verification`) and RPC grants for `current_user_role()`, `is_verified_parent_of(UUID)`, and `is_admin()`.

---

## 7. Unsafe / Flawed SQL Statements in Original `004` & Reasons

1. **Missing `BEGIN; ... COMMIT;` ([file-wide](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L1-L195)):** If any statement after line 44 fails, PostgreSQL leaves lines 1–45 committed with all client and `service_role` privileges stripped.
2. **`ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;` & `ALTER TABLE public.parent_child_relationships FORCE ROW LEVEL SECURITY;` ([lines 124–125](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L124-L125)) + `learning_materials` ([line 127](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L127)):** Creates `42P17` RLS infinite recursion across `is_admin()`, `current_user_role()`, and `is_verified_parent_of()`, and breaks `handle_new_auth_user()` user signup (`42501`) whenever the table/function owner lacks `BYPASSRLS` (and is a no-op if `postgres` holds `BYPASSRLS`).
3. **`GRANT SELECT ON TABLE ... public.public_questions, public.public_answer_options TO authenticated;` ([lines 88–89](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L88-L89)):** Broken when paired with `REVOKE ALL` on `questions` and `answer_options` ([lines 114–118](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L114-L118)) because both views specify `security_invoker = true`. Any `authenticated` query fails with `42501`.
4. **Missing `TO authenticated` on `storage_learning_materials_authenticated_read` & unguarded helper body ([lines 164–195](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql#L164-L195)):** Allows PostgreSQL expression reordering on `anon` Storage calls (`profile-avatars` / `learning-materials`) to hit `is_published_learning_material_object()` after `anon` `EXECUTE` was revoked (`42501`), and omits `auth.role()`, `object_bucket = 'learning-materials'`, `..` traversal rejection, and explicit `pg_temp` ordering in `search_path`.

---

## 8. Corrected Migration 004 SQL

Saved separately (leaving the original `004_phase6_security_hardening_remediation.sql` untouched) at:
[database/migrations/004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql)

Summary of changes inside `_reviewed.sql`:
- Wrapped in `BEGIN; ... COMMIT;`.
- Removed `public_questions` and `public_answer_options` from `authenticated` `SELECT` and explicitly revoked them from `PUBLIC, anon, authenticated`.
- Replaced `FORCE ROW LEVEL SECURITY` on `profiles`, `parent_child_relationships`, and `learning_materials` with explicit `ENABLE ROW LEVEL SECURITY` + `NO FORCE ROW LEVEL SECURITY`; kept `FORCE ROW LEVEL SECURITY` on the other 13 sensitive tables.
- Hardened `public.is_published_learning_material_object(TEXT, TEXT)` (`SET search_path = public, pg_temp`, `auth.role()`, `object_bucket = 'learning-materials'`, blank/`..` guards) and added `TO authenticated` to `storage_learning_materials_authenticated_read`.

---

## 9. Rollback SQL

> **Prepared Only — Do Not Execute Without Approval.** Reverts `FORCE ROW LEVEL SECURITY`, restores the original `002` Storage policy and pre-`004` view/function `EXECUTE` permissions cleanly without re-granting `TRUNCATE` to `anon` or dropping `service_role` runtime permissions unless explicitly requested.

```sql
BEGIN;

-- 1. Disable FORCE ROW LEVEL SECURITY (retains ENABLE ROW LEVEL SECURITY on all tables)
ALTER TABLE public.profiles NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.parent_child_relationships NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.parent_consents NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_materials NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.assessments NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.questions NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.answer_options NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.topic_mastery NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_recommendations NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.ai_tutor_interactions NO FORCE ROW LEVEL SECURITY;
ALTER TABLE public.platform_moderation_settings NO FORCE ROW LEVEL SECURITY;

-- 2. Restore original 002_rls_policies.sql Storage SELECT policy and drop helper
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

DROP FUNCTION IF EXISTS public.is_published_learning_material_object(TEXT, TEXT);

-- 3. Restore view SELECT grants matching 002_rls_policies.sql
GRANT SELECT ON public.public_questions TO authenticated;
GRANT SELECT ON public.public_answer_options TO authenticated;

-- 4. Restore default EXECUTE grants on public functions if reverting RPC lockdown
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_new_auth_user() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.guard_profile_sensitive_columns() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.guard_parent_child_verification() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_verified_parent_of(UUID) TO PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO PUBLIC;

COMMIT;
```

---

## 10. Pre-Flight & Post-Migration Verification SQL (Read-Only)

Run Queries 1–7 after execution (and run Query 4 **before** applying `004_phase6_security_hardening_remediation_reviewed.sql` to verify `postgres.rolbypassrls` and table owners):

```sql
-- 1. Confirm ZERO TRUNCATE, REFERENCES, or TRIGGER grants remain on PUBLIC, anon, or authenticated
SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('PUBLIC', 'anon', 'authenticated')
  AND privilege_type IN ('TRUNCATE', 'REFERENCES', 'TRIGGER')
ORDER BY table_name, grantee, privilege_type;
-- Expected: 0 rows

-- 2. Inspect complete table & view privilege matrix
SELECT table_name, grantee, string_agg(privilege_type, ', ' ORDER BY privilege_type) AS privileges
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('PUBLIC', 'anon', 'authenticated', 'service_role')
GROUP BY table_name, grantee
ORDER BY table_name, grantee;

-- 3. Confirm answer keys, moderation settings, and security_invoker views are blocked for client roles
SELECT table_name, grantee, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('questions', 'answer_options', 'platform_moderation_settings', 'public_questions', 'public_answer_options')
  AND grantee IN ('PUBLIC', 'anon', 'authenticated');
-- Expected: 0 rows

-- 4. Verify role BYPASSRLS flags and table owners (run BEFORE and AFTER migration)
SELECT rolname, rolsuper, rolbypassrls
FROM pg_roles
WHERE rolname IN ('postgres', 'service_role', 'authenticator', 'anon', 'authenticated', 'supabase_auth_admin')
ORDER BY rolname;

SELECT c.relname AS table_name,
       pg_get_userbyid(c.relowner) AS owner_role,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY c.relname;

-- 5. Verify function ownership, SECURITY DEFINER, search_path, and EXECUTE ACLs
SELECT p.proname AS function_name,
       pg_get_userbyid(p.proowner) AS owner_role,
       p.prosecdef AS security_definer,
       p.proconfig AS function_config,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec,
       has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_exec
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
ORDER BY p.proname;

-- 6. Verify Storage buckets remain private and policies match reviewed definitions
SELECT id, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('learning-materials', 'profile-avatars')
ORDER BY id;

SELECT policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'storage' AND tablename = 'objects'
ORDER BY policyname;

-- 7. Non-mutating role-impersonation smoke checks (rolled back automatically)
BEGIN;
SET LOCAL ROLE anon;
SELECT COUNT(*) AS anon_levels FROM public.education_levels;
SELECT public.is_admin() AS anon_is_admin;
SELECT COUNT(*) AS anon_profile_avatars_rows FROM storage.objects WHERE bucket_id = 'profile-avatars';
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT public.is_admin() AS auth_is_admin_ok;
SELECT COUNT(*) AS auth_profiles_ok FROM public.profiles;
ROLLBACK;

BEGIN;
SET LOCAL ROLE service_role;
SELECT COUNT(*) AS service_questions_ok FROM public.questions;
SELECT COUNT(*) AS service_moderation_ok FROM public.platform_moderation_settings;
ROLLBACK;
```

---

## 11. Exact Recommended Execution Order

1. **Pre-Flight Check (Supabase Dashboard -> SQL Editor):** Run Query 4 from Section 10 to inspect `pg_roles.rolbypassrls` and `pg_class.relowner` / `pg_proc.proowner` (confirm `postgres` owns the `public` tables/functions).
2. **Apply Reviewed Migration (Manual, Once Approved):** Copy and run [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql) in Supabase Dashboard -> SQL Editor as `postgres`.
3. **Post-Migration Verification SQL (Read-Only):** Run Queries 1–7 from Section 10 and confirm zero `TRUNCATE`/`REFERENCES`/`TRIGGER` grants on client roles, `service_role` access across all 24 tables, `NO FORCE` on the 3 helper-dependent tables, and clean `ROLLBACK` smoke tests.
4. **Update Phase 6 Test Alignment (Optional Follow-Up):** Note that [test_phase6_security_audit.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_phase6_security_audit.py#L38-L53) currently points at `004_phase6_security_hardening_remediation.sql` and asserts `FORCE ROW LEVEL SECURITY` on `profiles` and `parent_child_relationships`; align the test and replace/promote `_reviewed.sql` only after explicit approval.
5. **Live End-to-End Integration Check:** Run `pytest -v -m integration` (and `/health/supabase` + student signup / login / assessment / parent linking / Storage signed URL smoke tests) once the reviewed migration is applied.

---

## 12. Risks, Expected Impact & Final Readiness Decision

### Risks & Expected Impact
- **Expected Positive Impact After Applying Reviewed `004`:**
  - Unblocks `service_role` and `authenticated` FastAPI endpoints (`42501` -> operational).
  - Eliminates dangerous `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `SCHEMA CREATE` privileges for `PUBLIC`, `anon`, and `authenticated`.
  - Prevents `anon` Storage operations (`profile-avatars` list / `learning-materials` list) from raising cross-table/function `42501` errors while keeping unpublished materials unreachable.
  - Prevents `anon` PostgREST RPC probing of `current_user_role()` and `is_verified_parent_of()`.
- **Remaining Conditions / Risks to Monitor:**
  - If `postgres` on your specific Supabase instance lacks `BYPASSRLS`, re-running seed DML as `postgres` on `platform_moderation_settings` (which has `FORCE RLS` in Reviewed `004`) requires executing via `service_role` or setting JWT admin claims—Query 4 checks `postgres.rolbypassrls` before execution.
  - [test_phase6_security_audit.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_phase6_security_audit.py) still validates original `004` until promoted/aligned by explicit decision.

### Final Readiness Decision

- **Original [004_phase6_security_hardening_remediation.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation.sql):** **`NOT READY`**
- **Reviewed [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql):** **`READY WITH CONDITIONS`** *(Safe for manual execution in Supabase Dashboard SQL Editor after running Pre-Flight Query 4 and explicitly approving deployment.)*
