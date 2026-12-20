import { lazy, Suspense, useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useApproveDeposit, useDeposits } from "../../api/bazar";
import { getErrorMessage } from "../../api/client";
import { useMess } from "../../api/mess";
import type { Deposit } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatDate, formatMonthLabel } from "../../lib/dates";
import { formatTaka } from "../../lib/money";
import { AddDepositDialog } from "./AddDepositDialog";
import {
  memberDepositTotals,
  summarizeDeposits,
  type MemberDepositTotal,
} from "./ledgerMath";
import {
  AnimatedStamp,
  LEDGER_TABS,
  LedgerError,
  LedgerSkeleton,
  SummaryStat,
  countFormat,
  useRevealRows,
} from "./ledgerShared";

// Recharts lives in a lazy chunk that only /bazar and /deposits pull in (contract §8).
const DepositChart = lazy(() => import("./DepositChart"));

function sortNewestFirst(rows: Deposit[]): Deposit[] {
  return [...rows].sort((a, b) => b.depositDate.localeCompare(a.depositDate) || b.id - a.id);
}

function chartLabel(monthLabel: string, rows: MemberDepositTotal[]): string {
  const parts = rows.map((row) => `${row.name} ${formatTaka(row.total)}`).join(", ");
  return `Bar chart of approved deposits by member for ${monthLabel}. ${parts}.`;
}

/**
 * /deposits — unequal advance deposits per member (contract §6.6). Every member sees every deposit.
 * The comparison chart is the visual proof that deposits do not have to be equal; the logged-in
 * member's bar is the one ember bar. The manager approves Pending manual deposits; auto-credits from
 * bazar arrive already Approved and link back to /bazar.
 */
export default function DepositsPage() {
  useDocumentTitle("Deposits");
  const { month } = useMonthParam();
  const monthLabel = formatMonthLabel(month);
  const { user, isManager } = useAuth();
  const currentUserId = user?.userId ?? -1;
  const depositsQuery = useDeposits(month);
  const messQuery = useMess();
  const approve = useApproveDeposit();

  const [addOpen, setAddOpen] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const rows = useMemo(() => sortNewestFirst(depositsQuery.data ?? []), [depositsQuery.data]);
  const summary = useMemo(() => summarizeDeposits(rows, currentUserId), [rows, currentUserId]);
  const members = useMemo(() => messQuery.data?.members ?? [], [messQuery.data]);
  const chartRows = useMemo(() => memberDepositTotals(members, rows), [members, rows]);
  const tableRef = useRevealRows<HTMLTableSectionElement>(rows.length > 0 ? month : null);

  function handleApprove(row: Deposit) {
    setActionError(null);
    setBusyId(row.id);
    approve.mutate(row.id, {
      onSuccess: (updated) => {
        const message = `Deposit approved. ${formatTaka(updated.amount)} added to ${updated.userName}'s total.`;
        setAnnouncement(message);
        toast(message);
      },
      onError: (error) => setActionError(getErrorMessage(error)),
      onSettled: () => setBusyId(null),
    });
  }

  return (
    <div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <PageHeader
        title="Deposits"
        meta="Deposits are counted per member. They do not have to be equal."
        actions={
          <>
            <MonthPicker />
            <Button onClick={() => setAddOpen(true)}>Add deposit</Button>
          </>
        }
      />
      <PageTabs label="Ledger" items={LEDGER_TABS} />

      {depositsQuery.isPending ? (
        <LedgerSkeleton />
      ) : depositsQuery.isError ? (
        <LedgerError message={getErrorMessage(depositsQuery.error)} onRetry={() => void depositsQuery.refetch()} />
      ) : rows.length === 0 ? (
        <Sheet>
          <EmptyState
            title={`No deposits for ${monthLabel} yet`}
            body="Any amount works. Everyone's deposits are tracked separately."
          />
        </Sheet>
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-label="Summary">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SummaryStat label="Approved deposits" value={summary.approvedTotal} format={formatTaka} />
              <SummaryStat label="Pending deposits" value={summary.pendingCount} format={countFormat} />
              <SummaryStat label="Your approved deposits" value={summary.yourApprovedTotal} format={formatTaka} />
            </dl>
            <p className="mt-3 font-mono text-xs text-ink-muted">
              Sums and counts of the rows shown for {monthLabel}.
            </p>
          </section>

          <Sheet title={`Approved deposits by member — ${monthLabel}`}>
            {messQuery.isError ? (
              <div role="alert" className="flex flex-col items-start gap-3">
                <p className="flex items-start gap-2 text-sm text-negative">
                  <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
                  <span>{getErrorMessage(messQuery.error)}</span>
                </p>
                <Button variant="secondary" size="sm" onClick={() => void messQuery.refetch()}>
                  Try again
                </Button>
              </div>
            ) : messQuery.isPending ? (
              <div aria-hidden="true" className="flex flex-col gap-3">
                <div className="h-9 w-full rounded-control bg-surface-raised" />
                <div className="h-9 w-full rounded-control bg-surface-raised" />
              </div>
            ) : chartRows.length === 0 ? (
              <p className="py-4 text-sm text-ink-2">No members to compare yet.</p>
            ) : (
              <div role="img" aria-label={chartLabel(monthLabel, chartRows)} className="w-full">
                <Suspense fallback={<div aria-hidden="true" className="h-28 w-full rounded-card bg-surface-sunken" />}>
                  <DepositChart rows={chartRows} currentUserId={currentUserId} />
                </Suspense>
              </div>
            )}
          </Sheet>

          <Sheet title={`All deposits — ${monthLabel}`}>
            {actionError ? (
              <p
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-control border border-line bg-surface-raised px-3 py-2 text-sm text-negative"
              >
                <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
                <span>{actionError}</span>
              </p>
            ) : null}
            <div className="overflow-x-auto">
              <table className="khata-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Member</th>
                  <th scope="col">Note</th>
                  <th scope="col">Source</th>
                  <th scope="col" className="text-right">
                    Amount
                  </th>
                  <th scope="col">Status</th>
                  {isManager ? (
                    <th scope="col" className="text-right">
                      Actions
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody ref={tableRef}>
                {rows.map((row) => {
                  const pending = row.status === "Pending";
                  const rejected = row.status === "Rejected";
                  const auto = row.sourceType === "AutoFromPersonalBazar";
                  const busy = busyId === row.id;
                  const canApprove = isManager && pending && row.sourceType === "Manual";
                  return (
                    <tr key={row.id} data-reveal className={rejected ? "text-ink-muted" : undefined}>
                      <td
                        data-label="Date"
                        style={pending ? { boxShadow: "inset 2px 0 0 var(--warning)" } : undefined}
                        className="font-mono text-xs whitespace-nowrap text-ink-muted"
                      >
                        {formatDate(row.depositDate)}
                      </td>
                      <td data-label="Member" className={`font-medium break-words ${rejected ? "text-ink-muted" : "text-ink"}`}>
                        {row.userName}
                      </td>
                      <td data-label="Note" className={`break-words ${rejected ? "text-ink-muted" : "text-ink-2"}`}>
                        {row.note || "—"}
                      </td>
                      <td data-label="Source">
                        {auto ? (
                          <Link
                            to={`/bazar?month=${month}`}
                            className="inline-flex min-h-6 max-w-full items-center gap-2 rounded-keycap border border-line px-2 py-0.5 font-mono text-xs font-medium break-words text-ink-2 transition-colors duration-150 ease-soft hover:border-line-strong hover:text-ink"
                          >
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
                            Auto from bazar #{row.relatedBazarExpenseId ?? "—"}
                          </Link>
                        ) : (
                          <span className="text-sm text-ink-2">Manual</span>
                        )}
                      </td>
                      <td
                        data-label="Amount"
                        className={`text-right font-mono tabular-nums ${rejected ? "text-ink-muted" : "text-ink"}`}
                      >
                        {formatTaka(row.amount)}
                      </td>
                      <td data-label="Status">
                        <AnimatedStamp status={row.status} />
                      </td>
                      {isManager ? (
                        <td data-label="Actions" className="text-right">
                          {canApprove ? (
                            <Button
                              size="sm"
                              onClick={() => handleApprove(row)}
                              disabled={busy}
                              aria-busy={busy}
                              title={`Adds to ${row.userName}'s total`}
                              aria-label={`Approve deposit from ${row.userName}, ${formatTaka(row.amount)}`}
                            >
                              Approve
                            </Button>
                          ) : (
                            <span aria-hidden="true" className="text-ink-muted">
                              —
                            </span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
          </Sheet>
        </div>
      )}

      {addOpen ? <AddDepositDialog onClose={() => setAddOpen(false)} /> : null}
    </div>
  );
}
