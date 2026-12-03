# ANVIKSHA – Phase 7 Learning Content Management & Resource APIs Report

**Project:** ANVIKSHA – Discover. Learn. Grow.  
**Stack:** Python 3.11, FastAPI (`/api/v1`), Supabase PostgreSQL, Supabase Auth, Supabase Storage, Pydantic, pytest  
**Migration Requirement:** **None** (zero schema changes required; no migration `005` needed)  
**Live Supabase Changes / Git Actions:** None executed (strictly local backend implementation & offline unit/API test verification)

---

## 1. Architecture Audit

An initial codebase audit verified that ANVIKSHA already contained core domain tables, RLS policies, JWT/RBAC dependencies, Supabase storage integration, and starter catalog/resource routes:

- **Already Implemented Before Phase 7:**
  - Database schema ([001_initial_schema.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/001_initial_schema.sql)), RLS/Storage policies ([002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql)), and baseline seed data ([003_seed_education_structure.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/seed/003_seed_education_structure.sql)).
  - Catalog endpoints in [education.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/education.py): `/catalog`, `/levels`, `/boards`, `/streams`, `/courses`, `/subjects`, `/subjects/{subject_id}/chapters`, `/chapters/{chapter_id}/topics`.
  - Starter resource endpoints in [resources.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/resources.py): `/categories`, `/`, `/{material_id}`, `/bookmarks/me`, `/{material_id}/bookmark`, `/{material_id}/download-url`.
  - Admin endpoints in [admin.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/v1/admin.py): education creation (`/education/...`), resource list/create/patch/approval/delete/upload.
- **Gaps & Defects Identified and Resolved in Phase 7:**
  1. Missing dedicated `GET /api/v1/resources/search` endpoint and missing `experience_group` / `course_id` filtering across courses, subjects, and resources.
  2. Public/student/parent responses in `GET /api/v1/resources` and `/{material_id}` returned raw `storage_bucket` and `storage_path` instead of signaling download availability safely via `has_downloadable_file` and resolving storage keys internally inside `/download-url`.
  3. Missing pagination/search parameters on catalog endpoints (`/levels`, `/boards`, `/streams`, `/courses`, `/subjects`, `/chapters`, `/topics`), `/categories`, `/bookmarks/me`, and `/admin/resources`, plus missing inactive parent check (`404`) for non-admin chapter/topic queries.
  4. `LearningMaterialUpdateRequest` could not re-associate an existing resource with `education_level_id`, `board_id`, `stream_id`, `course_id`, `subject_id`, `chapter_id`, `topic_id`, `category_id`, `resource_type`, `storage_bucket`, `storage_path`, or `duration_seconds`.
  5. Missing Admin single-resource retrieval (`GET /api/v1/admin/resources/{material_id}`), explicit `/publish`, `/unpublish`, and `/archive` endpoints, and full Admin CRUD for `resource_categories`.
  6. Missing foreign-key & `storage_path` traversal validation in `ResourceService.create_material` / `update_material`, duplicate-bookmark idempotency without DB conflict errors in `add_bookmark`, and explicit `is_active = True` defaults on `AdminService` curriculum creation for parity between fake and Postgres stores.

---

## 2. Existing Functionality Reused

- **Supabase Client & Auth Dependencies:** [supabase.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/database/supabase.py), [dependencies.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/dependencies.py) (`get_optional_user`, `get_public_or_user_client`, `get_current_user`, `get_user_supabase_client`, `require_admin`, `get_admin_supabase_client`).
- **Storage Upload & Signed URL Service:** [storage_service.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/services/storage_service.py) (`StorageService.upload_learning_material`, `create_signed_download_url`, `sanitize_storage_path`).
- **Repositories & Domain Enums:** [education_repo.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/repositories/education_repo.py), [resource_repo.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/repositories/resource_repo.py), [enums.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/models/enums.py).
- **Exceptions & Standard Envelopes:** [exceptions.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/core/exceptions.py), [common.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/schemas/common.py).

---

## 3. New & Enhanced APIs Implemented

### Education Catalog (`/api/v1/education`)
| Method | Path | Enhancement | Auth |
|---|---|---|---|
| `GET` | `/api/v1/education/catalog` | Existing active levels, boards, and streams bundle | Public / Optional Bearer |
| `GET` | `/api/v1/education/levels` | Added `page` & `page_size` alongside `experience_group` (`nursery_to_5`, `classes_6_to_10`, `puc`) | Public / Optional Bearer |
| `GET` | `/api/v1/education/boards` | Added `page` & `page_size` pagination | Public / Optional Bearer |
| `GET` | `/api/v1/education/streams` | Added `page` & `page_size` pagination | Public / Optional Bearer |
| `GET` | `/api/v1/education/courses` | Added `experience_group`, `language`, `q`, `page`, `page_size`; hides non-published courses from non-admins | Public / Optional Bearer |
| `GET` | `/api/v1/education/subjects` | Added `experience_group`, `course_id`, `q`, `page`, `page_size` | Public / Optional Bearer |
| `GET` | `/api/v1/education/subjects/{subject_id}/chapters` | Added `q`, `page`, `page_size`, and active-subject enforcement for non-admins | Public / Optional Bearer |
| `GET` | `/api/v1/education/chapters/{chapter_id}/topics` | Added `difficulty_level`, `q`, `page`, `page_size`, and active-chapter enforcement for non-admins | Public / Optional Bearer |

### Learning Resources & Bookmarks (`/api/v1/resources`)
| Method | Path | Enhancement | Auth |
|---|---|---|---|
| `GET` | `/api/v1/resources/categories` | Typed `ExperienceGroup` filter + `page` & `page_size` | Public / Optional Bearer |
| `GET` | `/api/v1/resources/search` | **New** dedicated search route with full filters (`q`, `education_level_id`, `experience_group`, `board_id`, `stream_id`, `course_id`, `subject_id`, `chapter_id`, `topic_id`, `category_id`, `language`, `resource_type`, pagination) | Public / Optional Bearer |
| `GET` | `/api/v1/resources` | Enhanced with `experience_group`, `course_id`, and shared query builder | Public / Optional Bearer |
| `GET` | `/api/v1/resources/bookmarks/me` | Added `page` & `page_size`; strictly scoped to `current_user.user_id` | Authenticated Bearer |
| `POST` | `/api/v1/resources/{material_id}/bookmark` | Enforces `published`-only bookmarking (`404` on unpublished/missing) and idempotent duplicate prevention | Authenticated Bearer |
| `DELETE` | `/api/v1/resources/{material_id}/bookmark` | Enforces ownership (`user_id = current_user.user_id`) | Authenticated Bearer |
| `GET` | `/api/v1/resources/{material_id}` | Redacts private `storage_bucket` / `storage_path` for non-admin viewers; returns `has_downloadable_file` | Public / Optional Bearer |
| `GET` | `/api/v1/resources/{material_id}/download-url` | Resolves internal Storage key securely after verifying `published` (or Admin) + supports bounded `expires_in` (`60..3600`, default `300`) | Authenticated Bearer |

### Admin Content Management (`/api/v1/admin`)
| Method | Path | Description | Auth |
|---|---|---|---|
| `GET` | `/api/v1/admin/resource-categories` | **New** admin category listing | Admin Only (`require_admin`) |
| `POST` | `/api/v1/admin/resource-categories` | **New** create resource category (enforces duplicate code/name conflict `409`) | Admin Only (`require_admin`) |
| `PATCH` | `/api/v1/admin/resource-categories/{category_id}` | **New** update resource category | Admin Only (`require_admin`) |
| `DELETE` | `/api/v1/admin/resource-categories/{category_id}` | **New** delete resource category | Admin Only (`require_admin`) |
| `GET` | `/api/v1/admin/resources` | Enhanced with `education_level_id`, `subject_id`, `chapter_id`, `topic_id`, `category_id`, `resource_type`, `q` filters | Admin Only (`require_admin`) |
| `GET` | `/api/v1/admin/resources/{material_id}` | **New** fetch any material (including draft/pending/archived) with Storage path details | Admin Only (`require_admin`) |
| `POST` | `/api/v1/admin/resources` | Added FK existence validation and `sanitize_storage_path()` enforcement | Admin Only (`require_admin`) |
| `PATCH` | `/api/v1/admin/resources/{material_id}` | Expanded to associate/update `education_level_id`, `board_id`, `stream_id`, `course_id`, `subject_id`, `chapter_id`, `topic_id`, `category_id`, `resource_type`, `storage_bucket`, `storage_path`, `duration_seconds`, and metadata | Admin Only (`require_admin`) |
| `PATCH` | `/api/v1/admin/resources/{material_id}/approval` | Preserved explicit status update endpoint (clears `approved_by`/`approved_at` when unpublished to `draft`) | Admin Only (`require_admin`) |
| `PATCH` | `/api/v1/admin/resources/{material_id}/publish` | **New** publish action | Admin Only (`require_admin`) |
| `PATCH` | `/api/v1/admin/resources/{material_id}/unpublish` | **New** unpublish to `draft` action | Admin Only (`require_admin`) |
| `PATCH` | `/api/v1/admin/resources/{material_id}/archive` | **New** archive action | Admin Only (`require_admin`) |
| `DELETE` | `/api/v1/admin/resources/{material_id}` | Existing resource delete | Admin Only (`require_admin`) |
| `POST` | `/api/v1/admin/resources/upload` | Existing validated file upload to private `learning-materials` bucket | Admin Only (`require_admin`) |

---

## 4. Request & Response Examples

### Search Published Resources (`GET /api/v1/resources/search?experience_group=nursery_to_5&resource_type=pdf_note&q=Fractions`)
```json
{
  "success": true,
  "items": [
    {
      "id": "d2f1a810-...",
      "title": "Class 4 Fractions PDF Notes",
      "description": "Visual introduction to fractions",
      "education_level_id": "...",
      "subject_id": "...",
      "chapter_id": "...",
      "topic_id": "...",
      "category_id": "...",
      "language": "en",
      "resource_type": "pdf_note",
      "has_downloadable_file": true,
      "storage_bucket": null,
      "storage_path": null,
      "external_url": null,
      "publication_status": "published"
    }
  ],
  "meta": {
    "page": 1,
    "page_size": 20,
    "total": 1
  }
}
```

### Generate Private Signed Download URL (`GET /api/v1/resources/{material_id}/download-url?expires_in=600`)
```json
{
  "success": true,
  "message": null,
  "data": {
    "bucket": "learning-materials",
    "path": "class4/math/fractions_notes.pdf",
    "signed_url": "https://<project>.supabase.co/storage/v1/object/sign/learning-materials/...",
    "expires_in_seconds": 600
  }
}
```

### Admin Associate & Publish Resource (`PATCH /api/v1/admin/resources/{material_id}` + `PATCH .../publish`)
```json
// PATCH /api/v1/admin/resources/{material_id}
{
  "subject_id": "2c8d1b...",
  "chapter_id": "8a124e...",
  "topic_id": "9f331c...",
  "category_id": "11ab42..."
}
```
Response from `PATCH /api/v1/admin/resources/{material_id}/publish`:
```json
{
  "success": true,
  "message": "Learning resource published.",
  "data": {
    "id": "...",
    "title": "Fractions Practice Worksheet v2",
    "has_downloadable_file": true,
    "storage_bucket": "learning-materials",
    "storage_path": "class4/math/f91a..._practice.pdf",
    "publication_status": "published"
  }
}
```

---

## 5. Authentication & Authorization Model

- **Role Verification:** Caller identity and authoritative role are always resolved server-side via [dependencies.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/app/api/dependencies.py) (`SupabaseJWTVerifier` + `profiles` table lookup); client metadata can never elevate a caller to `admin`.
- **Published-Only Isolation:** Non-admin callers (`anon`, `student`, `parent`) only receive `publication_status = 'published'` materials across list, search, detail, bookmark, and `/download-url` routes (`draft`, `pending_review`, and `archived` return `404`).
- **Private Storage Redaction:** `serialize_learning_material()` clears `storage_bucket` and `storage_path` whenever `viewer_role != UserRole.ADMIN`, returning `has_downloadable_file: true/false` instead; signed URLs require authentication (`get_current_user`) and private bucket verification.
- **Bookmark Ownership:** `list_bookmarks`, `add_bookmark`, and `remove_bookmark` bind `user_id` exclusively to `current_user.user_id`. User B cannot view or delete User A's bookmarks.
- **Parent Separation:** Parents can browse published curriculum resources and download published files, while child-specific progress, assessments, weak topics, and consent endpoints remain strictly gated behind verified parent-child links (`ensure_verified_parent_of`).
- **Admin Content Writes:** Every route under `/api/v1/admin/**` enforces `Depends(require_admin)` and operates via `get_admin_supabase_client()` (`service_role`), keeping `SUPABASE_SECRET_KEY` strictly on the server.

---

## 6. Database Dependencies & Migration Determination

- **Existing Tables Reused (No New Tables Created):**
  - `education_levels`, `education_boards`, `academic_streams`, `courses`, `subjects`, `chapters`, `topics`
  - `resource_categories`, `learning_materials`, `resource_bookmarks`
  - `profiles` (role verification and admin approval attribution)
- **Migration Determination:** **No new migration (`005`) is required.** Every column queried or mutated (`course_id`, `category_id`, `duration_seconds`, `publication_status`, `storage_bucket`, `storage_path`, `approved_by`, `approved_at`, `created_by`, etc.) already exists in [001_initial_schema.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/001_initial_schema.sql), and all required RLS/Storage policies exist in [002_rls_policies.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/policies/002_rls_policies.sql).
- **Important Pre-Deployment Dependency:** Before live Supabase client/admin queries succeed in production, the reviewed Phase 6.1 SQL remediation ([004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql)) must be reviewed and manually applied in Supabase Dashboard SQL Editor.

---

## 7. Tests & Validation Results

- **Command Run:** `.\.venv\Scripts\python.exe -m pytest -v -m "not integration"`
- **Result:** **41 passed, 0 failed, 1 deselected** (`test_live_supabase_connection_and_auth_endpoints_when_configured` deselected to keep live database untouched), **1 warning** (`StarletteDeprecationWarning` in `fastapi/testclient.py`).
- **New Phase 7 Test File:** [test_phase7_content_management.py](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/backend/tests/test_phase7_content_management.py) covering:
  - Nursery–5, Classes 6–10, and PUC catalog endpoints, courses, subjects, `course_id` filter, chapters, topics (`difficulty_level`), pagination, inactive subject `404`, and malformed/missing UUIDs.
  - `/api/v1/resources` and `/api/v1/resources/search` filtering, pagination, `has_downloadable_file` indicator, and non-admin `storage_path` redaction.
  - Bookmark creation, duplicate idempotency, cross-student isolation, and `404` on unpublished/missing bookmarks.
  - Parent published-resource browsing vs. `404` on drafts and `403` on unlinked child progress & admin routes.
  - Admin category CRUD (`409` duplicate check), upload validation, draft inspection, FK association (`PATCH`), `/publish`, `/unpublish`, `/archive`, `DELETE`, and invalid reference `422` rejection.
  - Storage signed download URL authentication (`401`), bounded `expires_in` (`422` when out of range), and `404` when no file is attached.
  - Root (`/`), health (`/health`), and OpenAPI schema (`/openapi.json`) route verification.

---

## 8. Known Limitations

1. **Title-Focused Keyword Search:** `LearningMaterialRepository.search_materials` filters keyword `q` using `.ilike("title", ...)` via existing PostgREST/repository support rather than full-text weighted search across `content_body`/`description`.
2. **Offline Test Harness:** Phase 7 automated tests use the deterministic `FakeSupabaseManager` harness; live Supabase integration tests (`-m integration`) were intentionally excluded per Phase 7 rules and depend on applying [004_phase6_security_hardening_remediation_reviewed.sql](file:///C:/Users/DEVIKA%20K%20S/Downloads/Ai%20in%20Education/database/migrations/004_phase6_security_hardening_remediation_reviewed.sql).
3. **File Cleanup on Delete:** Deleting a `learning_materials` row via `DELETE /api/v1/admin/resources/{material_id}` deletes database metadata without automatically deleting the underlying object in Supabase Storage (`learning-materials`).

---

## 9. Frontend Integration Guide

1. **Education Selection & Navigation:**
   - Call `GET /api/v1/education/catalog` (or `/levels?experience_group=nursery_to_5|classes_6_to_10|puc`) to populate age-group dashboards.
   - Fetch filtered subjects via `GET /api/v1/education/subjects?education_level_id=...&board_id=...&stream_id=...`, then drill down to `GET /api/v1/education/subjects/{subject_id}/chapters` and `GET /api/v1/education/chapters/{chapter_id}/topics`.
2. **Browsing, Searching & Downloading Materials:**
   - Use `GET /api/v1/resources/categories?experience_group=...` for category pills and `GET /api/v1/resources/search` (or `/api/v1/resources`) with `experience_group`, `education_level_id`, `stream_id`, `subject_id`, `chapter_id`, `topic_id`, `resource_type`, `q`, `page`, and `page_size`.
   - Check `item.has_downloadable_file === true` instead of inspecting `storage_path` (which is redacted for security). When an authenticated user clicks download, call `GET /api/v1/resources/{id}/download-url` with their Bearer token and open the returned `data.signed_url`.
3. **Bookmarks (Authenticated Users):**
   - Call `GET /api/v1/resources/bookmarks/me`, `POST /api/v1/resources/{id}/bookmark`, and `DELETE /api/v1/resources/{id}/bookmark` with the user's Bearer JWT.
4. **Admin Studio Integration:**
   - Upload binary assets to `POST /api/v1/admin/resources/upload`, attach the returned `bucket` and `path` to `POST /api/v1/admin/resources`, link taxonomy via `PATCH /api/v1/admin/resources/{id}`, manage categories via `/api/v1/admin/resource-categories`, and control visibility via `/publish`, `/unpublish`, `/archive`, or `/approval`.
