// Runnable check for month-end greedy settlement plan & status labels.
// Run with: node src/pages/billing/settlement.check.mjs
import assert from "node:assert/strict";
import { balanceStatusKind, balanceStatusLabel, formatTaka } from "../../lib/money.ts";
import { computeSettlementPlan } from "./settlement.ts";

// 1. Status badges never contain '-৳... pays'
assert.equal(balanceStatusKind(-2000), "pays");
assert.equal(balanceStatusLabel(-2000), "Pays ৳2,000.00");
assert.equal(balanceStatusLabel(-2000).includes("-"), false);

assert.equal(balanceStatusKind(1800), "receives");
assert.equal(balanceStatusLabel(1800), "Receives ৳1,800.00");

assert.equal(balanceStatusKind(0), "settled");
assert.equal(balanceStatusLabel(0), "Settled");
assert.equal(balanceStatusKind(-0.004), "settled");

// 2. Balanced settlement with Mess Manager label
const balancedPlan = computeSettlementPlan(
  [
    { userId: 1, name: "Karim", finalBalance: 2500 },
    { userId: 2, name: "Rahim", finalBalance: -2000 },
    { userId: 3, name: "Nadia", finalBalance: -500 },
    { userId: 4, name: "Sadia", finalBalance: 0 },
  ],
  1,
);

assert.equal(balancedPlan.allSettled, false);
assert.equal(balancedPlan.messFundPayments.length, 0);
assert.equal(balancedPlan.messFundAdds, 0);
assert.deepEqual(balancedPlan.transfers, [
  {
    fromUserId: 2,
    fromName: "Rahim",
    fromDisplayName: "Rahim",
    toUserId: 1,
    toName: "Karim",
    toDisplayName: "Karim (Mess Manager)",
    amount: 2000,
  },
  {
    fromUserId: 3,
    fromName: "Nadia",
    fromDisplayName: "Nadia",
    toUserId: 1,
    toName: "Karim",
    toDisplayName: "Karim (Mess Manager)",
    amount: 500,
  },
]);

// 3. All settled state
const settledPlan = computeSettlementPlan(
  [
    { userId: 1, name: "Karim", finalBalance: 0 },
    { userId: 2, name: "Rahim", finalBalance: 0 },
  ],
  1,
);
assert.equal(settledPlan.allSettled, true);
assert.equal(settledPlan.transfers.length, 0);

// 4. Total payable > total receivable (remainder goes to Mess Fund)
const surplusPlan = computeSettlementPlan(
  [
    { userId: 1, name: "Karim", finalBalance: 1200 },
    { userId: 2, name: "Rahim", finalBalance: -2000 },
  ],
  1,
);
assert.equal(surplusPlan.transfers.length, 1);
assert.equal(surplusPlan.transfers[0].amount, 1200);
assert.equal(surplusPlan.messFundPayments.length, 1);
assert.equal(surplusPlan.messFundPayments[0].fromDisplayName, "Rahim");
assert.equal(formatTaka(surplusPlan.messFundPayments[0].amount), "৳800.00");
assert.equal(surplusPlan.messFundAdds, 0);

// 5. Total receivable > total payable (Mess Fund adds remainder)
const shortfallPlan = computeSettlementPlan(
  [
    { userId: 1, name: "Karim", finalBalance: 2500 },
    { userId: 2, name: "Rahim", finalBalance: -1500 },
  ],
  1,
);
assert.equal(shortfallPlan.transfers.length, 1);
assert.equal(shortfallPlan.transfers[0].amount, 1500);
assert.equal(shortfallPlan.messFundPayments.length, 0);
assert.equal(shortfallPlan.messFundAdds, 1000);
assert.equal(shortfallPlan.messFundPayouts.length, 1);
assert.equal(shortfallPlan.messFundPayouts[0].toDisplayName, "Karim (Mess Manager)");
assert.equal(shortfallPlan.messFundPayouts[0].amount, 1000);

console.log("settlement check ok");
