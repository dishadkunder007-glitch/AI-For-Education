# ANVIKSHA – Final Complete Backend Architecture & Database Audit (Phase A)

**Scope:** Complete pre-implementation audit of `backend/`, `database/`, `ai-services/`, and existing test coverage focused on delivering ONE production-oriented **Student Dashboard** experience (supporting Nursery–Class 5, Classes 6–10, and PUC Science/Commerce/Arts).  
**Baseline:** All files inspected prior to Phase B–L edits. Zero live SQL executed; migrations `001`–`003` and original `004` preserved untouched.

---

## 1. Repository & Stack Inventory

- **Entrypoint & Core Config:** [main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/main.py) -> [app/main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/main.py) (`/`, `/health`, `/health/supabase`, `/docs`, `/redoc`, `/openapi.json`), [config.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/config.py), [security.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/security.py), [exceptions.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/exceptions.py), [rate_limit.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/rate_limit.py).
- **Supabase Layer:** [supabase.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/database/supabase.py) (`get_anon_client`, `get_user_client` binding user Bearer JWT for RLS `auth.uid()`, `get_admin_client` server-only `SUPABASE_SECRET_KEY`, and secret-scrubbing `/health/supabase`).
- **API Routers (`backend/app/api/router.py`, prefix `/api/v1`):**
  - `auth.py`, `users.py`, `profiles.py`, `education.py`, `resources.py`, `assessments.py`, `progress.py`, `ai_tutor.py`, plus retained compatibility modules `parents.py` and `admin.py`.
- **Services & Repositories:** `auth_service.py`, `profile_service.py`, `education_service.py`, `resource_service.py`, `storage_service.py`, `assessment_service.py`, `progress_service.py`, `ai_tutor_service.py`, plus `parent_service.py`, `admin_service.py`, and repositories (`base.py`, `profile_repo.py`, `education_repo.py`, `resource_repo.py`, `assessment_repo.py`, `progress_repo.py`, `parent_repo.py`).
- **AI Service Directory (`ai-services/`):** Empty directory in workspace; external AI tutor service is configured at runtime via backend-only `AI_SERVICE_URL` / `AI_PROVIDER_API_KEY`.

---

## 2. Database Tables, Views, Functions & Live Security Remediation Status

### Existing Tables Inspected ([001_initial_schema.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/001_initial_schema.sql))
All 24 tables exist in SQL migrations with UUID PKs (`gen_random_uuid()`), relational foreign keys, check constraints, and `ENABLE ROW LEVEL SECURITY` in [002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql):

| Domain | Tables |
|---|---|
| **Identity & Consent (Retained)** | `profiles`, `parent_child_relationships`, `parent_consents` |
| **Education Catalog** | `education_levels`, `education_boards`, `academic_streams`, `courses`, `subjects`, `chapters`, `topics` |
| **Resources & Storage Links** | `resource_categories`, `learning_materials`, `resource_bookmarks` |
| **Assessments & Grading** | `assessments`, `questions`, `answer_options`, `assessment_results`, `student_answers` |
| **Progress & AI Tutor** | `learning_progress`, `topic_mastery`, `ai_recommendations`, `user_activity`, `ai_tutor_interactions`, `platform_moderation_settings` |

- **Views (`security_invoker = true`):** `public_questions`, `public_answer_options`.
- **Storage Buckets (`public = FALSE`):** `learning-materials` (25 MiB cap in DB, 10 MiB default app upload cap), `profile-avatars` (5 MiB cap).
- **Live Remediation Status (Verified State):** The reviewed Phase 6.1 hardening SQL ([004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql)) exists **locally only and has NOT yet been applied on live Supabase**. Prior Phase 6 read-only probes recorded `service_role` `42501` errors and stale `anon` privileges on `education_levels` prior to remediation, so live Supabase integration must wait until `_reviewed.sql` is applied in Supabase SQL Editor.

---

## 3. Domain-by-Domain Gap Analysis

| Domain | Already Implemented | Partially Implemented / Gaps Identified | Planned Phase Resolution |
|---|---|---|---|
| **Authentication (Phase B)** | `/register/student`, `/login`, `/refresh`, `/logout`, `/me`, `/password-recovery`, `/password-reset`, `/resend-verification`, `GET /users/me`, `SupabaseJWTVerifier` (JWKS + HS256), suspended check on login & `get_current_user` | 1. Missing student routes: `POST /auth/register`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `PATCH /users/me`.<br>2. `refresh_session()` does not reject `suspended` accounts.<br>3. `ProfileUpdateRequest.full_name` lacks whitespace check & `avatar_path` lacks traversal sanitization. | Phase B & C |
| **Student Profile & Setup (Phase C)** | `GET/PATCH /profiles/me`, `GET/PATCH /profiles/me/education-experience` (`nursery_to_5`, `classes_6_to_10`, `puc` stream validation + activity logging) | `PATCH /users/me` missing; `ProfileUpdateRequest` needs whitespace/avatar hardening cleanly shared with `/profiles/me`. | Phase C |
| **Education Catalog (Phase D)** | All 8 routes (`/catalog`, `/levels`, `/boards`, `/streams`, `/courses`, `/subjects`, `/subjects/{id}/chapters`, `/chapters/{id}/topics`) completed in Phase 7 with pagination & filters | None (preserve existing routes & test coverage). | Retain & test |
| **Learning Resources (Phase E)** | `/resources`, `/resources/search`, `/resources/categories`, `/resources/{id}`, `/download-url`, `/bookmarks/me`, bookmark `POST`/`DELETE`, Storage path redaction & size/MIME checks | `StorageService` works with private `learning-materials`; student avatar uploads use `avatar_path` metadata without exposing public buckets. Verify all student filters (`class`/level, `subject`, `chapter`, `resource_type`) cleanly. | Retain & verify |
| **Assessments (Phase F)** | `GET /assessments`, `GET /assessments/{id}`, `GET /assessments/{id}/questions`, `POST /start`, `POST /submit`, `GET /results/me`, server-side scoring + answer-key stripping | 1. Missing `GET /api/v1/assessments/results/{result_id}`.<br>2. `AssessmentSubmitRequest.answers` requires `min_length=1` (blocks empty auto-submit when all questions are left unanswered).<br>3. Duplicate `question_id` entries in a submission silently overwrite rather than validating.<br>4. Attempt status check on `submit` only checks `'completed'`, not `'abandoned'`. | Phase F |
| **Progress Tracking (Phase G)** | `GET /progress/me`, `/me/lessons`, `POST /lessons/{id}/complete`, `/me/weak-topics`, `/me/mastery`, `/me/recommendations`, `/me/activity` | 1. Missing `GET /progress/subjects`, `GET /progress/subjects/{subject_id}`, `GET /progress/topics`, `POST /progress/topics/{topic_id}/complete`, `GET /progress/dashboard`.<br>2. `StudentProgressDashboardResponse` lacks `total_subjects`, `completed_topics_count`, `topics_in_progress_count`.<br>3. `learning_progress` DB constraint `UNIQUE(student_id, material_id)` allows duplicate topic-only rows (`material_id IS NULL`) unless handled cleanly in repository + optional partial unique index (`005`). | Phase G & J |
| **AI Tutor (Phase H)** | `POST /ai-tutor/ask`, `POST /ai-tutor/context-preview`, moderation filter, sliding-window rate limiter, `AITutorContextPayload`, `AITutorInteractionRepository.list_for_student()` | 1. Missing `GET /ai-tutor/history` route to expose student conversation history.<br>2. `httpx.TimeoutException` is folded into generic `httpx.HTTPError` instead of clean timeout error handling.<br>3. Does not check `parent_consents` (`ai_tutor_usage = revoked`) before persisting interactions.<br>4. `ai-services/` is empty externally. | Phase H |
| **Student Dashboard (Phase I)** | Only scattered `/profiles/me`, `/education-experience`, `/progress/me` | Missing unified `GET /api/v1/student/dashboard` returning profile, level/board/stream, subjects, progress summary, recent activity, resources, assessments, results, bookmarks, and AI recommendations efficiently from authenticated `user_id`. | Phase I |
| **Compatibility Modules** | Existing `admin.py` and `parents.py` routes and tests pass (`41 passed` offline) | Retained intact without expanding Parent or Admin dashboards per final product scope. | Retain only |

---

## 4. Schema & Security Findings Summary

1. **Migration `005` Assessment (`learning_progress` topic uniqueness):** `001_initial_schema.sql` defines `CONSTRAINT learning_progress_unique_material UNIQUE (student_id, material_id)`, where `material_id` is nullable (`topic_id` tracks topic completion when `material_id IS NULL`). Rather than relying on `ON CONFLICT (student_id, topic_id)`—which would fail against unmigrated live Postgres with `42P10`—`LearningProgressRepository.upsert_topic_progress()` will check existing `(student_id, topic_id, material_id IS NULL)` rows safely before updating/inserting. A non-destructive, idempotent partial index migration (`database/migrations/005_learning_progress_topic_unique_index.sql` with `BEGIN ... COMMIT`, rollback, and verification SQL) will be saved locally only to harden topic-level uniqueness once manually applied alongside `004_reviewed`.
2. **Existing Security Controls Preserved:** JWT cryptographic validation + DB role resolution (`_resolve_authenticated_user`), answer-key stripping in `AssessmentService`, private storage signed URLs, private `storage_path` redaction in resource listings, and server-derived `current_user.user_id` ownership checks remain enforced on every endpoint.
