import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { animate } from "animejs";
import { X } from "lucide-react";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Centered modal built on the native <dialog> element (contract §5, §9.1): showModal() supplies the
 * focus trap, Esc to close and focus return to the trigger; ::backdrop carries the solid neutral scrim.
 * Mount it to open it, unmount it to close it. The panel enters with opacity/translateY 180ms.
 */
export function Dialog({ title, onClose, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reduced = usePrefersReducedMotion();

  // Layout effect so the cleanup runs before React removes the dialog: close() then returns focus
  // to the trigger button the way a native dialog does.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const panel = panelRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    // showModal focuses the first focusable child (the close button); start in the first field instead.
    panel?.querySelector<HTMLElement>("input:not([type=hidden]), select, textarea")?.focus();
    if (reduced || !panel) return;
    const anim = animate(panel, { opacity: [0, 1], translateY: [8, 0], duration: 180, ease: "out(3)" });
    return () => {
      anim.revert();
      if (dialog.open) dialog.close();
    };
  }, [reduced]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Esc fires cancel; we close through React so the parent unmounts the dialog (a native `close`
      // event would also fire from our own cleanup's dialog.close() and close it right after mount).
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[480px] overflow-y-auto rounded-panel border border-line bg-surface p-0 text-ink shadow-pop backdrop:bg-scrim"
    >
      <div ref={panelRef} className="p-5 sm:p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="min-w-0 font-display text-xl leading-7 font-medium break-words text-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-ink-2 transition-colors duration-150 ease-soft hover:bg-surface-raised hover:text-ink"
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
