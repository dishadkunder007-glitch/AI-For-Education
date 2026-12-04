# ANVIKSHA AI Tutor Studio contribution

This contribution adds a dedicated AI Tutor Studio page to the existing React + TypeScript frontend.
It reuses the existing authenticated backend endpoints (`/ai/chat`, `/ai/explain`,
`/ai/generate-questions`, `/ai/summarize`, and `/ai/status`). No backend files or database
schema changes are required.

## Files in this contribution

Copy these files into the matching paths in your team's repository, replacing the existing
files only where a matching modified file is supplied:

- `src/pages/AiTutorStudio.tsx` — new AI Tutor workspace.
- `src/App.tsx` — adds a lazy-loaded, student-protected `/student-dashboard/ai-tutor` route.
- `src/pages/dashboards/SchoolDashboard.tsx` — adds an AI Tutor Studio sidebar shortcut.
- `src/pages/dashboards/PucDashboard.tsx` — adds an AI Tutor Studio sidebar shortcut.

## Before copying

1. Open your team's repository folder.
2. Run `git status` and make sure you understand any existing uncommitted changes.
3. Make a separate feature branch: `git switch -c feature/ai-tutor-studio`
4. Back up any locally modified versions of the three existing files before replacing them.

## Run and test

From the repository root:

```bash
npm install
npm run dev
```

Sign in with a student account and select **Open AI Tutor Studio** from the School or PUC dashboard sidebar.
The chat, concept explanation, practice question, and chapter summary tools use the existing backend.
For live AI responses, the backend must be running and have a working LLM provider configured.

Run a production build before committing:

```bash
npm run build
```

## Commit and push

Check the changed files first:

```bash
git status
```

Then stage only this contribution:

```bash
git add src/App.tsx src/pages/AiTutorStudio.tsx src/pages/dashboards/SchoolDashboard.tsx src/pages/dashboards/PucDashboard.tsx
git commit -m "Add dedicated AI Tutor Studio"
git push -u origin feature/ai-tutor-studio
```

This pushes a feature branch, not directly to the shared main branch. Open a Pull Request on GitHub so teammates can review and merge it.

## Important

Do not commit `.env` files, API keys, database data folders, `node_modules`, or build output.
