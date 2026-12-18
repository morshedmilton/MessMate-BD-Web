# M4 hookup guide — Utility Bills and Monthly Statement

This guide explains how the paused Member 4 (M4) billing UI is wired today, what is assumed, and what to do when the M4 backend lands. It is written for the next developer (or agent) who resumes M4. No backend code lives in this repo, and none should be added here.

## 1. Where the switch lives

`src/config/features.ts`:

```ts
export const ENABLE_M4_BILLING_API: boolean = false;
```

That boolean is the only switch. While it is `false`:

- `/bills` (`src/pages/billing/BillsPage.tsx`) and `/statement` (`src/pages/billing/StatementPage.tsx`) branch at the component level and render `BillsPreview` / `StatementPreview`. No billing hook is mounted, so **zero requests** go to `/api/utilitybills*` or `/api/statements*`.
- `src/api/billing.ts` still exports all seven hooks, but every query passes `enabled: ENABLE_M4_BILLING_API` and every mutation calls `assertBillingEnabled()` first, which throws `new Error("M4 billing API is disabled")` **before** axios is touched. An accidental call cannot reach the network.
- The preview pages show the honest banner ("Preview only. Billing is not connected yet, so nothing on this page is saved and no request is sent."), the `M4 · preview` keycap, and labelled sample data. The sample arithmetic is real and consistent (see §5).

Flipping the flag is the **last** step, not the first. Reconcile `src/api/billing.ts` with the real backend first (see §4).

## 2. The seven M4 routes and their hooks

All seven live in `src/api/billing.ts` and are marked `PENDING` in comments. Route paths and methods come from `docs/full project overview for (ai agents).md` (M4 route table, lines 149–199); they are **not** in `openapi.local.json` today (27 paths, none billing).

| # | Hook | Method and path | Role | Notes |
| --- | --- | --- | --- | --- |
| 1 | `useCreateUtilityBill()` | `POST /api/utilitybills` | Manager | body `{ month: "YYYY-MM", category, amount, note? }` (assumed) |
| 2 | `useUtilityBills(month)` | `GET /api/utilitybills?month=YYYY-MM` | Member | list of bills for the month |
| 3 | `useUpdateUtilityBill()` | `PUT /api/utilitybills/{id}` | Manager | body `{ category, amount, note? }` (assumed); variables `{ id, month, body }` |
| 4 | `useDeleteUtilityBill()` | `DELETE /api/utilitybills/{id}` | Manager | variables `{ id, month }` |
| 5 | `useGenerateStatement()` | `POST /api/statements/generate?month=YYYY-MM` | Manager | generates all members' statements |
| 6 | `useStatements(month)` | `GET /api/statements?month=YYYY-MM` | Member | all members' statements for the month |
| 7 | `useMyStatement(month)` | `GET /api/statements/my?month=YYYY-MM` | Member | the logged-in member's statement |

Query keys (contract §4): `["utilitybills", month]`, `["statements", month]`, `["statements", "my", month]`.

Invalidations already wired:

- create / update / delete bill → `["utilitybills", month]`
- generate statement → `["statements", month]` and `["statements", "my", month]`

## 3. Assumed type shapes and where they came from

The OpenAPI snapshot types request bodies only (every response is `content?: never`), and M4 is not in the snapshot at all. The types in `src/api/billing.ts` are therefore **assumed** from the project overview (`docs/full project overview for (ai agents).md`):

- **`UtilityBillDto`** — model `FixedUtilityBill` (overview line 154): `Id`, `MessId`, `Month` (`"YYYY-MM"`), `Category` (`Rent` / `Gas` / `Electricity` / `Maid` / `Wifi` / `Other`), `Amount` (`decimal(18,2)`), `Note`, `AddedByUserId`, `CreatedAt`.
- **`MonthlyStatementDto`** — model `MonthlyStatement` (overview line 155): `Id`, `MessId`, `UserId`, `Month`, `TotalMeals`, `MealRate`, `MealCost`, `UtilityShare`, `TotalDeposit`, `FinalBalance`, `GeneratedAt`.
- **Request bodies** — `CreateUtilityBillRequest { month, category, amount, note? }` and `UpdateUtilityBillRequest { category, amount, note? }` are assumed from the contract (§12 table).
- **Envelopes** — the overview does not say whether M4 controllers return bare DTOs (like the M2/M3 controllers: `Ok(result.Meal)`, `StatusCode(201, result)`) or a wrapper. The hooks assume bare DTOs, matching M1–M3.

JSON casing follows the rest of the API: camelCase (`month`, `category`, `mealRate`, …). `DateOnly` values are `"YYYY-MM-DD"`, `DateTime` values are ISO strings.

Every one of these is a guess until the backend merges. Treat them as such.

## 4. Checklist when Member 4's controllers and OpenAPI merge

1. **Pull the real contract.** Start the backend (default `http://localhost:5206`) and save the new document to this repo's untracked snapshot file:

   ```bash
   curl -s http://localhost:5206/openapi/v1.json -o openapi.local.json
   npm run api:types
   ```

   `openapi.local.json` stays untracked (`.gitignore`). Re-generated `src/api/schema.d.ts` is committed.

2. **Compare the real routes with the assumed table in §2.** Check path spelling (`/api/utilitybills`, `/api/statements`, `/api/statements/generate`, `/api/statements/my`), HTTP methods, and whether `month` is a query parameter (`?month=YYYY-MM`) or something else.

3. **Compare DTO names and fields.** If request bodies appear in `schema.d.ts` under `components["schemas"]` (`CreateUtilityBillDto`, …), switch the request types in `src/api/billing.ts` to `Schemas[...]` like the M1–M3 hooks do. Add the response DTOs (if the backend exposes them in OpenAPI) or update the hand-written interfaces in `src/api/billing.ts` / `src/api/types.ts` with a `// source: ...cs` comment.

4. **Check the response envelope.** If a controller wraps results (for example `{ success, message, data }` or `{ message, bill }`), unwrap it inside the `queryFn` / `mutationFn` — do not change the components.

5. **Check status codes and enums.** `POST` may answer `201` with the created bill (like bazar/deposits) or `200`; the category values may be `Wifi` or `Wi-Fi` (the preview form uses `Wi-Fi` as the visible label and `Wifi` as the value). Align `UtilityBillCategory` with the backend.

6. **Check the generate call.** `POST /api/statements/generate?month=` may return the generated statements, an envelope, or `204`. Adjust `useGenerateStatement()`'s generic accordingly.

7. **Check `billing.ts` types compile** with `npm run build` (`tsc --noEmit` + `vite build`) before flipping anything.

## 5. Statement formulas to sanity-check against real output

From the project overview (lines 95–101):

| Rule | Formula |
| --- | --- |
| Meal rate | approved bazar ÷ total meals |
| Meal cost | your meals × meal rate |
| Utility share | fixed bills ÷ members (equal for everyone, including the manager) |
| Balance | deposits − (meal cost + utility share) |
| Proof | the sum of every member's balance is `৳0.00` |

Four-member sample used on the preview pages (`src/pages/billing/sample.ts`, contract §6.7–6.8):

- Fixed bills: Rent 12,000 + Gas 1,100 + Electricity 2,350 + Maid 2,000 + Wi-Fi 800 = **৳18,250.00**; share = 18,250 ÷ 4 = **৳4,562.50** each.
- Approved bazar **৳12,000.00**, total meals **200**, meal rate 12,000 ÷ 200 = **৳60.00**.
- Morshed (manager): 60 meals → meal cost ৳3,600.00; deposit ৳16,000.00 → balance **+৳7,837.50** (gets back).
- Rahim: 50 meals → ৳3,000.00; deposit ৳6,000.00 → **-৳1,562.50** (pays).
- Karim: 50 meals → ৳3,000.00; deposit ৳6,000.00 → **-৳1,562.50** (pays).
- Sakib: 40 meals → ৳2,400.00; deposit ৳2,250.00 → **-৳4,712.50** (pays).
- Sum of balances: 7,837.50 − 1,562.50 − 1,562.50 − 4,712.50 = **৳0.00**.

If the backend output does not match these formulas, fix the backend or the UI expectation — do not paper over it with rounded numbers.

## 6. What exists today when the flag flips to `true`

`BillsLive` (`src/pages/billing/BillsLive.tsx`) and `StatementLive` (`src/pages/billing/StatementLive.tsx`) are already mounted behind the flag. They wire the read paths only:

- `BillsLive`: `useUtilityBills(month)` with loading skeleton, error + "Try again", empty state ("No fixed bills added for {Month}."), and a read-only table with a total row. **No add / edit / delete forms yet.**
- `StatementLive`: `useStatements(month)` with loading, error + retry, empty state ("No statement for {Month} yet."), and the statement table (member names resolved from `GET /api/mess/my`); managers get a "Generate statement" button wired to `useGenerateStatement()` and the three statement keys are invalidated. **No "Your line" live card yet.**

The preview components (`BillsPreview`, `StatementPreview`) and sample data (`sample.ts`) should be deleted (or kept only as a story) once the live views are complete — they exist to satisfy the M4 pause contract, not to ship beside real billing.

## 7. States to verify after flipping the flag

1. **Loading** — open `/bills` and `/statement` with the network throttled: static skeleton bars, `aria-busy="true"`, no layout jump.
2. **Empty** — a fresh month with no bills / no generated statement shows the exact empty copy; a manager sees an enabled "Generate statement"; a member sees "The manager generates the statement at month end."
3. **Error** — stop the API or force a 500: the inline error shows the server `message` (or the plain network sentence) and "Try again" refetches. A 401 clears the session and lands on `/login?next=…` with "Your session ended. Log in again."
4. **Manager vs member controls** — a `MessManager` sees bill add / edit / delete and "Generate statement"; a `Boarder` sees neither. A 403 from the server is shown verbatim, never a blank screen.
5. **Bills CRUD** — add a bill (category, amount, note), edit it, delete it; totals and the per-member share recompute from real data; each action invalidates `["utilitybills", month]`.
6. **Generate → statements appear** — the manager clicks "Generate statement": `POST /api/statements/generate?month=` runs, `["statements", month]` and `["statements", "my", month]` refetch, and the table fills with every member's statement.
7. **My statement** — `useMyStatement(month)` backs the member's own "Your line" card (still to build in the live view).
8. **M4 network log** — with the flag **off** again after testing, `/bills` and `/statement` must make **zero** requests to `/api/utilitybills*` or `/api/statements*`. With the flag on, only the expected seven routes may appear.
9. **Build and gates** — `npm run build` is green (`tsc --noEmit` + `vite build`), then run the DESIGN-CONTRACT.md §13 pass checklist on both pages in light and dark, 390px and 1440px.

## 8. Boundaries

- Do **not** create `UtilityBillController`, `StatementController`, `BillingService`, `BillingRepository`, or any migration in this repo. Those belong to Member 4 in the backend repo.
- No new npm dependencies for billing.
- Keep `ENABLE_M4_BILLING_API` `false` on `main` until the backend routes are live and reconciled; the preview pages and this guide are the honest state until then.
