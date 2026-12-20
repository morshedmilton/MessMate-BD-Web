import { lazy, Suspense, useMemo, useState } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useApproveBazar, useBazar, useRejectBazar } from "../../api/bazar";
import { getErrorMessage } from "../../api/client";
import { useMess } from "../../api/mess";
import type { Bazar } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { Stamp } from "../../components/Stamp";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatDate, formatMonthLabel } from "../../lib/dates";
import { formatTaka } from "../../lib/money";
import { AddBazarDialog } from "./AddBazarDialog";
import { ConfirmApproveDialog } from "./ConfirmApproveDialog";
import { dailyApproved, isAutoCredited, peakDay, summarizeBazar, type DayBucket } from "./ledgerMath";
import {
  AnimatedStamp,
  AutoCreditTag,
  LEDGER_TABS,
  LedgerError,
  LedgerSkeleton,
  SummaryStat,
  countFormat,
  useRevealRows,
} from "./ledgerShared";

// Recharts lives in a lazy chunk that only /bazar and /deposits pull in (contract §8).
const BazarChart = lazy(() => import("./BazarChart"));

function sortNewestFirst(rows: Bazar[]): Bazar[] {
  return [...rows].sort((a, b) => b.expenseDate.localeCompare(a.expenseDate) || b.id - a.id);
}

/** "14 Dec" from the month and a day number. */
function shortDay(month: string, day: number): string {
  const [date, monthName] = formatDate(`${month}-${String(day).padStart(2, "0")}`).split(" ");
  return `${date} ${monthName}`;
}

function chartLabel(monthLabel: string, month: string, peak: DayBucket): string {
  return `Bar chart of approved bazar by day for ${monthLabel}. Highest day: ${shortDay(month, peak.day)}, ${formatTaka(peak.amount)}.`;
}

/**
 * /bazar — the mess-wide bazar ledger (contract §6.5). Every member sees every entry, including the
 * manager's. The manager approves or rejects Pending rows; approving a PersonalPocket row also credits
 * the buyer's deposit (server side), which the row shows as the derived "Auto-credited" tag.
 */
export default function BazarPage() {
  useDocumentTitle("Bazar");
  const { month } = useMonthParam();
  const monthLabel = formatMonthLabel(month);
  const { user, isManager } = useAuth();
  const messQuery = useMess();
  const bazarQuery = useBazar(month);
  const approve = useApproveBazar();
  const reject = useRejectBazar();

  const [addOpen, setAddOpen] = useState(false);
  const [confirmRow, setConfirmRow] = useState<Bazar | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [justApprovedId, setJustApprovedId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const rows = useMemo(() => sortNewestFirst(bazarQuery.data ?? []), [bazarQuery.data]);
  const summary = useMemo(() => summarizeBazar(rows), [rows]);
  const buckets = useMemo(() => dailyApproved(rows, month), [rows, month]);
  const peak = useMemo(() => peakDay(buckets), [buckets]);
  const tableRef = useRevealRows<HTMLTableSectionElement>(rows.length > 0 ? month : null);

  function approveRow(row: Bazar) {
    setActionError(null);
    setBusyId(row.id);
    approve.mutate(row.id, {
      onSuccess: (updated) => {
        setJustApprovedId(updated.id);
        const message =
          updated.paidFrom === "PersonalPocket"
            ? `Bazar entry approved. ${formatTaka(updated.amount)} credited to ${updated.buyerName}'s deposit.`
            : "Bazar approved.";
        setAnnouncement(message);
        toast(message);
        setConfirmRow(null);
      },
      onError: (error) => setActionError(getErrorMessage(error)),
      onSettled: () => setBusyId(null),
    });
  }

  function handleApprove(row: Bazar) {
    setActionError(null);
    // PersonalPocket approval creates a deposit, so it confirms first (contract §6.5, §9.3).
    if (row.paidFrom === "PersonalPocket") {
      setConfirmRow(row);
      return;
    }
    approveRow(row);
  }

  function handleReject(row: Bazar) {
    setActionError(null);
    setBusyId(row.id);
    reject.mutate(row.id, {
      onSuccess: () => {
        setAnnouncement("Bazar entry rejected.");
        toast("Bazar entry rejected.");
      },
      onError: (error) => setActionError(getErrorMessage(error)),
      onSettled: () => setBusyId(null),
    });
  }

  const rowError = actionError && !confirmRow ? (
    <p
      role="alert"
      className="mb-4 flex items-start gap-2 rounded-control border border-line bg-surface-raised px-3 py-2 text-sm text-negative"
    >
      <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
      <span>{actionError}</span>
    </p>
  ) : null;

  return (
    <div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <PageHeader
        title="Bazar"
        meta="Every member sees every entry."
        actions={
          <>
            <MonthPicker />
            <Button onClick={() => setAddOpen(true)}>Add bazar entry</Button>
          </>
        }
      />
      <PageTabs label="Ledger" items={LEDGER_TABS} />

      {bazarQuery.isPending ? (
        <LedgerSkeleton />
      ) : bazarQuery.isError ? (
        <LedgerError message={getErrorMessage(bazarQuery.error)} onRetry={() => void bazarQuery.refetch()} />
      ) : rows.length === 0 ? (
        <Sheet>
          <EmptyState
            title={`No bazar entries for ${monthLabel}`}
            body="Add the first purchase and everyone in the mess will see it."
          />
        </Sheet>
      ) : (
        <div className="flex flex-col gap-8">
          <section aria-label="Summary">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <SummaryStat label="Approved bazar" value={summary.approvedTotal} format={formatTaka} />
              <SummaryStat label="Pending approvals" value={summary.pendingCount} format={countFormat} />
              <SummaryStat label="Paid from personal pockets" value={summary.personalApprovedTotal} format={formatTaka} />
            </dl>
            <p className="mt-3 font-mono text-xs text-ink-muted">
              Sums and counts of the rows shown for {monthLabel}.
            </p>
          </section>

          <Sheet title={`Approved bazar by day — ${monthLabel}`}>
            {peak ? (
              <div role="img" aria-label={chartLabel(monthLabel, month, peak)} className="h-72 w-full">
                <Suspense fallback={<div aria-hidden="true" className="h-full w-full rounded-card bg-surface-sunken" />}>
                  <BazarChart month={month} buckets={buckets} />
                </Suspense>
              </div>
            ) : (
              <div className="flex h-72 items-center">
                <EmptyState
                  title="No approved bazar to chart yet"
                  body="When the manager approves an entry, its day shows up here."
                />
              </div>
            )}
          </Sheet>

          <Sheet title={`All entries — ${monthLabel}`}>
            {rowError}
            <div className="overflow-x-auto">
              <table className="khata-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Items</th>
                  <th scope="col">Buyer</th>
                  <th scope="col">Paid from</th>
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
                  const approved = row.status === "Approved";
                  const rejected = row.status === "Rejected";
                  const isOwnManagerEntry =
                    isManager &&
                    ((user?.userId != null && row.buyerUserId === user.userId) ||
                      (messQuery.data?.managerId != null && row.buyerUserId === messQuery.data.managerId));
                  const canModerate = isManager && pending && !isOwnManagerEntry;
                  const personal = row.paidFrom === "PersonalPocket";
                  const autoCredited = isAutoCredited(row);
                  const busy = busyId === row.id;
                  return (
                    <tr key={row.id} data-reveal className={rejected ? "text-ink-muted" : undefined}>
                      <td
                        data-label="Date"
                        style={canModerate ? { boxShadow: "inset 2px 0 0 var(--warning)" } : undefined}
                        className="font-mono text-xs whitespace-nowrap text-ink-muted"
                      >
                        {formatDate(row.expenseDate)}
                      </td>
                      <td data-label="Items" className={`font-medium break-words ${rejected ? "text-ink-muted" : "text-ink"}`}>
                        {row.itemsDescription}
                      </td>
                      <td data-label="Buyer" className={`break-words ${rejected ? "text-ink-muted" : "text-ink-2"}`}>
                        {row.buyerName}
                      </td>
                      <td data-label="Paid from">
                        <span className="inline-flex flex-wrap items-center justify-end gap-2 sm:justify-start">
                          <span className={`inline-flex items-center gap-2 text-sm ${rejected ? "text-ink-muted" : "text-ink-2"}`}>
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 rounded-full ${personal ? "bg-accent" : "bg-ink-muted"}`}
                            />
                            {personal ? "Personal pocket" : "Mess fund"}
                          </span>
                          {autoCredited ? <AutoCreditTag animateIn={justApprovedId === row.id} /> : null}
                        </span>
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
                          {canModerate ? (
                            <span className="inline-flex flex-wrap items-center justify-end gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleApprove(row)}
                                disabled={busy}
                                aria-busy={busy}
                                aria-label={`Approve ${row.itemsDescription}, ${formatTaka(row.amount)}`}
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleReject(row)}
                                disabled={busy}
                                aria-label={`Reject ${row.itemsDescription}, ${formatTaka(row.amount)}`}
                              >
                                Reject
                              </Button>
                            </span>
                          ) : approved || (isOwnManagerEntry && !rejected) ? (
                            <Stamp status="Approved" />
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

      {addOpen ? <AddBazarDialog onClose={() => setAddOpen(false)} /> : null}
      {confirmRow ? (
        <ConfirmApproveDialog
          row={confirmRow}
          pending={busyId === confirmRow.id}
          error={actionError}
          onCancel={() => {
            setConfirmRow(null);
            setActionError(null);
          }}
          onConfirm={() => approveRow(confirmRow)}
        />
      ) : null}
    </div>
  );
}
