import { Link, useLocation } from "react-router-dom";

interface TabItem {
  to: string;
  label: string;
}

/**
 * Page-level tabs as real links (contract §5, §9.1): active = --ink text + 2px --accent underline,
 * aria-current="page". The current query string (?month=) is carried across tabs.
 */
export function PageTabs({ items, label = "Section" }: { items: TabItem[]; label?: string }) {
  const location = useLocation();
  return (
    <nav aria-label={label} className="mb-6 flex flex-wrap items-center gap-6">
      {items.map((item) => {
        const active = location.pathname === item.to;
        return (
          <Link
            key={item.to}
            to={{ pathname: item.to, search: location.search }}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 pb-2 text-sm font-medium transition-colors duration-150 ease-soft ${
              active ? "border-accent text-ink" : "border-transparent text-ink-2 hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
