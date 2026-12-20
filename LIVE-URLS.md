# Live URLs — MessMate BD

Deployed 2026-12-19 on free tiers only. No passwords or tokens are stored in this file.
The backend moved to a new Render account under `https://messmate-bd-live.onrender.com` (`messmate-bd-live`, `srv-dcjulnjncjis73b8lm7g`).

| What | URL / id |
| --- | --- |
| Frontend (Vercel, production alias) | https://messmate-bd-web.vercel.app |
| Backend API (Render, Singapore, free) | https://messmate-bd-live.onrender.com |
| Health (public, no database call) | https://messmate-bd-live.onrender.com/health |
| Deep readiness check (touches Neon, manual use only) | https://messmate-bd-live.onrender.com/health/ready |

## Provider ids

- **Vercel** project `messmate-bd-web` (`prj_eA6etS54hURAj6m1jjPCkgafT3Vf`), framework Vite, env var `VITE_API_BASE_URL=https://messmate-bd-live.onrender.com` (production, preview, development). Current deployment: `https://messmate-bd-pa08lhgbm-milton-cf4e.vercel.app`.
- **Render** web service `messmate-bd-live` (`srv-dcjulnjncjis73b8lm7g`), Docker runtime from `./Dockerfile`, branch `main` of `morshedmilton/MessMate-BD`, region Singapore, plan free, health check path `/health`, auto-deploy on push.
- **Neon** project `messmate-bd`, id `purple-recipe-63044697`, org `org-frosty-scene-07831656`, region `aws-ap-southeast-1` (Singapore), default branch `main` (`br-spring-flower-bihwf1tb`), database `neondb`, role `neondb_owner`. Connection uses the **direct** (non-pooled) host `ep-bold-glitter-bin5ddbg.c-5.ap-southeast-1.aws.neon.tech` with SSL required (`SSL Mode=Require;Channel Binding=Require`), stored only in the Render env var `ConnectionStrings__DefaultConnection`.
- **UptimeRobot** HTTP monitor id `805088172` ("MessMate BD API health"), URL `https://messmate-bd-live.onrender.com/health`, method **GET** (`http_method=2`; the default HEAD gets 405 from the minimal-API `MapGet`), interval 300 s, timeout 60 s. Status `2` (up), last check `200 OK`.

## Not deployed / known limits

- **Upstash Redis: not created.** There is no Upstash token in `.secrets`, so `Redis__ConnectionString` is unset on Render and the app uses its in-memory distributed cache fallback.
- **M4 billing backend: not deployed.** By contract `ENABLE_M4_BILLING_API = false`; the backend has no UtilityBill/Statement controllers, so the UI runs in its flag-off mode.
- **Render free web service sleeps after ~15 minutes idle.** The first request after sleep can take up to ~50-90 s; UptimeRobot's 5-minute ping keeps it warm most of the time and has a 60 s timeout for cold starts.
- **Vercel project is not Git-connected.** Deploys were pushed with the Vercel CLI (`npx vercel --prod`); a push to `MessMate-BD-Web/main` does not auto-deploy until the repo is connected (`vercel git connect`) or the CLI is run again.
- **Render env changes do not auto-redeploy** (observed via the API): after changing env vars, trigger a deploy with `POST https://api.render.com/v1/services/srv-dcjulnjncjis73b8lm7g/deploys` (empty JSON body `{}`).
- **CORS** on Render is `Cors__AllowedOrigins=https://messmate-bd-web.vercel.app,http://localhost:5173`; `AppSettings__ClientBaseUrl` points at the Vercel URL so invite links use the live site. Adding a new frontend domain means editing both env vars and redeploying.
- **Neon role password was rotated once** after the first Render boot failure printed the URI-form connection string (including the password) into Render logs; the leaked value is no longer valid.
