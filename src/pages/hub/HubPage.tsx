import { PageHeader } from "../../components/PageHeader";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";

/** /hub — Mess Hub (M1). Placeholder shell; roster, invites and inbox are built in the hub pass. */
export default function HubPage() {
  useDocumentTitle("Mess hub");
  return (
    <div>
      <PageHeader title="Mess hub" meta="Roster, invites and the invitations inbox" />
      <p className="text-sm text-ink-2">
        The mess hub is built in the hub pass: create or edit a mess, the member roster, username
        search, invite links and the invitations inbox.
      </p>
    </div>
  );
}
