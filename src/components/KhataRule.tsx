/**
 * The khata rule — the product's signature detail (contract §2, §5).
 * ONE recipe for the whole app; nothing else may draw it.
 *   single: 1px solid --accent at 100% opacity (under page titles and table headers)
 *   double: 1px line / 2px gap / 1px line (under total rows)
 */
export function KhataRule({ variant }: { variant: "single" | "double" }) {
  if (variant === "single") {
    return <div aria-hidden="true" className="h-px w-full bg-accent" />;
  }
  return <div aria-hidden="true" className="box-border h-1 w-full border-y border-accent bg-transparent" />;
}
