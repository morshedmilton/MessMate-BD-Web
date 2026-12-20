import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import {
  UTILITY_BILL_CATEGORIES,
  useCreateUtilityBill,
  useDeleteUtilityBill,
  useUpdateUtilityBill,
  useUtilityBills,
  type UtilityBillCategory,
  type UtilityBillDto,
} from "../../api/billing";
import { getErrorMessage } from "../../api/client";
import { useMess } from "../../api/mess";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Field } from "../../components/Field";
import { KhataRule } from "../../components/KhataRule";
import { MonthPicker } from "../../components/MonthPicker";
import { PageHeader } from "../../components/PageHeader";
import { PageTabs } from "../../components/PageTabs";
import { Sheet } from "../../components/Sheet";
import { useMonthParam } from "../../hooks/useMonthParam";
import { formatMonthLabel } from "../../lib/dates";
import { formatTaka, parseTaka } from "../../lib/money";
import { Dialog } from "../bazar/Dialog";
import { LiveError, LiveSkeleton } from "./LiveState";
import { MONTH_END_TABS } from "./M4PreviewBanner";

const CATEGORY_SET = new Set<string>(UTILITY_BILL_CATEGORIES.map((c) => c.value));

function toBillCategory(value: string): UtilityBillCategory {
  return CATEGORY_SET.has(value) ? (value as UtilityBillCategory) : "Other";
}

function categoryLabel(value: string): string {
  return UTILITY_BILL_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}

interface BillFormDialogProps {
  month: string;
  editing: UtilityBillDto | null;
  onClose: () => void;
}

function BillFormDialog({ month, editing, onClose }: BillFormDialogProps) {
  const create = useCreateUtilityBill();
  const update = useUpdateUtilityBill();
  const [category, setCategory] = useState<UtilityBillCategory>(
    editing ? toBillCategory(editing.category) : "Rent",
  );
  const [amount, setAmount] = useState(editing ? String(editing.amount) : "");
  const [note, setNote] = useState(editing?.note ?? "");
  const [amountError, setAmountError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);

  const saving = create.isPending || update.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = parseTaka(amount);
    if (parsedAmount === null) {
      setAmountError("Enter an amount in taka above 0, like 1200 or 1,200.50.");
      return;
    }
    setAmountError(undefined);
    setFormError(null);
    const trimmedNote = note.trim();

    if (editing) {
      update.mutate(
        {
          id: editing.id,
          month,
          body: {
            category,
            amount: parsedAmount,
            ...(trimmedNote ? { note: trimmedNote } : { note: "" }),
          },
        },
        {
          onSuccess: () => {
            toast("Utility bill updated.");
            onClose();
          },
          onError: (error) => setFormError(getErrorMessage(error)),
        },
      );
      return;
    }

    create.mutate(
      {
        month,
        category,
        amount: parsedAmount,
        ...(trimmedNote ? { note: trimmedNote } : {}),
      },
      {
        onSuccess: () => {
          toast("Utility bill added.");
          onClose();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog title={editing ? "Edit utility bill" : "Add utility bill"} onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field htmlFor="bill-category" label="Category">
          <select
            id="bill-category"
            className="input"
            value={category}
            onChange={(event) => setCategory(toBillCategory(event.target.value))}
          >
            {UTILITY_BILL_CATEGORIES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field
          htmlFor="bill-amount"
          label="Amount"
          hint="In taka, like 1200 or 1,200.50"
          error={amountError}
        >
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-ink-muted"
            >
              ৳
            </span>
            <input
              id="bill-amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              className="input pl-8 font-mono tabular-nums"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              aria-invalid={amountError ? true : undefined}
              aria-describedby={amountError ? "bill-amount-error" : "bill-amount-hint"}
            />
          </div>
        </Field>

        <Field htmlFor="bill-note" label="Note (optional)">
          <input
            id="bill-note"
            type="text"
            maxLength={300}
            placeholder="Meter reading, provider, or detail"
            className="input"
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>

        {formError ? (
          <p role="alert" className="flex items-start gap-2 text-sm text-negative">
            <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
            <span>{formError}</span>
          </p>
        ) : null}

        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} aria-busy={saving}>
            {saving ? "Saving…" : editing ? "Save changes" : "Add bill"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

interface DeleteBillDialogProps {
  bill: UtilityBillDto;
  month: string;
  onClose: () => void;
}

function DeleteBillDialog({ bill, month, onClose }: DeleteBillDialogProps) {
  const remove = useDeleteUtilityBill();
  const [formError, setFormError] = useState<string | null>(null);

  function handleConfirm() {
    setFormError(null);
    remove.mutate(
      { id: bill.id, month },
      {
        onSuccess: () => {
          toast("Utility bill deleted.");
          onClose();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog title="Delete utility bill?" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-ink-2">
          Remove{" "}
          <span className="font-medium text-ink">{categoryLabel(bill.category)}</span> (
          <span className="font-mono tabular-nums text-ink">{formatTaka(bill.amount)}</span>) from{" "}
          {formatMonthLabel(month)}?
        </p>

        {formError ? (
          <p role="alert" className="flex items-start gap-2 text-sm text-negative">
            <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
            <span>{formError}</span>
          </p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={remove.isPending}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleConfirm}
            disabled={remove.isPending}
            aria-busy={remove.isPending}
          >
            {remove.isPending ? "Deleting…" : "Delete bill"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

/**
 * Live bills view — mounted when ENABLE_M4_BILLING_API is true.
 * MessManager can add, edit, and delete fixed bills; Boarder sees the read-only list and total.
 */
export function BillsLive() {
  const { month } = useMonthParam();
  const { isManager } = useAuth();
  const billsQuery = useUtilityBills(month);
  const messQuery = useMess();

  const [formTarget, setFormTarget] = useState<{ open: true; bill: UtilityBillDto | null } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<UtilityBillDto | null>(null);

  const monthLabel = formatMonthLabel(month);
  const bills = billsQuery.data ?? [];
  const total = bills.reduce((sum, bill) => sum + bill.amount, 0);
  const memberCount = messQuery.data?.memberCount ?? 0;
  const perMemberShare = memberCount > 0 ? total / memberCount : null;

  return (
    <div>
      <PageHeader
        title="Utility bills"
        meta="Fixed bills are shared equally by every member."
        actions={
          <>
            <MonthPicker />
            {isManager ? (
              <Button onClick={() => setFormTarget({ open: true, bill: null })}>Add bill</Button>
            ) : null}
          </>
        }
      />
      <PageTabs label="Month end" items={MONTH_END_TABS} />

      {billsQuery.isPending ? (
        <LiveSkeleton />
      ) : billsQuery.isError ? (
        <LiveError message={getErrorMessage(billsQuery.error)} onRetry={() => void billsQuery.refetch()} />
      ) : bills.length === 0 ? (
        <Sheet>
          <EmptyState
            title="No bills recorded for this month yet"
            body={
              isManager
                ? `Add rent, gas, electricity, and other fixed bills for ${monthLabel}.`
                : `The manager adds rent, gas, electricity and the rest for ${monthLabel}.`
            }
          />
        </Sheet>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Sheet title={`Fixed bills — ${monthLabel}`} className="lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="khata-table">
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Note</th>
                  <th scope="col" className="text-right">
                    Amount
                  </th>
                  {isManager ? (
                    <th scope="col" className="text-right">
                      Actions
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {bills.map((bill) => (
                  <tr key={bill.id}>
                    <td data-label="Category" className="font-medium text-ink">
                      {categoryLabel(bill.category)}
                    </td>
                    <td data-label="Note" className="font-mono text-xs break-words text-ink-muted">
                      {bill.note || "—"}
                    </td>
                    <td data-label="Amount" className="text-right font-mono tabular-nums text-ink">
                      {formatTaka(bill.amount)}
                    </td>
                    {isManager ? (
                      <td data-label="Actions" className="text-right">
                        <span className="inline-flex flex-wrap items-center justify-end gap-2">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setFormTarget({ open: true, bill })}
                            aria-label={`Edit ${categoryLabel(bill.category)} bill`}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => setDeleteTarget(bill)}
                            aria-label={`Delete ${categoryLabel(bill.category)} bill`}
                          >
                            Delete
                          </Button>
                        </span>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={2} className="hidden pb-0 text-right text-ink sm:table-cell">
                    Total fixed bills
                  </td>
                  <td data-label="Total" className="pb-0 text-right font-mono tabular-nums text-ink">
                    {formatTaka(total)}
                  </td>
                  {isManager ? <td aria-hidden="true" className="hidden pb-0 sm:table-cell" /> : null}
                </tr>
                <tr aria-hidden="true">
                  <td colSpan={isManager ? 4 : 3} className="rule-cell">
                    <KhataRule variant="double" />
                  </td>
                </tr>
              </tfoot>
              </table>
            </div>
          </Sheet>

          <Sheet title="Split equally">
            <dl className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-sm text-ink-2">Total fixed bills</dt>
                <dd className="text-right font-mono text-sm tabular-nums text-ink">
                  {formatTaka(total)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-sm text-ink-2">Members</dt>
                <dd className="text-right font-mono text-sm tabular-nums text-ink">
                  {memberCount > 0 ? memberCount : "—"}
                </dd>
              </div>
            </dl>

            <div className="mt-4 border-t border-line pt-4">
              <p className="text-sm text-ink-2">Each member pays</p>
              <p className="mt-1 font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink">
                {perMemberShare !== null ? formatTaka(perMemberShare) : "—"}
              </p>
            </div>

            <p className="mt-4 text-sm text-ink-2">
              Fixed bills are divided equally across every member in the mess, including the manager.
            </p>
          </Sheet>
        </div>
      )}

      {formTarget ? (
        <BillFormDialog
          month={month}
          editing={formTarget.bill}
          onClose={() => setFormTarget(null)}
        />
      ) : null}

      {deleteTarget ? (
        <DeleteBillDialog
          bill={deleteTarget}
          month={month}
          onClose={() => setDeleteTarget(null)}
        />
      ) : null}
    </div>
  );
}
