import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

/** Form-level error above the submit button (contract §6.1, §9.2): role="alert", AlertCircle 16px, --negative. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-control border border-line bg-surface-raised p-3 text-sm text-negative"
    >
      <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

/** Quiet informational notice (verified email, reset code sent, session ended). */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-control border border-line bg-surface-raised p-3 text-sm break-words text-ink-2">
      {children}
    </p>
  );
}
