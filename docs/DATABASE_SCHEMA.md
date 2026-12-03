# ANVIKSHA Database Schema & Row Level Security Architecture

Database Engine: **Supabase PostgreSQL**  
Migrations:
- `database/migrations/001_initial_schema.sql`
- `database/policies/002_rls_policies.sql`
- `database/seed/003_seed_education_structure.sql`

---

## 1. Entity Groups & Purpose

### A. User & Family Management
| Table | Purpose | Key Relationships & Constraints |
| :--- | :--- | :--- |
| `profiles` | Stores user full name, role (`student`, `parent`, `admin`), DOB/age range, language, account status, and saved education selection. | PK `id` -> `auth.users(id) ON DELETE CASCADE`. Unique `email`. Trigger prevents non-admins from changing `role` or `account_status`. |
| `parent_child_relationships` | Links parents and students with verification status (`pending`, `verified`, `rejected`, `revoked`). | FKs `parent_id`, `student_id` -> `profiles(id)`. `CHECK (parent_id <> student_id)`, `UNIQUE(parent_id, student_id)`. Trigger prevents parent self-verification. |
| `parent_consents` | Tracks granular parental consent (`account_creation`, `ai_tutor_usage`, `data_analytics`, `voice_learning`). | `UNIQUE(parent_id, student_id, consent_type)`. Only verified parents or admins may manage. |

### B. Education Hierarchy
| Table | Purpose |
| :--- | :--- |
| `education_levels` | Nursery, LKG, UKG, Class 1–10, 1st PUC, 2nd PUC grouped by `experience_group` (`nursery_to_5`, `classes_6_to_10`, `puc`). |
| `education_boards` | Karnataka State Board, CBSE, ICSE, Other / Not specified. |
| `academic_streams` | Science, Commerce, Arts / Humanities (for PUC). |
| `courses` | Published courses mapped to level, board, and stream. |
| `subjects` | Level/board/stream-scoped subjects (`UNIQUE NULLS NOT DISTINCT (code, education_level_id, board_id, stream_id)` so NULL streams never duplicate). |
| `chapters` | Ordered chapters per subject (`UNIQUE(subject_id, chapter_number)`). |
| `topics` | Ordered topics per chapter (`UNIQUE(chapter_id, topic_number)`). |

### C. Learning Resources & Storage
| Table | Purpose |
| :--- | :--- |
| `resource_categories` | Categories such as Phonics, Numbers & Counting, Stories, Rhymes, Learning Games, Chapter Notes, Revision, Mock Exams. |
| `learning_materials` | Text lessons, PDFs, images, audio, videos, quizzes, flashcards, and vetted external links with `publication_status` (`draft`, `pending_review`, `published`, `archived`) and licensing/source metadata. |
| `resource_bookmarks` | User bookmarks (`UNIQUE(user_id, material_id)`). |

### D. Assessments & Grading
| Table | Purpose |
| :--- | :--- |
| `assessments` | Quizzes and mock exams supporting `quiz_level` (`nursery`, `primary`, `middle`, `high_school`, `puc`) and `quiz_mode` (`standard`, `rapid_fire`). |
| `questions` | Questions (`mcq`, `true_false`, `fill_blank`, `short_answer`) linked to assessment & topic. |
| `answer_options` | Answer choices (`is_correct` protected from direct student REST access). |
| `assessment_results` | Attempt history, score obtained, percentage, pass/fail (`UNIQUE(assessment_id, student_id, attempt_number)`). |
| `student_answers` | Per-question student responses and awarded points (`UNIQUE(result_id, question_id)`). |

### E. Analytics, AI Interactions & Moderation
| Table | Purpose |
| :--- | :--- |
| `learning_progress` | Per-material completion percentage and time spent (`UNIQUE(student_id, material_id)`). |
| `topic_mastery` | Rolling mastery percentage and `is_weak_topic` flag (`UNIQUE(student_id, topic_id)`). |
| `ai_recommendations` | Personalized weak-topic & next-step suggestions. |
| `user_activity` | Audit/learning activity timeline (`JSONB` metadata). |
| `ai_tutor_interactions` | Logged student AI tutor questions, safety moderation flags, and responses. |
| `platform_moderation_settings` | Admin-managed safety & content approval policies. |

---

## 2. Row Level Security (RLS) Guarantees

- **RLS is enabled on all 24 tables.**
- `profiles`: Users read/update only their own row (trigger blocks `role` and `account_status` edits); verified parents (`public.is_verified_parent_of(id)`) can read linked children's profiles.
- `parent_child_relationships`: Only `verified` and non-revoked rows grant parent read access to child progress, results, mastery, recommendations, and activity. `guard_parent_child_verification()` blocks non-admins from altering immutable fields (`parent_id`, `student_id`, `verification_code_hash`, `verified_by`, `verified_at`) or self-verifying.
- `questions` & `answer_options`: Direct client table access is locked to Admins (`service_role` / `public.is_admin()`), preventing answer-key leakage. `public_questions` and `public_answer_options` use `WITH (security_invoker = true)` with `anon` revoked and `SELECT` granted only to `authenticated` so views never bypass RLS; students fetch sanitized questions through FastAPI `/api/v1/assessments/{id}/questions`.
- **Supabase Storage (`learning-materials`, `profile-avatars`)**: Both buckets are created with `public = false` (private by default). Reading objects in `learning-materials` requires `public.is_admin()` or an associated `learning_materials` row with `publication_status = 'published'`.
