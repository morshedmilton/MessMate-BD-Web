# M4 resume prompt (paste into the future wave)

You are resuming Member 4 (Utility Bills and Monthly Statement) on the frontend repo `MessMate-BD-Web`. The UI was built while the M4 backend was paused, behind a feature flag. Member 4's backend controllers are now merged in the backend repo. Your job is to connect the UI for real and leave no preview-only copy behind.

Read first:

1. `M4_HOOKUP_GUIDE.md` (repo root) — the flag, the seven hooks, the assumed types and every step to reconcile them.
2. `DESIGN-CONTRACT.md` §6.7, §6.8, §12 and §13 — the Utility Bills and Monthly Statement layouts, the M4 pause contract and the finish-gate checklist.
3. `src/config/features.ts`, `src/api/billing.ts`, `src/pages/billing/*`.

Do this, in order:

1. **Pull the new OpenAPI snapshot.** Start the backend on `http://localhost:5206`, then:
   ```bash
   curl -s http://localhost:5206/openapi/v1.json -o openapi.local.json
   npm run api:types
   ```
   Commit the regenerated `src/api/schema.d.ts` (never commit `openapi.local.json`).
2. **Reconcile `src/api/billing.ts`** against the real routes, request DTOs, response DTOs, envelopes, status codes and enum values (checklist in `M4_HOOKUP_GUIDE.md` §4). Switch request bodies to the generated `components["schemas"]` types where they exist; add response DTOs to `src/api/types.ts` with `.cs` source comments or use the generated ones. Keep the seven hooks, their query keys (`["utilitybills", month]`, `["statements", month]`, `["statements", "my", month]`) and their invalidations.
3. **Flip `ENABLE_M4_BILLING_API` to `true`** in `src/config/features.ts` only after step 2 compiles (`npm run build`).
4. **Complete the live pages** (`BillsLive.tsx`, `StatementLive.tsx`): manager add / edit / delete bill forms with confirm before delete, per-member share from the real member count, manager-only "Generate statement", the member's "Your line" card fed by `useMyStatement(month)`, and the "Balances add up to ৳0.00" proof line. Remove the sample captions and the `M4 · preview` banner for the live path; remove or stop rendering `BillsPreview`, `StatementPreview`, `M4PreviewBanner` and `sample.ts` once live is verified.
5. **Run the M4 flows end to end** against the real API (manager and member accounts): loading, empty, error, 403 handling, bills CRUD, generate → statements appear, my statement, and the network log showing only the seven M4 routes (no requests when logged out).
6. **Sanity-check the arithmetic** from `M4_HOOKUP_GUIDE.md` §5: meal rate = approved bazar ÷ total meals; meal cost = meals × rate; utility share = fixed bills ÷ members; balance = deposits − (meal cost + utility share); balances sum to ৳0.00.
7. **Run the gates:** `npm run build` (`tsc --noEmit` + `vite build`) green, then the DESIGN-CONTRACT.md §13 passes on `/bills` and `/statement` in light and dark at 390px and 1440px, keyboard walkthrough, reduced motion, and axe/Lighthouse.
8. **Update `README.md` status** and `M4_HOOKUP_GUIDE.md` (mark M4 as connected, record what differed from the assumed shapes).
9. **Commit** in small atomic batches with plain English messages (no `chore:`/`feat:` prefixes). Never commit `.env*`, tokens or `openapi.local.json`.

Hard rules: no M4 backend code (`UtilityBillController`, `StatementController`, `BillingService`, `BillingRepository`, migrations) in this repo; no new npm dependencies; free tiers only; report any check you could not run instead of claiming it passed.
