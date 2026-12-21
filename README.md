# MessMate BD Web

Frontend web app for MessMate BD, a shared mess ledger for tracking daily meals, bazar costs, member deposits, utility bills, and month-end statements.

## Live Links

- Live Web App (Vercel): https://messmate-bd-web.vercel.app
- Live Backend API (Render): https://messmate-bd-live.onrender.com
- Live API Docs (Notion): https://app.notion.com/p/MessMate-BD-API-Docs-43b511a6237880e7b066f908f6d81cc2
- Backend Repository: https://github.com/morshedmilton/MessMate-BD

## Pages and features

All four modules are live and connected to the ASP.NET Core backend API (`ENABLE_M4_BILLING_API = true` in `src/config/features.ts`):

- Auth (`/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password`): Account sign-in, registration, email OTP verification, and password reset. Auth routes show a ruled-paper poster and lazy-load a Three.js ink-wash backdrop on capable devices, with Anime.js transitions between forms.
- Mess Hub and Invitations (`/hub`, `/invite/:token`): Create a mess as a manager, view members, and invite roommates in two ways: send a username invite to their inbox or generate a shareable `/invite/:token` link with a public preview card.
- Meals and Meal-Off (`/meals`): Monthly meal grid showing breakfast, lunch, and dinner counts per member, plus meal-off requests for days someone is away.
- Bazar and Deposits (`/bazar`, `/deposits`): Mess-wide bazar log and per-member deposit records with manager approval. Approving a personal-pocket bazar entry credits the buyer's deposit automatically, and both pages include Recharts breakdowns loaded in a separate chunk.
- Utility Bills (`/bills`): Track monthly fixed bills (Rent, Gas, Electricity, Maid, Wi-Fi, and Other) for the mess.
- Monthly Statement (`/statement`): Generate and view month-end statements showing the meal rate, total meals, meal cost, utility share, deposits, and final balance for each member.
- About and Team (`/about`): Public project overview, repository and API documentation links, tech stack summary, and the four-member contributor roster.

## Contributors

| Member | Student ID | Module | Role | GitHub |
| --- | --- | --- | --- | --- |
| Member 1 (Md. Morshed Milton) | 23-51579-2 | Foundation, Auth & Mess Module | 3-tier architecture setup, database & migrations, JWT authentication with real-time email OTP, custom guards, mess & dual invite management, PR reviews, Postman merging, Notion API docs, and frontend integration | https://github.com/morshedmilton |
| Member 2 (Sadiya Mohon Auti) | 23-52092-2 | Meals & Meal Off Module | Daily meal entry tracking, meal-off request and manager approval workflow, DTOs/mapping, and module API testing | https://github.com/auti11 |
| Member 3 (Istiar Hossain Munna) | 23-51596-2 | Bazar & Deposits Module | Shared grocery expense tracking, personal-pocket auto-deposit approval logic, member-wise deposit ledger, DTOs/mapping, and module API testing | https://github.com/MUNNA6633 |
| Member 4 (Mohammad Ashraf Hossen) | 23-54672-3 | Utility Bills & Monthly Statement Engine | Fixed utility bill management, automated meal rate and final member balance calculation, DTOs/mapping, and module API testing | https://github.com/ANsiete |

## Tech stack

- React 19, TypeScript, and Vite 8
- Tailwind CSS v4 (with light, dark, and system themes)
- React Router v7 for client-side routing with lazy-loaded pages
- TanStack Query and Axios for API caching, auth token handling, and Render free-tier wake retries
- Recharts for bazar and deposit charts
- Anime.js and Three.js (Three.js is lazy-loaded on auth routes only)
- Sonner for toast notifications and Lucide React for icons

## Environment variable

| Variable | Description |
| --- | --- |
| `VITE_API_BASE_URL` | Backend API origin (for example `https://messmate-bd-live.onrender.com` in production). Leave it empty locally to use the Vite dev proxy. |

Do not commit `.env*` files or secrets to the repository. Production environment variables live in Vercel.

## Running locally

Make sure Node.js is installed. If you are testing against a local backend, run the ASP.NET Core API on `http://localhost:5206` (`vite.config.ts` proxies `/api` requests there).

```bash
npm install
npm run dev
```

The dev server starts at `http://localhost:5173`.

Other available scripts:

```bash
npm run build      # type-check with tsc and build for production
npm run preview    # preview the production build locally
npm run typecheck  # run TypeScript checks without emitting files
npm run api:types  # regenerate src/api/schema.d.ts from openapi.local.json
```

## Design credit

The design method and audit workflow behind `DESIGN-CONTRACT.md` (audit -> direction -> passes) are adapted from **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed under CC BY 4.0: https://github.com/heydamir/unslop.
