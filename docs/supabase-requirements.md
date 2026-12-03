# Supabase & AI Integration Requirements (For Member 3 & Member 1 Review)

> **Ownership Boundary:** Member 3 owns all Supabase SQL migrations, table/column naming, storage buckets, PostgreSQL RPCs, and Row Level Security (RLS) policies. Member 1 owns the AI generation and explanation service. This document specifies **Member 4's proposed contracts** for team review—no SQL files or duplicate AI providers are created in this repository.

---

## 1. Proposed PostgreSQL Tables (For Member 3 Review)

All tables use `uuid` primary keys (`gen_random_uuid()`) and `timestamptz` `created_at` / `updated_at` timestamps.

| Table | Key Columns | Constraints & Indexes |
| --- | --- | --- |
| `quizzes` | `id` (uuid PK), `title` (text NOT NULL), `subject` (text NOT NULL), `topic` (text NOT NULL), `learning_level` (text NOT NULL), `time_limit_seconds` (integer NOT NULL), `mode` (text NOT NULL), `assessment_type` (text NOT NULL), `status` (text NOT NULL), `created_by` (uuid FK -> team user/profile ID), `created_at`, `updated_at` | `learning_level IN ('Nursery', 'Primary', 'Middle', 'High School', 'PUC')`; `mode IN ('standard', 'rapid_fire')`; `assessment_type IN ('practice', 'formal')`; `status IN ('draft', 'published', 'archived')`; `time_limit_seconds > 0`; Indexes on `(learning_level, status)` and `(created_by)`. |
| `questions` | `id` (uuid PK), `quiz_id` (uuid FK -> `quizzes.id` ON DELETE CASCADE), `prompt` (text NOT NULL), `options` (jsonb NOT NULL), `correct_option_id` (text NOT NULL), `explanation` (text), `concept_tag` (text), `order_index` (integer NOT NULL), `points` (integer NOT NULL DEFAULT 1), `is_ai_generated` (boolean DEFAULT false), `created_at`, `updated_at` | `points > 0`; `order_index >= 0`; Index on `(quiz_id, order_index)`. **Security note:** Never expose `correct_option_id` to students for `formal` quizzes prior to submission. |
| `quiz_attempts` | `id` (uuid PK), `quiz_id` (uuid FK -> `quizzes.id`), `student_id` (uuid FK -> team user/profile ID), `client_attempt_id` (text), `mode` (text NOT NULL), `started_at` (timestamptz NOT NULL), `submitted_at` (timestamptz), `score` (numeric), `max_score` (numeric), `percentage` (numeric), `status` (text NOT NULL), `created_at`, `updated_at` | `status IN ('in_progress', 'submitted', 'expired')`; Unique constraint on `(student_id, client_attempt_id)` WHERE `client_attempt_id IS NOT NULL` (for offline sync idempotency); Indexes on `(student_id, quiz_id)` and `(student_id, submitted_at DESC)`. |
| `attempt_answers` | `id` (uuid PK), `attempt_id` (uuid FK -> `quiz_attempts.id` ON DELETE CASCADE), `question_id` (uuid FK -> `questions.id`), `selected_option_id` (text), `is_correct` (boolean), `answered_at` (timestamptz), `created_at`, `updated_at` | Unique constraint on `(attempt_id, question_id)`; Index on `(attempt_id)`. |
| `topic_progress` | `id` (uuid PK), `student_id` (uuid FK -> team user/profile ID), `subject` (text NOT NULL), `topic` (text NOT NULL), `learning_level` (text NOT NULL), `mastery_score` (numeric NOT NULL), `attempts_count` (integer NOT NULL DEFAULT 0), `is_weak` (boolean NOT NULL DEFAULT false), `last_attempt_at` (timestamptz), `created_at`, `updated_at` | Unique constraint on `(student_id, subject, topic)`; `mastery_score >= 0 AND mastery_score <= 100`; Index on `(student_id, is_weak)`. |

---

## 2. Proposed Trusted Server-Side RPC: `submit_quiz_attempt`

Browser timers and client-calculated scores are **UX-only** and must never be trusted as authoritative. Member 3 should review and implement a PostgreSQL `SECURITY DEFINER` RPC:

```text
submit_quiz_attempt(
  p_attempt_id uuid,
  p_client_attempt_id text,  -- idempotency key from client offline queue (nullable)
  p_answers jsonb            -- [{ "question_id": uuid, "selected_option_id": text }]
) -> jsonb
```

**Expected Server-Side Responsibilities:**
1. Verify `auth.uid()` matches `quiz_attempts.student_id` and attempt `status = 'in_progress'`.
2. **Idempotency:** If `p_client_attempt_id` is non-null and an existing `quiz_attempts` row already exists for `(auth.uid(), p_client_attempt_id)`, return the existing graded attempt result without creating a duplicate submission or double-updating `topic_progress`.
3. Validate submission deadline against `quiz_attempts.started_at + quizzes.time_limit_seconds` (with a small network grace window if desired).
4. Grade answers authoritatively against `questions.correct_option_id` on the server (never trust client-submitted scores).
5. Persist `attempt_answers`, update `quiz_attempts` (`score`, `max_score`, `percentage`, `submitted_at`, `status = 'submitted'`).
6. Update `topic_progress` using the agreed weighted moving average:
   - First attempt: `mastery_score = latest_score`
   - Subsequent attempts: `mastery_score = previous_mastery * 0.6 + latest_score * 0.4`
   - Weak topic flag: `is_weak = mastery_score < 60`
7. Return graded attempt summary and (only after submission) per-question correctness/explanations.

---

## 3. Proposed Row Level Security (RLS) Requirements

*(To be wired to Member 3's confirmed profile/role and parent-child link tables.)*

| Table | Student | Faculty | Parent |
| --- | --- | --- | --- |
| `quizzes` | `SELECT` where `status = 'published'` AND `learning_level` matches student's level. | `SELECT/INSERT/UPDATE/DELETE` for quizzes where `created_by = auth.uid()` (or authorized faculty role). | Read-only summary if needed for child's attempts. |
| `questions` | `SELECT` only for published quizzes at student's level **via a safe view (`student_questions_view`) or column-level RLS that omits `correct_option_id` for `formal` assessments before submission** (frontend also never selects `correct_option_id` in student queries). | Full CRUD on questions belonging to their own quizzes. | No direct access to raw answer keys. |
| `quiz_attempts` & `attempt_answers` | `SELECT/INSERT/UPDATE` only where `student_id = auth.uid()`. | `SELECT` for attempts on quizzes they created or students in their classes. | `SELECT` only for students securely linked to `auth.uid()` in Member 3's parent-child link table. |
| `topic_progress` | `SELECT` only where `student_id = auth.uid()`. | `SELECT` for authorized class/cohort analytics. | `SELECT` only for securely linked children. |

---

## 4. Proposed Member 1 AI Service Contract (`aiAdapter`)

Member 4 consumes Member 1's AI service through the `aiAdapter` parameter in `src/features/assessment/services/quizService.js`:

### A. Generate Questions: `aiAdapter.generateQuestions(params)`
- **Request:**
  ```json
  {
    "subject": "Mathematics",
    "topic": "Fractions",
    "learningLevel": "Primary",
    "safeContentFilterEnabled": true,
    "count": 5,
    "mode": "standard"
  }
  ```
- **Expected Response:**
  ```json
  {
    "questions": [
      {
        "prompt": "What is 1/2 + 1/4?",
        "options": [
          { "id": "a", "text": "3/4" },
          { "id": "b", "text": "2/6" },
          { "id": "c", "text": "1/3" },
          { "id": "d", "text": "1" }
        ],
        "correctOptionId": "a",
        "explanation": "1/2 equals 2/4, and 2/4 + 1/4 = 3/4.",
        "conceptTag": "Equivalent Fractions",
        "points": 1
      }
    ]
  }
  ```

### B. Explain Incorrect Answer (Practice Mode): `aiAdapter.explainAnswer(params)`
- **Request:**
  ```json
  {
    "questionPrompt": "What is 1/2 + 1/4?",
    "selectedOptionText": "2/6",
    "correctOptionText": "3/4",
    "learningLevel": "Primary",
    "safeContentFilterEnabled": true,
    "conceptTag": "Equivalent Fractions"
  }
  ```
- **Expected Response:**
  ```json
  {
    "explanation": "When adding fractions, find a common denominator first rather than adding tops and bottoms."
  }
  ```
- **Fallback Rule:** If `aiAdapter` is unavailable or fails, the UI safely falls back to `question.explanation` or `question.conceptTag`.
