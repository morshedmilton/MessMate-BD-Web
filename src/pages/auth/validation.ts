// Small pure helpers shared by the five auth forms.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** Keeps only digits, capped at six: the OTP and reset code are always 6 digits. */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "").slice(0, 6);
}

export function isSixDigitCode(value: string): boolean {
  return /^\d{6}$/.test(value);
}

/** Keeps the validated ?next= target across stage links (/login?next=/invite/x). */
export function nextQuery(next: string | null): string {
  return next ? `?next=${encodeURIComponent(next)}` : "";
}

/** aria-describedby id for a field: the error wins over the hint, matching the Field component. */
export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`;
  if (hint) return `${id}-hint`;
  return undefined;
}
