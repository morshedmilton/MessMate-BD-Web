import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const LEDGER_TABS = [
  { to: "/bazar", label: "Bazar" },
  { to: "/deposits", label: "Deposits" },
];

/** /deposits — Deposits ledger (M3). Built in the ledger pass; hooks live in src/api/ledger.ts. */
export default function DepositsPage() {
  useDocumentTitle("Deposits");
  return (
    <div>
      <PageHeader
        title="Deposits"
        meta="Deposits are counted per member. They do not have to be equal."
        actions={<MonthPicker />}
      />
      <PageTabs label="Ledger" items={LEDGER_TABS} />
      <p className="text-sm text-ink-2">
        The deposits ledger and member comparison are built in the ledger pass.
      </p>
    </div>
  );
}
