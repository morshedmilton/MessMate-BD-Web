import type { ReactNode } from "react";
import { KhataRule } from "./KhataRule";

interface PageHeaderProps {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
}

/**
 * Page title block: Fraunces h1 (one per page), optional mono meta line, actions on the right,
 * then the single khata rule 12px below the block and 16px above the page content (contract §5).
 */
export function PageHeader({ title, meta, actions }: PageHeaderProps) {
  return (
    <header className="mb-4">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="font-display text-[28px] leading-[1.15] font-medium break-words text-ink sm:text-4xl">
            {title}
          </h1>
          {meta ? <p className="font-mono text-xs break-words text-ink-muted">{meta}</p> : null}
        </div>
        {actions ? <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <KhataRule variant="single" />
    </header>
  );
}
