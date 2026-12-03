# ANVIKSHYA — LOWDATA LEARN (Member 4 Frontend Foundation)

Modular React + Vite + Tailwind CSS frontend foundation for Member 4's modules:

1. Assessment and Quiz Engine
2. Student Progress Tracking
3. Offline Learning Resources (non-PWA: downloadable PDFs/notes + local attempt sync)
4. Safety and Parental Controls
5. Feature Integration and Testing

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

## Scripts

- `npm run dev` — Start Vite development server on localhost
- `npm run build` — Build production bundle
- `npm test` — Run Vitest test suite

## Team Integration Boundaries

- **Supabase & Auth (Member 3):** Configured via `src/config/supabaseClient.js` and `src/hooks/useAuth.js`. See `docs/supabase-requirements.md`.
- **AI Services (Member 1):** Consumed via adapter interfaces in `src/features/assessment/services/quizService.js`.
