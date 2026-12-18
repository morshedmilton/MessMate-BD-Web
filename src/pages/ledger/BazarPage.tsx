import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

const LEDGER_TABS = [
  { to: "/bazar", label: "Bazar" },
  { to: "/deposits", label: "Deposits" },
];

/** /bazar — Bazar ledger (M3). Built in the ledger pass; hooks live in src/api/ledger.ts. */
export default function BazarPage() {
  useDocumentTitle("Bazar");
  return (
    <div>
      <PageHeader title="Bazar" meta="Every member sees every entry." actions={<MonthPicker />} />
      <PageTabs label="Ledger" items={LEDGER_TABS} />
      <p className="text-sm text-ink-2">The bazar ledger and chart are built in the ledger pass.</p>
    </div>
  );
}
