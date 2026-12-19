import { Link, useLocation } from "react-router-dom";
import { EmptyState } from "./EmptyState";
import { PageHeader } from "./PageHeader";

// Tab titles for the pages that need a joined mess (matches each page's own PageHeader).
const TAB_TITLES: Record<string, string> = {
  "/meals": "Meals",
  "/bazar": "Bazar",
  "/deposits": "Deposits",
  "/bills": "Utility bills",
  "/statement": "Monthly statement",
};

/**
 * Shown when the user is logged in but has not joined a mess yet (e.g. a pending invitation).
 * Instead of bouncing every tab back to /hub, the tab keeps its own title and shows an honest
 * "No records found" state. Invitations live on the Mess Hub and in the top notification bell.
 */
export function NoMessRecords() {
  const location = useLocation();
  const title = TAB_TITLES[location.pathname] ?? "Records";

  return (
    <div>
      <PageHeader title={title} />
      <EmptyState
        title="No records found"
        body="You have not joined a mess yet. Accept an invitation from the Mess Hub or the notification bell, and this mess's records will show up here."
      />
      <Link to="/hub" className="btn btn-secondary btn-sm">
        Go to Mess Hub
      </Link>
    </div>
  );
}
