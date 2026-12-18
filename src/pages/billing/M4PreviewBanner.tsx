import { Info } from "lucide-react";

export const MONTH_END_TABS = [
  { to: "/bills", label: "Utility bills" },
  { to: "/statement", label: "Monthly statement" },
];

/**
 * Shared M4 preview banner + sample caption (contract §6.7, §12).
 * Informational, not an error: no red, no warning icon, no request behind it.
 */
export function M4PreviewBanner() {
  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface-raised px-4 py-4 text-sm text-ink-2">
        <Info size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <p className="min-w-48 flex-1">
          Preview only. Billing is not connected yet, so nothing on this page is saved and no request
          is sent.
        </p>
        <span className="rounded-keycap border border-line px-2 py-1 font-mono text-xs font-medium text-ink-2">
          M4 · preview
        </span>
      </div>
      <p className="mt-2 font-mono text-xs text-ink-muted">
        Sample data · the four-member example from the MessMate guide.
      </p>
    </div>
  );
}
