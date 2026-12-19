# MessMate BD — Design Contract

> **Design method credit.** The audit → direction → passes workflow in this document is adapted from **unslop** by Damir Sokolovsky ([@heydamir](https://x.com/heydamir)), licensed CC BY 4.0 — repository: <https://github.com/heydamir/unslop>. The read-only local copy lives in `_reference/unslop/` (gitignored). The same credit must appear in `README.md`; do not ship without it.

Status: v1, 2026-12-19. Binding for every frontend wave in `MessMate-BD-Web`. This file specifies screens, tokens, motion and acceptance gates; it contains no feature code and does not touch the backend.

---

## 0. Scope, sources and checks

### 0.1 What was read to write this contract

- **unslop protocol and references:** `_reference/unslop/skills/unslop/SKILL.md` (audit → direction → nine passes → checklist), `references/signs.md` (slop signs), `references/tokens.md` (ramps, type, spacing, radius, motion), `references/visuals.md`, `references/effects.md`, `references/refs.md`, `README.md`, `CITATION.cff` (author, license, repository URL).
- **Design skill:** `C:/Users/morsh/.zcode/cli/plugins/cache/zcode-plugins-official/design/0.8.0/skills/design/SKILL.md` (hard rules: no emoji as icons, draw icons as SVG, claim only what was checked).
- **Agency agent files:** `C:/Users/morsh/.zcode/agents/design-ux-architect.md` (foundation-first CSS system, light/dark/system theme toggle on every page, page hierarchy, accessibility), `design-ui-designer.md` (tokens, component states, responsive breakpoints, WCAG AA), `design-whimsy-injector.md` (purposeful, inclusive whimsy, reduced motion).
- **Product truth:** `docs/full project overview for (ai agents).md` lines 31–114 (flows and accounting formulas), 149–155 (10 models), 159–199 (endpoint table, including the 7 M4 routes), 224–331 (folder ownership).
- **Frontend scaffold:** `src/App.tsx:1-7`, `src/index.css:1`, `src/main.tsx:1-12`, `index.html:1-10`, `package.json:5-39`, `DECISIONS.md:5-6` (Tailwind v4 + `@theme`, OpenAPI types), `vite.config.ts:1-15` (`/api` dev proxy → `http://localhost:5206`), `src/api/schema.d.ts` (1,199 lines), `openapi.local.json` (27 paths).
- **Backend DTOs and controllers (read-only, for accurate shapes):** `MessMate/Controllers/{Auth,Mess,Invitation,Meal,MealOff,Bazar,Deposit}Controller.cs`, `MessMate.BLL/DTOs/Auth/AuthResponseDto.cs`, `RegisterDto.cs`, `LoginDto.cs`, `VerifyOtpDto.cs`, `ResetPasswordDto.cs`, `MessMate.BLL/DTOs/Mess/*.cs` (`MessDto`, `MessMemberDto`, `MessResult`, `InvitationDto`, `InviteLinkResponseDto`, `InvitePreviewDto`, `UserSearchDto`), `MessMate.BLL/DTOs/Bazar/*.cs` (`BazarDto`, `CreateBazarDto`, `BazarResult`, `DepositDto`, `CreateDepositDto`, `DepositResult`), `MessMate.BLL/DTOs/Meal/*.cs` (`MealDto`, `MealOffDto`, `CreateMealDto`, `CreateMealOffDto`, `ReviewMealOffDto`), `MessMate.BLL/Services/BazarService.cs:77-98`, `MealOffService.cs:88-99`, `AuthService.cs:91-96`, `MessMate/Program.cs:1-83`.

### 0.2 Checks actually run in this session

| Check | Command / source | Result |
| --- | --- | --- |
| anime.js v4 API | context7 library `/websites/animejs`, queries on `createTimeline`, `stagger`, `animate`, easing | v4 named exports `animate`, `stagger`, `createTimeline`; `createTimeline().add(target, params, position)` and `.label()`; `stagger(...)` accepted as a timeline position and as `delay`; `ease: 'out(3)'`, `'outQuad'`, `'outExpo'` are valid strings; default ease is `'out(2)'` |
| Installed anime.js export surface | `node --input-type=module -e "import * as a from 'animejs'; console.log(typeof a.animate, typeof a.stagger, typeof a.createTimeline, typeof a.timeline)"` | `function function function undefined`. Installed version is **5.1.0** (`package.json:18` declares `^5.1.0`), not 4.x; the named-export API in the contract works on the installed package. `timeline()` does **not** exist. |
| anime.js runtime behaviour | `animate(obj, { v: 50, duration: 100, ease: 'out(3)', onUpdate })` and `createTimeline({ autoplay: false })` in Node | Both run; animation instance exposes `cancel/revert/pause/play`; timeline exposes `add/label/cancel/revert/pause/play/remove/set`; a 180 ms `.add()` timeline reported `duration: 180` |
| BDT formatting | `Intl.NumberFormat('en-BD', { style: 'currency', currency: 'BDT', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(...)` | `৳1,200.00`, `-৳1,000.00`. Without `narrowSymbol` it yields `BDT 1,200.00`, so `narrowSymbol` is mandatory. |
| Palette contrast | Node WCAG luminance script over the hex values in §3 (re-run for this revision) | Ratios in the §3 tables: every text/background pair ≥ 5.0:1; focus ring (accent on `--bg`) 5.68 / 7.46; `--line-strong` control borders ≥ 3.2:1 on every surface |
| Font families and payload | `node_modules/@fontsource-variable/{fraunces,public-sans,jetbrains-mono}` | Family names `Fraunces Variable`, `Public Sans Variable`, `JetBrains Mono Variable`; Latin woff2 files are 36,444 / 26,832 / 40,404 bytes (≈ 104 KB total); packages ship `font-display: swap` and unicode-range subsets |
| Installed dependency versions | `node -e` reading `node_modules/*/package.json` | `three 0.187.0`, `recharts 3.11.3`, `lucide-react 1.94.0`, `react-router-dom 7.18.8`, `@tanstack/react-query 5.108.9`, `sonner 2.0.8`, `tailwindcss 4.3.5` |
| API snapshot coverage | `node -e` over `openapi.local.json` | 27 paths; includes `/api/meals*`, `/api/mealoff*`, `/api/bazar*`, `/api/deposits*`, `/api/mess*`, `/api/invitations*`, `/api/auth*`. **No** `/api/utilitybills*` and **no** `/api/statements*` paths. Generated `schema.d.ts` types request bodies only; GET responses are `content?: never`. |

**Not run (nothing exists to run them on yet):** no screens were rendered, no Lighthouse or axe run, no `vite build` size measurement, no network-log check. Those are finish-gate checks (§13) for the waves that build the screens. The sample statement arithmetic in §6.8 was checked with a Node script: meal rate `৳60.00`, utility share `৳4,562.50`, balances `+৳7,837.50 / -৳1,562.50 / -৳1,562.50 / -৳4,712.50`, sum `৳0.00`.

---

## 1. unslop audit

### 1.1 Baseline

`src/App.tsx:1-7` is a single centered heading on Tailwind's default `bg-stone-50 text-stone-900` with `font-semibold`. `src/index.css:1` is only `@import "tailwindcss";`. `index.html:1-10` has `lang="en"` and the title, no theme bootstrap, no favicon link. `src/main.tsx:6-11` mounts `<App />` with no router, query client, theme, or error boundary. `src/api/schema.d.ts` exists but sends no response types. There are no screens yet.

**Verdict: no heavy slop — empty canvas.** The build starts from zero, so the nine passes are applied at build time rather than as a repair. The findings below record what the scaffold has and which pass settles it.

### 1.2 Findings

| # | Finding | Where | Pass that fixes it |
| --- | --- | --- | --- |
| A1 | Template palette (`bg-stone-50 text-stone-900`) with no product character; could belong to any product | `src/App.tsx:3` | 2 Color, 5 Type, 7 Details |
| A2 | No tokens, no dark theme, no focus-visible style, no reduced-motion handling | `src/index.css:1` | 2 Color, 7 Details, 9 Motion |
| A3 | Heading weight chosen by habit (`font-semibold`, 600) | `src/App.tsx:5` | 5 Type (weights 400/500 only) |
| A4 | No theme bootstrap before paint → theme flash risk | `index.html:2-8` | 7 Details |
| A5 | No shell, landmarks, skip link, or keyboard navigation | `src/main.tsx:6-11` | 6 Layout, 7 Details |
| A6 | OpenAPI snapshot types request bodies only; GET responses are untyped `content?: never` | `src/api/schema.d.ts:248-268` | API type note §4 |
| A7 | M4 billing routes absent from the snapshot (27 paths, none billing) | `openapi.local.json` | M4 pause §12 |

### 1.3 Slop trip-wires (reject on sight in any screen)

Derived from `references/signs.md`. A finish-gate reviewer rejects the screen, names the pass, and cites `file:line` if any of these appears:

- Purple/violet/pink/blue hue gradients anywhere (surfaces, buttons, text, logo, charts); gradient text; colored glows; colored shadows; radial color washes; neon borders.
- Glassmorphism: `backdrop-blur`, translucent card fills, white inner highlights on cards.
- Emoji as icon, label, badge, empty-state art, toast, favicon, or in UI strings (including `✨`, `🚀`, `⚠️`, `🎉`, `👋`).
- `animate-pulse`, `animate-ping`, `animate-spin`, shimmer, breathing glows, parallax, scroll hijack (Lenis stays unused), `hover:scale` on cards/buttons, `transition-all`.
- Animated `width`, `height`, `top`, `left`, `margin`, or large blurs; bouncy/elastic/spring overshoot.
- Uppercase wide-tracked labels (`PAID THIS MONTH`), weights 700–900, italic emphasis, negative letter-spacing under 40px.
- Greeting headlines (`Welcome back, Rahim!`), exclamation marks, hype words (supercharge, seamless, unlock, magic, revolutionize, AI-powered), trailing periods on labels/buttons/headlines, wordy placeholders (`Search anything...`).
- Glowing pills for counts/status; `PRO`/`New ✨`/`Beta 🚀` badges; every element a pill; square corners against the component style; rainbow or glowing chart bars; placeholder noise charts; equal stat cards each with a sparkline.
- Placeholder-only form labels, unlabeled icon buttons, `outline: none` without a visible replacement, color-only status.
- Template look: pure grey surfaces, Inter-by-default, a headline that would fit any product.

---

## 2. Direction (unslop step 4 — five lines)

- **Product.** MessMate BD is an open mess khata for Dhaka students and young roommates: daily meals and meal-off requests, bazar spending (from the mess fund or from a member's own pocket), unequal advance deposits, fixed utility bills, and a one-click month-end statement that every member can read — the manager's own entries included.
- **Character.** Warm, exact, a little wry. A careful roommate who keeps a clean khata: friendly in words, strict about figures.
- **World.** A student's ruled-paper khata (ledger notebook) on a tea-stall table in Dhaka daylight — and the same khata under a desk lamp on a deep-slate night desk. Warm paper and ink by day; deep slate and warm off-white ink by night; marigold-ember ink for the one thing that matters.
- **Moments.** (1) **The month-end statement sheet** — a printed khata page: big mono figures, the meal rate worked out in the open, the khata double rule under every total, and a proof line where all balances add up to `৳0.00`. (2) **The Bazar → deposit auto-credit** — approving a `PersonalPocket` bazar entry stamps an "Auto-credited" slip on the approved row and the amount appears in the buyer's deposit ledger. (3) **The Auth Studio ink seal** — a gooey SVG ink drop that reshapes between Login, Register, OTP and Forgot/Reset over a slow warm ink-wash shader.
- **Signature.** **The khata rule**: a 1px ember hairline (`--accent` at 100% opacity) directly under every page title and table header, doubled as 1px line / 2px gap / 1px line under every total row. It appears in those three places and nowhere else. The one exact recipe (geometry, colour, component) is in §5.

How the direction is enforced: the chrome stays quiet (neutral surfaces, hairlines, one accent covering a few percent of the screen); richness lives only in the three moments and in real product content (charts, ledgers, the statement). There is no fourth moment on any page.

---

## 3. Design tokens

All tokens live in `src/index.css` (per `DECISIONS.md:5`, Tailwind v4 has no JS config). Declare semantic CSS custom properties on `:root` and override them in `[data-theme="dark"]`, then expose them to Tailwind with `@theme inline` (e.g. `--color-surface: var(--surface)`) so utilities such as `bg-surface`, `text-ink`, `border-line` follow the active theme without `dark:` variants. Icons come from `lucide-react` only. No hex value may appear outside the token block (chart/SVG exceptions must reference `var(--…)`).

### 3.1 Color — warm paper (light) and deep slate (dark)

**Light — warm paper**

| Token | Value | Role | Verified contrast (on `--bg` / `--surface`) |
| --- | --- | --- | --- |
| `--bg` | `#f7f4ee` | page background | — |
| `--surface` | `#fdfbf7` | cards, sheets, inputs | — |
| `--surface-raised` | `#efe9df` | hover rows, active row, secondary button, table header | — |
| `--surface-sunken` | `#f1ede4` | chart plot area, disabled fields | — |
| `--ink` | `#1f1b16` | primary text | 15.60 / 16.56 |
| `--ink-2` | `#5e554a` | secondary text, labels | 6.66 / 7.07 |
| `--ink-muted` | `#6b6155` | meta, dates, captions, icons | 5.52 / 5.86 (5.02 on raised) |
| `--line` | `color-mix(in srgb, var(--ink) 9%, transparent)` | hairline borders, table rules | decorative |
| `--line-strong` | `#857c6f` | input borders, dividers, control boundaries | 3.74 / 3.98 (3.40 on raised) |
| `--accent` | `#a83e17` | ember: primary button, active marker, key figure, links, focus ring | 5.68 / 6.04; `#fff8f0` on accent 5.92 |
| `--accent-ink` | `#fff8f0` | text/icon on accent fill | 5.92 on accent |
| `--accent-soft` | `color-mix(in srgb, var(--accent) 9%, var(--bg))` | selected row tint, highlight wash | non-text |
| `--positive` | `#166534` | Approved, "gets back", auto-credit | 6.50 / 6.90 (5.91 on raised) |
| `--negative` | `#b91c1c` | Rejected, "pays", form errors | 5.89 / 6.26 (5.36 on raised) |
| `--warning` | `#92400e` | Pending status text | 6.46 / 6.86 (5.87 on raised) |
| `--chart-bar` | `#8a8175` | neutral bars | 3.49 / 3.71 (3:1 non-text, WCAG 1.4.11) |
| `--shadow-sm` | `0 1px 2px rgba(31,27,22,0.05)` | small raised things | — |
| `--shadow-float` | `0 8px 24px rgba(31,27,22,0.06)` | dialogs, drawers, toasts | — |

**Dark — deep slate**

| Token | Value | Role | Verified contrast (on `--bg` / `--surface`) |
| --- | --- | --- | --- |
| `--bg` | `#121419` | page background | — |
| `--surface-deep` | `#0f1115` | sidebar | — |
| `--surface` | `#181b21` | cards, sheets, inputs | — |
| `--surface-raised` | `#21252c` | hover rows, active row, secondary button, table header | — |
| `--surface-sunken` | `#14171c` | chart plot area, disabled fields | — |
| `--ink` | `#ece9e2` | primary text | 15.20 / 14.23 (12.68 on raised; 15.59 on `--surface-deep`) |
| `--ink-2` | `#aba79e` | secondary text, labels | 7.68 / 7.19 (6.41 on raised) |
| `--ink-muted` | `#96938b` | meta, dates, captions, icons | 6.00 / 5.62 (5.01 on raised) |
| `--line` | `color-mix(in srgb, var(--ink) 9%, transparent)` | hairline borders, table rules | decorative |
| `--line-strong` | `#6e7480` | input borders, dividers, control boundaries | 3.92 / 3.67 (3.28 on raised) |
| `--accent` | `#f08a5d` | ember: key figure, active marker, links, focus ring | 7.46 / 6.98; `#16181d` on accent 7.19 |
| `--accent-ink` | `#16181d` | text/icon on accent fill | 7.19 on accent |
| `--accent-soft` | `color-mix(in srgb, var(--accent) 10%, var(--bg))` | selected row tint | non-text |
| `--positive` | `#4cc38a` | Approved, "gets back", auto-credit | 8.32 / 7.79 (6.94 on raised) |
| `--negative` | `#f26b6f` | Rejected, "pays", form errors | 6.24 / 5.84 (5.20 on raised) |
| `--warning` | `#f0b35b` | Pending status text | 9.92 / 9.28 (8.28 on raised) |
| `--chart-bar` | `#767d8a` | neutral bars | 4.45 / 4.16 (3:1 non-text, WCAG 1.4.11) |
| `--shadow-sm`, `--shadow-float` | `none` | depth comes from surface steps + hairlines; raised/active rows get `inset 0 1px 0 rgba(236,233,226,0.06)` | — |

**Color rules**

- Backgrounds, surfaces, borders and text come only from the neutral ramp. Surfaces never read as orange, brown, blue or green.
- Accent is allowed only on: the primary button in light theme, the active nav marker, one key figure per screen, links, the focus ring, the single highlighted chart bar, and the signature khata rule. Never on body text, table rows as a block, or multiple competing figures.
- Primary button: light = accent fill `#a83e17` with `--accent-ink` text; dark = off-white `#ece9e2` fill with `#16181d` text (14.65:1). Secondary = `--surface-raised` + hairline + `--ink`. Tertiary/ghost = text only. Destructive = `--negative` text + hairline, or `--negative` fill with `#fff8f0` text only inside a confirm dialog.
- Semantic colors carry meaning only: `--positive` (Approved, gets back, auto-credit), `--negative` (Rejected, pays, errors), `--warning` (Pending). Informational tags use `--ink-2`. A status always shows a text label beside its dot; color never carries status alone.
- **Zero gradients of any hue** (the only linear-gradient allowed is repeating 1px neutral hairlines for the static auth poster ruled paper, using `--line` only). No glows, no colored shadows, no `backdrop-filter`, no translucent cards, no neon borders.
- Charts: `--chart-bar` neutral + one `--accent` highlight, grid lines `--line`, axis labels mono 12px `--ink-muted`.

**Theming mechanism**

- Three preferences: Light, Dark, System (default System). One source of truth: `data-theme="light" | "dark"` on `<html>`, set before first paint by a tiny inline script in `index.html` head that reads `localStorage['mm-theme']` and falls back to `matchMedia('(prefers-color-scheme: dark)')`. Store the *preference* (`light | dark | system`) in `localStorage['mm-theme']`; set `data-theme` to the resolved value. While the preference is System, listen to `matchMedia` changes.
- `color-scheme: light` / `dark` set alongside the tokens (`<meta name="color-scheme" content="light dark">`), so native date/select controls match.
- The theme toggle is always reachable in the top bar: a compact 3-option icon segmented control (Sun / Moon / Monitor, 16px, `role="radiogroup"`, `aria-label="Theme"`, `aria-checked`, Lucide icons only).

### 3.2 Typography

Three variable families, already installed (`package.json:14-16`). Import each package's `index.css` once in `src/main.tsx`; Fontsource declares unicode-range subsets, so English copy fetches only the Latin woff2 (36.4 + 26.8 + 40.4 ≈ 104 KB, `font-display: swap`). Do not import `full.css`, `*-italic.css`, or any italic face — the design uses no italics.

| Role | Family | Size / line-height | Weight | Notes |
| --- | --- | --- | --- | --- |
| Auth display headline | Fraunces | 44–56 desktop, 34–38 mobile / 1.05 | 400–500 | tracking `-0.02em` allowed only at ≥ 40px |
| Page title (h1) | Fraunces | 32–36 desktop, 28 mobile / 1.15 | 400–500 | one per page |
| Sheet heading (h2) | Public Sans | 18–20 / 28 | 500 | |
| Statement key figure | JetBrains Mono | 28–36 / 1.05 | 500, `tabular-nums` | money only |
| Card figure | JetBrains Mono | 24–32 / 1.05 | 500, `tabular-nums` | money and counts |
| Body, form values | Public Sans | 15 / 22 (14 / 20 in dense tables) | 400 | primary or secondary color |
| Nav item, button label | Public Sans | 14 / 20 | 500 | sentence case |
| Secondary, captions | Public Sans | 13–14 / 20 | 400 | `--ink-2` |
| Meta, dates, codes, table headers, stamps, axis labels | JetBrains Mono | 12 / 16 | 400–500 | `--ink-muted` for meta; table headers `--ink-2` |

- Fraunces is for large headlines and sheet headings only — never for labels, buttons, table cells or body copy. Public Sans is the interface face. JetBrains Mono carries money, counts, dates, codes, stamps and meta.
- Weights: 400 and 500 only. No 600+ headings, no gradient text, no italics, no uppercase wide tracking, no negative letter-spacing under 16px (allowed only on display sizes ≥ 40px).
- Hierarchy comes from size and color, not weight.

**Money format (one format, everywhere)**

```ts
// src/lib/money.ts — the only place money is formatted
export const taka = new Intl.NumberFormat("en-BD", {
  style: "currency", currency: "BDT", currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2, maximumFractionDigits: 2,
});
```
- `formatTaka(1200)` → `৳1,200.00`; `formatTaka(-1000)` → `-৳1,000.00` (verified output). Never `BDT 1,200`, `Tk 1200`, `৳1200`, `$`, or `₹`.
- Signed statement balances: `+৳7,837.50` (prepend `+` to the absolute value) and `-৳1,562.50`, always paired with the words "gets back" (positive) or "pays" (negative). The sign and the word carry the meaning; color only reinforces it.
- Every money element is JetBrains Mono with `font-variant-numeric: tabular-nums`, right-aligned in tables and columns.
- Meal units: `0`, `0.5`, `1` inputs; totals trimmed (`12`, `12.5`) in mono. Dates in tables: `12 Dec 2026` (mono); month picker label `December 2026`; API month params `YYYY-MM`.

### 3.3 Spacing, layout and breakpoints

- **Grid:** every margin, padding, gap and fixed height is a multiple of 4 (`2px` only to optically center inside a small control). Scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128. No one-off values such as `mt-[13px]` or `py-[11px]`.
- **Grouping:** inside a group < between groups. Rows in one list share one height and one gap. Sibling cards share one padding.
- **Density:** rows 36px desktop (compact 32px), 44px touch; card padding 20–24; panel/sheet padding 24–32; page edges 16 (mobile) / 24 (tablet) / 32 (desktop); sections 32–40 apart.
- **Breakpoints:** base 320px+, `sm` 640, `md` 768, `lg` 1024, `xl` 1280. Mobile-first CSS; content capped at **1440px**; app pages fill the viewport and run as long as their content (never a narrow centered column). Auth pages are the exception (§6.1).
- **Shell (authed):** sidebar **256px** on ≥ 1024px (`--surface-deep`, right hairline), wordmark at top, nav groups, theme toggle + user card at bottom; content column with a **56px top bar** (page context, inbox count, theme toggle, user menu). Below 1024px the sidebar becomes a left drawer opened from a 56px top bar (focus-trapped, Esc closes, focus returns). Nav rows 36px tall, 2px gap, 18px icon in a fixed 18px box, 8px gap to label; group label is 12px JetBrains Mono `--ink-muted`, sentence case ("Daily", "Ledger", "Month end"), 24px above and 8px below.
- **Primary navigation (6 items, 4 groups):** Mess → Mess hub; Daily → Meals; Ledger → Bazar, Deposits; Month end → Bills, Statement. No more than 7 sections.

### 3.4 Radii, depth, iconography, logo

- **Radii:** keycap/stamp/tag **6px**; button, input, row **10px**; card **14px**; panel, dialog, drawer, statement sheet **20px**. Nested radius = outer − padding, never below 4 (20 panel with 12 padding → inner 8). Not everything is a pill; statuses are quiet 6px keycap stamps, never glowing pills.
- **Depth:** light — `--shadow-sm` on cards, `--shadow-float` on floating layers, always neutral; dark — no shadows, surface steps + hairline, `inset 0 1px 0 rgba(236,233,226,0.06)` on the active nav item / active row. Borders are `--line` hairlines; inputs use `--line-strong`; focus uses `2px solid var(--accent)` with `2px` offset on every interactive element.
- **Icons:** `lucide-react` only. 16px inline/buttons/stamps, 18px nav; `strokeWidth={1.5}`; 16px fixed icon box in rows; 8px gap to label; color inherited from the text role (never per-icon color); drop icons that add nothing (no icon before every heading). Icon-only buttons require `aria-label`.
- **Emoji ban:** zero emoji characters anywhere in `src/`, `index.html`, UI strings, toasts, empty states, or the favicon. The finish gate greps for emoji ranges.
- **Logo:** flat `৳` glyph in a 24px hairline square (6px radius) + wordmark "MessMate BD" in Fraunces 500, 18px. No gradient tile, no sparkle, no glossy orb. Favicon: `public/favicon.svg` with the same glyph; link it from `index.html` (replaces the missing/default Vite icon).
- **Imagery:** no stock photos, no generated images, no decorative blobs/orbs/3D objects. The rich visuals are the product's own material: the statement sheet, the charts, the auth ink seal and its shader. Empty states use either nothing or one small line-drawn SVG motif (ruled page corner) in `--ink-muted`.

---

## 4. Information architecture and routes

| Route | Screen | Access | Backend calls (live today) | Notes |
| --- | --- | --- | --- | --- |
| `/` | Redirect | — | — | → `/hub` (guards resolve to `/login` or `/hub`) |
| `/login` | Auth Studio — Login | public | `POST /api/auth/login` | `?next=` safe internal path only |
| `/register` | Auth Studio — Register | public | `POST /api/auth/register` | role `Boarder` or `MessManager`; accepts `?next=` |
| `/verify-otp` | Auth Studio — OTP | public | `POST /api/auth/verify-otp`, `POST /api/auth/resend-otp` | email from router state or `?email=`; if missing → `/register` |
| `/forgot-password` | Auth Studio — Forgot | public | `POST /api/auth/forgot-password` | |
| `/reset-password` | Auth Studio — Reset | public | `POST /api/auth/reset-password` | reached from Forgot; carries email + code |
| `/invite/:token` | Invite preview slip | public preview; accept needs login | `GET /api/invitations/preview/{token}`; `POST /api/invitations/accept-by-token/{token}` | outside app shell; mandatory login gate |
| `/hub` | Mess Hub | authed | `/api/mess*`, `/api/invitations/*` | creates-mess state when the user has no mess |
| `/meals` | Daily Meals & Meal-Off (M2) | authed + in mess | `/api/meals*`, `/api/mealoff*` | `?month=YYYY-MM&view=meals\|off` |
| `/bazar` | Bazar ledger (M3) | authed + in mess | `/api/bazar*` | `?month=YYYY-MM` |
| `/deposits` | Deposits ledger (M3) | authed + in mess | `/api/deposits*` | `?month=YYYY-MM` |
| `/bills` | Utility Bills (M4) | authed + in mess | none while flag is off | Month end tab |
| `/statement` | Monthly Statement (M4) | authed + in mess | none while flag is off | Month end tab |
| `*` | Not found | public | — | copy in §9.3 |

**Guards and session**

- `<RequireAuth>`: no token → `/login?next=<path+search>` (never for `/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password`, `/invite/:token`). `<RequireMess>`: token present but user has no mess (`messId == null`) → `/hub`. Logged-in users visiting an auth route go to the validated `next` or `/hub`.
- Token lives in `localStorage['mm_token']` via one module `src/auth/token.ts`; never in the URL. The JWT is sent as `Authorization: Bearer <token>`. Logout clears token + React Query cache and goes to `/login`.
- New token replacement: `POST /api/mess` (`MessResult` has `token` + `expiresAt`, `MessMate.BLL/DTOs/Mess/MessResult.cs:18-24`), `POST /api/invitations/{id}/accept` and `POST /api/invitations/accept-by-token/{token}` (responses include `token` + `expiresAt`) change the `MessId` claim, so the stored token **must** be replaced when the response carries one.
- `401` handler (axios response interceptor): clear token + query cache, go to `/login?next=<path+search>` with notice "Your session ended. Log in again." Do not redirect-loop when already on `/login`.
- Error extraction: backend errors are `{ message: string }` (e.g. `AuthController.cs:28`, `InvitationController.cs:77`, `BazarController.cs:48`). Show `message` as-is in the inline error region; when the request never reached the API, show "The API did not answer. Check that the server is running, then try again."
- Role checks: `MessManager` / `Boarder` (`AuthService.cs:91-96`). Manager-only controls are not rendered for Boarders; the server still enforces with 403 — if a 403 arrives, show the server message, never a blank screen.
- API base: axios `baseURL: import.meta.env.VITE_API_BASE_URL ?? ""` and call paths starting with `/api/...`; Vite dev proxy forwards `/api` to `http://localhost:5206` (`vite.config.ts:10-13`).
- React Query v5: defaults `staleTime: 30_000`, `retry: 1`, `refetchOnWindowFocus: false`. Keys: `["mess"]`, `["invitations","notifications"]`, `["meals", month]`, `["mealoff"]`, `["bazar", month]`, `["deposits", month]`, and `["utilitybills", month]`, `["statements", month]`, `["statements","my", month]` (M4 only).
- Month picker: shared component used by Meals, Bazar, Deposits, Bills, Statement. State lives in `?month=YYYY-MM` (default: current month); prev/next buttons + "This month" text button when away from the current month; next is disabled beyond the current month.

**Type note (grounded):** `src/api/schema.d.ts` types request bodies (`components["schemas"]`) only; every response is `content?: never`. Response DTO types are hand-written in `src/api/types.ts` mirroring backend DTOs, each with a comment naming its `.cs` source (see Appendix A). Request bodies use the generated types (`CreateMessDto`, `LoginDto`, `CreateMealDto`, …).

---

## 5. Visual system for shared components

- **Button:** height 40 (36 in table rows, 44 on touch), padding 16 sides, radius 10, Public Sans 14/500. Variants: primary (theme rule §3.1), secondary (raised + hairline), ghost (text + `--ink-2`, hover raised), danger-text (`--negative` text). Press: `scale(0.98)` 120ms. Disabled: `--ink-muted` text on `--surface-raised`, cursor not-allowed, no hover. Loading: label swaps to "Saving…" etc., button disabled, `aria-busy="true"` — no spinner icons.
- **Field:** label above input (Public Sans 14/500, `--ink-2`), input 40 tall (44 touch), radius 10, `--surface` fill, `--line-strong` border, 15px value, 12px hint in `--ink-muted`; error: `--negative` border + message with icon (`AlertCircle` 16px) tied via `aria-describedby`, `aria-invalid="true"`.
- **Stamp (status):** inline-flex, height 24, padding 8 sides, radius 6, hairline, mono 12/500 text + 6px dot. Pending: `--warning` text + dot on `--surface-raised`. Approved: `--positive`. Rejected: `--negative`. Auto-credit tag: ember dot + "Auto-credited" in `--ink-2` (or `--accent` text), same 6px radius keycap shape. Localized labels: these English words; there is no Bengali-script UI copy in v1 (the only non-Latin glyph is `৳`).
- **Sheet / panel (khata):** `--surface`, 1px `--line`, radius 20 (panel) or 14 (card), padding 24–32. Headed by a Fraunces 20–24 title or a mono table header row. The khata rule (§2, recipe below) sits under the page title and table headers; the doubled rule sits under total rows.
- **The khata rule (signature — one recipe, identical on every page):** one shared `<KhataRule variant="single" | "double" />` component (`aria-hidden="true"`, no role, 100% of the sheet's inner width, square ends, `--accent` at **100% opacity**, no border-radius). Nothing else may draw it: no `--line-strong`, no `box-shadow`, no pseudo-element opacity, no gradient.
  - **Single** (`variant="single"`, 1px tall): `height: 1px; background: var(--accent);` Used in exactly two places: (a) **under every page title** — 12px below the page header block (title + meta line) and 16px above the page content; (b) **under every table header** — as a 1px `--accent` bottom border inside the `<thead>` cells, spanning the table's inner width.
  - **Double** (`variant="double"`, 4px tall total): `height: 4px; box-sizing: border-box; background: transparent; border-top: 1px solid var(--accent); border-bottom: 1px solid var(--accent);` — 1px ember line, 2px transparent gap, 1px ember line. Used in exactly one place: **under every total row** (`<tfoot>` or the total footer row), 4px below the row's content.
  - Both variants read the same `--accent` token, so the rule is `#a83e17` in light and `#f08a5d` in dark, with the measured contrast of `--accent` on `--bg` (5.68:1 light, 7.46:1 dark).
- **Table:** real `<table>` with `<th scope="col">`, 12px mono headers (`--ink-2`, sentence case, normal tracking), rows 36px desktop with hairline separators, hover `--surface-raised`, money right-aligned mono tabular. Mobile (< 640px): each row becomes a stacked block on the same data with labels ("Amount", "Paid from", …) — no horizontal scroll. Pending rows carry a 2px `--warning` left inset rule; rejected rows use `--ink-muted` text.
- **Dialog / drawer:** centered dialog (max-width 480, radius 20, `--surface`, hairline, `--shadow-float` light only) or right-side drawer on mobile; overlay is a solid-neutral scrim `rgba(15,17,21,0.45)` (not blurred). Focus trap, Esc closes, focus returns to the trigger, `aria-modal="true"`, labelled by its title.
- **Tabs / segmented control:** URL-driven links for page-level tabs (Bazar | Deposits; Bills | Statement), active state = `--ink` text + 2px `--accent` underline marker; in-panel segmented controls are radio inputs (`0 / ½ / 1` meal units, Paid from) styled as a 36px segmented track with a raised active segment.
- **Toast:** `sonner` (installed) with neutral tokens (surface, ink, hairline, radius 14, mono time not shown); transient confirmations only. Errors that affect a form or a row are shown inline, not only as a toast.
- **Skeleton:** static rows of `--surface-raised` bars at final row height (no shimmer, no pulse), `aria-hidden`, with `aria-busy="true"` on the container.

---

## 6. Page map

Each page below lists purpose, layout, data, states, motion and copy. Copy is final unless marked otherwise. "Manager" = `MessManager`; "Member" = any mess member including the manager.

### 6.1 Auth Studio + Liquid Login (`/login`, `/register`, `/verify-otp`, `/forgot-password`, `/reset-password`)

**Purpose.** One stage with five auth states. The form is the product; the ink seal and the ambient shader are the signature.

**Layout.** Desktop (≥ 1024): asymmetric split, 56% / 44%. Left = the stage: background `--bg` (light) or `--bg` deep slate (dark) with the ambient canvas (or static poster) behind, content sitting on the calm left side: the Liquid Login seal (200–240px), the display headline (Fraunces, "Your mess, in one open khata."), one paragraph (max 34rem): "Meals, bazar, deposits and the month-end split, written down where every roommate can read them.", and one quiet editorial line in `--ink-2`: "Split the bazar, not the friendship." Right = the auth card: `--surface`, radius 20, padding 32, max-width 420, vertically centered. Theme toggle sits top-right of the page. Mobile: stage compresses to a top band (seal 96–120px, headline 34–38px, paragraph hidden or shortened to one line), card follows full-width with 16px page padding, reading order seal → headline → card.

**Liquid Login (SVG goo, driven by anime.js).**
- SVG mark `<svg viewBox="0 0 240 240" aria-hidden="true" focusable="false">`: `<defs>` holds a gooey filter (`feGaussianBlur stdDeviation≈10` → `feColorMatrix` alpha threshold, e.g. row `0 0 0 22 -10` → `feComposite operator="atop"`); `<g filter="url(#mm-goo)">` holds 4–6 flat blobs (`circle`/`path`), one solid fill: `--accent` (ember) on `--bg`.
- Stage poses (data, not five separate SVGs): **Login** — one settled drop with a small satellite; **Register** — the drop splitting into two; **OTP** — six small beads in a row like ledger dots; **Forgot** — the drop stretched, one bead pulling away; **Reset** — the beads rejoining into a new drop.
- On every stage change, one `createTimeline` animates the blobs from the previous pose to the next: transform (`translateX`, `translateY`, `scale`) and `opacity` only, `duration: 420`, `ease: "out(3)"`, `stagger(40)` across blobs (all verified API, §0.2). No loop, no idle drift. The gooey merge is done by the SVG filter, not extra JS.
- Reduced motion: no timeline; blobs are placed at the target pose instantly (the shape still communicates the stage).
- The mark is decorative: `aria-hidden`, no focus stop, `pointer-events: none`. Heading receives focus programmatically (`tabIndex={-1}`) after a stage change so screen readers hear "Log in" / "Create your account" / "Verify your email" / "Forgot password" / "Set a new password".

**Three.js ambient backdrop (auth route only).**
- One module, loaded by dynamic `import()` **after** the auth form is interactive (`requestIdleCallback` with a 1500 ms timeout fallback). It lives in its own lazy chunk and is never imported by the shell or other routes.
- Canvas: absolutely positioned behind the stage content (`pointer-events: none`, `aria-hidden`), covering the stage area only. Full-screen plane + orthographic camera + `ShaderMaterial` (or `PlaneGeometry`) drawing a slow, low-frequency warm ink-wash: light theme = base `#f7f4ee` with ink/ember tones (`#1f1b16`, `#a83e17`) at very low mix (≤ 10% luminance delta); dark theme = base `#121419` with `#f08a5d` and `#2a2f3a` at low mix. No purple/blue/pink, no sparkle, no high-frequency noise, no mouse or scroll reaction, no loops of flashing.
- Budget guards: `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))` (DPR ≤ 1.5); resize via `ResizeObserver`; frame loop paused when `document.hidden` (visibilitychange) and when the canvas is not intersecting (`IntersectionObserver`); on unmount cancel the loop, remove listeners, disconnect observers, dispose geometry/material/renderer and lose the context.
- **Never loads three** (static poster instead) when any of: `prefers-reduced-motion: reduce`; `navigator.hardwareConcurrency <= 4`; `(navigator as any).deviceMemory <= 4`; `navigator.connection?.saveData`; WebGL context creation fails or throws; the lazy import rejects (wrap in an error boundary). Poster = `--bg` with 1px `--line` ruled-paper hairlines (CSS repeating hairline, neutral only) and the static SVG seal at its current pose — zero JS, zero WebGL.
- The form never waits for the backdrop: the LCP element (headline) and all inputs render and work before the chunk arrives. Corpus: the shader is the single permitted ambient motion in the whole product.

**Stages, fields, calls, outcomes.**

| Stage | h1 | Fields | Call | Success → |
| --- | --- | --- | --- | --- |
| Login | "Log in" (sub: "Open your mess khata.") | `emailOrUsername` (label "Email or username", `autocomplete="username"`), `password` (show/hide toggle, `current-password`) | `POST /api/auth/login` (`LoginDto`) → `AuthResponseDto { token, userId, fullName, username, email, role, messId, messName, expiresAt }` | store token → `next` (validated: starts with single `/`) or `/hub` |
| Register | "Create your account" | `fullName`, `username` (min 3, hint "Friends will find you by username"), `email`, `password` (min 6, hint, show/hide), `role` as two radio cards: "Member — I was invited to a mess" (`Boarder`, default) and "Mess manager — I am setting up a new mess" (`MessManager`) | `POST /api/auth/register` (`RegisterDto`) → `{ message }` | go to OTP stage with `email`; navigate `/verify-otp` (state `{ email, mode: "register" }`) |
| OTP | "Verify your email" | one code field styled as six ledger cells (single input, `inputmode="numeric"`, `autocomplete="one-time-code"`, `maxLength=6`, paste-friendly), text "We sent a 6-digit code to {email}." | `POST /api/auth/verify-otp` (`VerifyOtpDto`) → `{ message }`; resend `POST /api/auth/resend-otp` | verified → Login stage with notice "Email verified. Log in to continue." (verify-otp returns only a message; no JWT) |
| Forgot | "Forgot password" | `email` | `POST /api/auth/forgot-password` (`ForgotPasswordDto`) → `{ message }` (404 if unknown email → show message) | Reset stage carrying `email`, notice "Code sent to {email}." |
| Reset | "Set a new password" | `email` (read-only text), `otpCode` (code field), `newPassword` (min 6, show/hide) | `POST /api/auth/reset-password` (`ResetPasswordDto`) → `{ message }` | Login stage, notice "Password updated. Log in with your new password." |

- Register success → OTP; on refresh without email, `/verify-otp` redirects to `/register`. OTP "Resend code" enables after a 30 s mono countdown. "Use a different email" returns to Register.
- Links: Login ↔ Register ("New here? Create an account" / "Already have an account? Log in"), Login → Forgot ("Forgot password?").
- Stage transition: leaving form fades out (opacity, 120ms); entering form fades and rises (`opacity [0,1]`, `translateY [8,0]`, 180ms) — skipped under reduced motion. Heading + form only; the seal timeline runs alongside.
- Errors: inline alert above the submit button (`role="alert"`, `AlertCircle` 16px, `--negative`), field-level messages where validation is local; API `message` shown verbatim otherwise. Submit disabled while pending, label "Logging in…" / "Creating account…" / "Verifying…".
- No API call happens on mount or from the seal/shader; only on explicit submit.

### 6.2 Mess Hub (`/hub`)

**Purpose.** The mess's front page: create it, see the roster, invite by username or link, and answer invitations.

**State A — user has no mess (`messId == null`).**
- If `role === "MessManager"`: a single "Start your mess" sheet (radius 20, max-width 640): fields Name (placeholder "Mess name"), Address (placeholder "House, road, area"), Currency shown as fixed read-only "BDT (৳)" (sent as `currency: "BDT"`); helper "You will be the mess manager. Invite members once the mess exists."; primary "Create mess" → `POST /api/mess` (`CreateMessDto`) → response is `MessResult` (`Ok(result)` in `MessController.cs:35`): replace the stored token when `token` is present, invalidate `["mess"]`, switch to state B. Errors inline.
- If `role === "Boarder"`: honest empty state: h1 "No mess yet", paragraph "Ask your mess manager to invite you by username, or open an invite link.", and the Invitations inbox below (pending username invites with Accept/Reject). Primary action when the inbox is empty: none (nothing to do until invited) — provide a quiet link "Open an invite link" is not a link without a token, so show no dead buttons.
- The Invitations inbox is always reachable at `/hub#invitations` (top-bar inbox icon links there).

**State B — user is in a mess.**
- Header (above the grid): breadcrumb-free h1 = mess name in Fraunces 32–36; address in `--ink-2`; meta line in 12px mono `--ink-muted`: "{memberCount} members · Manager {managerName} · since {createdAt}" (e.g. "4 members · Manager Morshed · since 12 Dec 2026"). Manager: "Edit mess" secondary button → dialog with Name, Address → `PUT /api/mess/{id}` (`UpdateMessDto`) → returns `MessDto` → invalidate `["mess"]`.
- Data: `GET /api/mess/my` → `MessDto { id, name, address, currency, managerId, managerName, memberCount, createdAt, members: MessMemberDto[] }`, member fields `{ userId, fullName, username, email, role, joinedAt }`.
- **Grid:** desktop 2/3 Roster sheet + 1/3 right column (Invite a member card for the manager, then Invitations inbox). Mobile: single column in that order.
- **Roster (khata sheet):** table columns Member (initials circle 28px in `--surface-raised` + full name + `@username` mono 12 `--ink-muted`; current user gets a "You" text tag), Role (plain text "Manager" / "Member", no pill), Joined (mono date), Actions (manager only: "Remove" ghost-danger → confirm dialog "Remove {name} from {mess}? They will lose access to the ledger." → `DELETE /api/mess/{id}/members/{userId}` → `{ message }` → invalidate `["mess"]`; removing yourself is not offered). Rows 36px desktop / 44 touch.
- **Invite a member (manager only):**
  - Username search: label "Find by username", input with `Search` icon, debounce 300 ms, min 2 chars → `GET /api/invitations/search-user?username=` → `UserSearchDto[] { userId, username, fullName }`. Results list rows: initials circle, full name + `@username`, "Invite" secondary button → `POST /api/invitations/by-username` `{ username }` → `{ message, invitation }` → toast "Invitation sent to @{username}", row shows quiet "Invited" and disables. Empty: "No member found with that username." Errors inline.
  - Invite link: primary-in-card secondary button "Create invite link" → `POST /api/invitations/link` → `InviteLinkResponseDto { inviteToken, inviteLink, expiresAt }`. Shows a read-only mono field with `inviteLink`, a "Copy link" button, and expiry in mono meta "Expires 19 Dec 2026, 18:40". Hookup note: `inviteLink` is built by the backend from `AppSettings:ClientBaseUrl`; that base URL must be the deployed web origin so the copied link matches the `/invite/:token` route.
- **Invitations inbox (`#invitations`):** `GET /api/invitations/my-notifications` → `InvitationDto[] { id, messId, messName, invitedByUsername, inviteType, status, expiresAt, createdAt }`. Row: `messName` (Public Sans 15/500), meta "@{invitedByUsername} invited you · {createdAt}" mono 12, actions "Accept" (primary small) / "Reject" (ghost). Accept → `POST /api/invitations/{id}/accept` → `{ message, invitation, token, expiresAt }` → replace stored token, invalidate `["mess"]` and `["invitations","notifications"]`, toast "You joined {messName}". Reject → `POST /api/invitations/{id}/reject` → `{ message }` → invalidate inbox. Empty: "No pending invitations" + "When a manager invites your username, it shows up here."
- Top bar inbox icon shows a quiet mono count when pending > 0 (no red badge, no pulse).
- States: static skeleton rows; error panel with "Try again"; no layout jump when data arrives (rows reserved at 36/44px).
- Motion: roster and inbox reveal once per mount (§7.3, signature 1); accept/reject rows fade out (opacity 120ms) and the list settles without height animation (the removed row is simply gone after the refetch).

### 6.3 Public invite preview (`/invite/:token`)

**Purpose.** Show which mess the link belongs to and gate joining behind login. `GET /api/invitations/preview/{token}` is public; accepting is not.

**Layout.** Outside the app shell. Page bg `--bg`; one centered invitation slip (max-width 520, `--surface`, radius 20, padding 32, hairline) with the page theme toggle at top-right. Eyebrow: mono 12 `--ink-muted` "Mess invitation" (sentence case). h1 = `messName` (Fraunces). Lines: address (`messAddress`), "Invited by {managerName}" (`--ink-2`). Validity line from `message`.

**Data.** `InvitePreviewDto { messName, messAddress, managerName, isValid, message }`. 404 → slip shows "This invitation link is not valid." + quiet link "Go to login".

**Login gate (mandatory).**
- Not logged in and `isValid`: copy "Log in to accept this invitation." Primary "Log in" → `/login?next=/invite/{token}`; secondary link "Create an account" → `/register?next=/invite/{token}`. Quiet note: "You need an account to join a mess. Opening the link does not join you on its own." No accept button without a token.
- `next` is preserved through login (and register → OTP → login) so the user lands back on `/invite/:token`.
- Logged in and `isValid`: primary "Accept invitation" → `POST /api/invitations/accept-by-token/{token}` (JWT) → `{ message, invitation, token, expiresAt }` → replace stored token, invalidate `["mess"]`, toast "You joined {messName}", navigate `/hub`. Never auto-accepts on page load; the user clicks.
- Logged in but already in a mess: the API rejects with a message → show it inline (`role="alert"`), keep the slip visible, offer "Go to your hub".
- `isValid === false`: show `message` honestly, no accept button; quiet link to `/hub` (logged in) or `/login`.

### 6.4 Daily Meals & Meal-Off (`/meals`) — M2

**Purpose.** Record each member's daily meals (breakfast ½, lunch 1, dinner 1) and run the meal-off request/approval loop. Data: `MealDto { id, userId, userName, mealDate, breakfast, lunch, dinner, totalMeals, createdAt }`, `MealOffDto { id, userId, userName, fromDate, toDate, reason, status, reviewedByUserId, reviewedAt }`.

**Header.** h1 "Meals"; month picker on the right; in-panel tabs "Daily meals" | "Meal-off" (`?view=meals|off`, default meals). Summary strip: three compact stats (mono figures, label above, no icons/sparklines): "Total meals" (sum of `totalMeals` in month), "Members eating" (distinct userIds), "Meal-off days approved" (sum of approved date ranges inclusive).

**Daily meals view.**
- Desktop: one khata sheet table. Columns: Date (mono, "01 Dec, Tue"), one column per member (header: name; sub-line `@username` mono 12 `--ink-muted`), and a final "All" row-total column. Cell: total meals mono 500 (`2.5`) with a quiet breakdown line "½ · 1 · 1" mono 12 `--ink-muted`. Footer total row with the khata double rule: per-member month totals and grand total. Rows 36px; day rows with an approved meal-off for a member show a muted ember dash + "Meal off" text in that member's cell for each covered date (derived from approved `MealOffRequest` rows only — never from Pending).
- Mobile (< 640px): grouped by date — each date is a block heading (mono), then member rows "Rahim · 2.5 meals (½, 1, 1)" with an "Edit" text button when allowed. No horizontal scroll.
- **Add meal** (primary, all members): dialog with Date (default today), three segmented radio groups Breakfast / Lunch / Dinner with values `0`, `0.5`, `1` (labels "0", "½", "1"), total preview mono. Submit "Save meal" → `POST /api/meals` (`CreateMealDto { mealDate, breakfast, lunch, dinner }` → 201 `MealDto`) → invalidate `["meals", month]`. Server rejects negatives (`MealService.cs:177`); the UI never sends them.
- **Edit meal:** visible on own entries for any member and on all entries for the manager → `PUT /api/meals/{id}` (`UpdateMealDto { breakfast, lunch, dinner }` → `MealDto`) → invalidate `["meals", month]`. **Delete:** manager only, confirm dialog → `DELETE /api/meals/{id}` → `{ message }` → invalidate.
- Empty month: "No meals recorded for December 2026" + "Add today's meals, or switch to Meal-off if you are away."

**Meal-off view.**
- Two-column on desktop (form card 1/3 left, requests sheet 2/3 right); single column on mobile (form first).
- Form: "Request meal off" — From date, To date (native date inputs; invalid if To < From with inline message), Reason (placeholder "Going home for the weekend"), note "The manager reviews it. Approved days show as meal off in the meal sheet.", submit "Send request" → `POST /api/mealoff` (`CreateMealOffDto { fromDate, toDate, reason }` → 201 `MealOffDto`) → invalidate `["mealoff"]`, reset form, toast "Meal-off request sent."
- Requests list: `GET /api/mealoff` → rows: requester name, date range (`12 Dec – 13 Dec 2026` mono), nights count (mono), reason (`--ink-2`), status stamp (Pending / Approved / Rejected), reviewed meta "Reviewed by {name}? · {reviewedAt}" (reviewedByUserId is an id; resolve the name from the mess roster when available, otherwise show "Reviewed · {reviewedAt}" — never print a raw id). Manager sees "Approve" (primary small) and "Reject" (ghost small) on Pending rows → `PUT /api/mealoff/{id}/review` `{ status: "Approved" | "Rejected" }` (exact values enforced in `MealOffService.cs:88-99`) → returns updated `MealOffDto` → invalidate `["mealoff"]` and `["meals", month]` (approved days change the sheet).
- Empty: "No meal-off requests" + "Going home? Send the dates and the manager will review them."
- Motion: table/list row stagger reveal; Pending → Approved/Rejected stamp transition (§7.3, signature 2); summary counters tween.

### 6.5 Bazar ledger (`/bazar`) — M3

**Purpose.** 100% transparent bazar ledger: every member sees every entry (including the manager's), pending entries get approved or rejected by the manager, and `PersonalPocket` approvals auto-credit the buyer's deposit. Data: `BazarDto { id, buyerUserId, buyerName, expenseDate, itemsDescription, amount, paidFrom, status, approvedByUserId, createdAt }`, `paidFrom`: `MessFund` | `PersonalPocket`, `status`: `Pending` | `Approved` | `Rejected`.

**Header.** h1 "Bazar", month picker, tabs "Bazar" | "Deposits" (links). Quiet line under the title: "Every member sees every entry." Summary strip: "Approved bazar" (sum of Approved rows), "Pending approvals" (count), "Paid from personal pockets" (sum of Approved `PersonalPocket` rows) — all captioned as sums of the rows shown.

**Main chart (Recharts).** "Approved bazar by day — December 2026": `BarChart` of Approved amounts grouped by day of month; height 288 fixed (reserve space, no CLS); spans ≥ 2/3 of content width. One series: bars `--chart-bar`, the single highest day in `--accent`; `radius={[2, 2, 0, 0]}` max (no pill bars); horizontal grid lines `--line` only; axes mono 12px `--ink-muted`; y ticks use `formatTaka` with no exception to the money format (e.g. `৳2,000.00`), x ticks days 1, 5, 10, 15, 20, 25, 30; tooltip on `--surface-raised` with hairline: date, "৳2,450.00", "{n} entries". No legend, no gradient, no glow. Empty month: the chart area is replaced by an honest empty state (never fake bars). Accessibility: wrapper `role="img"` + `aria-label` ("Bar chart of approved bazar by day for December 2026. Highest day: 14 Dec, ৳2,450.00."), and the table below is the complete data alternative.

**Add bazar entry** (primary, all members; `BazarService.cs:34` sets `Pending`): dialog "Add bazar entry" — Expense date (default today), Items (placeholder "What was bought"), Amount (BDT input with `৳` prefix, numeric, two decimals, > 0), Paid from as two radio cards:
- "Mess fund" — value `MessFund`, helper "Cash taken from the mess fund."
- "Personal pocket" — value `PersonalPocket`, ember dot, helper "You paid yourself. Once the manager approves, the same amount is credited to your deposit."
Submit "Save entry" → `POST /api/bazar` (`CreateBazarDto { expenseDate, itemsDescription, amount, paidFrom }` → 201 `BazarDto`) → invalidate `["bazar", month]`, close, toast "Bazar entry saved. Waiting for approval." (or similar short plain text).

**Ledger table (khata sheet).** Columns: Date (mono), Items (`itemsDescription`), Buyer (`buyerName`), Paid from (text tag: "Mess fund" neutral dot; "Personal pocket" ember dot), Amount (mono, right), Status (stamp), Actions (manager, Pending only: "Approve" primary small / "Reject" ghost small).
- Row states: Pending = 2px `--warning` inset rule on the left + warning stamp; Approved = normal; Rejected = `--ink-muted` text + negative stamp, excluded from totals and chart.
- **Approve, MessFund:** `PUT /api/bazar/{id}/approve` → `BazarDto`; invalidate `["bazar", month]`. Stamp transitions Pending → Approved; toast "Bazar approved."
- **Approve, PersonalPocket (money-affecting confirm):** dialog title "Approve ৳1,200.00 from Rahim's pocket?" (uses the real buyer name and formatted amount), body "The bazar total goes up by ৳1,200.00, and ৳1,200.00 is added to Rahim's deposit automatically.", buttons "Approve and credit deposit" (primary) / "Cancel". On confirm: `PUT /api/bazar/{id}/approve` → invalidate `["bazar", month]` **and** `["deposits", month]` (the server inserted an Approved deposit with `sourceType: "AutoFromPersonalBazar"`, `relatedBazarExpenseId: bazar.id` — `BazarService.cs:88-98`). On success the row shows the "Auto-credited" ember tag beside "Personal pocket", the stamp transitions, and the live region announces "Bazar entry approved. ৳1,200.00 credited to Rahim's deposit." Toast mirrors it.
- **Auto-credit badge rule:** derived, never stored: shown when `status === "Approved" && paidFrom === "PersonalPocket"`. The matching deposit row in `/deposits` shows "Auto from bazar #{relatedBazarExpenseId}" and links to `/bazar`.
- **Reject:** `PUT /api/bazar/{id}/reject` → `BazarDto` → invalidate `["bazar", month]`; stamp transitions to Rejected; live region "Bazar entry rejected."
- No edit or delete controls exist for bazar (no API) — none are rendered. Boarders never see Approve/Reject.
- Empty: "No bazar entries for December 2026" + "Add the first purchase and everyone in the mess will see it."

### 6.6 Deposits ledger (`/deposits`) — M3

**Purpose.** Show and record unequal advance deposits per member. Data: `DepositDto { id, userId, userName, amount, depositDate, note, sourceType, relatedBazarExpenseId, status, approvedByUserId, createdAt }`; `sourceType`: `Manual` | `AutoFromPersonalBazar`; `status`: `Pending` | `Approved` | `Rejected`.

**Header.** Same Ledger tabs; month picker. Summary strip: "Approved deposits" (sum), "Pending deposits" (count), "Your approved deposits" (mono, current user). Caption: "Deposits are counted per member. They do not have to be equal."

**Member-wise deposit comparison (Recharts).** Horizontal bar chart, one row per mess member (from `["mess"]`), bar = sum of that member's Approved deposits in the month; the current user's bar uses `--accent`, all others `--chart-bar`; value labels at the right in mono `৳6,000.00`; height = members × 44 + 24 (fixed/reserved); no grid or legend; `role="img"` + `aria-label` summary. This is the visual proof of the unequal-deposit rule.

**Add deposit** (primary, all members): dialog "Add deposit" — Amount (`৳`), Deposit date (default today), Note (optional, placeholder "Advance for December"); helper "Deposits are recorded under your name. Unequal amounts are fine." Submit "Save deposit" → `POST /api/deposits` (`CreateDepositDto { amount, depositDate, note }` → 201 `DepositDto`, Pending) → invalidate `["deposits", month]`, toast "Deposit saved. Waiting for approval."

**Deposits table.** Columns: Date (mono), Member (`userName`), Note, Source (Manual = quiet text; `AutoFromPersonalBazar` = "Auto from bazar #{relatedBazarExpenseId}" ember tag, as a link to `/bazar`), Amount (mono, right), Status (stamp), Actions (manager, Pending Manual only: "Approve" → `PUT /api/deposits/{id}/approve` → `DepositDto` → invalidate `["deposits", month]`; tooltip/helper "Adds to {name}'s total"). There is no reject endpoint for deposits — do not render Reject. Auto deposits arrive already Approved and read-only.
- Empty: "No deposits for December 2026 yet" + "Any amount works. Everyone's deposits are tracked separately."

### 6.7 Utility Bills (`/bills`) — M4 preview, flag off

**Purpose.** Finished layout for fixed utility bills, honestly marked as not connected. **Zero M4 network calls.**

**Shared M4 banner** (top of `/bills` and `/statement`, full content width, `--surface-raised`, hairline, radius 14, padding 16, Lucide `Info` 16px, `--ink-2` 14px): "Preview only. Billing is not connected yet, so nothing on this page is saved and no request is sent." followed by a quiet mono keycap `M4 · preview`. Under it, mono 12 `--ink-muted`: "Sample data · the four-member example from the MessMate guide." The banner is informational, not an error: no red, no warning icon.

**Header.** h1 "Utility bills", month picker, Month end tabs "Utility bills" | "Monthly statement".

**Layout.** Desktop 2/3 sheet + 1/3 panel. Sheet "Fixed bills — December 2026" (khata table): Category (Public Sans 500) | Note (mono meta, e.g. "House rent", "Titas gas", "DPDC", "Bua", "Link3") | Share ("÷ 4 members", mono meta) | Amount (mono, right). Sample rows: Rent `৳12,000.00`; Gas `৳1,100.00`; Electricity `৳2,350.00`; Maid `৳2,000.00`; Wi-Fi `৳800.00`. Total row `৳18,250.00` with the khata double rule. Side panel "Split equally": "Total fixed bills ৳18,250.00 (sample)", "Members 4 (sample)", "Each member pays ৳4,562.50 (sample)" in mono 24–28 key figure; paragraph "Fixed bills are shared equally by every member, including the manager."
**Add bill form (disabled preview).** In the side panel under the split: a `<fieldset disabled>` with Category select (Rent, Gas, Electricity, Maid, Wi-Fi, Other), Amount (`৳`), Note, button "Add bill"; `aria-describedby` note "Available when billing is connected." No submit handler that calls the network. Row edit/delete actions are not rendered while the flag is off.
**Empty/loading/error (flag off):** none needed (static sample). **Flag on:** `GET /api/utilitybills?month=` → table from API; per-member share = total ÷ real member count; manager add/edit/delete (`POST /api/utilitybills`, `PUT /api/utilitybills/{id}`, `DELETE /api/utilitybills/{id}`); empty state "No fixed bills added for December 2026."

### 6.8 Monthly Statement (`/statement`) — M4 preview, flag off

**Purpose.** The signature khata statement sheet. **Zero M4 network calls.**

**Header.** Same shared banner + sample caption. h1 "Monthly statement", month picker, Month end tabs.

**Hero arithmetic row** (four compact stats, mono figures, labels above): "Approved bazar `৳12,000.00`", "Total meals `200`", "Meal rate `৳60.00 / meal`", "Fixed bills `৳18,250.00`" — all sample.

**Main sheet (2/3): "Statement — December 2026"** (khata sheet, radius 20, padding 24–32). Columns: Member | Meals | Meal cost | Utility share | Deposit | Balance. Sample rows (hand-verified):

| Member | Meals | Meal cost | Utility share | Deposit | Balance |
| --- | ---: | ---: | ---: | ---: | ---: |
| Morshed (manager) | 60 | ৳3,600.00 | ৳4,562.50 | ৳16,000.00 | +৳7,837.50 · gets back |
| Rahim | 50 | ৳3,000.00 | ৳4,562.50 | ৳6,000.00 | -৳1,562.50 · pays |
| Karim | 50 | ৳3,000.00 | ৳4,562.50 | ৳6,000.00 | -৳1,562.50 · pays |
| Sakib | 40 | ৳2,400.00 | ৳4,562.50 | ৳2,250.00 | -৳4,712.50 · pays |

Check: meals 200; meal cost ৳12,000.00 = approved bazar; utility share ৳18,250.00 = fixed bills; deposits ৳30,250.00 = total cost; balances sum to `৳0.00`. Footer row with the khata double rule: "Balances add up to ৳0.00" (mono 500, `--positive` for the zero). The logged-in user's row is marked with a quiet "You" tag and `--accent-soft` row tint. Positive balance text uses `--positive`; negative uses `--negative`; sign and words carry the meaning. Balance column is mono 15/500 tabular, right-aligned.

**Side panel (1/3).** "How this is worked out" (plain words of the formulas, overview lines 95–101): "Meal rate = approved bazar ÷ total meals"; "Meal cost = your meals × meal rate"; "Utility share = fixed bills ÷ members (equal for everyone)"; "Balance = deposits − (meal cost + utility share)"; "Positive means the mess returns money to you. Negative means you pay the mess." Then "Your line" card: sample row for the current role generically labelled "Sample member" with the key figure in JetBrains Mono 28–36 and its "gets back / pays" words. Manager CTA: "Generate statement" primary button rendered **disabled** with note "Available when billing is connected."

**Flag on:** `GET /api/statements?month=` (all members' statements), `GET /api/statements/my?month=` (own statement card), manager `POST /api/statements/generate?month=` → invalidate all three statement keys. Before first generation: empty state "No statement for December 2026 yet." + manager sees enabled Generate; members see "The manager generates the statement at month end."

---

## 7. Motion

### 7.1 Rules

- **One easing curve:** CSS `cubic-bezier(0.22, 1, 0.36, 1)`; anime.js `ease: "out(3)"` (verified valid string; anime's default is `"out(2)"`, so always state it explicitly). No springs, no bounce, no overshoot, no `elastic`.
- **Durations:** hover / press / state feedback **120–160 ms**; menus, dialogs, drawers, toasts **160–200 ms**; list entrances **180 ms**; counters **400–480 ms**; auth seal timeline **420 ms**; stagger between items **40–60 ms** (use 45 ms), **at most the first 6 rows** (anything past the sixth appears at its final state immediately). Nothing in the UI moves longer than 480 ms.
- **Properties:** motion animates **only `transform` (`translateX`, `translateY`, `scale`) and `opacity`**. For state feedback only, `color`, `background-color` and `border-color` may transition with the same curve and 120–160 ms (e.g. hover surfaces, stamp dot color). **Never** animate `width`, `height`, `top`, `left`, `right`, `margin`, `padding`, `filter`, `box-shadow` or blur. No `transition-all`; name properties (`transition-[transform,opacity]`, `transition-colors`).
- **Press:** `scale(0.98)` for 120 ms. **Hover:** color/surface step only — never `hover:scale`, never lift cards > 2px.
- **No loops:** no pulse, ping, shimmer, breathing glow, floating, parallax, scroll-linked motion, or spinner icons; pending buttons swap their label and set `aria-busy`. The single ambient motion in the product is the auth-route three.js shader, which pauses when hidden/offscreen and has a static poster fallback.
- **Entrances:** at most one entrance per view — opacity 0→1 with `translateY` 8px→0; rows stagger 45 ms, max 6. Nothing enters from different sides.
- **Cleanup:** every animation and the WebGL context is created in an effect and cleaned up in its cleanup (`cancel()`/`revert()` on the anime instance — both verified on installed 5.1.0; cancel rAF, dispose three resources). Must survive React 19 StrictMode double-mount in dev.
- **Reduced motion:** one hook `usePrefersReducedMotion()` reading `matchMedia('(prefers-reduced-motion: reduce)')` live. When true: skip every anime.js call, never load three (poster only), counters set final values, stamps swap instantly, CSS `@media (prefers-reduced-motion: reduce)` disables transform transitions. Live-region announcements and state changes still happen.

### 7.2 anime.js API (verified — see §0.2)

- Import named exports from the package root only: `import { animate, createTimeline, stagger } from "animejs";`
- Do **not** use the v3 default import (`import anime from "animejs"`), `anime.timeline()`, `timeline()` (undefined in the installed 5.1.0), or deep file imports.
- Installed package is `animejs 5.1.0` (`package.json:18`); the v4 named-export API (`animate`, `stagger`, `createTimeline`, timeline `.add(target, params, position)`) is verified working on it.
- Verified shapes: `animate(targets, { opacity: [0, 1], translateY: [8, 0], duration: 180, ease: "out(3)", delay: stagger(45) })`; `animate(plainObject, { value: to, duration: 440, ease: "out(3)", onUpdate })`; `createTimeline({ defaults: { duration: 420, ease: "out(3)" } }).add(targets, { translateX, scale, opacity }, stagger(40))`.

### 7.3 Required animation signatures

1. **Staggered ledger reveal** — in `src/motion/useReveal.ts`. On first mount of a list or after a month change (not on refetch), animate the first 6 rows: `opacity: [0, 1]`, `translateY: [8, 0]`, `duration: 180`, `ease: "out(3)"`, `delay: stagger(45)`. Applies to roster, invitation inbox, meal sheet rows, bazar rows, deposit rows, meal-off rows. Reduced motion or already-revealed key → rows are simply rendered at final state. Implementation may add rows to the DOM at final opacity and animate only when reduced-motion is false (no flash of invisible content if JS fails).
2. **Pending → Approved stamp transition** — status stamp (`Stamp` component, radius 6, dot + mono 12 label). On approve: the stamp animates `opacity: [0.5, 1]`, `translateY: [2, 0]`, `scale: [0.97, 1]`, 160 ms `out(3)`; the dot color transitions 140 ms to `--positive`; label swaps to "Approved". For `PersonalPocket` approvals the "Auto-credited" tag enters with `opacity: [0, 1]`, `translateY: [4, 0]`, 180 ms. Reject swaps to "Rejected" with the same 160 ms settle and `--negative` dot. The row's `aria-live="polite"` region announces the outcome sentence (e.g. "Bazar entry approved. ৳1,200.00 credited to Rahim's deposit."). Reduced motion: instant swap, announcement unchanged.
3. **Counter animation** — `src/motion/useCountUp.ts` wrapping a plain object: `animate(counter, { value: to, duration: 440, ease: "out(3)", onUpdate: () => el.textContent = format(value) })`, starting from the previous displayed value (first load starts at 0 only for summary figures; never for statement balances, which animate from the previous value or appear directly). Used on summary strip figures and statement key figures. Requirements: JetBrains Mono `tabular-nums` so width does not jitter; the tweening span is `aria-hidden="true"` with an `sr-only` span holding the final formatted value; reduced motion renders the final value instantly; no count-up on the same value re-render; cancel on unmount.
4. **Invite-copy feedback** — "Copy link" button. On press: `scale(0.98)` 120 ms. On clipboard success (`navigator.clipboard.writeText`, with a `document.execCommand("copy")` fallback): button swaps to Lucide `Check` 16px + "Copied" for 1600 ms, border color transitions to `--positive` over 140 ms, live region announces "Invite link copied." Then it returns to "Copy link". On failure: inline message "Could not copy. Select the link and copy it manually." and the link field receives focus with its text selected. No confetti, no bounce, no loop.
5. **Auth stage change** (carried by the seal timeline, §6.1): seal morph 420 ms (`createTimeline`, `stagger(40)`) + form exit 120 ms / enter 180 ms. Reduced motion: instant pose and form swap.
6. **Press / hover / dialog**: press `scale(0.98)` 120 ms; hover surface/border-color 120–140 ms; dialog/drawer/toast `opacity` + `translateY` 8px (or `translateX` for the right drawer) 180–200 ms.

---

## 8. Performance budget

- **Initial JavaScript ≤ ~300 KB gzip** (entry + React 19 + router + React Query + axios + shell + the first route), measured on the `vite build` output by gzipping the initial JS assets. Excluded from this number: the lazy three.js backdrop chunk (and any shader module) and route chunks not on the first screen.
- **Lazy chunks:** `three` + the auth backdrop in one dynamic-import chunk used only by the auth routes (after idle, §6.1); `recharts` chart components lazy-loaded only by `/bazar` and `/deposits` so `/login` and `/hub` never carry them; route pages via `React.lazy`. Three must not appear in `modulepreload` links or the entry chunk.
- **LCP < 2.5 s on mid-tier mobile** for `/login` and `/hub` (Lighthouse mobile preset with simulated throttling). The LCP element on `/login` is the Fraunces headline, rendered from HTML/JS immediately with `font-display: swap`; nothing on the critical path waits for the backdrop, a chart, or an API call to paint the shell.
- **CLS < 0.05:** charts have reserved height (288px), skeletons match final row heights (36 desktop / 44 touch), fonts swap cleanly, images: none.
- **Payload facts:** three Latin woff2 files ≈ 104 KB total (already compressed format); import only the three Fontsource `index.css` files; no italics; no other font CDN.
- **No new dependencies.** Everything needed is installed (`package.json:13-28`): react, react-dom, react-router-dom, @tanstack/react-query, axios, animejs, three, recharts, lucide-react, sonner, three fontsource variable packages, tailwindcss v4 + Vite plugin. **Lenis stays unused** (no scroll hijacking in an app). No moment/lodash/date libraries — use `Intl` and native `Date`.
- **Measurement commands for the finish gate:** `npm run build` (must pass `tsc --noEmit` + vite build); list `dist/assets/*.js`, mark which are entry/preload vs dynamic, gzip each, and record the initial-JS total; serve `npx vite preview` and record Lighthouse mobile LCP on `/login` and `/hub`; record the network waterfall proving three and recharts are absent from `/login` initial load and three loads only after idle.

---

## 9. Accessibility

Target **WCAG 2.2 AA**. Every screen ships keyboard-complete, screen-reader-labelled, contrast-checked, reduced-motion aware.

### 9.1 Interaction and structure

- **Keyboard:** every action, field, dialog, drawer, segmented control and link is reachable and operable with Tab/Shift+Tab/Enter/Space/Arrows. Skip link "Skip to content" is the first focusable element on every page → `<main id="content">`. Logical DOM order matches visual order. No keyboard traps outside dialogs.
- **Focus:** one visible style everywhere: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }` (5.68:1 light, 7.46:1 dark). No `outline: none` without an equivalent replacement. Dialogs/drawers trap focus, close on Esc, and return focus to the trigger. After an auth stage change, focus moves to the stage `<h1>` (`tabIndex={-1}`).
- **Landmarks and headings:** `<header>`, `<nav aria-label="Main">`, `<main id="content">`; one `<h1>` per page (the page title or period, e.g. "Bazar", "December 2026", "Log in"); heading levels never skip. `document.title` updates per route: "{Page} · MessMate BD".
- **Tabs and segmented controls:** page-level tabs are real links (`<a>`), so no custom tab widget is needed; active has `aria-current="page"`. Segmented controls are native radio inputs in a `<fieldset>` with a `<legend>` (labels 0 / ½ / 1; Mess fund / Personal pocket), so arrow keys work natively.

### 9.2 Forms, data and feedback

- Every field has a persistent visible `<label for>`; placeholders are examples only, never labels. Hints and errors are linked with `aria-describedby`; invalid fields get `aria-invalid="true"`. Form-level errors appear in a `role="alert"` region above the submit button (and are announced).
- `autocomplete`: login `username` + `current-password`; register `name` + `username` + `email` + `new-password`; OTP `one-time-code`; reset `new-password`. OTP input: `inputmode="numeric"`, accepts 6-digit paste. Password show/hide is a button with `aria-label` ("Show password" / "Hide password") and `aria-pressed`.
- **Live regions:** one polite live region (per feature area) announces async outcomes: approve/reject, auto-credit, accept/reject invitation, copy link, deposit saved, meal-off reviewed. Tweening counters are `aria-hidden` with an `sr-only` final value. Loading containers set `aria-busy="true"`.
- **Tables:** real `<table>` with `<th scope="col">` on desktop; mobile stacked rows keep a label for every value ("Amount", "Paid from"). Money is right-aligned with `tabular-nums`. Status carries text + dot, never color alone. Charts are `role="img"` with a full `aria-label`, and the adjacent table is the data alternative.
- **Touch targets:** ≥ 44×44 effective on touch layouts (visual 36–40 with padding hit area); never smaller than 24×24 (WCAG 2.2 AA).
- **Money and date inputs:** decimal-safe parsing (accept `1200`, `1,200`, `1200.50`; round to 2 decimals; reject ≤ 0 and > 10,000,000 inline before the request). Dates use native `<input type="date">` with a visible label.

### 9.3 Error prevention and recovery

- Confirm dialogs before: removing a member, approving a `PersonalPocket` bazar entry (names the amount and the auto-credit), deleting a meal. Submit buttons disable while a mutation is pending and carry `aria-busy`.
- Server `message` is shown verbatim; network failure uses the plain fallback sentence. 401 uses the §4 rule. 404 on `/invite/:token` uses the honest slip copy. Unknown route (`*`): h1 "This page is not in the khata.", paragraph "The link may be old, or the page moved.", primary "Back to the hub" (or "Log in" when signed out).

### 9.4 Contrast, zoom and motion

- All text pairings are the measured tokens in §3.1: body and small text ≥ 4.5:1 (the lowest table pair is 5.01:1), large text ≥ 3:1, focus ring `--accent` on `--bg` 5.68:1 (light) / 7.46:1 (dark), form borders `--line-strong` ≥ 3.2:1 on every surface (3.40:1 light raised, 3.28:1 dark raised). Disabled controls keep `--ink-muted` text (readable) on `--surface-raised` (5.02 / 5.01:1).
- Layout works at 320px width and at 200% text zoom without horizontal scrolling; no fixed-height text containers that clip; table rows grow with wrapped labels.
- `prefers-reduced-motion: reduce` is honored live (§7.1); no flashing content; no autoplaying media.

---

## 10. Voice, copy and whimsy

### 10.1 Voice

Warm, exact, a little wry. Short declaratives. Sentence case everywhere. The product's own nouns do the work: mess, khata, bazar, meal, meal-off, meal rate, deposit, taka (৳), manager, member. Analogies from the ledger world are welcome in helper copy ("written down where everyone can read it", "the sum line"); jokes never touch money or errors.

**Never:** exclamation marks; "Welcome back" or any greeting headline; hype words (supercharge, seamless, effortless, unlock, magic, revolutionize, AI-powered, next-level); trailing periods on headlines, labels, buttons, or short captions; "Oops", "Something went wrong" without what to do; emoji; fake numbers, testimonials, counts, or claims; "New", "Beta", "PRO" badges (the M4 tag is a quiet mono keycap `M4 · preview`, which states a fact).

### 10.2 Whimsy — where personality lives

- **Editorial lines** (auth stage): "Split the bazar, not the friendship."
- **Empty states** that tell the truth and point to the next action (table below).
- **Micro-feedback words:** "Copied"; "Saving…"; "Opening the khata" is allowed as a quiet stage caption only if a loading text is unavoidable — otherwise skeletons carry it.
- **The khata rule and the double-rule total** — the signature detail does the "delight" work structurally, with no confetti, no emoji, no hidden easter eggs that hurt accessibility.
- **The liquid ink seal** — the one playful object: a drop of ink that splits for Register and lines up as six beads for the OTP.

### 10.3 Copy table (final copy)

| Context | Copy |
| --- | --- |
| Auth headline / paragraph / editorial line | "Your mess, in one open khata." / "Meals, bazar, deposits and the month-end split, written down where every roommate can read it." / "Split the bazar, not the friendship." |
| Login sub / OTP / Forgot / Reset | "Open your mess khata." / "We sent a 6-digit code to {email}." / "Enter your email and we will send a 6-digit reset code." / "Choose a new password for {email}." |
| Email verified / Password updated | "Email verified. Log in to continue." / "Password updated. Log in with your new password." |
| 404 | "This page is not in the khata." · "The link may be old, or the page moved." · "Back to the hub" |
| Empty roster-side (Boarder, no mess) | "No mess yet" · "Ask your mess manager to invite you by username, or open an invite link." |
| Empty inbox | "No pending invitations" · "When a manager invites your username, it shows up here." |
| Empty bazar | "No bazar entries for December 2026" · "Add the first purchase and everyone in the mess will see it." |
| Empty deposits | "No deposits for December 2026 yet" · "Any amount works. Everyone's deposits are tracked separately." |
| Empty meals | "No meals recorded for December 2026" · "Add today's meals, or switch to Meal-off if you are away." |
| Empty meal-off | "No meal-off requests" · "Going home? Send the dates and the manager will review them." |
| PersonalPocket helper | "You paid yourself. Once the manager approves, the same amount is credited to your deposit." |
| Approve confirm (PersonalPocket) | "Approve ৳1,200.00 from Rahim's pocket?" · "The bazar total goes up by ৳1,200.00, and ৳1,200.00 is added to Rahim's deposit automatically." · "Approve and credit deposit" |
| Invite link expiry / copy | "Expires 19 Dec 2026, 18:40" / "Copy link" → "Copied" (live: "Invite link copied.") |
| Invite gate | "Log in to accept this invitation." · "You need an account to join a mess. Opening the link does not join you on its own." |
| M4 banner / caption | "Preview only. Billing is not connected yet, so nothing on this page is saved and no request is sent." / "Sample data · the four-member example from the MessMate guide." |
| Statement proof / labels | "Balances add up to ৳0.00" / "gets back" / "pays" |
| Session / network errors | "Your session ended. Log in again." / "The API did not answer. Check that the server is running, then try again." |

---

## 11. Technical boundaries and required file map (frontend)

Keep the structure small and obvious; no abstraction for a single use.

```
src/
  config/features.ts        ENABLE_M4_BILLING_API = false (the single switch)
  auth/token.ts             get/set/clear mm_token
  auth/AuthContext.tsx      user summary from login/accept responses, logout
  api/client.ts             axios instance, Bearer header, 401 handler, getErrorMessage()
  api/types.ts              hand-written response DTOs mirroring BLL DTOs (with source comments)
  api/auth.ts               login/register/verify/resend/forgot/reset hooks
  api/mess.ts               me/create/update/remove member
  api/invitations.ts        search/invite/link/notifications/preview/accept/reject
  api/meals.ts              meals + mealoff hooks (M2)
  api/bazar.ts              bazar + deposits hooks (M3)
  api/billing.ts            the 7 M4 hooks + M4 types, gated by the flag
  hooks/usePrefersReducedMotion.ts, useMonthParam.ts, useDebouncedValue.ts
  lib/money.ts, lib/dates.ts
  motion/useReveal.ts, useCountUp.ts, sealTimeline.ts
  components/               AppShell, AuthStudio, ThemeToggle, Button, Field, Stamp,
                            Sheet, KhataTable, Dialog, MonthPicker, EmptyState, Toast host
  pages/                    auth/ hub/ invite/ meals/ ledger/ billing/ NotFound
  index.css                 tokens, @theme inline, base, reduced-motion rules
public/favicon.svg
M4_HOOKUP_GUIDE.md
docs/M4_RESUME_PROMPT.md
```

- Do not create M4 backend files: no `UtilityBillController`, `StatementController`, `BillingService`, `BillingRepository`, no migration changes, anywhere.
- No new npm dependencies (§8). No CSS-in-JS library; Tailwind v4 utilities + the token variables + a few small component classes where utilities repeat.
- `index.html` edits allowed: inline theme boot script, `<meta name="color-scheme" content="light dark">`, favicon link, title. Keep `<html lang="en">`.

---

## 12. M4 pause contract (frontend side)

- **`src/config/features.ts`:** `export const ENABLE_M4_BILLING_API = false;` — a plain typed boolean, the only switch. Flipping it requires the M4 backend to be merged and reconciled (§12, docs bullet).
- **`src/api/billing.ts`:** typed hooks for the 7 documented M4 routes (overview lines 193–199). The routes are **not** in `openapi.local.json` today, so `schema.d.ts` has no M4 types; define them locally from the documented model fields (overview lines 154–155) with a comment that they are assumed until M4 merges.

| # | Hook | Method & path | Role | Notes |
| --- | --- | --- | --- | --- |
| 1 | `useCreateUtilityBill()` | `POST /api/utilitybills` | Manager | body `{ month: "YYYY-MM", category: "Rent"\|"Gas"\|"Electricity"\|"Maid"\|"Wifi"\|"Other", amount, note? }` (assumed) |
| 2 | `useUtilityBills(month)` | `GET /api/utilitybills?month=YYYY-MM` | Member | list of bills for the month |
| 3 | `useUpdateUtilityBill()` | `PUT /api/utilitybills/{id}` | Manager | body `{ category, amount, note? }` (assumed) |
| 4 | `useDeleteUtilityBill()` | `DELETE /api/utilitybills/{id}` | Manager | — |
| 5 | `useGenerateStatement()` | `POST /api/statements/generate?month=YYYY-MM` | Manager | generates all members' statements |
| 6 | `useStatements(month)` | `GET /api/statements?month=YYYY-MM` | Member | all members' statements for the month |
| 7 | `useMyStatement(month)` | `GET /api/statements/my?month=YYYY-MM` | Member | the logged-in member's statement |

  Shared type (assumed, from overview lines 154–155): `MonthlyStatementDto { id, messId, userId, month, totalMeals, mealRate, mealCost, utilityShare, totalDeposit, finalBalance, generatedAt }`. Every query hook passes `enabled: ENABLE_M4_BILLING_API`; every mutation function throws `new Error("M4 billing API is disabled")` **before** calling axios when the flag is false, so even an accidental call cannot hit the network. Keep `queryKey` values as in §4 and invalidations: create/update/delete bill → `["utilitybills", month]`; generate → `["statements", month]` and `["statements","my", month]`.
- **Flag off behavior (binding):** `/bills` and `/statement` branch at the component level (`if (!ENABLE_M4_BILLING_API) return <BillsPreview />`) so no billing hook is mounted. Result: polished layout per §6.7–6.8, honest banner, labelled sample data, **zero network requests** to `/api/utilitybills*` or `/api/statements*`, zero console errors/crashes offline. M1 calls that already work (auth, `GET /api/mess/my`) remain allowed on other pages; the preview pages need none. Shared shell chrome (month picker, tabs, theme) works normally.
- **Docs to ship with these pages:**
  - `M4_HOOKUP_GUIDE.md` (frontend repo root): where the flag lives; the table above; the assumed type shapes and which file/line they came from; what to check when Member 4's controllers/OpenAPI merge (`npm run api:types` after saving the new `openapi.local.json`, compare real routes/DTOs/envelopes with the assumed shapes, replace local types with generated ones, adjust `billing.ts`); the exact states to verify after flipping (loading, empty, error, manager vs member controls, generate → statements appear, bills CRUD); the statement formulas to sanity-check against real output; reminder that no backend code lives in this repo.
  - `docs/M4_RESUME_PROMPT.md` (frontend repo `docs/`): a paste-ready prompt for the future wave that resumes M4 once the backend merges — read `M4_HOOKUP_GUIDE.md`, pull the new OpenAPI snapshot, reconcile `src/api/billing.ts`, flip `ENABLE_M4_BILLING_API` to `true`, remove sample captions, run the §13 gates plus M4 flows, update `README.md` status.
- The preview pages are not "fake data": every sample number is labelled "Sample data", the arithmetic is real and consistent (§6.8), and no button pretends to save.

---

## 13. Passes — the finish-gate checklist

A screen is **accepted** only when every pass below and every cross-cutting gate passes with evidence. Otherwise it is **rejected** with the pass number, `file:line`, and the fix. The protocol order is fixed: Spacing → Color → Icons → Copy → Type → Layout → Details → Visuals → Motion.

### Pass 1 — Spacing
- [ ] Every margin, padding, gap and height is on the 4px scale (2px only inside small controls for optical centering); no arbitrary one-offs.
- [ ] Equal things equal: list rows share one height (36 desktop / 44 touch) and one gap; sibling cards share one padding; section gap (32–40) > group gap (12–24) > row gap (4–8).
- [ ] Sidebar: rows 36 tall, 2px gap, 18px icon box, 8px icon gap, group label 24 above / 8 below. Page padding 16/24/32; card padding 20–24; content capped at 1440.
- [ ] Icons, labels and numbers sit in aligned columns; money is right-aligned; icon boxes equal width; nothing nudged by stray margins/translates.

### Pass 2 — Color
- [ ] Only the §3.1 tokens; one neutral ramp per theme; three text roles (`--ink`, `--ink-2`, `--ink-muted`); one accent; no hex outside the token block.
- [ ] Zero hue gradients, gradient text, glows, colored shadows, `backdrop-filter`/glass, colored blobs behind content, neon borders.
- [ ] Accent only on allowed elements; primary button follows the theme rule; semantic colors only on status/sign; every status shows a text label.
- [ ] Light and dark screenshots reviewed; measured contrast holds (`--ink-muted` ≥ 4.5:1 on its surface); Light/Dark/System toggle persists the preference and the page does not flash the wrong theme on reload.

### Pass 3 — Icons
- [ ] Zero emoji in `src/`, `index.html`, UI strings, toasts, empty states, favicon (grep verified).
- [ ] `lucide-react` only; 16px (18px nav), `strokeWidth={1.5}`, text-role color, 16px fixed box, 8–10px gap; no icon on every heading; icon-only buttons have `aria-label`.
- [ ] Logo = flat `৳` glyph in a hairline square + "MessMate BD" wordmark in Fraunces 500; favicon replaced; no gradient tile or sparkle.

### Pass 4 — Copy
- [ ] No exclamation marks, greeting headlines, hype words, trailing periods on short strings, or `!!`.
- [ ] Page titles name the context or period ("Log in", "Bazar", "December 2026"); placeholders are short; changes state their comparison; errors are plain, actionable, and show the server `message` verbatim.
- [ ] No invented claims/stats/testimonials; M4 sample data labelled "Sample data"; product nouns (khata, bazar, mess, meal rate, ৳) present; template test fails (the copy would not fit another product).

### Pass 5 — Type
- [ ] Families exactly Fraunces (display only) / Public Sans (UI, body) / JetBrains Mono (money, figures, dates, meta); no serif on labels/buttons/tables.
- [ ] Sizes from the §3.2 scale; weights 400/500 only; sentence case; no uppercase tracked labels; no italics; no negative tracking under 40px; no gradient text.
- [ ] All money — table cells, summary figures, statement balances, chart axis money ticks and tooltips — is in JetBrains Mono `tabular-nums` via `formatTaka` as `৳1,200.00`; one format per screen, no compact `৳2k`/`৳2,000` axis exception; signed balances pair sign + word; dates in `12 Dec 2026` format.
- [ ] Only Latin Fontsource `index.css` imports (no italics files), payload ≈ 104 KB woff2.

### Pass 6 — Layout
- [ ] Authed pages use the full shell (sidebar 256 desktop, top bar 56 + drawer below 1024), content max 1440, page as long as content — never a narrow centered column.
- [ ] Auth page is an asymmetric split (stage + card) on desktop; mobile stacks in reading order; no dead empty band on first screen; invite slip and cards keep real proportions.
- [ ] 5–7 primary nav items max; nav quiet; theme toggle reachable on every screen including auth and invite; one primary (+ at most one secondary) action per view.
- [ ] Mobile < 640: tables become stacked labelled rows, no horizontal scroll at 320px, no text below 11px; every data view has designed loading, empty and error states.

### Pass 7 — Details
- [ ] Radii: 6 stamps/tags, 10 controls/rows, 14 cards, 20 panels/sheets/dialogs; nested radius = outer − padding; buttons share radius; not everything a pill.
- [ ] Table header, hover, selected and focus states are each distinct; counts and meta are quiet mono text/keycaps, not glowing pills; focus-visible ring present on every interactive element.
- [ ] The khata rule is drawn only by the shared `<KhataRule />` with the §5 recipe: single = 1px `--accent` at 100% opacity under page titles and as the `<thead>` bottom border; double = 4px box with 1px `--accent` top border / 2px gap / 1px `--accent` bottom border under total rows; no `box-shadow`, gradient, 60% opacity or `--line-strong` variant; it appears nowhere else; the statement proof line reads "Balances add up to ৳0.00".
- [ ] Dialogs/drawers trap focus, close on Esc, restore focus; destructive and money-affecting actions confirm; 401 flow and session-expiry notice work; validation errors are tied to their fields.

### Pass 8 — Visuals
- [ ] No decorative filler, stock or generated images, blobs, orbs; each screen has at most one rich moment from the product itself.
- [ ] Charts: real data only; one series with one accent highlight; muted grid and mono labels; no rainbow/glow/pill bars; neutral tooltip; empty month shows an honest empty state; accessible `role="img"` label plus table alternative.
- [ ] Liquid Login seal: SVG goo filter, ≥ 2 flat single-color blobs, five stage poses, driven by `createTimeline` + `stagger`, decorative (`aria-hidden`), instant static pose under reduced motion.
- [ ] Three.js backdrop: auth routes only; lazy dynamic import after the form is interactive; DPR ≤ 1.5; pauses on hidden and offscreen; disposes on unmount; static poster when reduced motion, low-end, Save-Data, or WebGL fails; warm palette only; no pointer/scroll reaction; form and LCP never wait for it.

### Pass 9 — Motion
- [ ] UI motion 120–200 ms on the single ease-out curve; only transform/opacity animate (color/bg/border-color transitions allowed for state feedback); no `transition-all`; no animated layout properties.
- [ ] No loops, pulses, shimmer, parallax, `hover:scale`, bounce/elastic, or spinner icons; the auth shader is the only ambient motion.
- [ ] All required signatures work: staggered ledger reveal (≤ 6 rows, 45 ms, 180 ms), Pending → Approved stamp (plus "Auto-credited" tag for `PersonalPocket`), counter tween on money figures, invite-copy feedback ("Copied" 1.6 s + live region), auth stage swap.
- [ ] anime.js imports are named exports from `"animejs"` only (`animate`, `stagger`, `createTimeline`); no default `anime()` / `timeline()`; instances cleaned up on unmount (StrictMode safe).
- [ ] Reduced motion: all tweens skipped, poster only, counters and stamps instant, live regions still announce.

### Cross-cutting gates

- **Build and types:** `npm run build` (which runs `tsc --noEmit` and `vite build`) passes with zero errors. Gate reviewers run it, not just read the log.
- **Performance:** initial JS ≤ ~300 KB gzip (lazy three excluded) measured from `dist/assets`; Lighthouse mobile LCP < 2.5 s on `/login` and `/hub`; three and recharts are not in the initial load graph; CLS < 0.05.
- **Accessibility:** keyboard-only walkthrough of the screen's main flow passes; focus visible at every step; axe/Lighthouse accessibility audit on the built route has zero violations in the touched flow; contrast matches §3.1; reduced-motion run passes.
- **M4 pause:** `/bills` and `/statement` with the flag off render the banner + polished layout, make zero requests to `/api/utilitybills*` and `/api/statements*` (network log evidence), throw no console errors, and crash neither offline nor with an empty query cache. `M4_HOOKUP_GUIDE.md` and `docs/M4_RESUME_PROMPT.md` exist and match §12. No backend M4 file or migration exists in this repo.
- **Scope and secrets:** only files inside the frontend repo (and allowed artifacts) changed; no new npm dependencies; no `.env*`, tokens, or connection strings committed; `git status` checked before commit; commit messages plain English.
- **Required evidence, short:** build output with JS sizes; route screenshots in light and dark at 390px and 1440px; network log excerpt; the pass-by-pass review notes.

**Verdict rule:** ACCEPT only when every checkbox above is checked with evidence. Otherwise REJECT: list pass number, `file:line`, the failed checkbox, and the exact change expected; re-review after the fix.

---

## Appendix A — API map used by the screens

Bodies typed from `src/api/schema.d.ts` (`components["schemas"]`). Responses hand-typed in `src/api/types.ts` from the backend sources named below (relative to the backend repo root `MessMate/`).

| Method & path | Role | Request | Response (source) |
| --- | --- | --- | --- |
| `POST /api/auth/register` | public | `RegisterDto` | `{ message }` (`AuthController.cs:25`) |
| `POST /api/auth/verify-otp` | public | `VerifyOtpDto` | `{ message }` |
| `POST /api/auth/resend-otp` | public | `ResendOtpDto` | `{ message }` |
| `POST /api/auth/login` | public | `LoginDto` | `AuthResponseDto` (`AuthResponseDto.cs:3-25`) |
| `POST /api/auth/forgot-password` | public | `ForgotPasswordDto` | `{ message }`; 404 unknown email |
| `POST /api/auth/reset-password` | public | `ResetPasswordDto` | `{ message }` |
| `POST /api/mess` | Manager | `CreateMessDto` | `MessResult { success, message, mess, token, expiresAt }` (`MessResult.cs:7-24`) |
| `GET /api/mess/my` | Member | — | `MessDto` (`MessDto.cs:3-24`, with `members: MessMemberDto[]`) |
| `PUT /api/mess/{id}` | Manager | `UpdateMessDto` | `MessDto` |
| `DELETE /api/mess/{id}/members/{userId}` | Manager | — | `{ message }` |
| `GET /api/invitations/search-user?username=` | Manager | — | `UserSearchDto[] { userId, username, fullName }` |
| `POST /api/invitations/by-username` | Manager | `InviteByUsernameDto` | `{ message, invitation }` (`InvitationController.cs:56`) |
| `POST /api/invitations/link` | Manager | — | `InviteLinkResponseDto { inviteToken, inviteLink, expiresAt }` |
| `GET /api/invitations/my-notifications` | authed | — | `InvitationDto[] { id, messId, messName, invitedByUsername, inviteType, status, expiresAt, createdAt }` |
| `GET /api/invitations/preview/{token}` | public | — | `InvitePreviewDto { messName, messAddress, managerName, isValid, message }` |
| `POST /api/invitations/{id}/accept` | authed | — | `{ message, invitation, token, expiresAt }` |
| `POST /api/invitations/{id}/reject` | authed | — | `{ message }` |
| `POST /api/invitations/accept-by-token/{token}` | authed | — | `{ message, invitation, token, expiresAt }` |
| `POST /api/meals` | Member | `CreateMealDto` | 201 `MealDto` |
| `GET /api/meals?month=` | Member | — | `MealDto[]` |
| `PUT /api/meals/{id}` | owner or Manager | `UpdateMealDto` | `MealDto` |
| `DELETE /api/meals/{id}` | Manager | — | `{ message }` |
| `POST /api/mealoff` | Member | `CreateMealOffDto` | 201 `MealOffDto` |
| `GET /api/mealoff` | Member | — | `MealOffDto[]` |
| `PUT /api/mealoff/{id}/review` | Manager | `{ status: "Approved" \| "Rejected" }` | `MealOffDto` |
| `POST /api/bazar` | Member | `CreateBazarDto` | 201 `BazarDto` (status `Pending`) |
| `GET /api/bazar?month=` | Member | — | `BazarDto[]` (`BazarController.cs:34-55`) |
| `PUT /api/bazar/{id}/approve` | Manager | — | `BazarDto`; `PersonalPocket` inserts an Approved deposit (`BazarService.cs:77-98`) |
| `PUT /api/bazar/{id}/reject` | Manager | — | `BazarDto` |
| `POST /api/deposits` | Member | `CreateDepositDto` | 201 `DepositDto` (status `Pending`) |
| `GET /api/deposits?month=` | Member | — | `DepositDto[]` (`DepositController.cs:34-55`) |
| `PUT /api/deposits/{id}/approve` | Manager | — | `DepositDto` |
| `POST /api/utilitybills` · `GET` · `PUT /{id}` · `DELETE /{id}` · `POST /api/statements/generate` · `GET /api/statements` · `GET /api/statements/my` | Manager / Member | assumed (§12) | **not built yet — M4 paused; not in `openapi.local.json`** |

Error shape from every controller: `{ "message": "..." }` with 400 / 401 / 403 / 404.

---

## Appendix B — Provenance of this contract

- unslop protocol and all pass definitions: `_reference/unslop/skills/unslop/SKILL.md`, `references/signs.md`, `references/tokens.md`, `references/visuals.md`, `references/effects.md`, `references/refs.md`. Credit and license: `_reference/unslop/CITATION.cff` (Damir Sokolovsky, `heydamir`, `https://github.com/heydamir/unslop`, CC-BY-4.0).
- Palette numbers: measured with the Node WCAG script described in §0.2; font names and sizes read from `node_modules/@fontsource-variable/*`.
- anime.js facts: context7 `/websites/animejs` plus Node runtime checks on installed `animejs 5.1.0` (§0.2).
- Product flows, formulas, route list and M4 route table: `docs/full project overview for (ai agents).md` lines 31–114 and 149–199.
- Backend shapes: DTOs and controllers under `MessMate/MessMate/` and `MessMate/MessMate.BLL/` as cited in Appendix A.
