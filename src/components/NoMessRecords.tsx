import { Link, useLocation } from "react-router-dom";
import { readCachedMess, useAuth } from "../auth/AuthContext";
import { EmptyState } from "./EmptyState";
import { PageHeader } from "./PageHeader";
import { Sheet } from "./Sheet";

// Tab titles for pages that need a joined mess (matches each page's own PageHeader).
const TAB_TITLES: Record<string, string> = {
  "/meals": "Meals",
  "/bazar": "Bazar",
  "/deposits": "Deposits",
  "/bills": "Utility bills",
  "/statement": "Monthly statement",
};

/**
 * Shown when a user is logged in but does not belong to a mess yet (or was removed).
 * Keeps the tab's own title, surfaces a warm removed banner if they previously belonged
 * to a mess, and never renders a dead "Try again" button.
 */
export function NoMessRecords() {
  const location = useLocation();
  const { user } = useAuth();
  const title = TAB_TITLES[location.pathname] ?? "Records";
  const cachedMess = user ? readCachedMess(user.userId) : null;

  return (
    <div>
      <PageHeader title={title} />
      {cachedMess ? (
        <div className="max-w-[640px]">
          <Sheet className="border-l-4 border-l-accent bg-accent-soft">
            <h2 className="font-display text-lg leading-6 font-medium text-ink">
              Removed from {cachedMess.messName}
            </h2>
            <p className="mt-2 text-sm leading-5 text-ink-2">
              You have been removed from {cachedMess.messName}. Contact {cachedMess.managerName} to
              rejoin, or accept a new invitation / create a new mess.
            </p>
            <div className="mt-4">
              <Link to="/hub" className="btn btn-primary btn-sm">
                Go to Mess Hub
              </Link>
            </div>
          </Sheet>
        </div>
      ) : (
        <div>
          <EmptyState
            title="No records found"
            body="You have not joined a mess yet. Accept an invitation from the Mess Hub or the notification bell, and this mess's records will show up here."
          />
          <Link to="/hub" className="btn btn-secondary btn-sm">
            Go to Mess Hub
          </Link>
        </div>
      )}
    </div>
  );
}
