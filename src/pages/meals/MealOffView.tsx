import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { animate } from "animejs";
import { toast } from "sonner";
import { getErrorMessage } from "../../api/client";
import { useCreateMealOff, useMealOffRequests, useReviewMealOff } from "../../api/meals";
import type { MealOff } from "../../api/types";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Field } from "../../components/Field";
import { Sheet } from "../../components/Sheet";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { formatDateTime } from "../../lib/dates";
import { ErrorPanel, InlineAlert, SkeletonRows, useRevealRows } from "../mess/shared";
import { daysBetweenInclusive, formatDateRange, reviewerText } from "./grid";

const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-surface-raised text-warning",
  Approved: "text-positive",
  Rejected: "text-negative",
};

/**
 * Motion signature 2 — Pending -> Approved/Rejected stamp transition (contract §7.3):
 * opacity [0.5, 1], translateY [2, 0], scale [0.97, 1], 160ms out(3); dot color transitions
 * via status class. Reduced motion swaps instantly.
 */
function AnimatedStamp({ status }: { status: string }) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const previousStatus = useRef(status);

  useEffect(() => {
    if (previousStatus.current === status) return;
    previousStatus.current = status;
    const el = ref.current;
    if (!el || reduced) return;
    const animation = animate(el, {
      opacity: [0.5, 1],
      translateY: [2, 0],
      scale: [0.97, 1],
      duration: 160,
      ease: "out(3)",
    });
    return () => {
      animation.revert();
    };
  }, [status, reduced]);

  const style = STATUS_STYLES[status] ?? "bg-surface-raised text-ink-2";
  return (
    <span
      ref={ref}
      className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-keycap border border-line px-2 font-mono text-xs font-medium ${style}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current transition-colors duration-150 ease-soft"
      />
      {status}
    </span>
  );
}

function sortMealOffQueue(rows: MealOff[]): MealOff[] {
  return [...rows].sort((a, b) => {
    const aPending = a.status === "Pending" ? 0 : 1;
    const bPending = b.status === "Pending" ? 0 : 1;
    if (aPending !== bPending) return aPending - bPending;
    return b.fromDate.localeCompare(a.fromDate) || b.id - a.id;
  });
}

/**
 * Dedicated Meal-Off Requests section listing pending & recent requests with
 * Approve / Reject buttons for MessManager.
 */
export function MealOffQueue({ roster }: { roster: { userId: number; fullName: string }[] }) {
  const { isManager } = useAuth();
  const reduced = usePrefersReducedMotion();

  const query = useMealOffRequests();
  const review = useReviewMealOff();
  const [reviewError, setReviewError] = useState<{ id: number; message: string } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  const requests = useMemo(() => {
    const raw = Array.isArray(query.data) ? query.data : [];
    return sortMealOffQueue(raw);
  }, [query.data]);

  const pendingCount = useMemo(
    () => requests.filter((request) => request.status === "Pending").length,
    [requests],
  );

  useRevealRows(listRef, query.isSuccess ? "mealoff" : null, reduced);

  function onReview(request: MealOff, status: "Approved" | "Rejected") {
    setReviewError(null);
    review.mutate(
      { id: request.id, body: { status } },
      {
        onSuccess: (updated) => {
          const outcome = (updated.status || status).toLowerCase();
          setAnnouncement(`Meal-off request ${outcome} for ${request.userName}.`);
          toast(`Meal-off request ${outcome}.`);
        },
        onError: (error) => setReviewError({ id: request.id, message: getErrorMessage(error) }),
      },
    );
  }

  const reviewingId = review.isPending ? review.variables?.id : undefined;
  const reviewingStatus = review.isPending ? review.variables?.body.status : undefined;

  return (
    <section id="mealoff-requests" aria-label="Meal-Off Requests" className="scroll-mt-20">
      <Sheet
        title="Meal-Off Requests"
        actions={
          pendingCount > 0 ? (
            <span className="inline-flex h-6 items-center gap-1.5 rounded-keycap border border-line bg-surface-raised px-2 font-mono text-xs font-medium text-warning">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
              {pendingCount} pending
            </span>
          ) : undefined
        }
      >
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>

        {query.isPending ? (
          <SkeletonRows rows={4} label="Loading meal-off requests" />
        ) : query.isError ? (
          <ErrorPanel
            message={getErrorMessage(query.error)}
            onRetry={() => void query.refetch()}
          />
        ) : requests.length === 0 ? (
          <EmptyState
            title="No meal-off requests"
            body={
              isManager
                ? "When boarders submit meal-off requests, they will show up here for approval."
                : "Going home? Send the dates and the manager will review them."
            }
          />
        ) : (
          <ul ref={listRef} className="flex flex-col">
            {requests.map((request) => {
              const reviewing = reviewingId === request.id;
              const days = daysBetweenInclusive(request.fromDate, request.toDate);
              const reviewed = reviewerText(
                request.reviewedByUserId,
                request.reviewedAt,
                roster,
                formatDateTime,
              );
              return (
                <li
                  key={request.id}
                  data-reveal-row
                  className="flex flex-col gap-2 border-b border-line py-3 last:border-b-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] leading-5 font-medium break-words text-ink">
                        {request.userName}
                      </p>
                      <p className="mt-1 font-mono text-xs leading-4 break-words text-ink-muted">
                        {formatDateRange(request.fromDate, request.toDate)} · {days}{" "}
                        {days === 1 ? "day" : "days"}
                      </p>
                    </div>
                    <AnimatedStamp status={request.status} />
                  </div>

                  {request.reason ? (
                    <p className="text-sm leading-5 break-words text-ink-2">{request.reason}</p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="min-w-0 font-mono text-xs leading-4 break-words text-ink-muted">{reviewed ?? ""}</p>
                    {isManager && request.status === "Pending" ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          disabled={reviewing}
                          aria-busy={reviewing && reviewingStatus === "Approved" ? true : undefined}
                          aria-label={
                            reviewing
                              ? undefined
                              : `Approve meal-off request from ${request.userName}, ${formatDateRange(request.fromDate, request.toDate)}`
                          }
                          onClick={() => onReview(request, "Approved")}
                        >
                          {reviewing && reviewingStatus === "Approved" ? "Approving…" : "Approve"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={reviewing}
                          aria-busy={reviewing && reviewingStatus === "Rejected" ? true : undefined}
                          aria-label={
                            reviewing
                              ? undefined
                              : `Reject meal-off request from ${request.userName}, ${formatDateRange(request.fromDate, request.toDate)}`
                          }
                          onClick={() => onReview(request, "Rejected")}
                        >
                          {reviewing && reviewingStatus === "Rejected" ? "Rejecting…" : "Reject"}
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  {reviewError?.id === request.id ? <InlineAlert>{reviewError.message}</InlineAlert> : null}
                </li>
              );
            })}
          </ul>
        )}
      </Sheet>
    </section>
  );
}

/** Meal-off view (contract §6.4): request form (1/3) + requests sheet (2/3). */
export function MealOffView({ roster }: { roster: { userId: number; fullName: string }[] }) {
  const create = useCreateMealOff();

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ fromDate?: string; toDate?: string; reason?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: { fromDate?: string; toDate?: string; reason?: string } = {};
    if (!fromDate) nextErrors.fromDate = "Pick a start date.";
    if (!toDate) nextErrors.toDate = "Pick an end date.";
    if (fromDate && toDate && toDate < fromDate) {
      nextErrors.toDate = "To date must be the same as or after from date.";
    }
    if (!reason.trim()) nextErrors.reason = "Add a short reason for the manager.";
    setErrors(nextErrors);
    setFormError(null);
    if (nextErrors.fromDate || nextErrors.toDate || nextErrors.reason) return;

    create.mutate(
      { fromDate, toDate, reason: reason.trim() },
      {
        onSuccess: () => {
          setFromDate("");
          setToDate("");
          setReason("");
          toast("Meal-off request sent.");
          setAnnouncement("Meal-off request sent.");
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="min-w-0 lg:col-span-1">
        <Sheet title="Request meal off">
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
          <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
            <Field htmlFor="mealoff-from" label="From date" error={errors.fromDate}>
              <input
                id="mealoff-from"
                type="date"
                value={fromDate}
                onChange={(event) => setFromDate(event.target.value)}
                className="input"
                aria-invalid={errors.fromDate ? true : undefined}
                aria-describedby={errors.fromDate ? "mealoff-from-error" : undefined}
              />
            </Field>
            <Field htmlFor="mealoff-to" label="To date" error={errors.toDate}>
              <input
                id="mealoff-to"
                type="date"
                value={toDate}
                onChange={(event) => setToDate(event.target.value)}
                className="input"
                aria-invalid={errors.toDate ? true : undefined}
                aria-describedby={errors.toDate ? "mealoff-to-error" : undefined}
              />
            </Field>
            <Field htmlFor="mealoff-reason" label="Reason" error={errors.reason}>
              <input
                id="mealoff-reason"
                type="text"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Going home for the weekend"
                autoComplete="off"
                className="input"
                aria-invalid={errors.reason ? true : undefined}
                aria-describedby={errors.reason ? "mealoff-reason-error" : "mealoff-reason-hint"}
              />
            </Field>
            <p id="mealoff-reason-hint" className="text-sm leading-5 text-ink-2">
              The manager reviews it. Approved days show as meal off in the meal sheet.
            </p>
            <InlineAlert>{formError}</InlineAlert>
            <div className="flex justify-end">
              <Button type="submit" disabled={create.isPending} aria-busy={create.isPending || undefined}>
                {create.isPending ? "Sending…" : "Send request"}
              </Button>
            </div>
          </form>
        </Sheet>
      </div>

      <div className="min-w-0 lg:col-span-2">
        <MealOffQueue roster={roster} />
      </div>
    </div>
  );
}
