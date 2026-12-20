import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Search } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "../../api/client";
import { useCreateInviteLink, useInviteByUsername, useSearchUsers } from "../../api/invitations";
import type { InviteLinkResponse } from "../../api/types";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { Sheet } from "../../components/Sheet";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import { formatDateTime } from "../../lib/dates";
import { InlineAlert, InitialsAvatar, SkeletonRows } from "../mess/shared";

/** Copy link button (contract §7.3, signature 4): "Copy link" → Check + "Copied" for 1.6s. */
function CopyLinkButton({
  link,
  inputRef,
  onCopied,
}: {
  link: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onCopied: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  function selectLink() {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  }

  async function copy() {
    setFailed(false);
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      // Older browsers or a denied clipboard permission: select the field and fall back.
      selectLink();
      try {
        ok = document.execCommand("copy");
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopied(true);
      onCopied();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } else {
      setFailed(true);
      selectLink();
    }
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        variant="secondary"
        onClick={() => void copy()}
        className={copied ? "border-positive" : ""}
      >
        {copied ? <Check size={16} strokeWidth={1.5} aria-hidden="true" /> : null}
        {copied ? "Copied" : "Copy link"}
      </Button>
      {failed ? (
        <p role="alert" className="text-xs leading-4 text-negative">
          Could not copy. Select the link and copy it manually.
        </p>
      ) : null}
    </div>
  );
}

function InviteLinkBlock() {
  const createLink = useCreateInviteLink();
  const [link, setLink] = useState<InviteLinkResponse | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function onCreate() {
    setLinkError(null);
    createLink.mutate(undefined, {
      onSuccess: (created) => {
        setLink(created);
        setAnnouncement("Invite link created.");
      },
      onError: (error) => setLinkError(getErrorMessage(error)),
    });
  }

  return (
    <div className="mt-6 border-t border-line pt-6">
      {link ? (
        <div className="flex flex-col gap-3">
          <Field htmlFor="invite-link" label="Invite link">
            <input
              ref={inputRef}
              id="invite-link"
              type="text"
              readOnly
              value={link.inviteLink}
              className="input font-mono text-xs"
              onFocus={(event) => event.currentTarget.select()}
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CopyLinkButton
              link={link.inviteLink}
              inputRef={inputRef}
              onCopied={() => setAnnouncement("Invite link copied.")}
            />
            <p className="font-mono text-xs leading-4 text-ink-muted">
              Expires {formatDateTime(link.expiresAt)}
            </p>
          </div>
          <p aria-live="polite" className="sr-only">
            {announcement}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-start gap-3">
          <Button
            variant="secondary"
            disabled={createLink.isPending}
            aria-busy={createLink.isPending || undefined}
            onClick={onCreate}
          >
            {createLink.isPending ? "Creating link…" : "Create invite link"}
          </Button>
          <InlineAlert>{linkError}</InlineAlert>
        </div>
      )}
    </div>
  );
}

/**
 * "Invite a member" card (manager only, contract §6.2): username search with 300ms debounce,
 * Invite buttons, and an invite link with copy feedback.
 */
export function InviteCard() {
  const [search, setSearch] = useState("");
  const debounced = useDebouncedValue(search, 300);
  const queryText = debounced.trim();
  const searchQuery = useSearchUsers(queryText);
  const invite = useInviteByUsername();

  const [invited, setInvited] = useState<Set<string>>(new Set());
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const results = Array.isArray(searchQuery.data) ? searchQuery.data : [];
  const tooShort = queryText.length < 2;

  function onInvite(username: string) {
    setInviteError(null);
    invite.mutate(
      { username },
      {
        onSuccess: () => {
          setInvited((prev) => new Set(prev).add(username.toLowerCase()));
          const message = `Invitation sent to @${username}`;
          toast(message);
          setAnnouncement(`${message}.`);
        },
        onError: (error) => setInviteError(getErrorMessage(error)),
      },
    );
  }

  const pendingUsername = invite.isPending ? invite.variables?.username : undefined;

  return (
    <Sheet title="Invite a member">
      <Field htmlFor="invite-search" label="Find by username" hint="At least 2 characters.">
        <div className="relative">
          <Search
            size={16}
            strokeWidth={1.5}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted"
          />
          <input
            id="invite-search"
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="username"
            autoComplete="off"
            spellCheck={false}
            className="input pl-9"
            aria-describedby="invite-search-hint"
          />
        </div>
      </Field>

      <div className="mt-3">
        {tooShort ? null : searchQuery.isPending || (searchQuery.isFetching && !searchQuery.data) ? (
          <SkeletonRows rows={2} label="Searching users" />
        ) : searchQuery.isError ? (
          <InlineAlert>{getErrorMessage(searchQuery.error)}</InlineAlert>
        ) : results.length === 0 ? (
          <p className="text-sm leading-5 text-ink-2">No member found with that username.</p>
        ) : (
          <ul className="flex flex-col">
            {results.map((user) => {
              const alreadyInvited = invited.has(user.username.toLowerCase());
              const isSending = pendingUsername === user.username;
              return (
                <li
                  key={user.userId}
                  className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-b-0"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <InitialsAvatar name={user.fullName} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm leading-5 font-medium text-ink">
                        {user.fullName}
                      </p>
                      <p className="truncate font-mono text-xs leading-4 text-ink-muted">
                        @{user.username}
                      </p>
                    </div>
                  </div>
                  {alreadyInvited ? (
                    <span className="font-mono text-xs text-ink-muted">Invited</span>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={invite.isPending}
                      aria-busy={isSending || undefined}
                      aria-label={isSending ? undefined : `Invite @${user.username}`}
                      onClick={() => onInvite(user.username)}
                    >
                      {isSending ? "Sending…" : "Invite"}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-3 empty:hidden">
        <InlineAlert>{inviteError}</InlineAlert>
      </div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <InviteLinkBlock />
    </Sheet>
  );
}
