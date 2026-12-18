import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { currentMonth, isValidMonth } from "../lib/dates";

/**
 * The shared month picker state (contract §4): lives in `?month=YYYY-MM`, default the current month.
 * Other query params on the page (e.g. `view=off`) are preserved.
 */
export function useMonthParam(): { month: string; setMonth: (month: string) => void } {
  const [params, setParams] = useSearchParams();
  const raw = params.get("month");
  const month = isValidMonth(raw) ? raw : currentMonth();

  const setMonth = useCallback(
    (next: string) => {
      setParams(
        (prev) => {
          const copy = new URLSearchParams(prev);
          if (next === currentMonth()) copy.delete("month");
          else copy.set("month", next);
          return copy;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  return { month, setMonth };
}
