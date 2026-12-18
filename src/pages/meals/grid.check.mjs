// Runnable check for the pure meal-sheet logic in grid.ts.
// Run with: node src/pages/meals/grid.check.mjs   (Node 24+ strips TypeScript types natively)
import assert from "node:assert/strict";
import {
  approvedDaysInMonth,
  approvedOffDays,
  breakdown,
  breakdownList,
  buildMealRows,
  daysBetweenInclusive,
  formatDateRange,
  gridMembers,
  memberMonthTotals,
  monthBounds,
  reviewerText,
  summarizeMonth,
  unitLabel,
} from "./grid.ts";

const meal = (userId, userName, mealDate, breakfast, lunch, dinner) => ({
  id: userId * 100 + Number(mealDate.slice(-2)),
  userId,
  userName,
  mealDate,
  breakfast,
  lunch,
  dinner,
  totalMeals: breakfast + lunch + dinner,
  createdAt: `${mealDate}T06:00:00Z`,
});

const off = (userId, userName, fromDate, toDate, status) => ({
  id: userId * 10,
  userId,
  userName,
  fromDate,
  toDate,
  reason: "Home",
  status,
  reviewedByUserId: null,
  reviewedAt: null,
});

// --- month bounds ---
assert.deepEqual(monthBounds("2026-12"), { start: "2026-12-01", end: "2026-12-31" });
assert.deepEqual(monthBounds("2026-02"), { start: "2026-02-01", end: "2026-02-28" });
assert.equal(daysBetweenInclusive("2026-12-12", "2026-12-13"), 2);
assert.equal(daysBetweenInclusive("2026-12-13", "2026-12-12"), 0);

// --- approved meal-off coverage ---
const requests = [
  off(2, "Rahim", "2026-11-29", "2026-12-02", "Approved"), // clipped: only 01–02 Dec
  off(3, "Karim", "2026-12-05", "2026-12-05", "Approved"),
  off(4, "Sakib", "2026-12-08", "2026-12-09", "Pending"), // never marks the sheet
  off(5, "Nabil", "2026-12-10", "2026-12-10", "Rejected"),
  off(2, "Rahim", "2026-12-31", "2027-01-02", "Approved"), // clipped: only 31 Dec
];
const days = approvedOffDays(requests, "2026-12");
assert.deepEqual([...days.keys()].sort(), ["2026-12-01", "2026-12-02", "2026-12-05", "2026-12-31"]);
assert.deepEqual([...days.get("2026-12-01")], [2]);
assert.equal(days.has("2026-12-08"), false);
assert.equal(days.has("2026-12-10"), false);
assert.equal(approvedDaysInMonth(requests, "2026-12"), 4); // 2 + 1 + 0 + 0 + 1
assert.equal(approvedDaysInMonth(requests, "2026-11"), 2); // 29–30 Nov

// --- grid rows ---
const meals = [
  meal(2, "Rahim", "2026-12-02", 0.5, 1, 1), // 2.5, same day as an approved off -> meal wins
  meal(1, "Morshed", "2026-12-01", 0.5, 1, 1), // 2.5
  meal(1, "Morshed", "2026-12-02", 1, 1, 1), // 3
  meal(9, "Former", "2026-12-02", 1, 0, 1), // 2 — no longer on the roster
  meal(1, "Morshed", "2026-11-30", 1, 1, 1), // other month: ignored
];
const roster = [
  { userId: 1, fullName: "Morshed", username: "morshed" },
  { userId: 2, fullName: "Rahim", username: "rahim" },
  { userId: 3, fullName: "Karim", username: "karim" },
];
const members = gridMembers(roster, meals);
assert.deepEqual(
  members.map((m) => m.userId),
  [1, 2, 3, 9],
);
assert.equal(members[3].username, "");
assert.equal(members[3].fullName, "Former");
assert.equal(gridMembers(roster, []).length, 3);

const rows = buildMealRows(meals, requests, "2026-12", members.map((m) => m.userId));
assert.deepEqual(
  rows.map((r) => r.date),
  ["2026-12-01", "2026-12-02", "2026-12-05", "2026-12-31"],
);
const [dec1, dec2, dec5, dec31] = rows;
assert.equal(dec1.total, 2.5);
assert.equal(dec1.meals.get(1).totalMeals, 2.5);
assert.deepEqual([...dec1.off], [2]); // Rahim is off on 01 Dec, no meal
assert.equal(dec1.meals.has(2), false);
// 02 Dec: Rahim has a meal (2.5) and an approved off; meal wins, "All" adds the former member too.
assert.equal(dec2.meals.get(2).totalMeals, 2.5);
assert.equal(dec2.total, 7.5); // 3 + 2.5 + 2
assert.deepEqual([...dec2.off], [2]);
assert.equal(dec5.total, 0);
assert.deepEqual([...dec5.off], [3]);
assert.equal(dec31.total, 0);
assert.deepEqual([...dec31.off], [2]);

// --- summary + footer totals ---
const summary = summarizeMonth(meals, requests, "2026-12");
assert.deepEqual(summary, { totalMeals: 10, membersEating: 3, offDaysApproved: 4 });
const totals = memberMonthTotals(meals, "2026-12");
assert.equal(totals.get(1), 5.5);
assert.equal(totals.get(2), 2.5);
assert.equal(totals.get(9), 2);
assert.equal(totals.get(3), undefined);

// --- display helpers ---
assert.equal(unitLabel(0), "0");
assert.equal(unitLabel(0.5), "½");
assert.equal(unitLabel(1), "1");
assert.equal(breakdown({ breakfast: 0.5, lunch: 1, dinner: 1 }), "½ · 1 · 1");
assert.equal(breakdownList({ breakfast: 0.5, lunch: 1, dinner: 1 }), "½, 1, 1");
assert.equal(formatDateRange("2026-12-12", "2026-12-13"), "12 Dec – 13 Dec 2026");
assert.equal(formatDateRange("2026-12-12", "2026-12-12"), "12 Dec 2026");
assert.equal(formatDateRange("2025-12-30", "2026-01-02"), "30 Dec 2025 – 02 Jan 2026");

const when = () => "19 Dec 2026, 18:40";
assert.equal(
  reviewerText(1, "2026-12-19T18:40:00Z", roster, when),
  "Reviewed by Morshed · 19 Dec 2026, 18:40",
);
assert.equal(reviewerText(7, "2026-12-19T18:40:00Z", roster, when), "Reviewed · 19 Dec 2026, 18:40");
assert.equal(reviewerText(null, null, roster, when), null);
for (const text of [reviewerText(7, "2026-12-19T18:40:00Z", roster, when)]) {
  assert.equal(text.includes("7"), false, "raw reviewer id must never be printed");
}

console.log("meals grid check ok");
