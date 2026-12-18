import type { ReactNode } from "react";
import { AlertCircle } from "lucide-react";

interface FieldProps {
  htmlFor: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

/**
 * Label + control + hint/error wrapper (contract §5, §9.2).
 * The caller renders the input with id={htmlFor} and:
 *   aria-describedby={error ? `${htmlFor}-error` : hint ? `${htmlFor}-hint` : undefined}
 *   aria-invalid={error ? true : undefined}
 */
export function Field({ htmlFor, label, hint, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink-2">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${htmlFor}-hint`} className="text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${htmlFor}-error`} className="flex items-start gap-1 text-xs text-negative">
          <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-px shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
