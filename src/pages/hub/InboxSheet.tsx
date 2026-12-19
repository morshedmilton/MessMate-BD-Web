import { useRef, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "../../api/client";
import { useAcceptInvitation, useMyInvitations, useRejectInvitation } from "../../api/invitations";
import type { Invitation } from "../../api/types";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Sheet } from "../../components/Sheet";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { formatDate } from "../../lib/dates";
import { ErrorPanel, InlineAlert, SkeletonRows, useRevealRows } from "../mess/shared";

/**
 * Invitations inbox (contract §6.2, `#invitations`). Always rendered on /hub so the top-bar inbox
 * icon can jump here. Lists pending invitations from `GET /api/invitations/my-notifications`.
 */
export function InboxSheet() {
  const query = useMyInvitations();
  const accept = useAcceptInvitation();
  const reject = useRejectInvitation();
  const reduced = usePrefersReducedMotion();
  const listRef = useRef<HTMLUListElement>(null);

  const [leavingId, setLeavingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const invitations = Array.isArray(query.data)
    ? query.data.filter((item) => item.status === "Pending")
    : [];

  useRevealRows(listRef, query.isSuccess ? "inbox" : null, reduced);

  function onAccept(invitation: Invitation) {
    setActionError(null);
    accept.mutate(invitation.id, {
      onSuccess: (result) => {
        const joined = result.invitation?.messName || invitation.messName;
        toast(`You joined ${joined}`);
        setAnnouncement(`Invitation accepted. You joined ${joined}.`);
      },
      onError: (error) => setActionError(getErrorMessage(error)),
    });
  }

  function onReject(invitation: Invitation) {
    setActionError(null);
    // The row fades out over 120ms; after the refetch it is simply gone (no height animation).
    setLeavingId(invitation.id);
    reject.mutate(invitation.id, {
      onSuccess: () => {
        setAnnouncement(`Invitation from ${invitation.messName} rejected.`);
        toast("Invitation rejected.");
      },
      onError: (error) => {
        setLeavingId(null);
        setActionError(getErrorMessage(error));
      },
    });
  }

  const acceptingId = accept.isPending ? accept.variables : undefined;
  const rejectingId = reject.isPending ? reject.variables : undefined;

  return (
    <section id="invitations" aria-label="Invitations" className="scroll-mt-20">
      <Sheet title="Invitations">
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
        <InlineAlert>{actionError}</InlineAlert>

        {query.isPending ? (
          <SkeletonRows rows={2} label="Loading invitations" />
        ) : query.isError ? (
          <ErrorPanel
            message={getErrorMessage(query.error)}
            onRetry={() => void query.refetch()}
          />
        ) : invitations.length === 0 ? (
          <EmptyState
            title="No pending invitations"
            body="When a manager invites your username, it shows up here."
          />
        ) : (
          <ul ref={listRef} className={`flex flex-col ${actionError ? "mt-3" : ""}`}>
            {invitations.map((invitation) => {
              const isAccepting = acceptingId === invitation.id;
              const isRejecting = rejectingId === invitation.id;
              const leaving = leavingId === invitation.id;
              return (
                <li
                  key={invitation.id}
                  data-reveal-row
                  className={`flex flex-wrap items-center justify-between gap-3 border-b border-line py-3 transition-opacity duration-150 ease-soft last:border-b-0 ${
                    leaving ? "opacity-0" : "opacity-100"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[15px] leading-5 font-medium text-ink">
                      {invitation.messName}
                    </p>
                    <p className="mt-1 font-mono text-xs leading-4 text-ink-muted">
                      @{invitation.invitedByUsername} invited you · {formatDate(invitation.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      disabled={isAccepting || isRejecting}
                      aria-busy={isAccepting || undefined}
                      aria-label={isAccepting ? undefined : `Accept invitation to ${invitation.messName}`}
                      onClick={() => onAccept(invitation)}
                    >
                      {isAccepting ? "Accepting…" : "Accept"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isAccepting || isRejecting}
                      aria-busy={isRejecting || undefined}
                      aria-label={isRejecting ? undefined : `Reject invitation to ${invitation.messName}`}
                      onClick={() => onReject(invitation)}
                    >
                      {isRejecting ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Sheet>
    </section>
  );
}
