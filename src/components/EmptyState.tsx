/** Empty state: title + one honest next step. No illustration, no dead buttons (contract §10.2). */
export function EmptyState({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex flex-col gap-1 py-8">
      <p className="text-[15px] font-medium text-ink">{title}</p>
      {body ? <p className="text-sm text-ink-2">{body}</p> : null}
    </div>
  );
}
