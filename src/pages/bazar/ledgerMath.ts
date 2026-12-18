import type { Bazar, Deposit } from "../../api/types";

// Pure ledger arithmetic for the Bazar and Deposits pages (contract §6.5, §6.6).
// No React and no bundler-only imports, so `node src/pages/bazar/ledgerMath.check.mjs` can run it directly.

export interface DayBucket {
  /** Day of the month, 1-based. */
  day: number;
  /** Sum of Approved bazar amounts on that day. */
  amount: number;
  /** Number of Approved entries on that day. */
  count: number;
}

export interface BazarSummary {
  approvedTotal: number;
  pendingCount: number;
  personalApprovedTotal: number;
}

export interface MemberDepositTotal {
  userId: number;
  name: string;
  total: number;
}

export interface DepositSummary {
  approvedTotal: number;
  pendingCount: number;
  yourApprovedTotal: number;
}

/** Round to paisa so decimal sums never end in 0.30000000000000004. */
export function roundTaka(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Auto-credit badge rule (contract §6.5): derived, never stored — Approved + paid from a personal pocket. */
export function isAutoCredited(bazar: Pick<Bazar, "status" | "paidFrom">): boolean {
  return bazar.status === "Approved" && bazar.paidFrom === "PersonalPocket";
}

export function summarizeBazar(rows: Bazar[]): BazarSummary {
  let approvedTotal = 0;
  let personalApprovedTotal = 0;
  let pendingCount = 0;
  for (const row of rows) {
    if (row.status === "Approved") {
      approvedTotal += row.amount;
      if (row.paidFrom === "PersonalPocket") personalApprovedTotal += row.amount;
    } else if (row.status === "Pending") {
      pendingCount += 1;
    }
  }
  return {
    approvedTotal: roundTaka(approvedTotal),
    pendingCount,
    personalApprovedTotal: roundTaka(personalApprovedTotal),
  };
}

function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber, 0).getDate();
}

/** One bucket per day of the month; only Approved rows of that month count (contract §6.5 chart). */
export function dailyApproved(rows: Bazar[], month: string): DayBucket[] {
  const buckets: DayBucket[] = Array.from({ length: daysInMonth(month) }, (_, index) => ({
    day: index + 1,
    amount: 0,
    count: 0,
  }));
  for (const row of rows) {
    if (row.status !== "Approved") continue;
    const date = row.expenseDate.slice(0, 10);
    if (date.slice(0, 7) !== month) continue;
    const bucket = buckets[Number(date.slice(8, 10)) - 1];
    if (!bucket) continue;
    bucket.amount = roundTaka(bucket.amount + row.amount);
    bucket.count += 1;
  }
  return buckets;
}

/** The single highest day with approved bazar (the one accent bar), or null when nothing is approved. */
export function peakDay(buckets: DayBucket[]): DayBucket | null {
  let peak: DayBucket | null = null;
  for (const bucket of buckets) {
    if (bucket.amount > 0 && (peak === null || bucket.amount > peak.amount)) peak = bucket;
  }
  return peak;
}

/** One row per mess member in roster order: that member's Approved deposits for the month (contract §6.6). */
export function memberDepositTotals(
  members: { userId: number; fullName: string }[],
  deposits: Deposit[],
): MemberDepositTotal[] {
  const totals = new Map<number, number>();
  for (const deposit of deposits) {
    if (deposit.status !== "Approved") continue;
    totals.set(deposit.userId, roundTaka((totals.get(deposit.userId) ?? 0) + deposit.amount));
  }
  return members.map((member) => ({
    userId: member.userId,
    name: member.fullName,
    total: totals.get(member.userId) ?? 0,
  }));
}

export function summarizeDeposits(rows: Deposit[], currentUserId: number): DepositSummary {
  let approvedTotal = 0;
  let yourApprovedTotal = 0;
  let pendingCount = 0;
  for (const row of rows) {
    if (row.status === "Approved") {
      approvedTotal += row.amount;
      if (row.userId === currentUserId) yourApprovedTotal += row.amount;
    } else if (row.status === "Pending") {
      pendingCount += 1;
    }
  }
  return {
    approvedTotal: roundTaka(approvedTotal),
    pendingCount,
    yourApprovedTotal: roundTaka(yourApprovedTotal),
  };
}
