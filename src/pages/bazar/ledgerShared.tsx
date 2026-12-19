import { useEffect, useRef, type RefObject } from "react";
import { animate, stagger } from "animejs";
import { AlertCircle } from "lucide-react";
import { Button } from "../../components/Button";
import { Stamp } from "../../components/Stamp";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";

// Small pieces shared by the Bazar and Deposits pages (ledger tabs, motion, states).

export const LEDGER_TABS = [
  { to: "/bazar", label: "Bazar" },
  { to: "/deposits", label: "Deposits" },
];

/** Count formatter for SummaryStat (keeps counts whole while the counter tweens). */
export const countFormat = (value: number): string => String(Math.round(value));

interface CountUpProps {
  value: number;
  format: (value: number) => string;
}

/**
 * Counter tween for summary figures (contract §7.3 signature 3): anime.js on a plain object,
 * 440ms out(3), starting from the previous displayed value (0 on first load). The tweening span is
 * aria-hidden; an sr-only span always holds the final formatted value. Reduced motion: final value at once.
 */
export function CountUp({ value, format }: CountUpProps) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const displayedRef = useRef(0);
  const formatRef = useRef(format);
  formatRef.current = format;
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = spanRef.current;
    const from = displayedRef.current;
    if (reduced || from === value) {
      displayedRef.current = value;
      if (el) el.textContent = formatRef.current(value);
      return;
    }
    const counter = { value: from };
    const anim = animate(counter, {
      value,
      duration: 440,
      ease: "out(3)",
      onUpdate: () => {
        displayedRef.current = counter.value;
        if (el) el.textContent = formatRef.current(counter.value);
      },
      onComplete: () => {
        displayedRef.current = value;
        if (el) el.textContent = formatRef.current(value);
      },
    });
    return () => {
      anim.revert();
      displayedRef.current = from;
    };
  }, [value, reduced]);

  return (
    <>
      <span ref={spanRef} aria-hidden="true">
        {format(value)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </>
  );
}

interface SummaryStatProps {
  label: string;
  value: number;
  format: (value: number) => string;
}

/** One compact summary figure: label above, mono figure below (contract §6.4-6.6). */
export function SummaryStat({ label, value, format }: SummaryStatProps) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="font-mono text-2xl leading-[1.05] font-medium tabular-nums text-ink">
        <CountUp value={value} format={format} />
      </dd>
    </div>
  );
}

/**
 * The shared Stamp plus the Pending → Approved/Rejected settle (contract §7.3 signature 2):
 * opacity, translateY and scale over 160ms out(3); the wrapper also fades the stamp text colour
 * (140ms) so the dot and label ease to --positive / --negative. Reduced motion: instant swap.
 */
export function AnimatedStamp({ status }: { status: string }) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const previousRef = useRef(status);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (previousRef.current === status) return;
    previousRef.current = status;
    if (reduced || !wrapperRef.current) return;
    const anim = animate(wrapperRef.current, {
      opacity: [0.5, 1],
      translateY: [2, 0],
      scale: [0.97, 1],
      duration: 160,
      ease: "out(3)",
    });
    return () => {
      anim.revert();
    };
  }, [status, reduced]);

  return (
    <span ref={wrapperRef} className="inline-flex [&>span]:transition-colors [&>span]:duration-150 [&>span]:ease-soft">
      <Stamp status={status} />
    </span>
  );
}

/** "Auto-credited" ember keycap; enters with opacity/translateY 180ms when a PersonalPocket row is approved. */
export function AutoCreditTag({ animateIn = false }: { animateIn?: boolean }) {
  const tagRef = useRef<HTMLSpanElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!animateIn || reduced || !tagRef.current) return;
    const anim = animate(tagRef.current, { opacity: [0, 1], translateY: [4, 0], duration: 180, ease: "out(3)" });
    return () => {
      anim.revert();
    };
  }, [animateIn, reduced]);

  return (
    <span
      ref={tagRef}
      className="inline-flex h-6 items-center gap-2 rounded-keycap border border-line px-2 font-mono text-xs font-medium text-ink-2"
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-accent" />
      Auto-credited
    </span>
  );
}

/** Static skeleton rows at final row height — no shimmer, no pulse (contract §5). */
export function LedgerSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-busy="true" aria-label="Loading" className="rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
      <div aria-hidden="true" className="flex flex-col gap-3">
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className="h-9 w-full rounded-control bg-surface-raised" />
        ))}
      </div>
    </div>
  );
}

/** Error panel with the plain server/network message and one retry (contract §4, §9.3). */
export function LedgerError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-panel border border-line bg-surface p-5 shadow-card sm:p-6">
      <p className="flex items-start gap-2 text-sm text-negative">
        <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" className="mt-1 shrink-0" />
        <span>{message}</span>
      </p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

/**
 * Staggered ledger reveal (contract §7.3 signature 1): the first 6 rows marked `data-reveal` inside the
 * returned tbody ref fade and rise once per revealKey (the month); refetches of the same month do not replay.
 * Rows are already at their final state in CSS, so nothing is hidden if JS or motion is off.
 */
export function useRevealRows<T extends HTMLElement>(revealKey: string | null): RefObject<T | null> {
  const containerRef = useRef<T>(null);
  const lastKeyRef = useRef<string | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    if (!revealKey || lastKeyRef.current === revealKey || reduced) {
      if (!reduced) lastKeyRef.current = revealKey;
      return;
    }
    lastKeyRef.current = revealKey;
    const container = containerRef.current;
    if (!container) return;
    const rows = Array.from(container.querySelectorAll<HTMLElement>("tr[data-reveal]")).slice(0, 6);
    if (rows.length === 0) return;
    const anim = animate(rows, {
      opacity: [0, 1],
      translateY: [8, 0],
      duration: 180,
      ease: "out(3)",
      delay: stagger(45),
    });
    return () => {
      anim.revert();
      lastKeyRef.current = null; // StrictMode remount replays the reveal; a real unmount does not care.
    };
  }, [revealKey, reduced]);

  return containerRef;
}
