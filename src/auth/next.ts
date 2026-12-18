// Validates the ?next= redirect target (contract §4): internal paths only.
// Rejects protocol-relative URLs ("//evil.example"), backslashes, and auth routes (which would loop).

const AUTH_PATHS = ["/login", "/register", "/verify-otp", "/forgot-password", "/reset-password"];

export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return null;
  const path = raw.split(/[?#]/, 1)[0] ?? "";
  if (AUTH_PATHS.some((authPath) => path === authPath || path.startsWith(`${authPath}/`))) return null;
  return raw;
}
