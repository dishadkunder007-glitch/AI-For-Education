# ANVIKSHA – Final Student Dashboard Backend Implementation & Validation Report

**Project:** ANVIKSHA – Discover. Learn. Grow.  
**Target Experience:** Single Primary Experience — **Student Dashboard** (Nursery–Class 5, Classes 6–10, PUC Science/Commerce/Arts)  
**Stack:** Python 3.11, FastAPI (`/api/v1`), Pydantic, Uvicorn, Supabase PostgreSQL, Supabase Auth, Supabase Storage, pytest  
**Swagger / OpenAPI Docs:** `http://127.0.0.1:8000/docs` (`GET /openapi.json`, `GET /docs`, `GET /redoc`)

---

## Feature Completion Status Matrix (Honest Verification Summary)

| Capability Area | Status | Notes |
|---|---|---|
| **Root, Health, OpenAPI Docs (`/`, `/health`, `/docs`, `/openapi.json`)** | **IMPLEMENTED AND TESTED** | Verified via `TestClient`; Swagger HTML & full OpenAPI 3 schema verified (`test_app_health.py`, `test_final_student_backend.py`). |
| **Student Auth & Session APIs (`/auth/{register,login,logout,refresh,forgot-password,reset-password,me}`)** | **IMPLEMENTED AND TESTED** *(Offline/Mocked Auth)* | Verified student-only role enforcement, refresh/suspended checks, JWT validation (HS256 + RS256 JWKS), and 422 custom validator serialization fix (`handle_validation_error` in `app/main.py`). Live Supabase Auth queries await live integration run. |
| **Student Profile & Education Setup (`GET/PATCH /users/me`, `/profiles/me`, `/profiles/me/education-experience`)** | **IMPLEMENTED AND TESTED** *(Offline)* | Enforces immutable `role`/`account_status`/`email`, sanitizes `avatar_path`, trims `full_name`, validates PUC streams, and logs activity. |
| **Consolidated Student Dashboard (`GET /api/v1/student/dashboard`)** | **IMPLEMENTED AND TESTED** *(Offline)* | Single consolidated student-only endpoint combining profile, level/board/stream, subjects, progress, activity, published resources, assessments, results, bookmarks, and AI recommendations without client `user_id` trust. |
| **Education Catalog APIs (`/education/{catalog,levels,boards,streams,courses,subjects,chapters,topics}`)** | **IMPLEMENTED AND TESTED** *(Offline)* | Supports Nursery–5, Classes 6–10, PUC Science/Commerce/Arts, pagination, `difficulty_level`, and inactive-node protection (`404`). |
| **Learning Resources & Bookmarks (`/resources/{search,categories,bookmarks/me,{id},{id}/bookmark,{id}/download-url}`)** | **IMPLEMENTED AND TESTED** *(Offline)* | Published-only visibility, non-admin `storage_path` redaction (`has_downloadable_file`), signed download URLs, and per-user bookmark isolation. |
| **Quizzes & Assessments (`/assessments/{,{id},{id}/questions,{id}/start,{id}/submit,results/me,results/{result_id}}`)** | **IMPLEMENTED AND TESTED** *(Offline)* | Server-side grading, answer-key stripping, unanswered auto-submit (`answers: []`), duplicate question validation, ownership enforcement on `results/{result_id}` (`403`/`404`). |
| **Student Progress Tracking (`/progress/{me,dashboard,subjects,subjects/{id},topics,topics/{id}/complete,lessons/{id}/complete,me/...}`)** | **IMPLEMENTED AND TESTED** *(Offline)* | Real DB-derived `total_subjects`, `completed_topics_count`, `topics_in_progress_count`, subject rollups, topic mastery, and idempotent topic progress upsert. |
| **AI Tutor Integration (`/ai-tutor/{ask,context-preview,history}`)** | **IMPLEMENTED AND TESTED (Contract/Safety/Timeout)** / **BLOCKED BY EXTERNAL DEPENDENCY (Live Inference)** | Context assembly, prompt moderation, rate limiting, `504` timeout handling, `502` upstream error isolation, `503` unconfigured check, consent-aware history, and `httpx`-mocked tests pass; `ai-services/` is currently empty in repo and external `AI_SERVICE_URL` must be connected at deployment. |
| **Live Supabase DB Remediation & Integration Run** | **IMPLEMENTED BUT NOT LIVE-VERIFIED** | [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql) and [005_learning_progress_topic_unique_index.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/005_learning_progress_topic_unique_index.sql) are saved locally and NOT executed live per project rules. |
| **Parent Dashboard & Admin Dashboard UI Expansion** | **NOT IMPLEMENTED** *(Excluded by Product Scope)* | Intentionally not expanded; existing `parents.py` / `admin.py` routes retained intact for backward compatibility and database population tests. |

---

## 1. Initial Architecture Audit Summary

Detailed pre-implementation findings are recorded in [final_backend_architecture_audit.md](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/docs/final_backend_architecture_audit.md):
- Verified all 24 tables in `001_initial_schema.sql`, RLS & Storage policies in `002_rls_policies.sql`, seed records in `003_seed_education_structure.sql`, and Phase 6.1 reviewed hardening SQL.
- Identified missing Student-first endpoints (`/auth/register`, `/auth/forgot-password`, `/auth/reset-password`, `PATCH /users/me`, `GET /student/dashboard`, `GET /assessments/results/{result_id}`, `/progress/{dashboard,subjects,subjects/{id},topics,topics/{id}/complete}`, `GET /ai-tutor/history`).
- Identified a latent crash in [main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/main.py) (`handle_validation_error`) where custom `@field_validator` `ValueError` instances in Pydantic `exc.errors()` triggered `TypeError: Object of type ValueError is not JSON serializable` instead of HTTP `422`.

---

## 2. Existing Functionality Reused

- FastAPI factory, exception handlers, and CORS in [app/main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/main.py) & [main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/main.py).
- Stateless Supabase client manager & health diagnostics in [supabase.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/database/supabase.py) and JWKS/HS256 JWT verification in [security.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/security.py).
- RBAC dependencies in [dependencies.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/dependencies.py).
- Services & repositories: `AuthService`, `ProfileService`, `EducationService`, `ResourceService`, `StorageService`, `AssessmentService`, `ProgressService`, `AITutorService`, `BaseRepository`, and domain repositories.

---

## 3. Newly Implemented Features & Fixes

1. **Authentication & Validation Hardening ([auth.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/auth.py), [auth_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/auth_service.py), [main.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/main.py)):**
   - Added `POST /api/v1/auth/register` (strictly creates `student`), `POST /api/v1/auth/forgot-password`, `POST /api/v1/auth/reset-password`, suspended-account rejection in `refresh_session()`, and `jsonable_encoder` in `handle_validation_error`.
2. **Profile & User Updates ([users.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/users.py), [profile.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/schemas/profile.py), [profile_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/profile_service.py)):**
   - Added `PATCH /api/v1/users/me`, whitespace validation for `full_name`, `sanitize_storage_path()` validation for `avatar_path`, and explicit `email` stripping alongside `role`/`account_status`.
3. **Consolidated Student Dashboard ([student.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/student.py), [student_dashboard_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/student_dashboard_service.py), [dashboard.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/schemas/dashboard.py)):**
   - Added `GET /api/v1/student/dashboard` returning complete profile, academic setup, subjects, progress, activity, published resources, available assessments, recent results, bookmarks, and AI recommendations using minimum queries and graceful unconfigured-profile defaults.
4. **Assessments & Grading ([assessments.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/assessments.py), [assessment_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/assessment_service.py), [assessment.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/schemas/assessment.py), [assessment_repo.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/repositories/assessment_repo.py)):**
   - Added `GET /api/v1/assessments/results/{result_id}` with student ownership enforcement, reconstructed graded explanations (when `show_answers_after_submit=true`), `answers: []` empty auto-submit support, duplicate `question_id` rejection, `abandoned` attempt guard, and expanded `list_assessments` filters (`experience_group`, `board_id`, `stream_id`, `chapter_id`, `topic_id`).
5. **Progress Tracking ([progress.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/progress.py), [progress_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/progress_service.py), [progress_repo.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/repositories/progress_repo.py), [progress.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/schemas/progress.py)):**
   - Added `GET /api/v1/progress/dashboard`, `GET /api/v1/progress/subjects`, `GET /api/v1/progress/subjects/{subject_id}`, `GET /api/v1/progress/topics`, `POST /api/v1/progress/topics/{topic_id}/complete`, real `total_subjects`/`completed_topics_count`/`topics_in_progress_count` rollup metrics, and idempotent topic-only upsert.
6. **AI Tutor Privacy & Resilience ([ai_tutor.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/ai_tutor.py), [ai_tutor_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/ai_tutor_service.py), [ai_tutor.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/schemas/ai_tutor.py)):**
   - Added `GET /api/v1/ai-tutor/history`, explicit `504 AI_SERVICE_TIMEOUT` handling on `httpx.TimeoutException`, and `parent_consents` (`ai_tutor_usage = revoked`) interaction storage guard.

---

## 4. Authentication API Documentation (`/api/v1/auth`, `/api/v1/users`)

- `POST /api/v1/auth/register` *(Public -> Student only)* & `/register/student`: Creates Supabase Auth user + `profiles` row (`role='student'`).
- `POST /api/v1/auth/login` *(Public)*: Authenticates email/password via Supabase Auth, rejects suspended accounts (`403`), returns JWT tokens + `user`.
- `POST /api/v1/auth/refresh` *(Public)*: Refreshes session token, rejecting suspended accounts (`403`).
- `POST /api/v1/auth/logout` *(Bearer)*: Global/session sign-out via Supabase Auth.
- `POST /api/v1/auth/forgot-password` *(and `/password-recovery`, Public)* & `POST /api/v1/auth/reset-password` *(and `/password-reset`, Bearer)*.
- `GET /api/v1/auth/me` *(Bearer)*, `GET /api/v1/users/me` *(Bearer)*, `PATCH /api/v1/users/me` *(Bearer)*.

**Sample Register Request (`POST /api/v1/auth/register`):**
```json
{
  "full_name": "Rohan Student",
  "email": "rohan@example.com",
  "password": "Password123",
  "preferred_language": "en"
}
```
**Sample Register Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Student registered successfully.",
  "data": {
    "access_token": "<jwt>",
    "refresh_token": "<refresh>",
    "token_type": "bearer",
    "expires_in": 3600,
    "requires_email_verification": false,
    "user": {
      "id": "...",
      "email": "rohan@example.com",
      "full_name": "Rohan Student",
      "role": "student",
      "account_status": "active",
      "preferred_language": "en",
      "email_confirmed": true
    }
  }
}
```

---

## 5. Student Dashboard API Documentation (`GET /api/v1/student/dashboard`)

Requires `Authorization: Bearer <student_jwt>` (`require_student`). Returns `401` if unauthenticated, `403` for non-student or suspended accounts, and derives all queries strictly from `current_user.user_id`.

**Sample Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "profile": { "id": "...", "full_name": "Aarav Student", "role": "student", "experience_group": "nursery_to_5" },
    "education_level": { "id": "...", "code": "CLASS_4", "name": "Class 4", "experience_group": "nursery_to_5" },
    "board": { "id": "...", "code": "CBSE", "name": "CBSE" },
    "stream": null,
    "needs_education_setup": false,
    "supported_features": ["phonics", "numbers", "basic_math", "interactive_quizzes", "voice_tutor"],
    "available_subjects": [{ "id": "...", "code": "C4_MATH", "name": "Mathematics" }],
    "progress_summary": {
      "student_id": "...",
      "total_subjects": 1,
      "completed_topics_count": 1,
      "topics_in_progress_count": 0,
      "overall_completion_percent": 100.0,
      "completed_lessons_count": 0,
      "total_assessments_completed": 0,
      "average_quiz_score_percent": 0.0,
      "subject_summaries": [],
      "weak_topics": [],
      "recommendations": [],
      "recent_activity": []
    },
    "recent_activity": [],
    "recommended_resources": [{ "id": "...", "title": "Class 4 Fractions Guide", "has_downloadable_file": true, "storage_path": null }],
    "available_assessments": [],
    "recent_assessment_results": [],
    "bookmarks": [],
    "ai_recommendations": []
  }
}
```

---

## 6. Education Catalog API Documentation (`/api/v1/education`)

Public / Optional Bearer read-only endpoints backed by real database rows:
- `GET /api/v1/education/catalog`
- `GET /api/v1/education/levels?experience_group=nursery_to_5|classes_6_to_10|puc&page=1&page_size=50`
- `GET /api/v1/education/boards?page=1&page_size=50`
- `GET /api/v1/education/streams?page=1&page_size=50`
- `GET /api/v1/education/courses?education_level_id=&experience_group=&board_id=&stream_id=&language=&q=&page=1&page_size=50`
- `GET /api/v1/education/subjects?education_level_id=&experience_group=&board_id=&stream_id=&course_id=&q=&page=1&page_size=100`
- `GET /api/v1/education/subjects/{subject_id}/chapters?q=&page=1&page_size=100`
- `GET /api/v1/education/chapters/{chapter_id}/topics?difficulty_level=beginner|standard|advanced&q=&page=1&page_size=100`

---

## 7. Learning Resource API Documentation (`/api/v1/resources`)

- `GET /api/v1/resources` and `GET /api/v1/resources/search`: Paginated published materials (`has_downloadable_file`, redacted `storage_path`/`storage_bucket` for non-admins).
- `GET /api/v1/resources/categories`: Experience-group categories (`page`, `page_size`).
- `GET /api/v1/resources/{material_id}`: Single published material (`404` if draft/pending/archived).
- `GET /api/v1/resources/{material_id}/download-url?expires_in=300`: Requires Bearer JWT; generates short-lived signed URL for private Storage files (`60..3600` seconds).
- `GET /api/v1/resources/bookmarks/me`, `POST /{material_id}/bookmark`, `DELETE /{material_id}/bookmark`: Authenticated user's own bookmarks only.

---

## 8. Assessment API Documentation (`/api/v1/assessments`)

- `GET /api/v1/assessments`: Filter published quizzes/mock exams by `experience_group`, `education_level_id`, `board_id`, `stream_id`, `subject_id`, `chapter_id`, `topic_id`, `quiz_level`, `quiz_mode`, `is_mock_exam`, `page`, `page_size`.
- `GET /api/v1/assessments/{assessment_id}`: Assessment metadata & instructions (`description`).
- `GET /api/v1/assessments/{assessment_id}/questions`: Student-only (`require_student`); answer keys strictly stripped.
- `POST /api/v1/assessments/{assessment_id}/start`: Starts tracked `in_progress` attempt (`result_id`, questions without keys).
- `POST /api/v1/assessments/{assessment_id}/submit`: Server-side scoring; supports unanswered questions (`answers: []` or partial), rejects duplicate `question_id` (`422`), rejects re-submission (`409`), updates `topic_mastery` & `ai_recommendations`.
- `GET /api/v1/assessments/results/me` & `GET /api/v1/assessments/results/{result_id}`: Student-only history and individual attempt breakdown (`403` across users).

**Sample Submit Request (`POST /api/v1/assessments/{assessment_id}/submit`):**
```json
{
  "result_id": "2c8d1b...",
  "time_taken_seconds": 25,
  "answers": [
    { "question_id": "9f331c...", "selected_option_id": "44aa11..." }
  ]
}
```

---

## 9. Progress Tracking API Documentation (`/api/v1/progress`)

All endpoints enforce `Depends(require_student)` and derive `student_id` from `current_user.user_id`:
- `GET /api/v1/progress/me` and `GET /api/v1/progress/dashboard`
- `GET /api/v1/progress/subjects` and `GET /api/v1/progress/subjects/{subject_id}`
- `GET /api/v1/progress/topics?subject_id=&chapter_id=`
- `POST /api/v1/progress/topics/{topic_id}/complete` *(body optional, defaults to `completed` 100%)*
- `GET /api/v1/progress/me/lessons`, `POST /lessons/{material_id}/complete`, `GET /me/weak-topics`, `GET /me/mastery`, `GET /me/recommendations`, `POST /me/activity`.

**Sample Topic Complete Request (`POST /api/v1/progress/topics/{topic_id}/complete`):**
```json
{
  "status": "completed",
  "completion_percent": 100,
  "time_spent_seconds": 210
}
```

---

## 10. AI Integration Contract (`/api/v1/ai-tutor`)

- **Endpoints:** `POST /api/v1/ai-tutor/ask`, `POST /api/v1/ai-tutor/context-preview`, `GET /api/v1/ai-tutor/history`.
- **Outbound HTTP Contract (`Backend -> AI_SERVICE_URL`):** Sends `Authorization: Bearer <AI_PROVIDER_API_KEY>` (when set) and JSON `{"question": "...", "context": {...}}` (`student_id`, `experience_group`, `education_level`, `board`, `stream`, `subject`, `topic`, `preferred_language`, `weak_topics`, `response_style`, `voice_learning_enabled`, `child_safe_mode`).
- **Expected Upstream Response:** `{"answer": "...", "suggested_follow_ups": ["..."]}`.
- **Resilience:** `503 SERVICE_NOT_CONFIGURED` if `AI_SERVICE_URL` is blank; `504 AI_SERVICE_TIMEOUT` on `httpx.TimeoutException`; `502 EXTERNAL_SERVICE_ERROR` on connection or HTTP `>= 400` upstream errors; `429 RATE_LIMIT_EXCEEDED` per student per minute; `422` prompt-safety filter.

---

## 11. Database Tables & Required Migrations

- **Reused Tables:** `profiles`, `education_levels`, `education_boards`, `academic_streams`, `courses`, `subjects`, `chapters`, `topics`, `resource_categories`, `learning_materials`, `resource_bookmarks`, `assessments`, `questions`, `answer_options`, `assessment_results`, `student_answers`, `learning_progress`, `topic_mastery`, `ai_recommendations`, `user_activity`, `ai_tutor_interactions`, plus `parent_consents` (read-only privacy check for AI Tutor storage).
- **Migrations Status (NOT Executed Live):**
  1. **Security Hardening (Required Prior to Live API Calls):** [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql) — grants `service_role`/`authenticated`/`anon` least privileges, fixes Storage cross-bucket check, and prevents `FORCE RLS` recursion.
  2. **New Student Topic Index Migration:** [005_learning_progress_topic_unique_index.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/005_learning_progress_topic_unique_index.sql) — adds partial unique index `uq_learning_progress_student_topic_only` on `public.learning_progress (student_id, topic_id) WHERE material_id IS NULL AND topic_id IS NOT NULL` inside `BEGIN ... COMMIT` (with rollback & verification SQL). Application logic (`upsert_topic_progress`) also avoids `ON CONFLICT` errors even before `005` is applied.

---

## 12. RLS & Security Summary

- **Never Trust Client Identity:** Every authenticated route binds `user_id` / `role` from verified JWT claims + `profiles` table lookup.
- **No Answer Key Exposure:** `questions` and `answer_options` remain `service_role`-only (`004_reviewed` revokes `PUBLIC, anon, authenticated`), and `QuestionPublicResponse` omits `correct_answer_text` / `is_correct`.
- **Private Storage & Path Redaction:** Buckets remain `public = FALSE`; public/student material endpoints redact `storage_path` and `storage_bucket`; downloads use short-lived signed URLs after `published` verification.
- **Secrets Protection:** `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_SECRET`, and `AI_PROVIDER_API_KEY` remain server-only in `backend/.env`.

---

## 13. Automated Test Results

- **Command:** `.\.venv\Scripts\python.exe -m pytest -v -m "not integration"`
- **Result:** **46 passed, 0 failed, 1 deselected** (`test_live_supabase_connection_and_auth_endpoints_when_configured`), **1 warning** (`StarletteDeprecationWarning` on `httpx` in `fastapi/testclient.py`).
- **Suites Covering Student Backend:**
  - [test_app_health.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_app_health.py)
  - [test_auth_and_jwt.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_auth_and_jwt.py)
  - [test_rbac_security.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_rbac_security.py)
  - [test_education_and_resources.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_education_and_resources.py)
  - [test_assessments_and_progress.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_assessments_and_progress.py)
  - [test_phase7_content_management.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_phase7_content_management.py)
  - [test_final_student_backend.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_final_student_backend.py)
  - [test_phase6_security_audit.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_phase6_security_audit.py), [test_parents.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_parents.py), [test_ai_tutor_and_admin.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_ai_tutor_and_admin.py), [test_sql_migrations.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_sql_migrations.py).

---

## 14. Known Limitations

1. Live Supabase integration tests (`-m integration`) were not run; live DB requires manual execution of [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql) and optional [005_learning_progress_topic_unique_index.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/005_learning_progress_topic_unique_index.sql) in Supabase SQL Editor.
2. External AI Tutor service (`ai-services/`) is currently empty and requires `AI_SERVICE_URL` (+ `AI_PROVIDER_API_KEY` if required) before live AI responses can be served.
3. Sliding-window AI rate limiting (`rate_limit.py`) is in-memory per Uvicorn worker process (adequate for single-node dev/staging; move to Redis for multi-worker horizontal scaling).

---

## 15. Frontend Integration Instructions

1. **Startup & Docs:** Run backend from `backend/` using `.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000` and inspect schemas at `http://127.0.0.1:8000/docs`.
2. **Auth Flow:** Register via `POST /api/v1/auth/register`, log in via `POST /api/v1/auth/login`, store Bearer JWT client-side (never store `SUPABASE_SECRET_KEY` in frontend), refresh via `POST /api/v1/auth/refresh`, and recover passwords via `/forgot-password` -> `/reset-password`.
3. **Onboarding & Student Dashboard:** After login, call `GET /api/v1/student/dashboard`. If `needs_education_setup` is `true`, guide the student through `/education/levels`, `/boards`, and `/streams` (mandatory for `puc`), save via `PATCH /api/v1/profiles/me/education-experience`, and re-fetch `GET /api/v1/student/dashboard`.
4. **Learning Flow:** Browse subjects -> chapters -> topics (`/education/...`), stream/download published resources (`has_downloadable_file -> GET /resources/{id}/download-url`), bookmark favorites (`/resources/{id}/bookmark`), record completion via `POST /progress/lessons/{id}/complete` and `POST /progress/topics/{id}/complete`, take quizzes (`/assessments/{id}/start` -> `/submit` -> `/results/{result_id}`), and invoke `/ai-tutor/ask` & `/ai-tutor/history`.
