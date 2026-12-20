import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import { getErrorMessage, isNotFound } from "../../api/client";
import { useCreateMess, useMess, useRemoveMember, useUpdateMess } from "../../api/mess";
import type { Mess, MessMember } from "../../api/types";
import { readCachedMess, useAuth } from "../../auth/AuthContext";
import { Button } from "../../components/Button";
import { EmptyState } from "../../components/EmptyState";
import { Field } from "../../components/Field";
import { PageHeader } from "../../components/PageHeader";
import { Sheet } from "../../components/Sheet";
import { useDocumentTitle } from "../../hooks/useDocumentTitle";
import { usePrefersReducedMotion } from "../../hooks/usePrefersReducedMotion";
import { formatDate } from "../../lib/dates";
import { Dialog, ErrorPanel, InlineAlert, InitialsAvatar, useRevealRows } from "../mess/shared";
import { InboxSheet } from "./InboxSheet";
import { InviteCard } from "./InviteCard";

function memberCountLabel(count: number): string {
  return `${count} ${count === 1 ? "member" : "members"}`;
}

/** State A, manager: the "Start your mess" sheet → POST /api/mess. */
function StartMessForm() {
  const createMess = useCreateMess();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [errors, setErrors] = useState<{ name?: string; address?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: { name?: string; address?: string } = {};
    if (!name.trim()) nextErrors.name = "Add a name for the mess.";
    if (!address.trim()) nextErrors.address = "Add the mess address.";
    setErrors(nextErrors);
    setFormError(null);
    if (nextErrors.name || nextErrors.address) return;
    // The response carries a fresh JWT with the MessId claim; useCreateMess stores it.
    createMess.mutate(
      { name: name.trim(), address: address.trim(), currency: "BDT" },
      {
        onSuccess: () => toast("Mess created."),
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field htmlFor="mess-name" label="Mess name" error={errors.name}>
        <input
          id="mess-name"
          type="text"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Mess name"
          autoComplete="off"
          className="input"
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? "mess-name-error" : undefined}
        />
      </Field>
      <Field htmlFor="mess-address" label="Address" error={errors.address}>
        <input
          id="mess-address"
          type="text"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          placeholder="House, road, area"
          autoComplete="off"
          className="input"
          aria-invalid={errors.address ? true : undefined}
          aria-describedby={errors.address ? "mess-address-error" : undefined}
        />
      </Field>
      <Field htmlFor="mess-currency" label="Currency">
        <input
          id="mess-currency"
          type="text"
          readOnly
          value="BDT (৳)"
          className="input bg-surface-sunken text-ink-muted"
        />
      </Field>
      <p className="text-sm leading-5 text-ink-2">
        You will be the mess manager. Invite members once the mess exists.
      </p>
      <InlineAlert>{formError}</InlineAlert>
      <div className="flex justify-end">
        <Button type="submit" disabled={createMess.isPending} aria-busy={createMess.isPending || undefined}>
          {createMess.isPending ? "Creating mess…" : "Create a Mess"}
        </Button>
      </div>
    </form>
  );
}

/** State A: the user has no mess yet (messId == null) or was removed from their previous mess. */
function NoMessView() {
  const { user, isManager } = useAuth();
  const cachedMess = user ? readCachedMess(user.userId) : null;

  return (
    <div>
      <PageHeader title={cachedMess ? "Mess hub" : "Welcome to MessMate"} />

      {cachedMess ? (
        <div className="mb-6 max-w-[640px]">
          <Sheet className="border-l-4 border-l-accent bg-accent-soft">
            <h2 className="font-display text-lg leading-6 font-medium break-words text-ink">
              Removed from {cachedMess.messName}
            </h2>
            <p className="mt-2 text-sm leading-5 break-words text-ink-2">
              You have been removed from {cachedMess.messName}. Contact {cachedMess.managerName} to
              rejoin, or accept a new invitation / create a new mess.
            </p>
          </Sheet>
        </div>
      ) : null}

      {isManager ? (
        <div className="max-w-[640px]">
          <Sheet title="Create a Mess">
            <StartMessForm />
          </Sheet>
        </div>
      ) : !cachedMess ? (
        <div className="max-w-[640px]">
          <Sheet>
            <EmptyState
              title="Welcome — no mess yet"
              body="Ask your mess manager to invite you by username or send an invite link. Any incoming invitations appear below."
            />
          </Sheet>
        </div>
      ) : null}

      <div className="mt-8 max-w-[640px]">
        <InboxSheet />
      </div>
    </div>
  );
}

/** Manager dialog: edit Name + Address → PUT /api/mess/{id}. Mounted only while open. */
function EditMessDialog({ mess, onClose }: { mess: Mess; onClose: () => void }) {
  const updateMess = useUpdateMess();
  const [name, setName] = useState(mess.name);
  const [address, setAddress] = useState(mess.address);
  const [errors, setErrors] = useState<{ name?: string; address?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const nextErrors: { name?: string; address?: string } = {};
    if (!name.trim()) nextErrors.name = "Add a name for the mess.";
    if (!address.trim()) nextErrors.address = "Add the mess address.";
    setErrors(nextErrors);
    setFormError(null);
    if (nextErrors.name || nextErrors.address) return;
    updateMess.mutate(
      { id: mess.id, body: { name: name.trim(), address: address.trim() } },
      {
        onSuccess: () => {
          toast("Mess updated.");
          onClose();
        },
        onError: (error) => setFormError(getErrorMessage(error)),
      },
    );
  }

  return (
    <Dialog open onClose={onClose} title="Edit mess">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field htmlFor="edit-mess-name" label="Mess name" error={errors.name}>
          <input
            id="edit-mess-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoComplete="off"
            className="input"
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? "edit-mess-name-error" : undefined}
          />
        </Field>
        <Field htmlFor="edit-mess-address" label="Address" error={errors.address}>
          <input
            id="edit-mess-address"
            type="text"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            autoComplete="off"
            className="input"
            aria-invalid={errors.address ? true : undefined}
            aria-describedby={errors.address ? "edit-mess-address-error" : undefined}
          />
        </Field>
        <InlineAlert>{formError}</InlineAlert>
        <div className="mt-2 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateMess.isPending} aria-busy={updateMess.isPending || undefined}>
            {updateMess.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** State B: the user is in a mess. Header, roster sheet, invite card (manager), inbox. */
function MessHome() {
  const { user, isManager } = useAuth();
  const reduced = usePrefersReducedMotion();
  const messQuery = useMess();
  const removeMember = useRemoveMember();
  const [editOpen, setEditOpen] = useState(false);
  const [removing, setRemoving] = useState<MessMember | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const rosterRef = useRef<HTMLTableElement>(null);

  const mess = messQuery.data;
  useRevealRows(rosterRef, mess ? `roster:${mess.id}` : null, reduced);

  if (messQuery.isPending) {
    return (
      <div role="status" aria-busy="true" aria-label="Loading your mess">
        <div aria-hidden="true" className="flex flex-col gap-4">
          <div className="h-9 w-56 rounded-control bg-surface-raised" />
          <div className="h-4 w-72 max-w-full rounded-control bg-surface-raised" />
          <div className="h-px w-full bg-accent" />
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="h-56 rounded-panel bg-surface-raised lg:col-span-2" />
            <div className="h-56 rounded-panel bg-surface-raised" />
          </div>
        </div>
      </div>
    );
  }

  if (messQuery.isError && isNotFound(messQuery.error)) {
    return <NoMessView />;
  }

  if (messQuery.isError || !mess) {
    return (
      <div>
        <PageHeader title="Mess hub" />
        <ErrorPanel
          message={getErrorMessage(messQuery.error)}
          onRetry={() => void messQuery.refetch()}
        />
      </div>
    );
  }

  const members = Array.isArray(mess.members) ? mess.members : [];

  function confirmRemove() {
    if (!removing) return;
    const target = removing;
    removeMember.mutate(
      { messId: mess!.id, userId: target.userId },
      {
        onSuccess: () => {
          toast(`Removed ${target.fullName}.`);
          setAnnouncement(`Removed ${target.fullName} from ${mess!.name}.`);
          setRemoving(null);
        },
      },
    );
  }

  return (
    <div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      <PageHeader
        title={mess.name}
        meta={
          <>
            <span className="block font-sans text-sm leading-5 text-ink-2">{mess.address}</span>
            <span className="mt-1 block font-mono text-xs leading-4 text-ink-muted">
              {memberCountLabel(mess.memberCount)} · Manager {mess.managerName} · since{" "}
              {formatDate(mess.createdAt)}
            </span>
          </>
        }
        actions={
          isManager ? (
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              Edit mess
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Sheet title="Roster" className="lg:col-span-2">
          <div className="overflow-x-auto">
            <table ref={rosterRef} className="khata-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                  <th scope="col">Joined</th>
                  {isManager ? (
                    <th scope="col" className="text-right">
                      Actions
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const isSelf = member.userId === user?.userId;
                  const canRemove = isManager && !isSelf;
                  return (
                    <tr key={member.userId} data-reveal-row>
                      <td data-label="Member">
                        <div className="flex min-w-0 items-center gap-2">
                          <InitialsAvatar name={member.fullName} />
                          <div className="min-w-0 text-left">
                            <p className="truncate text-sm leading-5 font-medium text-ink">
                              {member.fullName}
                              {isSelf ? (
                                <span className="ml-2 font-mono text-xs font-normal text-ink-muted">
                                  You
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate font-mono text-xs leading-4 text-ink-muted">
                              @{member.username}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Role" className="text-ink">
                        {member.role === "MessManager" ? "Manager" : "Member"}
                      </td>
                      <td data-label="Joined" className="font-mono text-xs text-ink-muted">
                        {formatDate(member.joinedAt)}
                      </td>
                      {isManager ? (
                        <td data-label="Actions" className="text-right">
                          {canRemove ? (
                            <Button
                              variant="danger"
                              size="sm"
                              aria-label={`Remove ${member.fullName}`}
                              onClick={() => {
                                removeMember.reset();
                                setRemoving(member);
                              }}
                            >
                              Remove
                            </Button>
                          ) : (
                            <span aria-hidden="true" className="text-ink-muted">
                              –
                            </span>
                          )}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Sheet>

        <div className="flex min-w-0 flex-col gap-6">
          {isManager ? <InviteCard /> : null}
          <InboxSheet />
        </div>
      </div>

      {editOpen ? <EditMessDialog mess={mess} onClose={() => setEditOpen(false)} /> : null}

      <Dialog
        open={removing !== null}
        onClose={() => setRemoving(null)}
        title={removing ? `Remove ${removing.fullName} from ${mess.name}?` : "Remove member"}
      >
        <div className="flex flex-col gap-4">
          <p className="text-sm leading-5 text-ink-2">
            They will lose access to the ledger.
          </p>
          <InlineAlert>{removeMember.isError ? getErrorMessage(removeMember.error) : null}</InlineAlert>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={removeMember.isPending}
              aria-busy={removeMember.isPending || undefined}
              onClick={confirmRemove}
            >
              {removeMember.isPending ? "Removing…" : "Remove member"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

/** /hub — Mess Hub (M1, contract §6.2). Create or edit the mess, roster, invites, inbox. */
export default function HubPage() {
  useDocumentTitle("Mess hub");
  const { user } = useAuth();
  const location = useLocation();

  // The top-bar inbox icon links to /hub#invitations; scroll the inbox into view when it is present.
  useEffect(() => {
    if (location.hash === "#invitations") {
      document.getElementById("invitations")?.scrollIntoView({ block: "start" });
    }
  }, [location.hash]);

  return user?.messId != null ? <MessHome /> : <NoMessView />;
}
