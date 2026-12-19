import { AlertCircle } from "lucide-react";
import { Button } from "../../components/Button";

/** Static skeleton rows at final row height (no shimmer/pulse) for the live M4 paths. */
export function LiveSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="rounded-panel border border-line bg-surface p-6">
      <div aria-hidden="true" className="flex flex-col gap-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-9 w-full rounded-control bg-surface-raised" />
        ))}
      </div>
    </div>
  );
}

export function LiveError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-panel border border-line bg-surface p-6">
      <p className="flex items-start gap-2 text-sm text-negative">
        <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
        <span>{message}</span>
      </p>
      <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
