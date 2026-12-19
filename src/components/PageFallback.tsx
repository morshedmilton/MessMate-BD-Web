/** Static loading placeholder: reserved-height bars in --surface-raised, no shimmer/pulse (contract §5). */
export function PageFallback() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="h-9 w-48 rounded-control bg-surface-raised" />
        <div className="h-px w-full bg-line" />
        <div className="h-36 w-full rounded-panel bg-surface-raised" />
        <div className="h-9 w-full rounded-control bg-surface-raised" />
        <div className="h-9 w-full rounded-control bg-surface-raised" />
        <div className="h-9 w-full rounded-control bg-surface-raised" />
      </div>
    </div>
  );
}
