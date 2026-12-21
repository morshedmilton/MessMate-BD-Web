import { Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  FileText,
  Home,
  Inbox,
  Info,
  LogOut,
  Menu,
  ReceiptText,
  ShoppingBasket,
  UtensilsCrossed,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMyInvitations } from "../api/invitations";
import { useMealOffRequests } from "../api/meals";
import { useMess } from "../api/mess";
import { useAuth } from "../auth/AuthContext";
import { Logo } from "./Logo";
import { NotificationsPanel } from "./NotificationsPanel";
import { PageFallback } from "./PageFallback";
import { SkipLink } from "./SkipLink";
import { ThemeToggle } from "./ThemeToggle";

interface NavItem {
  to: string;
  label: string;
  Icon: LucideIcon;
}

// Primary navigation: 6 items in 4 groups (contract §3.3).
const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  { label: "Mess", items: [{ to: "/hub", label: "Mess hub", Icon: Home }] },
  { label: "Daily", items: [{ to: "/meals", label: "Meals", Icon: UtensilsCrossed }] },
  {
    label: "Ledger",
    items: [
      { to: "/bazar", label: "Bazar", Icon: ShoppingBasket },
      { to: "/deposits", label: "Deposits", Icon: Wallet },
    ],
  },
  {
    label: "Month end",
    items: [
      { to: "/bills", label: "Bills", Icon: ReceiptText },
      { to: "/statement", label: "Statement", Icon: FileText },
    ],
  },
  {
    label: "Project",
    items: [{ to: "/about", label: "About", Icon: Info }],
  },
];

const PAGE_CONTEXT: Record<string, string> = {
  "/hub": "Mess hub",
  "/meals": "Meals",
  "/bazar": "Bazar",
  "/deposits": "Deposits",
  "/bills": "Utility bills",
  "/statement": "Monthly statement",
  "/about": "About",
};

function initials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function SidebarContent({ onNavigate, onClose }: { onNavigate?: () => void; onClose?: () => void }) {
  const { user, logout } = useAuth();

  return (
    <>
      <div className="flex h-14 items-center justify-between pl-6 pr-3">
        <Logo />
        {onClose ? (
          <button
            type="button"
            className="btn btn-ghost btn-sm w-9 px-0"
            aria-label="Close menu"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 pb-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mt-6 mb-2 px-3 font-mono text-xs text-ink-muted">{group.label}</p>
            <ul className="flex flex-col gap-0.5">
              {group.items.map(({ to, label, Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `relative flex h-9 items-center gap-2 rounded-control px-3 text-sm font-medium transition-colors duration-150 ease-soft ${
                        isActive
                          ? "bg-surface-raised text-ink shadow-[var(--highlight-inset)]"
                          : "text-ink-2 hover:bg-surface-raised hover:text-ink"
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive ? (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-accent"
                          />
                        ) : null}
                        <Icon size={18} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                        {label}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-line p-3">
        {user ? (
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-raised font-mono text-xs font-medium text-ink-2"
            >
              {initials(user.fullName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{user.fullName}</p>
              <p className="truncate font-mono text-xs text-ink-muted">@{user.username}</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm w-9 px-0"
              aria-label="Log out"
              onClick={logout}
            >
              <LogOut size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </>
  );
}

/**
 * Authed app shell (contract §3.3): 256px sidebar on ≥1024px, 56px top bar, left drawer below 1024px.
 * The drawer traps focus, closes on Esc, and returns focus to the menu button.
 */
export function AppShell({ children }: { children?: ReactNode }) {
  const location = useLocation();
  const { user, isManager } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const bellButtonRef = useRef<HTMLButtonElement>(null);
  const inMess = user?.messId != null;
  useMess(inMess);
  const { data: invitations } = useMyInvitations();
  const { data: mealOffRequests } = useMealOffRequests(isManager && inMess);

  // Defensive: a misrouted /api response (e.g. an SPA fallback page) is not a list of invitations.
  const pendingInviteCount = Array.isArray(invitations)
    ? invitations.filter((item) => item.status === "Pending").length
    : 0;
  const pendingMealOffCount =
    isManager && inMess && Array.isArray(mealOffRequests)
      ? mealOffRequests.filter((item) => item.status === "Pending").length
      : 0;
  const pendingCount = pendingInviteCount + pendingMealOffCount;
  const contextLabel = PAGE_CONTEXT[location.pathname] ?? "";

  // Close the drawer and the invitations panel whenever the route changes.
  useEffect(() => {
    setDrawerOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  // Focus trap for the mobile drawer.
  useEffect(() => {
    if (!drawerOpen) return;
    const drawer = drawerRef.current;
    const trigger = menuButtonRef.current;
    if (!drawer) return;

    const focusables = () =>
      Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null);

    focusables()[0]?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setDrawerOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusables();
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      trigger?.focus();
    };
  }, [drawerOpen]);

  return (
    <div className="min-h-dvh bg-bg">
      <SkipLink />

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-surface-deep lg:flex">
        <SidebarContent />
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col lg:pl-64">
        {/* Top bar: 56px */}
        <header className="sticky top-0 z-30 flex h-14 min-w-0 items-center justify-between gap-2 border-b border-line bg-bg px-4 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <button
              ref={menuButtonRef}
              type="button"
              className="btn btn-ghost btn-sm w-9 px-0 lg:hidden"
              aria-label="Open menu"
              aria-expanded={drawerOpen}
              aria-controls={drawerOpen ? "mobile-nav" : undefined}
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <span className="truncate text-sm font-medium text-ink">{contextLabel}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              ref={bellButtonRef}
              type="button"
              className="btn btn-ghost btn-sm px-2"
              aria-label={pendingCount > 0 ? `Notifications, ${pendingCount} pending` : "Notifications"}
              aria-expanded={notificationsOpen}
              aria-controls={notificationsOpen ? "notifications-panel" : undefined}
              onClick={() => setNotificationsOpen((open) => !open)}
            >
              <Inbox size={18} strokeWidth={1.5} aria-hidden="true" />
              {pendingCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-keycap bg-accent-soft px-1.5 font-mono text-xs font-medium text-accent"
                >
                  {pendingCount}
                </span>
              ) : null}
            </button>
            <ThemeToggle />
          </div>

          {notificationsOpen ? (
            <NotificationsPanel
              id="notifications-panel"
              triggerRef={bellButtonRef}
              onClose={() => setNotificationsOpen(false)}
            />
          ) : null}
        </header>

        <main
          id="content"
          className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          <Suspense fallback={<PageFallback />}>
            {children ?? <Outlet />}
          </Suspense>
        </main>
      </div>

      {/* Mobile drawer (< 1024px) */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-scrim"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <div
            id="mobile-nav"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface-deep"
          >
            <SidebarContent onNavigate={() => setDrawerOpen(false)} onClose={() => setDrawerOpen(false)} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
