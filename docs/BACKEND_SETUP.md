# ANVIKSHA Backend Setup Guide (Windows 11 + FastAPI + Supabase)

This beginner-friendly guide explains how to configure, run, and test the ANVIKSHA backend locally.

---

## 1. Prerequisites

- Windows 11 with Python 3.11
- Existing virtual environment at `backend/.venv/`
- A dedicated **Supabase** project for ANVIKSHA

> **Important Windows 11 Note:**
> Your system's Windows Application Control policy blocks generated wrapper `.exe` files inside `backend/.venv/Scripts/` (such as `uvicorn.exe` and `pip.exe`).
> Always invoke them as Python modules via `.\.venv\Scripts\python.exe -m ...`.

---

## 2. Create Your Local `.env` File

1. Copy `backend/.env.example` to `backend/.env` (never commit `backend/.env`).
2. Fill in your Supabase values from **Supabase Dashboard -> Project Settings -> API Keys**:
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY` *(backend-only — never place this in `frontend/`)*
   - `SUPABASE_JWT_SECRET` *(leave blank if your Supabase project uses asymmetric JWKS signing keys; fill only if using legacy HS256)*
3. When the AI/ML team shares their service endpoint, set:
   - `AI_SERVICE_URL`
   - `AI_PROVIDER_API_KEY` *(backend-only)*

---

## 3. Apply Supabase Database Migrations & RLS Policies

In your **Supabase Dashboard -> SQL Editor**, run these scripts in exact order:

1. `database/migrations/001_initial_schema.sql` — creates tables, constraints, indexes, and the safe `auth.users` profile trigger.
2. `database/policies/002_rls_policies.sql` — enables Row Level Security (RLS), role-escalation protection triggers, and private Storage buckets (`learning-materials`, `profile-avatars`).
3. `database/seed/003_seed_education_structure.sql` — seeds Nursery–Class 5, Classes 6–10, 1st/2nd PUC levels, boards, streams, resource categories, and moderation defaults.

All three scripts are **idempotent** (`IF NOT EXISTS` / `ON CONFLICT`) and safe to re-run without deleting existing user data.

---

## 4. Install Dependencies & Start the Server

Open PowerShell in `C:\Users\DEVIKA K S\Downloads\Ai in Education\backend`:

```powershell
# 1. Install dependencies using python -m pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# 2. Start FastAPI with Uvicorn
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
```

*(You can add `--reload` during development if you want auto-reload on file save.)*

Open in your browser:
- Root: `http://127.0.0.1:8000/`
- Health check: `http://127.0.0.1:8000/health`
- Supabase live connection check: `http://127.0.0.1:8000/health/supabase`
- Interactive Swagger API Docs: `http://127.0.0.1:8000/docs`

---

## 5. Run Automated Tests

```powershell
cd "C:\Users\DEVIKA K S\Downloads\Ai in Education\backend"

# Run all unit, security, RBAC, API, and SQL validation tests
.\.venv\Scripts\python.exe -m pytest -v

# Run live Supabase integration tests (runs only when backend/.env has real Supabase credentials)
.\.venv\Scripts\python.exe -m pytest -v -m integration
```
