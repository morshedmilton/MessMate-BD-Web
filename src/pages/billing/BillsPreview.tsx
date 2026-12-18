import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { KhataRule } from "../../components/KhataRule";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatMonthLabel } from "../../lib/dates";
import { formatTaka } from "../../lib/money";
import { M4PreviewBanner, MONTH_END_TABS } from "./M4PreviewBanner";
import { SAMPLE_BILLS, SAMPLE_BILL_TOTAL, SAMPLE_MEMBER_COUNT, SAMPLE_UTILITY_SHARE } from "./sample";

const CATEGORY_OPTIONS = ["Rent", "Gas", "Electricity", "Maid", "Wi-Fi", "Other"];

/**
 * Utility Bills preview (contract §6.7) — rendered while ENABLE_M4_BILLING_API is false.
 * Static, labelled sample data; zero network calls; no control pretends to save.
 */
export function BillsPreview() {
  const { month } = useMonthParam();
  const monthLabel = formatMonthLabel(month);

  return (
    <div>
      <M4PreviewBanner />
      <PageHeader title="Utility bills" actions={<MonthPicker />} />
      <PageTabs label="Month end" items={MONTH_END_TABS} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Sheet title={`Fixed bills — ${monthLabel}`} className="lg:col-span-2">
          <table className="khata-table">
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Note</th>
                <th scope="col">Share</th>
                <th scope="col" className="text-right">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_BILLS.map((bill) => (
                <tr key={bill.category}>
                  <td data-label="Category" className="font-medium text-ink">
                    {bill.category}
                  </td>
                  <td data-label="Note" className="font-mono text-xs text-ink-muted">
                    {bill.note}
                  </td>
                  <td data-label="Share" className="font-mono text-xs text-ink-muted">
                    ÷ {SAMPLE_MEMBER_COUNT} members
                  </td>
                  <td data-label="Amount" className="text-right font-mono tabular-nums text-ink">
                    {formatTaka(bill.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="pb-0 text-right text-ink">
                  Total fixed bills
                </td>
                <td data-label="Total" className="pb-0 text-right font-mono tabular-nums text-ink">
                  {formatTaka(SAMPLE_BILL_TOTAL)}
                </td>
              </tr>
              <tr aria-hidden="true">
                <td colSpan={4} className="rule-cell">
                  <KhataRule variant="double" />
                </td>
              </tr>
            </tfoot>
          </table>
        </Sheet>

        <Sheet title="Split equally">
          <dl className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-sm text-ink-2">Total fixed bills</dt>
              <dd className="text-right font-mono text-sm tabular-nums text-ink">
                {formatTaka(SAMPLE_BILL_TOTAL)}{" "}
                <span className="font-sans text-xs text-ink-muted">(sample)</span>
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-sm text-ink-2">Members</dt>
              <dd className="text-right font-mono text-sm tabular-nums text-ink">
                {SAMPLE_MEMBER_COUNT} <span className="font-sans text-xs text-ink-muted">(sample)</span>
              </dd>
            </div>
          </dl>

          <div className="mt-4 border-t border-line pt-4">
            <p className="text-sm text-ink-2">
              Each member pays <span className="text-xs text-ink-muted">(sample)</span>
            </p>
            <p className="mt-1 font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink">
              {formatTaka(SAMPLE_UTILITY_SHARE)}
            </p>
          </div>

          <p className="mt-4 text-sm text-ink-2">
            Fixed bills are shared equally by every member, including the manager.
          </p>

          {/* Disabled preview form: no submit handler, never calls the network. */}
          <div className="mt-6 border-t border-line pt-6">
            <fieldset
              disabled
              aria-describedby="bill-disabled-note"
              className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0"
            >
              <legend className="mb-2 p-0 text-base font-medium text-ink">Add bill</legend>
              <Field htmlFor="bill-category" label="Category">
                <select id="bill-category" className="input" defaultValue="Rent">
                  {CATEGORY_OPTIONS.map((category) => (
                    <option key={category} value={category === "Wi-Fi" ? "Wifi" : category}>
                      {category}
                    </option>
                  ))}
                </select>
              </Field>
              <Field htmlFor="bill-amount" label="Amount">
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm text-ink-muted"
                  >
                    ৳
                  </span>
                  <input
                    id="bill-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="0.00"
                    className="input pl-8 font-mono tabular-nums"
                  />
                </div>
              </Field>
              <Field htmlFor="bill-note" label="Note">
                <input id="bill-note" type="text" placeholder="Optional" className="input" />
              </Field>
              <div className="flex flex-col gap-2">
                <Button type="button" variant="secondary" disabled className="self-start">
                  Add bill
                </Button>
                <p id="bill-disabled-note" className="text-xs text-ink-muted">
                  Available when billing is connected.
                </p>
              </div>
            </fieldset>
          </div>
        </Sheet>
      </div>
    </div>
  );
}
