// Runnable check for the ledger arithmetic (bazar summary, daily chart buckets, peak day,
// deposit summary, member-wise deposit totals, auto-credit rule).
// Run with: node src/pages/bazar/ledgerMath.check.mjs  (Node 24+ strips TypeScript types natively)
import assert from "node:assert/strict";
import {
  dailyApproved,
  isAutoCredited,
  memberDepositTotals,
  peakDay,
  roundTaka,
  summarizeBazar,
  summarizeDeposits,
} from "./ledgerMath.ts";

const bazar = (id, day, amount, paidFrom, status) => ({
  id,
  buyerUserId: 1,
  buyerName: "Rahim",
  expenseDate: `2026-12-${String(day).padStart(2, "0")}`,
  itemsDescription: `item ${id}`,
  amount,
  paidFrom,
  status,
  approvedByUserId: status === "Pending" ? null : 9,
  createdAt: "2026-12-01T10:00:00Z",
});

const deposit = (id, userId, day, amount, sourceType, status) => ({
  id,
  userId,
  userName: userId === 1 ? "Morshed" : "Rahim",
  amount,
  depositDate: `2026-12-${String(day).padStart(2, "0")}`,
  note: "",
  sourceType,
  relatedBazarExpenseId: sourceType === "AutoFromPersonalBazar" ? 4 : null,
  status,
  approvedByUserId: status === "Pending" ? null : 9,
  createdAt: "2026-12-01T10:00:00Z",
});

// --- rounding ---
assert.equal(roundTaka(0.1 + 0.2), 0.3);
assert.equal(roundTaka(1200.505), 1200.51);

// --- auto-credit badge rule: Approved + PersonalPocket only ---
assert.equal(isAutoCredited(bazar(1, 2, 1200, "PersonalPocket", "Approved")), true);
assert.equal(isAutoCredited(bazar(2, 2, 1200, "PersonalPocket", "Pending")), false);
assert.equal(isAutoCredited(bazar(3, 2, 1200, "PersonalPocket", "Rejected")), false);
assert.equal(isAutoCredited(bazar(4, 2, 1200, "MessFund", "Approved")), false);

// --- bazar summary: only Approved counts toward the totals; Rejected counts nowhere ---
const rows = [
  bazar(1, 2, 1000, "MessFund", "Approved"),
  bazar(2, 14, 2450.5, "MessFund", "Approved"),
  bazar(3, 14, 1200, "PersonalPocket", "Approved"),
  bazar(4, 14, 300, "PersonalPocket", "Approved"),
  bazar(5, 20, 800, "PersonalPocket", "Pending"),
  bazar(6, 21, 9999, "MessFund", "Rejected"),
  bazar(7, 1, 500, "MessFund", "Pending"),
];
assert.deepEqual(summarizeBazar(rows), {
  approvedTotal: 4950.5,
  pendingCount: 2,
  personalApprovedTotal: 1500,
});
assert.deepEqual(summarizeBazar([]), { approvedTotal: 0, pendingCount: 0, personalApprovedTotal: 0 });

// --- daily chart buckets: one per day of the month, Approved only, grouped by expenseDate ---
const buckets = dailyApproved(rows, "2026-12");
assert.equal(buckets.length, 31);
assert.deepEqual(buckets[0], { day: 1, amount: 0, count: 0 }); // the Pending 500 on day 1 is excluded
assert.deepEqual(buckets[1], { day: 2, amount: 1000, count: 1 });
assert.deepEqual(buckets[13], { day: 14, amount: 3950.5, count: 3 }); // 2450.5 + 1200 + 300
assert.deepEqual(buckets[19], { day: 20, amount: 0, count: 0 }); // Pending 800 is excluded
assert.deepEqual(buckets[30], { day: 31, amount: 0, count: 0 });
assert.equal(dailyApproved(rows, "2026-02").length, 28);

// rows from another month are ignored even if the API sent them
const mixed = [bazar(8, 2, 500, "MessFund", "Approved")];
assert.equal(buckets[1].amount, 1000);
assert.equal(dailyApproved(mixed, "2026-11").every((bucket) => bucket.amount === 0), true);

// --- peak day: the single highest approved day; null when nothing is approved ---
assert.deepEqual(peakDay(buckets), { day: 14, amount: 3950.5, count: 3 });
assert.equal(peakDay(dailyApproved([bazar(9, 3, 100, "MessFund", "Pending")], "2026-12")), null);

// --- deposits summary: approved sum, pending count, your approved sum ---
const deposits = [
  deposit(1, 1, 1, 16000, "Manual", "Approved"),
  deposit(2, 2, 2, 6000, "Manual", "Approved"),
  deposit(3, 2, 14, 4500, "Manual", "Approved"),
  deposit(4, 2, 14, 1200, "AutoFromPersonalBazar", "Approved"),
  deposit(5, 3, 15, 2250, "Manual", "Pending"),
  deposit(6, 4, 16, 500, "Manual", "Rejected"),
];
assert.deepEqual(summarizeDeposits(deposits, 2), {
  approvedTotal: 27700,
  pendingCount: 1,
  yourApprovedTotal: 11700,
});
assert.deepEqual(summarizeDeposits(deposits, 99), { approvedTotal: 27700, pendingCount: 1, yourApprovedTotal: 0 });

// --- member-wise deposit totals: roster order, unequal amounts are fine, Pending/Rejected excluded ---
const members = [
  { userId: 1, fullName: "Morshed" },
  { userId: 2, fullName: "Rahim" },
  { userId: 3, fullName: "Karim" },
  { userId: 4, fullName: "Sakib" },
];
assert.deepEqual(memberDepositTotals(members, deposits), [
  { userId: 1, name: "Morshed", total: 16000 },
  { userId: 2, name: "Rahim", total: 11700 },
  { userId: 3, name: "Karim", total: 0 },
  { userId: 4, name: "Sakib", total: 0 },
]);

console.log("ledgerMath check ok");
