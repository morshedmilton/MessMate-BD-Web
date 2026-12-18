# MessMate BD — web

React 19 + Vite 8 + TypeScript (strict) + Tailwind CSS v4 frontend for MessMate BD, an open mess khata for meals, bazar, deposits and month-end statements.

## Status

- **App shell:** design tokens with light / dark / system theme (persisted in `localStorage['mm-theme']`, applied before first paint), Fraunces / Public Sans / JetBrains Mono (Fontsource variable, Latin subsets), lazy routes for every page in `DESIGN-CONTRACT.md` §4, responsive shell (256px sidebar ≥1024px, 56px top bar, focus-trapped mobile drawer), sonner toaster.
- **API layer:** `src/api/client.ts` (axios, `VITE_API_BASE_URL`, bearer token from `localStorage['mm_token']`, 401 handling, retry/backoff on 502/503/timeout with the free-tier wake toast), typed React Query hooks for M1 (`auth`, `mess`, `invitations`), M2 (`meals`), M3 (`ledger`). Response DTOs are hand-written in `src/api/types.ts` from the backend `.cs` sources; request bodies come from `src/api/schema.d.ts`.
- **M4 billing (paused):** `ENABLE_M4_BILLING_API = false` in `src/config/features.ts`. `/bills` and `/statement` render finished preview pages with labelled sample data and make zero billing requests. The seven M4 hooks are typed and guarded in `src/api/billing.ts`. See `M4_HOOKUP_GUIDE.md` and `docs/M4_RESUME_PROMPT.md`.
- **Auth backdrop:** `src/components/AuthBackdrop.tsx` (auth route only) renders a static ruled-paper poster and, when the device allows it, lazy-loads the three.js ink-wash chunk (`src/three/inkWash.ts`) after idle with DPR capped at 1.5 and the loop paused when hidden or offscreen.

Placeholder pages (`/login`…`/reset-password` forms and seal, `/hub`, `/invite/:token`, `/meals`, `/bazar`, `/deposits`) are wired as lazy routes and are filled in by the page passes.

## Scripts

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5173, /api proxied to http://localhost:5206
npm run build      # tsc --noEmit && vite build
npm run preview    # serve the production build
npm run api:types  # regenerate src/api/schema.d.ts from openapi.local.json
```

## Environment

| Variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Backend origin (for example the Render URL). Leave empty to use the same origin (the Vite dev proxy forwards `/api`). |

Secrets live only in Render / Vercel environment variables. Do not commit `.env*` files or tokens.

## Design credit

The design method and audit protocol behind `DESIGN-CONTRACT.md` (audit → direction → passes) are adapted from **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0 — repository: <https://github.com/heydamir/unslop>.
