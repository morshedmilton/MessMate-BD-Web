import { useEffect, useRef, useState, type RefObject } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getErrorMessage } from "../api/client";
import { useAcceptInvitation, useMyInvitations, useRejectInvitation } from "../api/invitations";
import type { Invitation } from "../api/types";
import { formatDate } from "../lib/dates";
import { Button } from "./Button";

interface NotificationsPanelProps {
  id: string;
  /** The bell button: clicks on it toggle the panel, they are not "outside". */
  triggerRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

/**
 * Top-bar invitations dropdown. Mounted only while open and absolutely positioned inside the
 * sticky header, so it floats over the page instead of pushing content. Closes on outside click
 * or Escape (focus goes back to the bell).
 */
export function NotificationsPanel({ id, triggerRef, onClose }: NotificationsPanelProps) {
  const navigate = useNavigate();
  const query = useMyInvitations();
  const accept = useAcceptInvitation();
  const reject = useRejectInvitation();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const [actionError, setActionError] = useState<string | null>(null);
  // Rejected rows stay hidden until the refetched list no longer contains them.
  const [leavingIds, setLeavingIds] = useState<number[]>([]);

  useEffect(() => {
    const panel = panelRef.current;
    panel?.focus();

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target instanceof Node ? event.target : null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (triggerRef.current?.contains(target)) return;
      onCloseRef.current();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      onCloseRef.current();
      triggerRef.current?.focus();
    };

    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [triggerRef]);

  // Defensive: a misrouted /api response is not a list of invitations.
  const invitations = Array.isArray(query.data)
    ? query.data.filter((item) => item.status === "Pending" && !leavingIds.includes(item.id))
    : [];

  function onAccept(invitation: Invitation) {
    setActionError(null);
    accept.mutate(invitation.id, {
      onSuccess: (result) => {
        const joined = result.invitation?.messName || invitation.messName;
        toast(`You joined ${joined}`);
        onCloseRef.current();
        navigate("/hub");
      },
      onError: (error) => setActionError(getErrorMessage(error)),
    });
  }

  function onReject(invitation: Invitation) {
    setActionError(null);
    setLeavingIds((ids) => [...ids, invitation.id]);
    reject.mutate(invitation.id, {
      onSuccess: () => toast("Invitation declined."),
      onError: (error) => {
        setLeavingIds((ids) => ids.filter((itemId) => itemId !== invitation.id));
        setActionError(getErrorMessage(error));
      },
    });
  }

  const busy = accept.isPending || reject.isPending;

  return (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-label="Invitations"
      tabIndex={-1}
      className="absolute top-full right-2 z-50 mt-1 w-[min(22rem,calc(100vw-1rem))] rounded-card border border-line bg-surface p-3 shadow-pop outline-none sm:right-6 lg:right-8"
    >
      <h2 className="px-1 pb-2 font-display text-base leading-6 font-medium text-ink">Invitations</h2>

      {actionError ? (
        <p
          role="alert"
          className="mb-2 rounded-control border border-negative bg-surface px-3 py-2 text-sm leading-5 text-negative"
        >
          {actionError}
        </p>
      ) : null}

      {query.isPending ? (
        <p role="status" aria-busy="true" className="px-1 py-2 text-sm text-ink-muted">
          Loading invitations…
        </p>
      ) : query.isError ? (
        <p className="px-1 py-2 text-sm leading-5 text-ink-muted">{getErrorMessage(query.error)}</p>
      ) : invitations.length === 0 ? (
        <p className="px-1 py-2 text-sm text-ink-muted">No pending invitations</p>
      ) : (
        <ul className="flex max-h-[min(24rem,60dvh)] flex-col overflow-y-auto">
          {invitations.map((invitation) => {
            const isAccepting = accept.isPending && accept.variables === invitation.id;
            const isRejecting = reject.isPending && reject.variables === invitation.id;
            return (
              <li
                key={invitation.id}
                className="flex flex-col gap-2 border-b border-line py-2.5 first:pt-0 last:border-b-0 last:pb-0"
              >
                <div className="min-w-0 px-1">
                  <p className="text-sm leading-5 font-medium break-words text-ink">
                    {invitation.messName}
                  </p>
                  <p className="mt-0.5 font-mono text-xs leading-4 break-words text-ink-muted">
                    @{invitation.invitedByUsername} invited you · {invitation.inviteType} ·{" "}
                    {formatDate(invitation.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2 px-1">
                  <Button
                    size="sm"
                    disabled={busy}
                    aria-busy={isAccepting || undefined}
                    aria-label={isAccepting ? undefined : `Accept invitation to ${invitation.messName}`}
                    onClick={() => onAccept(invitation)}
                  >
                    {isAccepting ? "Accepting…" : "Accept"}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    aria-busy={isRejecting || undefined}
                    aria-label={isRejecting ? undefined : `Decline invitation to ${invitation.messName}`}
                    onClick={() => onReject(invitation)}
                  >
                    {isRejecting ? "Declining…" : "Decline"}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
