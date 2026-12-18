# Decisions

## 2026-12-19 — Tailwind CSS v4 and OpenAPI contract export

- **Tailwind CSS 4.3.5 with the first-party Vite plugin.** `@tailwindcss/vite` 4.3.5 is registered in `vite.config.ts` and `src/index.css` starts with `@import "tailwindcss"`. No `tailwind.config.js` and no PostCSS chain; design tokens go in CSS with `@theme`. Context7 (tailwindlabs/tailwindcss.com) recommends the dedicated Vite plugin for v4, and the install is clean on Vite 8.4.4.
- **OpenAPI types come from the running backend, not from hand-written types.** `dotnet build MessMate.slnx` succeeds, the API is started on `http://127.0.0.1:5206` with `ASPNETCORE_ENVIRONMENT=Development` plus placeholder `SmtpSettings__Host` / `SmtpSettings__Password` env overrides, `/openapi/v1.json` (OpenAPI 3.1.1, 27 paths, title "MessMate | v1") is saved to `openapi.local.json`, and `npx openapi-typescript openapi.local.json -o src/api/schema.d.ts` (openapi-typescript 7.13.0) writes the committed `src/api/schema.d.ts`. `openapi.local.json` stays untracked and is listed in `.gitignore`. Re-run `npm run api:types` whenever backend routes change.
- **TypeScript is pinned to 5.9.3, not the latest 7.1.2.** openapi-typescript 7.13.0 declares a peer dependency of `typescript ^5.x`; with TS 7 `npm ls` reported the tree as invalid, so the older line keeps the dependency tree clean.
