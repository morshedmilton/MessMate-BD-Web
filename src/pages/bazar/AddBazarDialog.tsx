import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useCreateBazar } from "../../api/bazar";
import { getErrorMessage } from "../../api/client";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { todayISO } from "../../lib/dates";
import { parseTaka } from "../../lib/money";
import { Dialog } from "./Dialog";

type PaidFrom = "MessFund" | "PersonalPocket";

const PAID_FROM_OPTIONS: { value: PaidFrom; label: string; helper: string; ember?: boolean }[] = [
  { value: "MessFund", label: "Mess fund", helper: "Cash taken from the mess fund." },
  {
    value: "PersonalPocket",
    label: "Personal pocket",
    helper: "You paid yourself. Once the manager approves, the same amount is credited to your deposit.",
    ember: true,
  },
];

interface FormErrors {
  date?: string;
  items?: string;
  amount?: string;
}

/** "Add bazar entry" dialog (contract §6.5, §9.2): every member can add; the server stores it as Pending. */
export function AddBazarDialog({ onClose }: { onClose: () => void }) {
  const create = useCreateBazar();
  const [expenseDate, setExpenseDate] = useState(todayISO());
  const [items, setItems] = useState("");
  const [amount, setAmount] = useState("");
  const [paidFrom, setPaidFrom] = useState<PaidFrom>("MessFund");
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const saving = create.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedItems = items.trim();
    const parsedAmount = parseTaka(amount);
    const nextErrors: FormErrors = {};
    if (!expenseDate) nextErrors.date = "Pick the date of the purchase.";
    if (!trimmedItems) nextErrors.items = "Say what was bought.";
    if (parsedAmount === null) nextErrors.amount = "Enter an amount in taka above 0, like 1200 or 1,200.50.";
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0 || parsedAmount === null) return;

    create.mutate(
      { expenseDate, itemsDescription: trimmedItems, amount: parsedAmount, paidFrom },
      {
        onSuccess: () => {
          toast("Bazar entry saved. Waiting for approval.");
          onClose();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog title="Add bazar entry" onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field htmlFor="bazar-date" label="Expense date" error={errors.date}>
            <input
              id="bazar-date"
              type="date"
              className="input"
              value={expenseDate}
              onChange={(event) => setExpenseDate(event.target.value)}
              aria-invalid={errors.date ? true : undefined}
              aria-describedby={errors.date ? "bazar-date-error" : undefined}
            />
          </Field>
          <Field htmlFor="bazar-amount" label="Amount" hint="In taka, like 1200 or 1,200.50" error={errors.amount}>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-ink-muted"
              >
                ৳
              </span>
              <input
                id="bazar-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                className="input pl-8 font-mono tabular-nums"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-invalid={errors.amount ? true : undefined}
                aria-describedby={errors.amount ? "bazar-amount-error" : "bazar-amount-hint"}
              />
            </div>
          </Field>
        </div>

        <Field htmlFor="bazar-items" label="Items" error={errors.items}>
          <input
            id="bazar-items"
            type="text"
            maxLength={500}
            placeholder="What was bought"
            className="input"
            value={items}
            onChange={(event) => setItems(event.target.value)}
            aria-invalid={errors.items ? true : undefined}
            aria-describedby={errors.items ? "bazar-items-error" : undefined}
          />
        </Field>

        <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
          <legend className="p-0 text-sm font-medium text-ink-2">Paid from</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {PAID_FROM_OPTIONS.map((option) => {
              const selected = paidFrom === option.value;
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-control border p-3 transition-colors duration-150 ease-soft ${
                    selected ? "border-accent bg-accent-soft" : "border-line-strong bg-surface hover:bg-surface-raised"
                  }`}
                >
                  <input
                    type="radio"
                    name="bazar-paid-from"
                    value={option.value}
                    checked={selected}
                    onChange={() => setPaidFrom(option.value)}
                    className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                  />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex items-center gap-2 text-sm font-medium text-ink">
                      {option.ember ? (
                        <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      ) : null}
                      {option.label}
                    </span>
                    <span className="text-sm text-ink-2">{option.helper}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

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
            {saving ? "Saving…" : "Save entry"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
