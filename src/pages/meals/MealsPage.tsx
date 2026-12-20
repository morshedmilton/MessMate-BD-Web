import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import { getErrorMessage } from "../../api/client";
import { useMealOffRequests, useMeals } from "../../api/meals";
import { useMess } from "../../api/mess";
import type { Meal } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { KhataRule } from "../../components/KhataRule";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { Sheet } from "../../components/Sheet";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useMonthParam } from "../../hooks/useMonthParam";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { formatDate, formatDayRow, formatMonthLabel } from "../../lib/dates";
import { formatMeals } from "../../lib/money";
import { CountUp, ErrorPanel, SkeletonRows, useRevealRows } from "../mess/shared";
import { MealFormDialog, type MealDialogState } from "./MealDialogs";
import { MealOffQueue, MealOffView } from "./MealOffView";
import {
  breakdown,
  breakdownList,
  buildMealRows,
  gridMembers,
  memberMonthTotals,
  summarizeMonth,
} from "./grid";

// Stable formatters for CountUp (a new function each render would restart the tween).
const formatWhole = (value: number) => String(Math.round(value));

function Stat({ label, ready, children }: { label: string; ready: boolean; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm leading-5 text-ink-2">{label}</span>
      {ready ? (
        children
      ) : (
        <span aria-hidden="true" className="font-mono text-2xl leading-[1.05] font-medium text-ink-muted">
          –
        </span>
      )}
    </div>
  );
}

const STAT_CLASS = "font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink";

function MealCell({
  meal,
  off,
  editable,
  memberName,
  date,
  onEdit,
}: {
  meal: Meal | undefined;
  off: boolean;
  editable: boolean;
  memberName: string;
  date: string;
  onEdit: (meal: Meal) => void;
}) {
  if (meal) {
    const content = (
      <>
        <span className="flex flex-col items-end">
          <span className="font-mono text-sm leading-5 font-medium tabular-nums text-ink">
            {formatMeals(meal.totalMeals)}
          </span>
          <span className="font-mono text-xs leading-4 tabular-nums whitespace-nowrap text-ink-muted">
            {breakdown(meal)}
          </span>
        </span>
        {editable ? (
          <Pencil size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-ink-muted" />
        ) : null}
      </>
    );
    if (editable) {
      return (
        <button
          type="button"
          onClick={() => onEdit(meal)}
          aria-label={`Edit meal for ${memberName} on ${formatDate(date)}`}
          className="ml-auto flex items-center justify-end gap-2 rounded-control px-1 py-0.5 text-right hover:bg-surface-raised"
        >
          {content}
        </button>
      );
    }
    return <span className="ml-auto flex items-center justify-end">{content}</span>;
  }
  if (off) {
    return (
      <span className="inline-flex items-baseline justify-end gap-1 whitespace-nowrap">
        <span aria-hidden="true" className="font-mono text-sm text-accent">
          –
        </span>
        <span className="text-xs text-ink-muted">Meal off</span>
      </span>
    );
  }
  return (
    <>
      <span aria-hidden="true" className="font-mono text-sm text-ink-muted">
        ·
      </span>
      <span className="sr-only">No entry</span>
    </>
  );
}

/** /meals — Daily Meals & Meal-Off (M2, contract §6.4). Hooks live in src/api/meals.ts. */
export default function MealsPage() {
  useDocumentTitle("Meals");
  const location = useLocation();
  const { month } = useMonthParam();
  const [params] = useSearchParams();
  const view = params.get("view") === "off" ? "off" : "meals";
  const { user, isManager } = useAuth();
  const reduced = usePrefersReducedMotion();

  const messQuery = useMess();
  const mealsQuery = useMeals(month);
  const mealOffQuery = useMealOffRequests();
  const [dialog, setDialog] = useState<MealDialogState | null>(null);

  const roster = Array.isArray(messQuery.data?.members) ? messQuery.data.members : [];
  const meals: Meal[] = Array.isArray(mealsQuery.data) ? mealsQuery.data : [];
  const requests = Array.isArray(mealOffQuery.data) ? mealOffQuery.data : [];
  const pendingMealOffCount = requests.filter((item) => item.status === "Pending").length;

  const members = gridMembers(roster, meals);
  const rows = buildMealRows(
    meals,
    requests,
    month,
    members.map((member) => member.userId),
  );
  const summary = summarizeMonth(meals, requests, month);
  const summariesReady = mealsQuery.isSuccess && mealOffQuery.isSuccess;
  const totals = memberMonthTotals(meals, month);
  const monthLabel = formatMonthLabel(month);

  const tableRef = useRef<HTMLTableElement>(null);
  const mobileRef = useRef<HTMLUListElement>(null);
  const ready = mealsQuery.isSuccess;
  useRevealRows(tableRef, ready ? `meals-table:${month}` : null, reduced);
  useRevealRows(mobileRef, ready ? `meals-list:${month}` : null, reduced);

  useEffect(() => {
    if (location.hash === "#mealoff-requests") {
      document.getElementById("mealoff-requests")?.scrollIntoView({ block: "start" });
    }
  }, [location.hash]);

  function tabSearch(target: "meals" | "off"): string {
    const copy = new URLSearchParams(params);
    if (target === "off") copy.set("view", "off");
    else copy.delete("view");
    const query = copy.toString();
    return query ? `?${query}` : "";
  }

  function openEdit(meal: Meal) {
    setDialog({ mode: "edit", meal });
  }

  const canEdit = (meal: Meal) => meal.userId === user?.userId || isManager;

  return (
    <div>
      <PageHeader title="Meals" actions={<MonthPicker />} />

      <nav aria-label="Meals view" className="mb-6 flex flex-wrap items-center gap-6">
        {(
          [
            { key: "meals", label: "Daily meals" },
            { key: "off", label: "Meal-off" },
          ] as const
        ).map((tab) => {
          const active = view === tab.key;
          return (
            <Link
              key={tab.key}
              to={{ pathname: "/meals", search: tabSearch(tab.key) }}
              aria-current={active ? "page" : undefined}
              className={`inline-flex items-center gap-2 border-b-2 pb-2 text-sm font-medium transition-colors duration-150 ease-soft ${
                active ? "border-accent text-ink" : "border-transparent text-ink-2 hover:text-ink"
              }`}
            >
              {tab.label}
              {tab.key === "off" && isManager && pendingMealOffCount > 0 ? (
                <span className="rounded-keycap border border-line bg-surface-raised px-1.5 py-0.5 font-mono text-xs leading-none text-warning">
                  {pendingMealOffCount}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Total meals" ready={summariesReady}>
          <CountUp value={summary.totalMeals} format={formatMeals} className={STAT_CLASS} />
        </Stat>
        <Stat label="Members eating" ready={summariesReady}>
          <CountUp value={summary.membersEating} format={formatWhole} className={STAT_CLASS} />
        </Stat>
        <Stat label="Meal-off days approved" ready={summariesReady}>
          <CountUp value={summary.offDaysApproved} format={formatWhole} className={STAT_CLASS} />
        </Stat>
      </div>

      {view === "off" ? (
        <MealOffView roster={roster} />
      ) : (
        <>
          <Sheet
            title={`Daily meals — ${monthLabel}`}
            actions={<Button onClick={() => setDialog({ mode: "create" })}>Add meal</Button>}
          >
            {mealsQuery.isPending ? (
              <SkeletonRows rows={5} label="Loading meals" />
            ) : mealsQuery.isError ? (
              <ErrorPanel
                message={getErrorMessage(mealsQuery.error)}
                onRetry={() => void mealsQuery.refetch()}
              />
            ) : rows.length === 0 ? (
              <EmptyState
                title={`No meals recorded for ${monthLabel}`}
                body="Add today's meals, or switch to Meal-off if you are away."
              />
            ) : (
              <>
                {/* Desktop: one khata table with a column per member and a day total. */}
                <div className="hidden overflow-x-auto sm:block">
                  <table ref={tableRef} className="khata-table">
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        {members.map((member) => (
                          <th key={member.userId} scope="col" className="text-right">
                            <span className="block font-sans text-[13px] leading-5 font-medium text-ink-2">
                              {member.fullName}
                            </span>
                            {member.username ? (
                              <span className="block font-mono text-xs leading-4 font-normal text-ink-muted">
                                @{member.username}
                              </span>
                            ) : null}
                          </th>
                        ))}
                        <th scope="col" className="text-right">
                          All
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row) => (
                        <tr key={row.date} data-reveal-row>
                          <td className="font-mono text-xs whitespace-nowrap text-ink-muted">
                            {formatDayRow(row.date)}
                          </td>
                          {members.map((member) => {
                            const meal = row.meals.get(member.userId);
                            return (
                              <td key={member.userId} className="text-right">
                                <MealCell
                                  meal={meal}
                                  off={row.off.has(member.userId)}
                                  editable={!!meal && canEdit(meal)}
                                  memberName={member.fullName}
                                  date={row.date}
                                  onEdit={openEdit}
                                />
                              </td>
                            );
                          })}
                          <td className="text-right font-mono text-sm font-medium tabular-nums text-ink">
                            {formatMeals(row.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td className="font-medium text-ink">Total</td>
                        {members.map((member) => (
                          <td
                            key={member.userId}
                            className="text-right font-mono tabular-nums text-ink"
                          >
                            {formatMeals(totals.get(member.userId) ?? 0)}
                          </td>
                        ))}
                        <td className="text-right font-mono tabular-nums text-ink">
                          {formatMeals(summary.totalMeals)}
                        </td>
                      </tr>
                      <tr aria-hidden="true">
                        <td colSpan={members.length + 2} className="rule-cell">
                          <KhataRule variant="double" />
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Mobile (< 640px): grouped by date, no horizontal scroll. */}
                <div className="sm:hidden">
                  <ul ref={mobileRef} className="flex flex-col gap-4">
                    {rows.map((row) => (
                      <li key={row.date} data-reveal-row>
                        <p className="font-mono text-xs leading-4 text-ink-muted">
                          {formatDayRow(row.date)}
                        </p>
                        <ul className="mt-1 flex flex-col">
                          {members.map((member) => {
                            const meal = row.meals.get(member.userId);
                            const off = row.off.has(member.userId);
                            const editable = !!meal && canEdit(meal);
                            return (
                              <li
                                key={member.userId}
                                className="flex min-h-11 items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"
                              >
                                <span className="min-w-0 flex-1 break-words text-sm leading-5 text-ink">
                                  {member.fullName}
                                  {meal ? (
                                    <span className="text-ink-2">
                                      {" "}
                                      · {formatMeals(meal.totalMeals)} meals ({breakdownList(meal)})
                                    </span>
                                  ) : off ? (
                                    <span className="text-ink-muted"> · Meal off</span>
                                  ) : (
                                    <span className="text-ink-muted"> · No entry</span>
                                  )}
                                </span>
                                {editable && meal ? (
                                  <button
                                    type="button"
                                    className="link shrink-0 px-1 text-sm font-medium"
                                    aria-label={`Edit ${member.fullName}'s meal on ${formatDate(row.date)}`}
                                    onClick={() => openEdit(meal)}
                                  >
                                    Edit
                                  </button>
                                ) : null}
                              </li>
                            );
                          })}
                          <li className="flex items-center justify-between gap-3 pt-2 font-mono text-xs leading-4 text-ink-muted">
                            <span>Day total</span>
                            <span className="tabular-nums text-ink">{formatMeals(row.total)}</span>
                          </li>
                        </ul>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    <p className="text-sm leading-5 font-medium text-ink">Month totals</p>
                    <ul className="mt-1 flex flex-col">
                      {members.map((member) => (
                        <li
                          key={member.userId}
                          className="flex items-center justify-between gap-3 py-1 text-sm leading-5"
                        >
                          <span className="min-w-0 break-words text-ink-2">{member.fullName}</span>
                          <span className="font-mono tabular-nums text-ink">
                            {formatMeals(totals.get(member.userId) ?? 0)}
                          </span>
                        </li>
                      ))}
                      <li className="flex items-center justify-between gap-3 py-1 text-sm leading-5 font-medium text-ink">
                        <span>Total</span>
                        <span className="font-mono tabular-nums">
                          {formatMeals(summary.totalMeals)}
                        </span>
                      </li>
                    </ul>
                    <div className="mt-1">
                      <KhataRule variant="double" />
                    </div>
                  </div>
                </div>
              </>
            )}
          </Sheet>

          {isManager ? (
            <div className="mt-8">
              <MealOffQueue roster={roster} />
            </div>
          ) : null}

          {dialog ? (
            <MealFormDialog state={dialog} canDelete={isManager} onClose={() => setDialog(null)} />
          ) : null}
        </>
      )}
    </div>
  );
}
