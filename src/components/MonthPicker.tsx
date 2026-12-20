import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMonthParam } from "../hooks/useMonthParam";
import { addMonths, currentMonth, formatMonthLabel } from "../lib/dates";

/**
 * Shared month picker (contract §4): prev/next + "This month" when away from the current month.
 * State lives in ?month=YYYY-MM (default: current month). Next is disabled beyond the current month.
 */
export function MonthPicker() {
  const { month, setMonth } = useMonthParam();
  const current = currentMonth();
  const isCurrent = month === current;

  return (
    <div role="group" aria-label="Month" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        className="btn btn-ghost btn-sm w-9 px-0"
        aria-label="Previous month"
        onClick={() => setMonth(addMonths(month, -1))}
      >
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
      <span
        className="min-w-28 text-center font-mono text-sm font-medium text-ink tabular-nums sm:min-w-32"
        aria-live="polite"
      >
        {formatMonthLabel(month)}
      </span>
      <button
        type="button"
        className="btn btn-ghost btn-sm w-9 px-0"
        aria-label="Next month"
        disabled={isCurrent}
        onClick={() => setMonth(addMonths(month, 1))}
      >
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden="true" />
      </button>
      {!isCurrent ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setMonth(current)}>
          This month
        </button>
      ) : null}
    </div>
  );
}
