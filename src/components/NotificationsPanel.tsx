import { useEffect, useRef, useState, type RefObject } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { getErrorMessage } from "../api/client";
import { useAcceptInvitation, useMyInvitations, useRejectInvitation } from "../api/invitations";
import { useMealOffRequests, useReviewMealOff } from "../api/meals";
import type { Invitation, MealOff } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import { formatDate } from "../lib/dates";
import { Button } from "./Button";

interface NotificationsPanelProps {
  id: string;
  /** The bell button: clicks on it toggle the panel, they are not "outside". */
  triggerRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}

/**
 * Top-bar notifications dropdown. Mounted only while open and absolutely positioned inside the
 * sticky header, so it floats over the page instead of pushing content. Closes on outside click
 * or Escape (focus goes back to the bell).
 */
export function NotificationsPanel({ id, triggerRef, onClose }: NotificationsPanelProps) {
  const navigate = useNavigate();
  const { user, isManager } = useAuth();
  const inMess = user?.messId != null;

  const query = useMyInvitations();
  const accept = useAcceptInvitation();
  const reject = useRejectInvitation();

  const showMealOff = isManager && inMess;
  const mealOffQuery = useMealOffRequests(showMealOff);
  const reviewMealOff = useReviewMealOff();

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

  const pendingMealOffs =
    showMealOff && Array.isArray(mealOffQuery.data)
      ? mealOffQuery.data.filter((item) => item.status === "Pending")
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
      onError: (error) => {
        const message = getErrorMessage(error);
        setActionError(message);
        toast.error(message);
      },
    });
  }

  function onReject(invitation: Invitation) {
    setActionError(null);
    setLeavingIds((ids) => [...ids, invitation.id]);
    reject.mutate(invitation.id, {
      onSuccess: () => toast("Invitation declined."),
      onError: (error) => {
        setLeavingIds((ids) => ids.filter((itemId) => itemId !== invitation.id));
        const message = getErrorMessage(error);
        setActionError(message);
        toast.error(message);
      },
    });
  }

  function onReviewMealOff(request: MealOff, status: "Approved" | "Rejected") {
    setActionError(null);
    reviewMealOff.mutate(
      { id: request.id, body: { status } },
      {
        onSuccess: (updated) => {
          const outcome = (updated.status || status).toLowerCase();
          toast(`Meal-off request ${outcome}.`);
        },
        onError: (error) => {
          const message = getErrorMessage(error);
          setActionError(message);
          toast.error(message);
        },
      },
    );
  }

  const inviteBusy = accept.isPending || reject.isPending;
  const mealOffBusy = reviewMealOff.isPending;

  return (
    <div
      ref={panelRef}
      id={id}
      role="dialog"
      aria-label="Notifications"
      tabIndex={-1}
      className="absolute top-full right-2 z-50 mt-1 w-[min(22rem,calc(100vw-1rem))] rounded-card border border-line bg-surface p-3 shadow-pop outline-none sm:right-6 lg:right-8"
    >
      <div className="max-h-[min(28rem,70dvh)] overflow-y-auto">
        {actionError ? (
          <p
            role="alert"
            className="mb-2 rounded-control border border-negative bg-surface px-3 py-2 text-sm leading-5 text-negative"
          >
            {actionError}
          </p>
        ) : null}

        {showMealOff ? (
          <div className="mb-3 border-b border-line pb-3">
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <h2 className="font-display text-base leading-6 font-medium text-ink">
                Meal-Off Requests
              </h2>
              <Link
                to="/meals#mealoff-requests"
                onClick={() => onCloseRef.current()}
                className="link text-xs font-medium"
              >
                Open queue
              </Link>
            </div>
            {mealOffQuery.isPending ? (
              <p role="status" aria-busy="true" className="px-1 py-1 text-sm text-ink-muted">
                Loading meal-off requests…
              </p>
            ) : pendingMealOffs.length === 0 ? (
              <p className="px-1 py-1 text-sm text-ink-muted">No pending meal-off requests</p>
            ) : (
              <ul className="flex flex-col">
                {pendingMealOffs.map((request) => {
                  const isCurrent = reviewMealOff.isPending && reviewMealOff.variables?.id === request.id;
                  const currentStatus = reviewMealOff.variables?.body.status;
                  return (
                    <li
                      key={request.id}
                      className="flex flex-col gap-2 border-b border-line py-2.5 first:pt-0 last:border-b-0 last:pb-0"
                    >
                      <div className="min-w-0 px-1">
                        <p className="text-sm leading-5 font-medium break-words text-ink">
                          {request.userName}
                        </p>
                        <p className="mt-0.5 font-mono text-xs leading-4 break-words text-ink-muted">
                          {formatDate(request.fromDate)} – {formatDate(request.toDate)}
                        </p>
                        {request.reason ? (
                          <p className="mt-0.5 text-xs leading-4 break-words text-ink-2">
                            {request.reason}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 px-1">
                        <Button
                          size="sm"
                          disabled={mealOffBusy}
                          aria-busy={isCurrent && currentStatus === "Approved" ? true : undefined}
                          onClick={() => onReviewMealOff(request, "Approved")}
                        >
                          {isCurrent && currentStatus === "Approved" ? "Approving…" : "Approve"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={mealOffBusy}
                          aria-busy={isCurrent && currentStatus === "Rejected" ? true : undefined}
                          onClick={() => onReviewMealOff(request, "Rejected")}
                        >
                          {isCurrent && currentStatus === "Rejected" ? "Rejecting…" : "Reject"}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ) : null}

        <h2 className="px-1 pb-2 font-display text-base leading-6 font-medium text-ink">
          Invitations
        </h2>

        {query.isPending ? (
          <p role="status" aria-busy="true" className="px-1 py-2 text-sm text-ink-muted">
            Loading invitations…
          </p>
        ) : query.isError ? (
          <p className="px-1 py-2 text-sm leading-5 text-ink-muted">{getErrorMessage(query.error)}</p>
        ) : invitations.length === 0 ? (
          <p className="px-1 py-2 text-sm text-ink-muted">No pending invitations</p>
        ) : (
          <ul className="flex flex-col">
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
                      disabled={inviteBusy}
                      aria-busy={isAccepting || undefined}
                      aria-label={isAccepting ? undefined : `Accept invitation to ${invitation.messName}`}
                      onClick={() => onAccept(invitation)}
                    >
                      {isAccepting ? "Accepting…" : "Accept"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={inviteBusy}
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
    </div>
  );
}
