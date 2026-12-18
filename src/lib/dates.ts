// Date helpers built on Intl + native Date only (no date library, contract §8).
// Every date-only string ("YYYY-MM-DD") is parsed as a local date so timezones never shift the day.

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

const monthLabelFmt = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" });
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" });
const weekdayFmt = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Parse "YYYY-MM-DD" (or an ISO timestamp's date part) into a local Date. */
export function parseDateOnly(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** "YYYY-MM" for the local current month. */
export function currentMonth(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
}

/** Local today as "YYYY-MM-DD" (for native date inputs). */
export function todayISO(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function isValidMonth(value: string | null | undefined): value is string {
  return !!value && MONTH_RE.test(value);
}

export function addMonths(month: string, delta: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}

/** "December 2026" */
export function formatMonthLabel(month: string): string {
  return monthLabelFmt.format(parseDateOnly(`${month}-01`));
}

/** "12 Dec 2026" — table dates. */
export function formatDate(value: string | Date): string {
  const d = typeof value === "string" ? parseDateOnly(value) : value;
  return dateFmt.format(d);
}

/** "01 Dec, Tue" — meal sheet day rows. */
export function formatDayRow(value: string): string {
  const d = parseDateOnly(value);
  return `${pad2(d.getDate())} ${dateFmt.formatToParts(d).find((p) => p.type === "month")?.value ?? ""}, ${weekdayFmt.format(d)}`;
}

/** "19 Dec 2026, 18:40" — invite expiry and reviewed meta. */
export function formatDateTime(value: string | Date): string {
  const d = typeof value === "string" ? new Date(value) : value;
  return dateTimeFmt.format(d);
}

/** Inclusive nights between two date-only strings (e.g. 12 Dec to 13 Dec = 2 days). */
export function inclusiveDays(from: string, to: string): number {
  const ms = parseDateOnly(to).getTime() - parseDateOnly(from).getTime();
  return Math.round(ms / 86_400_000) + 1;
}
