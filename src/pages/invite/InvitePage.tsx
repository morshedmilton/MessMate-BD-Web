import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { getErrorMessage, isNotFound } from "../../api/client";
import { useAcceptInvitationByToken, useInvitePreview } from "../../api/invitations";
import { useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { KhataRule } from "../../components/KhataRule";
import { SkipLink } from "../../components/SkipLink";
import { ThemeToggle } from "../../components/ThemeToggle";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { ErrorPanel, InlineAlert } from "../mess/shared";

function SlipSkeleton() {
  return (
    <div role="status" aria-busy="true" aria-label="Loading invitation" className="mt-4 flex flex-col gap-4">
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="h-4 w-28 rounded-control bg-surface-raised" />
        <div className="h-9 w-56 max-w-full rounded-control bg-surface-raised" />
        <div className="h-px w-full bg-line" />
        <div className="h-4 w-44 max-w-full rounded-control bg-surface-raised" />
        <div className="h-4 w-36 max-w-full rounded-control bg-surface-raised" />
        <div className="mt-2 h-10 w-full rounded-control bg-surface-raised" />
      </div>
    </div>
  );
}

/**
 * /invite/:token — public invite preview slip (contract §6.3). Outside the app shell.
 * `GET /api/invitations/preview/{token}` is public; accepting is not. Without a session the
 * slip only offers Log in / Create an account with ?next=/invite/{token}. Never auto-accepts.
 */
export default function InvitePage() {
  useDocumentTitle("Mess invitation");
  const { token = "" } = useParams();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const previewQuery = useInvitePreview(token);
  const accept = useAcceptInvitationByToken();
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const preview = previewQuery.data;
  const invitePath = `/invite/${encodeURIComponent(token)}`;
  const nextParam = encodeURIComponent(invitePath);
  const loggedInHub = isAuthenticated ? "/hub" : "/login";

  function onAccept() {
    if (!preview) return;
    setAcceptError(null);
    accept.mutate(token, {
      onSuccess: (result) => {
        const joined = result.invitation?.messName || preview.messName;
        toast(`You joined ${joined}`);
        setAnnouncement(`Invitation accepted. You joined ${joined}.`);
        navigate("/hub", { replace: true });
      },
      // e.g. "You are already in a mess. Leave it before joining another." — shown verbatim.
      onError: (error) => setAcceptError(getErrorMessage(error)),
    });
  }

  const notFound = isNotFound(previewQuery.error);

  return (
    <div className="relative min-h-dvh bg-bg">
      <SkipLink />
      <div className="absolute top-4 right-4 z-20">
        <ThemeToggle />
      </div>
      <main
        id="content"
        className="mx-auto flex min-h-dvh w-full max-w-[520px] flex-col justify-center px-4 py-16"
      >
        <section
          aria-labelledby="invite-title"
          className="rounded-panel border border-line bg-surface p-6 shadow-card sm:p-8"
        >
          <p className="font-mono text-xs leading-4 text-ink-muted">Mess invitation</p>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>

          {previewQuery.isPending ? (
            <SlipSkeleton />
          ) : previewQuery.isError ? (
            notFound ? (
              <>
                <h1
                  id="invite-title"
                  className="mt-1 font-display text-[28px] leading-[1.15] font-medium text-ink sm:text-4xl"
                >
                  This invitation link is not valid.
                </h1>
                <div className="mt-4">
                  <KhataRule variant="single" />
                </div>
                <p className="mt-4">
                  <Link to="/login" className="link text-sm">
                    Go to login
                  </Link>
                </p>
              </>
            ) : (
              <>
                <h1
                  id="invite-title"
                  className="mt-1 font-display text-[28px] leading-[1.15] font-medium text-ink sm:text-4xl"
                >
                  The invitation could not be loaded
                </h1>
                <div className="mt-4">
                  <KhataRule variant="single" />
                </div>
                <div className="mt-4">
                  <ErrorPanel
                    message={getErrorMessage(previewQuery.error)}
                    onRetry={() => void previewQuery.refetch()}
                  />
                </div>
              </>
            )
          ) : preview ? (
            <>
              <h1
                id="invite-title"
                className="mt-1 font-display text-[28px] leading-[1.15] font-medium break-words text-ink sm:text-4xl"
              >
                {preview.messName}
              </h1>
              <div className="mt-4">
                <KhataRule variant="single" />
              </div>
              <div className="mt-4 flex flex-col gap-1">
                <p className="text-[15px] leading-6 break-words text-ink-2">{preview.messAddress}</p>
                <p className="text-[15px] leading-6 break-words text-ink-2">Invited by {preview.managerName}</p>
                <p className="mt-2 text-sm leading-5 break-words text-ink-2">{preview.message}</p>
              </div>

              {!preview.isValid ? (
                <p className="mt-6">
                  <Link to={loggedInHub} className="link text-sm">
                    {isAuthenticated ? "Go to your hub" : "Go to login"}
                  </Link>
                </p>
              ) : !isAuthenticated ? (
                <div className="mt-6 flex flex-col gap-4">
                  <p className="text-[15px] leading-6 font-medium text-ink">
                    Log in to accept this invitation.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/login?next=${nextParam}`} className="btn btn-primary">
                      Log in
                    </Link>
                    <Link to={`/register?next=${nextParam}`} className="btn btn-secondary">
                      Create an account
                    </Link>
                  </div>
                  <p className="text-sm leading-5 text-ink-2">
                    You need an account to join a mess. Opening the link does not join you on its
                    own.
                  </p>
                </div>
              ) : (
                <div className="mt-6 flex flex-col gap-4">
                  <InlineAlert>{acceptError}</InlineAlert>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button onClick={onAccept} disabled={accept.isPending} aria-busy={accept.isPending || undefined}>
                      {accept.isPending ? "Joining…" : "Accept invitation"}
                    </Button>
                    <Link to="/hub" className="link px-2 text-sm">
                      Go to your hub
                    </Link>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </section>
      </main>
    </div>
  );
}
