import { useUtilityBills } from "../../api/billing";
import { getErrorMessage } from "../../api/client";
import { EmptyState } from "../../components/EmptyState";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatMonthLabel } from "../../lib/dates";
import { formatTaka } from "../../lib/money";
import { LiveError, LiveSkeleton } from "./LiveState";
import { MONTH_END_TABS } from "./M4PreviewBanner";

/**
 * Live bills view — mounted ONLY when ENABLE_M4_BILLING_API is true (M4 has merged).
 * Read-only for now: add/edit/delete forms are completed in the M4 resume wave once the
 * real controller shapes are reconciled (see M4_HOOKUP_GUIDE.md).
 */
export function BillsLive() {
  const { month } = useMonthParam();
  const billsQuery = useUtilityBills(month);
  const monthLabel = formatMonthLabel(month);
  const bills = billsQuery.data ?? [];
  const total = bills.reduce((sum, bill) => sum + bill.amount, 0);

  return (
    <div>
      <PageHeader title="Utility bills" actions={<MonthPicker />} />
      <PageTabs label="Month end" items={MONTH_END_TABS} />

      {billsQuery.isPending ? (
        <LiveSkeleton />
      ) : billsQuery.isError ? (
        <LiveError message={getErrorMessage(billsQuery.error)} onRetry={() => void billsQuery.refetch()} />
      ) : bills.length === 0 ? (
        <Sheet>
          <EmptyState
            title="No bills recorded for this month yet"
            body={`The manager adds rent, gas, electricity and the rest for ${monthLabel}.`}
          />
        </Sheet>
      ) : (
        <Sheet title={`Fixed bills — ${monthLabel}`}>
          <table className="khata-table">
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Note</th>
                <th scope="col" className="text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.id}>
                  <td data-label="Category" className="font-medium text-ink">
                    {bill.category}
                  </td>
                  <td data-label="Note" className="font-mono text-xs text-ink-muted">
                    {bill.note || "—"}
                  </td>
                  <td data-label="Amount" className="text-right font-mono tabular-nums text-ink">
                    {formatTaka(bill.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={2} className="pb-0 text-right text-ink">
                  Total
                </td>
                <td className="pb-0 text-right font-mono tabular-nums text-ink">{formatTaka(total)}</td>
              </tr>
            </tfoot>
          </table>
        </Sheet>
      )}
    </div>
  );
}
