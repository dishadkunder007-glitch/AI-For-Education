# ANVIKSHA Backend API Contracts (Frontend & AI/ML Integration)

Base URL (local development): `http://127.0.0.1:8000`  
API Prefix: `/api/v1`  
Interactive Swagger UI: `http://127.0.0.1:8000/docs`

All error responses follow one consistent structure:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable explanation",
    "details": null
  }
}
```

---

## 1. Frontend Integration Endpoints

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register/student` | Public | Register a Student account (`role` enforced server-side as `student`). |
| `POST` | `/api/v1/auth/register/parent` | Public | Register a Parent account (`role` enforced server-side as `parent`). |
| `POST` | `/api/v1/auth/login` | Public | Authenticate via Supabase Auth and return `access_token`, `refresh_token`, and user profile. |
| `POST` | `/api/v1/auth/refresh` | Public | Exchange `refresh_token` for a fresh Supabase session. |
| `POST` | `/api/v1/auth/logout` | Bearer | Revoke current Supabase session. |
| `GET` | `/api/v1/auth/me` | Bearer | Validate Bearer JWT and return verified identity + role. |
| `POST` | `/api/v1/auth/password-recovery` | Public | Request Supabase password reset email. |
| `POST` | `/api/v1/auth/password-reset` | Bearer (recovery) | Update password using Supabase recovery session token. |
| `POST` | `/api/v1/auth/resend-verification` | Public | Resend email confirmation link. |

### Profiles & Dashboard Routing (`/api/v1/profiles`, `/api/v1/users`)
- `GET /api/v1/users/me` — Full authenticated user profile.
- `GET /api/v1/profiles/me` — Profile with derived `experience_group` (`nursery_to_5`, `classes_6_to_10`, `puc`).
- `PATCH /api/v1/profiles/me` — Update personal fields (`full_name`, `date_of_birth`, `age_range`, `preferred_language`, `avatar_path`). Role changes are ignored/rejected.
- `GET /api/v1/profiles/me/education-experience` — Student's persisted education level, board, stream, subjects, and `experience_group` for dashboard routing (`needs_education_setup: true` if not yet selected).
- `PATCH /api/v1/profiles/me/education-experience` — Save or advance student class/board/PUC stream.

### Education Structure (`/api/v1/education`)
- `GET /api/v1/education/catalog` — All active levels, boards, and streams.
- `GET /api/v1/education/levels?experience_group=...`
- `GET /api/v1/education/boards`
- `GET /api/v1/education/streams`
- `GET /api/v1/education/courses?education_level_id=...&board_id=...&stream_id=...`
- `GET /api/v1/education/subjects?education_level_id=...&board_id=...&stream_id=...`
- `GET /api/v1/education/subjects/{subject_id}/chapters`
- `GET /api/v1/education/chapters/{chapter_id}/topics`

### Parent-Child & Consent (`/api/v1/parents`)
- `GET /api/v1/parents/me/children?only_verified=true` — Parent's linked children.
- `POST /api/v1/parents/child-link-requests` — Parent requests link by `student_email`; generates a one-time `verification_code`.
- `GET /api/v1/parents/student-link-requests/me` — Student views incoming link requests.
- `POST /api/v1/parents/child-link-requests/verify-code` — Verify relationship using the one-time code.
- `PATCH /api/v1/parents/child-link-requests/{relationship_id}` — Approve (`verify`), `reject`, or `revoke`.
- `GET /api/v1/parents/children/{student_id}/progress` — Verified parent views child progress dashboard (`403` if unverified/unrelated).
- `GET /api/v1/parents/children/{student_id}/assessments` — Verified parent views child assessment results.
- `GET /api/v1/parents/children/{student_id}/weak-topics` — Verified parent views child weak topics.
- `PUT /api/v1/parents/consents` & `GET /api/v1/parents/children/{student_id}/consents`

### Learning Resources (`/api/v1/resources`)
- `GET /api/v1/resources/categories`
- `GET /api/v1/resources` — Filter by `education_level_id`, `board_id`, `stream_id`, `subject_id`, `chapter_id`, `topic_id`, `category_id`, `language`, `resource_type`, `q`, `page`, `page_size`.
- `GET /api/v1/resources/{material_id}`
- `GET /api/v1/resources/{material_id}/download-url` — Short-lived signed URL for private Storage assets.
- `GET /api/v1/resources/bookmarks/me`, `POST /api/v1/resources/{material_id}/bookmark`, `DELETE /api/v1/resources/{material_id}/bookmark`

### Quizzes, Assessments & Progress (`/api/v1/assessments`, `/api/v1/progress`)
- `GET /api/v1/assessments` — Filter by `education_level_id`, `subject_id`, `quiz_level` (`nursery`, `primary`, `middle`, `high_school`, `puc`), `quiz_mode` (`standard`, `rapid_fire`), `is_mock_exam`.
- `GET /api/v1/assessments/{assessment_id}/questions` — Student-safe questions (answer keys stripped).
- `POST /api/v1/assessments/{assessment_id}/start` — Starts an attempt and returns `result_id` + questions.
- `POST /api/v1/assessments/{assessment_id}/submit` — Server-side scoring, topic mastery update, and feedback.
- `GET /api/v1/assessments/results/me`
- `GET /api/v1/progress/me`, `POST /api/v1/progress/lessons/{material_id}/complete`, `GET /api/v1/progress/me/weak-topics`, `GET /api/v1/progress/me/recommendations`, `POST /api/v1/progress/me/activity`

### Admin (`/api/v1/admin` — requires `role=admin`)
- `GET /api/v1/admin/overview` — Aggregate platform analytics.
- `GET /api/v1/admin/users`, `POST /api/v1/admin/users/provision-admin`, `PATCH /api/v1/admin/users/{user_id}/role`, `PATCH /api/v1/admin/users/{user_id}/status`
- `POST /api/v1/admin/education/{levels|boards|streams|courses|subjects|chapters|topics}`
- `GET/POST/PATCH/DELETE /api/v1/admin/resources`, `PATCH /api/v1/admin/resources/{id}/approval`, `POST /api/v1/admin/resources/upload`
- `POST /api/v1/admin/assessments`, `POST /api/v1/admin/assessments/{id}/questions`
- `GET/PUT /api/v1/admin/moderation-settings`

---

## 2. AI/ML Service Contract (`/api/v1/ai-tutor`)

Backend sends a `POST` request to `AI_SERVICE_URL` (with `Authorization: Bearer <AI_PROVIDER_API_KEY>` when configured; keys are never sent to the frontend):

**Request sent from Backend -> AI Service (`ai-services`):**
```json
{
  "question": "What are fractions?",
  "context": {
    "student_id": "uuid",
    "experience_group": "nursery_to_5",
    "education_level": "Class 4",
    "board": "CBSE",
    "stream": null,
    "subject": "Mathematics",
    "topic": "Fractions",
    "preferred_language": "en",
    "weak_topics": ["topic-uuid-1"],
    "response_style": "simple_child_friendly",
    "voice_learning_enabled": true,
    "child_safe_mode": true
  }
}
```

**Expected Response from AI Service -> Backend:**
```json
{
  "answer": "Imagine sharing a pizza equally into 4 slices...",
  "suggested_follow_ups": ["Try splitting a chocolate bar into halves!"]
}
```

- If `AI_SERVICE_URL` is not configured yet, `POST /api/v1/ai-tutor/ask` returns `503 SERVICE_NOT_CONFIGURED` rather than fabricating responses.
- `POST /api/v1/ai-tutor/context-preview` allows testing assembled context safely without calling the external AI provider.
