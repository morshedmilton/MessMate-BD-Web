// One runnable check for the shell's pure logic:
// money formatting/parsing, date helpers, the ?next= guard, the M4 flag and the sample arithmetic.
// Run with: node scripts/selfcheck.mjs  (Node 24+ strips TypeScript types natively)
import assert from "node:assert/strict";
import {
  balanceWord,
  formatMeals,
  formatSignedTaka,
  formatTaka,
  parseTaka,
} from "../src/lib/money.ts";
import {
  addMonths,
  currentMonth,
  daysInMonth,
  formatDate,
  formatDayRow,
  formatMonthLabel,
  inclusiveDays,
  isValidMonth,
} from "../src/lib/dates.ts";
import { safeNextPath } from "../src/auth/next.ts";
import { ENABLE_M4_BILLING_API } from "../src/config/features.ts";
import {
  SAMPLE_BILLS,
  SAMPLE_BILL_TOTAL,
  SAMPLE_BALANCE_SUM,
  SAMPLE_STATEMENT,
  SAMPLE_UTILITY_SHARE,
} from "../src/pages/billing/sample.ts";

// --- money (contract §3.2) ---
assert.equal(formatTaka(1200), "৳1,200.00");
assert.equal(formatTaka(-1000), "-৳1,000.00");
assert.equal(formatSignedTaka(7837.5), "+৳7,837.50");
assert.equal(formatSignedTaka(-1562.5), "-৳1,562.50");
assert.equal(balanceWord(7837.5), "gets back");
assert.equal(balanceWord(-1562.5), "pays");
assert.equal(balanceWord(0), "settled");
assert.equal(parseTaka("1200"), 1200);
assert.equal(parseTaka("1,200"), 1200);
assert.equal(parseTaka("1200.505"), 1200.51);
assert.equal(parseTaka("0"), null);
assert.equal(parseTaka("-5"), null);
assert.equal(parseTaka("10000000.01"), null);
assert.equal(parseTaka("abc"), null);
assert.equal(formatMeals(12), "12");
assert.equal(formatMeals(12.5), "12.5");

// --- dates ---
assert.equal(isValidMonth("2026-12"), true);
assert.equal(isValidMonth("2026-13"), false);
assert.equal(isValidMonth("2026-1"), false);
assert.equal(isValidMonth(null), false);
assert.equal(addMonths("2026-12", 1), "2027-01");
assert.equal(addMonths("2026-01", -1), "2025-12");
assert.equal(formatMonthLabel("2026-12"), "December 2026");
assert.equal(formatDate("2026-12-12"), "12 Dec 2026");
assert.equal(formatDayRow("2026-12-01"), "01 Dec, Tue");
assert.equal(inclusiveDays("2026-12-12", "2026-12-13"), 2);
assert.equal(daysInMonth("2026-02"), 28);
assert.equal(daysInMonth("2024-02"), 29);
assert.equal(currentMonth(new Date(2026, 11, 19)), "2026-12");

// --- ?next= guard ---
assert.equal(safeNextPath("/invite/abc"), "/invite/abc");
assert.equal(safeNextPath("/bills?month=2026-11"), "/bills?month=2026-11");
assert.equal(safeNextPath("//evil.example"), null);
assert.equal(safeNextPath("https://evil.example"), null);
assert.equal(safeNextPath("/\\evil.example"), null);
assert.equal(safeNextPath("/login"), null);
assert.equal(safeNextPath("/register?next=/x"), null);
assert.equal(safeNextPath(null), null);

// --- M4 pause: flag off, sample arithmetic is real (contract §6.7-6.8) ---
assert.equal(ENABLE_M4_BILLING_API, false);
assert.equal(SAMPLE_BILLS.length, 5);
assert.equal(SAMPLE_BILL_TOTAL, 18250);
assert.equal(SAMPLE_UTILITY_SHARE, 4562.5);
assert.equal(SAMPLE_STATEMENT.totalMeals, 200);
assert.equal(SAMPLE_STATEMENT.mealRate, SAMPLE_STATEMENT.approvedBazar / SAMPLE_STATEMENT.totalMeals);
assert.equal(
  SAMPLE_STATEMENT.members.reduce((sum, member) => sum + member.meals, 0),
  SAMPLE_STATEMENT.totalMeals,
);
assert.equal(
  SAMPLE_STATEMENT.members.reduce((sum, member) => sum + member.mealCost, 0),
  SAMPLE_STATEMENT.approvedBazar,
);
assert.equal(
  SAMPLE_STATEMENT.members.reduce((sum, member) => sum + member.utilityShare, 0),
  SAMPLE_BILL_TOTAL,
);
assert.equal(Math.round(SAMPLE_BALANCE_SUM * 100), 0);
for (const member of SAMPLE_STATEMENT.members) {
  assert.equal(member.mealCost, member.meals * SAMPLE_STATEMENT.mealRate, member.name);
  assert.equal(member.utilityShare, SAMPLE_UTILITY_SHARE, member.name);
  assert.equal(
    member.balance,
    Math.round((member.deposit - (member.mealCost + member.utilityShare)) * 100) / 100,
    member.name,
  );
}

console.log("selfcheck ok");
