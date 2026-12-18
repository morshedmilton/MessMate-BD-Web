const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-surface-raised text-warning",
  Approved: "text-positive",
  Rejected: "text-negative",
};

/** Quiet keycap status stamp: 24 tall, radius 6, hairline, mono 12/500, 6px dot + text label (contract §5). */
export function Stamp({ status }: { status: string }) {
  const style = STATUS_STYLES[status] ?? "bg-surface-raised text-ink-2";
  return (
    <span
      className={`inline-flex h-6 items-center gap-1 rounded-keycap border border-line px-2 font-mono text-xs font-medium ${style}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
