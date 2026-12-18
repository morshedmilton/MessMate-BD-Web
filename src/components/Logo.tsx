import { Link } from "react-router-dom";

/** Flat ৳ glyph in a 24px hairline square (radius 6) + Fraunces 500 wordmark (contract §3.4). */
export function Logo({ to = "/hub" }: { to?: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2 rounded-control">
      <span
        aria-hidden="true"
        className="grid h-6 w-6 shrink-0 place-items-center rounded-keycap border border-line-strong font-display text-base font-medium leading-none text-ink"
      >
        ৳
      </span>
      <span className="font-display text-lg font-medium leading-none text-ink">MessMate BD</span>
    </Link>
  );
}
