import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, X } from "lucide-react";
import { animate, stagger } from "animejs";
import { Button } from "../../components/Button";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

/**
 * Track-B local UI primitives shared by the Mess hub, /invite/:token and Meals pages.
 * They live under src/pages/mess/** so the shared src/components and src/motion folders stay
 * untouched while tracks are built in parallel. Promote them to src/components / src/motion
 * when the branches are reconciled.
 */

export function initials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

/** 28px initials circle in --surface-raised (contract §6.2 roster rows). */
export function InitialsAvatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-raised font-mono text-xs font-medium text-ink-2"
    >
      {initials(name)}
    </span>
  );
}

/** Form-level error region: role="alert", AlertCircle 16px, --negative text (contract §6.1, §9.2). */
export function InlineAlert({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-control border border-negative bg-surface px-3 py-2 text-sm leading-5 text-negative"
    >
      <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** Static skeleton rows at final row height (36px): no shimmer, no pulse (contract §5). */
export function SkeletonRows({ rows = 3, label = "Loading" }: { rows?: number; label?: string }) {
  return (
    <div role="status" aria-busy="true" aria-label={label} className="flex flex-col gap-2">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} aria-hidden="true" className="h-9 w-full rounded-control bg-surface-raised" />
      ))}
    </div>
  );
}

/** Error panel with the server message verbatim and one "Try again" action (contract §6.2). */
export function ErrorPanel({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface-raised p-4"
    >
      <p className="flex items-start gap-2 text-sm leading-5 text-negative">
        <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-0.5 shrink-0" />
        <span className="min-w-0 break-words">{message}</span>
      </p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}

/**
 * Centered dialog (contract §5): max-width 480, radius 20, --surface, hairline, --shadow-float
 * in light theme; solid-neutral scrim (not blurred). Traps focus, Esc closes, focus returns to
 * the trigger, aria-modal + labelled by its title. Entrance: opacity + translateY 8px, 180ms.
 */
export function Dialog({ open, onClose, title, children }: DialogProps) {
  const reduced = usePrefersReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      panel
        ? Array.from(
            panel.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => el.offsetParent !== null)
        : [];

    const firstField = panel?.querySelector<HTMLElement>(
      "input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    );
    (firstField ?? focusables()[0] ?? panel)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        panel?.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    const animation =
      !reduced && panel
        ? animate(panel, { opacity: [0, 1], translateY: [8, 0], duration: 180, ease: "out(3)" })
        : null;

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      animation?.revert();
      previous?.focus();
    };
  }, [open, reduced]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-scrim" aria-hidden="true" onClick={() => onCloseRef.current()} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[calc(100dvh-32px)] w-full max-w-[480px] overflow-y-auto rounded-panel border border-line bg-surface p-6 shadow-pop"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="min-w-0 font-display text-xl leading-7 font-medium break-words text-ink">
            {title}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm -mr-2 w-9 shrink-0 px-0"
            aria-label="Close dialog"
            onClick={() => onCloseRef.current()}
          >
            <X size={16} strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Motion signature 1 — staggered ledger reveal (contract §7.3): the first 6 rows in `ref` enter
 * with opacity 0→1, translateY 8px→0, 180ms out(3), stagger(45). Runs once per `key` (mount or
 * month change), never on refetch. `key === null` means the list is not ready yet.
 * Reduced motion renders rows at their final state. Cleanup reverts (StrictMode safe).
 */
export function useRevealRows(
  ref: RefObject<HTMLElement | null>,
  key: string | null,
  reduced: boolean,
): void {
  const lastKey = useRef<string | null>(null);

  useEffect(() => {
    if (!key) return;
    if (reduced) {
      lastKey.current = key;
      return;
    }
    if (lastKey.current === key) return;
    const container = ref.current;
    if (!container) return;
    const rows = Array.from(container.querySelectorAll<HTMLElement>("[data-reveal-row]")).slice(0, 6);
    if (rows.length === 0) return;
    lastKey.current = key;
    const animation = animate(rows, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 180,
      ease: "out(3)",
      delay: stagger(45),
    });
    return () => {
      animation.revert();
      if (lastKey.current === key) lastKey.current = null;
    };
  }, [key, reduced, ref]);
}

/**
 * Motion signature 3 — counter tween (contract §7.3): plain object animated 440ms out(3),
 * starting from the previously displayed value. The tweening span is aria-hidden with an sr-only
 * final value beside it; reduced motion renders the final value instantly.
 * Pass a stable `format` (module-level function) so the effect does not restart.
 */
export function CountUp({
  value,
  format,
  className = "",
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const liveRef = useRef<HTMLSpanElement>(null);
  const shownRef = useRef(0);

  useEffect(() => {
    const el = liveRef.current;
    if (!el) return;
    const from = shownRef.current;
    if (reduced || from === value) {
      shownRef.current = value;
      el.textContent = format(value);
      return;
    }
    const counter = { value: from };
    const animation = animate(counter, {
      value,
      duration: 440,
      ease: "out(3)",
      onUpdate: () => {
        shownRef.current = counter.value;
        el.textContent = format(counter.value);
      },
      onComplete: () => {
        shownRef.current = value;
        el.textContent = format(value);
      },
    });
    return () => {
      animation.cancel();
    };
  }, [value, format, reduced]);

  return (
    <span className={className}>
      <span aria-hidden="true" ref={liveRef}>
        {format(value)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
