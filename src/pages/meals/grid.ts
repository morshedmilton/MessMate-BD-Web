// Pure meal-sheet logic for /meals (M2). No React, no network, no imports: the runnable check
// lives beside it in grid.check.mjs (node src/pages/meals/grid.check.mjs).

export interface GridMeal {
  userId: number;
  userName: string;
  mealDate: string;
  breakfast: number;
  lunch: number;
  dinner: number;
  totalMeals: number;
}

export interface GridMealOff {
  userId: number;
  userName: string;
  fromDate: string;
  toDate: string;
  status: string;
}

export interface GridMember {
  userId: number;
  fullName: string;
  username: string;
}

export interface MealRow<T extends GridMeal = GridMeal> {
  /** "YYYY-MM-DD" */
  date: string;
  /** Meal entries on this date, keyed by userId. */
  meals: Map<number, T>;
  /** userIds with an Approved meal-off covering this date (never Pending or Rejected). */
  off: Set<number>;
  /** Sum of every meal entry on this date (the "All" column). */
  total: number;
}

export interface MonthSummary {
  totalMeals: number;
  membersEating: number;
  offDaysApproved: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Round to 2 decimals so 0.5 + 1 + 1 style sums never drift. */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Parse a date-only string as a local date (timezones never shift the day). */
export function parseISO(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** First and last "YYYY-MM-DD" of a "YYYY-MM" month. */
export function monthBounds(month: string): { start: string; end: string } {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(y, m, 0).getDate();
  return { start: `${month}-01`, end: `${month}-${pad2(last)}` };
}

/** Inclusive day count between two date-only strings; 0 when `to` is before `from`. */
export function daysBetweenInclusive(from: string, to: string): number {
  if (to < from) return 0;
  return Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86_400_000) + 1;
}

/**
 * Dates covered by Approved meal-off requests, clipped to the month: date -> userIds.
 * Only "Approved" counts — a Pending or Rejected request never marks the meal sheet.
 */
export function approvedOffDays(requests: GridMealOff[], month: string): Map<string, Set<number>> {
  const { start: monthStart, end: monthEnd } = monthBounds(month);
  const days = new Map<string, Set<number>>();
  for (const request of requests) {
    if (request.status !== "Approved") continue;
    const from = request.fromDate.slice(0, 10);
    const to = request.toDate.slice(0, 10);
    const start = from < monthStart ? monthStart : from;
    const end = to > monthEnd ? monthEnd : to;
    if (start > end) continue;
    const cursor = parseISO(start);
    const last = parseISO(end);
    while (cursor.getTime() <= last.getTime()) {
      const date = `${cursor.getFullYear()}-${pad2(cursor.getMonth() + 1)}-${pad2(cursor.getDate())}`;
      const set = days.get(date) ?? new Set<number>();
      set.add(request.userId);
      days.set(date, set);
      cursor.setDate(cursor.getDate() + 1);
    }
  }
  return days;
}

/** Sum of Approved meal-off days inside the month (each request clipped to the month). */
export function approvedDaysInMonth(requests: GridMealOff[], month: string): number {
  const { start: monthStart, end: monthEnd } = monthBounds(month);
  let days = 0;
  for (const request of requests) {
    if (request.status !== "Approved") continue;
    const from = request.fromDate.slice(0, 10);
    const to = request.toDate.slice(0, 10);
    const start = from < monthStart ? monthStart : from;
    const end = to > monthEnd ? monthEnd : to;
    if (start <= end) days += daysBetweenInclusive(start, end);
  }
  return days;
}

/**
 * Sheet columns: the mess roster in its own order first, then anyone who only appears in the
 * month's meal list (e.g. a member who left the mess but whose old meals still show).
 */
export function gridMembers(
  roster: { userId: number; fullName: string; username: string }[],
  meals: GridMeal[],
): GridMember[] {
  const seen = new Set<number>();
  const members: GridMember[] = [];
  for (const member of roster) {
    if (seen.has(member.userId)) continue;
    seen.add(member.userId);
    members.push({ userId: member.userId, fullName: member.fullName, username: member.username });
  }
  for (const meal of meals) {
    if (seen.has(meal.userId)) continue;
    seen.add(meal.userId);
    members.push({ userId: meal.userId, fullName: meal.userName, username: "" });
  }
  return members;
}

/**
 * Monthly grid rows, ascending by date: every date with a meal entry plus every date covered by
 * an Approved meal-off inside the month. Cell precedence: a recorded meal wins over meal-off.
 */
export function buildMealRows<T extends GridMeal>(
  meals: T[],
  requests: GridMealOff[],
  month: string,
  memberIds: number[],
): MealRow<T>[] {
  const off = approvedOffDays(requests, month);
  const prefix = `${month}-`;
  const dates = new Set<string>();
  const byDate = new Map<string, Map<number, T>>();
  for (const meal of meals) {
    const date = meal.mealDate.slice(0, 10);
    if (!date.startsWith(prefix)) continue;
    dates.add(date);
    const cells = byDate.get(date) ?? new Map<number, T>();
    cells.set(meal.userId, meal);
    byDate.set(date, cells);
  }
  for (const date of off.keys()) dates.add(date);

  return Array.from(dates)
    .sort()
    .map((date) => {
      const cells = byDate.get(date) ?? new Map<number, T>();
      const rowMeals = new Map<number, T>();
      for (const memberId of memberIds) {
        const meal = cells.get(memberId);
        if (meal) rowMeals.set(memberId, meal);
      }
      let total = 0;
      for (const meal of cells.values()) total += meal.totalMeals;
      return { date, meals: rowMeals, off: off.get(date) ?? new Set<number>(), total: round2(total) };
    });
}

export function summarizeMonth(
  meals: GridMeal[],
  requests: GridMealOff[],
  month: string,
): MonthSummary {
  const prefix = `${month}-`;
  let totalMeals = 0;
  const eaters = new Set<number>();
  for (const meal of meals) {
    if (!meal.mealDate.startsWith(prefix)) continue;
    totalMeals += meal.totalMeals;
    eaters.add(meal.userId);
  }
  return {
    totalMeals: round2(totalMeals),
    membersEating: eaters.size,
    offDaysApproved: approvedDaysInMonth(requests, month),
  };
}

/** Per-member month totals for the footer row, keyed by userId. */
export function memberMonthTotals(meals: GridMeal[], month: string): Map<number, number> {
  const prefix = `${month}-`;
  const totals = new Map<number, number>();
  for (const meal of meals) {
    if (!meal.mealDate.startsWith(prefix)) continue;
    totals.set(meal.userId, round2((totals.get(meal.userId) ?? 0) + meal.totalMeals));
  }
  return totals;
}

/** Meal units are shown as 0, ½ or 1 (half is the only fraction the picker offers). */
export function unitLabel(value: number): string {
  if (value === 0.5) return "½";
  return Number.isInteger(value) ? String(value) : String(round2(value));
}

/** Desktop cell breakdown: "½ · 1 · 1" */
export function breakdown(meal: { breakfast: number; lunch: number; dinner: number }): string {
  return `${unitLabel(meal.breakfast)} · ${unitLabel(meal.lunch)} · ${unitLabel(meal.dinner)}`;
}

/** Mobile row breakdown: "½, 1, 1" */
export function breakdownList(meal: { breakfast: number; lunch: number; dinner: number }): string {
  return `${unitLabel(meal.breakfast)}, ${unitLabel(meal.lunch)}, ${unitLabel(meal.dinner)}`;
}

const shortDateFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short" });
const fullDateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/** "12 Dec – 13 Dec 2026"; same day "12 Dec 2026"; across years "30 Dec 2025 – 02 Jan 2026". */
export function formatDateRange(from: string, to: string): string {
  const a = parseISO(from);
  const b = parseISO(to);
  if (from === to) return fullDateFmt.format(a);
  const left = a.getFullYear() === b.getFullYear() ? shortDateFmt.format(a) : fullDateFmt.format(a);
  return `${left} – ${fullDateFmt.format(b)}`;
}

/**
 * Reviewed meta line: "Reviewed by {name} · {reviewedAt}" when the reviewer id resolves to a
 * roster member, otherwise "Reviewed · {reviewedAt}". A raw id is never printed.
 */
export function reviewerText(
  reviewedByUserId: number | null,
  reviewedAt: string | null,
  roster: { userId: number; fullName: string }[],
  formatWhen: (value: string) => string,
): string | null {
  const name =
    reviewedByUserId != null
      ? roster.find((member) => member.userId === reviewedByUserId)?.fullName
      : undefined;
  if (name && reviewedAt) return `Reviewed by ${name} · ${formatWhen(reviewedAt)}`;
  if (name) return `Reviewed by ${name}`;
  if (reviewedAt) return `Reviewed · ${formatWhen(reviewedAt)}`;
  return null;
}
