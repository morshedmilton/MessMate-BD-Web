import type { ReactNode } from "react";

interface SheetProps {
  title?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Khata sheet / panel: --surface, hairline, radius 20, padding 24 (contract §5). */
export function Sheet({ title, actions, children, className = "" }: SheetProps) {
  return (
    <section className={`min-w-0 rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6 ${className}`.trim()}>
      {title || actions ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {title ? <h2 className="min-w-0 font-display text-xl leading-7 font-medium break-words text-ink">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}
