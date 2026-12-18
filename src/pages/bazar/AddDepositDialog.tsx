import { useState, type FormEvent } from "react";
import { AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useCreateDeposit } from "../../api/bazar";
import { getErrorMessage } from "../../api/client";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { todayISO } from "../../lib/dates";
import { parseTaka } from "../../lib/money";
import { Dialog } from "./Dialog";

interface FormErrors {
  amount?: string;
  date?: string;
}

/** "Add deposit" dialog (contract §6.6, §9.2): any member records a deposit in their own name; Pending until approved. */
export function AddDepositDialog({ onClose }: { onClose: () => void }) {
  const create = useCreateDeposit();
  const [amount, setAmount] = useState("");
  const [depositDate, setDepositDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const saving = create.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedAmount = parseTaka(amount);
    const nextErrors: FormErrors = {};
    if (parsedAmount === null) nextErrors.amount = "Enter an amount in taka above 0, like 6000 or 2,250.50.";
    if (!depositDate) nextErrors.date = "Pick the date the money was handed over.";
    setErrors(nextErrors);
    setFormError(null);
    if (Object.keys(nextErrors).length > 0 || parsedAmount === null) return;

    create.mutate(
      { amount: parsedAmount, depositDate, note: note.trim() },
      {
        onSuccess: () => {
          toast("Deposit saved. Waiting for approval.");
          onClose();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog title="Add deposit" onClose={onClose}>
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <p className="text-sm text-ink-2">Deposits are recorded under your name. Unequal amounts are fine.</p>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field htmlFor="deposit-amount" label="Amount" hint="In taka, like 6000 or 2,250.50" error={errors.amount}>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-ink-muted"
              >
                ৳
              </span>
              <input
                id="deposit-amount"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                className="input pl-8 font-mono tabular-nums"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-invalid={errors.amount ? true : undefined}
                aria-describedby={errors.amount ? "deposit-amount-error" : "deposit-amount-hint"}
              />
            </div>
          </Field>
          <Field htmlFor="deposit-date" label="Deposit date" error={errors.date}>
            <input
              id="deposit-date"
              type="date"
              className="input"
              value={depositDate}
              onChange={(event) => setDepositDate(event.target.value)}
              aria-invalid={errors.date ? true : undefined}
              aria-describedby={errors.date ? "deposit-date-error" : undefined}
            />
          </Field>
        </div>

        <Field htmlFor="deposit-note" label="Note" hint="Optional">
          <input
            id="deposit-note"
            type="text"
            maxLength={200}
            placeholder="Advance for December"
            className="input"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            aria-describedby="deposit-note-hint"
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
            {saving ? "Saving…" : "Save deposit"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
