import { AlertCircle } from "lucide-react";
import type { Bazar } from "../../api/types";
import { Button } from "../../components/Button";
import { formatTaka } from "../../lib/money";
import { Dialog } from "./Dialog";

interface ConfirmApproveDialogProps {
  row: Bazar;
  pending: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Money-affecting confirm before approving a PersonalPocket entry (contract §6.5, §9.3):
 * names the amount and the automatic deposit credit the approval creates.
 */
export function ConfirmApproveDialog({ row, pending, error, onCancel, onConfirm }: ConfirmApproveDialogProps) {
  const amount = formatTaka(row.amount);
  return (
    <Dialog title={`Approve ${amount} from ${row.buyerName}'s pocket?`} onClose={onCancel}>
      <p className="text-sm break-words text-ink-2">
        The bazar total goes up by {amount}, and {amount} is added to {row.buyerName}&apos;s deposit
        automatically.
      </p>
      <p className="mt-2 font-mono text-xs break-words text-ink-muted">{row.itemsDescription}</p>

      {error ? (
        <p role="alert" className="mt-4 flex items-start gap-2 text-sm text-negative">
          <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
        <Button onClick={onConfirm} disabled={pending} aria-busy={pending}>
          {pending ? "Approving…" : "Approve and credit deposit"}
        </Button>
      </div>
    </Dialog>
  );
}
