// The only place money is formatted (contract §3.2).
// narrowSymbol is mandatory: without it Intl prints "BDT 1,200.00" instead of "৳1,200.00".
export const taka = new Intl.NumberFormat("en-BD", {
  style: "currency",
  currency: "BDT",
  currencyDisplay: "narrowSymbol",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatTaka(amount: number): string {
  return taka.format(amount);
}

/** Signed statement balance: +৳7,837.50 or -৳1,562.50 (always paired with a word). */
export function formatSignedTaka(amount: number): string {
  const abs = formatTaka(Math.abs(amount));
  return amount < 0 ? `-${abs}` : `+${abs}`;
}

/** The words that carry the meaning of a balance; color only reinforces it. */
export function balanceWord(amount: number): "gets back" | "pays" | "settled" {
  if (amount > 0) return "gets back";
  if (amount < 0) return "pays";
  return "settled";
}

export type BalanceStatusKind = "pays" | "receives" | "settled";

/** Rounded poisha check so -0.004 does not read as owing money. */
export function balanceStatusKind(amount: number): BalanceStatusKind {
  const cents = Math.round(amount * 100);
  if (cents < 0) return "pays";
  if (cents > 0) return "receives";
  return "settled";
}

/** Clear status badge text without confusing '-৳... pays' phrasing. */
export function balanceStatusLabel(amount: number): string {
  const kind = balanceStatusKind(amount);
  if (kind === "pays") return `Pays ${formatTaka(Math.abs(amount))}`;
  if (kind === "receives") return `Receives ${formatTaka(Math.abs(amount))}`;
  return "Settled";
}

export const MAX_TAKA = 10_000_000;

/**
 * Decimal-safe money input parsing (contract §9.2): accepts "1200", "1,200", "1200.50";
 * rounds to 2 decimals; rejects values <= 0, > 10,000,000 and anything non-numeric.
 */
export function parseTaka(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return null;
  const value = Math.round(Number(cleaned) * 100) / 100;
  if (!Number.isFinite(value) || value <= 0 || value > MAX_TAKA) return null;
  return value;
}

/** Meal-unit totals are trimmed: 12, 12.5 (never 12.00). */
export function formatMeals(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Math.round(value * 100) / 100);
}
