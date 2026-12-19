import { EmptyState } from "../../components/EmptyState";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";

export const MONTH_END_TABS = [
  { to: "/bills", label: "Utility bills" },
  { to: "/statement", label: "Monthly statement" },
];

/**
 * Pending-integration preview for the Month End pages (flag off, contract §12).
 * Editorial empty state only: no sample rows, no amounts, no billing hooks, zero network calls.
 */
export function BillingPendingPreview({ title }: { title: string }) {
  return (
    <div>
      <PageHeader
        title={title}
        actions={
          <span className="rounded-keycap border border-line px-2 py-1 font-mono text-xs font-medium text-ink-2">
            M4 · preview
          </span>
        }
      />
      <PageTabs label="Month end" items={MONTH_END_TABS} />
      <Sheet>
        <EmptyState
          title="Billing API is pending"
          body="Monthly Utility Bills & Automated Statement calculation will activate as soon as the Billing API (Member 4) is connected. No sample data is shown."
        />
      </Sheet>
    </div>
  );
}
