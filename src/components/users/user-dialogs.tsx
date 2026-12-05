"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { FormAlert, FormField, NativeSelect, controlClass } from "@/components/common/form-field";
import { useConsole } from "@/components/shell/console-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { assignRole, deleteUser, setUserStatus } from "@/lib/actions/users";
import type { ApiResult } from "@/lib/api/result";
import { fullName } from "@/lib/format";
import { canAssignRole } from "@/lib/permissions";
import type { RoleRef, StaffRole } from "@/lib/types";

type Target = { id: string; firstName: string; lastName: string; email: string };

/* These dialogs are controlled (open/onOpenChange) so a row menu can open them. */

function useSubmit() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (action: () => Promise<ApiResult<unknown>>, onDone: () => void) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) {
        setError(result.error.fieldErrors ? Object.values(result.error.fieldErrors)[0] : result.error.message);
        return;
      }
      onDone();
    });
  return { pending, error, setError, run };
}

export function StatusDialog({
  user,
  activate,
  open,
  onOpenChange,
}: {
  user: Target;
  /** true to (re)activate, false to deactivate */
  activate: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const { pending, error, setError, run } = useSubmit();
  const name = fullName(user);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setReason("");
          setError(null);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-ink-900">{activate ? `Activate ${name}?` : `Deactivate ${name}?`}</DialogTitle>
          <DialogDescription>
            {activate
              ? "They'll be able to sign in again straight away. Pending accounts are marked as verified."
              : "They're signed out everywhere and can't sign in until someone reactivates the account. Their data is kept."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => setUserStatus(user.id, { status: activate ? "active" : "inactive", reason }),
              () => {
                toast.success(activate ? `${name} is active` : `${name} was deactivated`);
                onOpenChange(false);
                setReason("");
              }
            );
          }}
        >
          <FormAlert message={error} />
          {!activate && (
            <FormField id="status-reason" label="Reason" required hint="Recorded in the activity log and shown to other admins.">
              <textarea
                id="status-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                rows={3}
                maxLength={500}
                placeholder="e.g. Duplicate account, policy violation, left the company"
                className={`${controlClass} h-auto py-2`}
              />
            </FormField>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="lg"
              disabled={pending || (!activate && reason.trim().length < 5)}
              className={activate ? undefined : "bg-destructive text-white hover:bg-destructive/90"}
            >
              {pending && <LoaderCircle className="animate-spin" />}
              {activate ? "Activate account" : "Deactivate account"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RoleDialog({
  user,
  currentRole,
  roles,
  open,
  onOpenChange,
}: {
  user: Target;
  currentRole: RoleRef | null;
  roles: StaffRole[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { session } = useConsole();
  const [roleId, setRoleId] = useState(currentRole?.id ?? "");
  const { pending, error, setError, run } = useSubmit();
  const selected = roles.find((role) => role.id === roleId);
  const assignable = roles.filter((role) => canAssignRole(session, role));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setRoleId(currentRole?.id ?? "");
          setError(null);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-ink-900">Change {user.firstName}&apos;s role</DialogTitle>
          <DialogDescription>Takes effect on their next page load. Role changes are recorded as critical events.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => assignRole(user.id, roleId),
              () => {
                toast.success("Role updated", `${fullName(user)} is now ${selected?.name ?? "updated"}.`);
                onOpenChange(false);
              }
            );
          }}
        >
          <FormAlert message={error} />
          <FormField id="role-select" label="Role" hint="Roles with more access than your own aren't listed.">
            <NativeSelect id="role-select" value={roleId} onChange={(event) => setRoleId(event.target.value)}>
              {assignable.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {selected && <p className="rounded-xl bg-canvas px-3.5 py-3 text-[13px] text-slate-600">{selected.description}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={pending || !roleId || roleId === currentRole?.id}>
              {pending && <LoaderCircle className="animate-spin" />}
              Change role
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Permanent deletion asks the admin to type the email, so it can't happen by accident. */
export function DeleteUserDialog({
  user,
  open,
  onOpenChange,
  onDeleted,
}: {
  user: Target;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted?: () => void;
}) {
  const [confirm, setConfirm] = useState("");
  const { pending, error, setError, run } = useSubmit();
  const matches = confirm.trim().toLowerCase() === user.email.toLowerCase();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) {
          setConfirm("");
          setError(null);
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-ink-900">Delete {fullName(user)}?</DialogTitle>
          <DialogDescription>
            This permanently removes the account and signs them out everywhere. Payment and audit records are kept. This can&apos;t be undone; deactivate
            instead if you might need the account again.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => deleteUser(user.id),
              () => {
                toast.success(`${fullName(user)} was deleted`);
                onOpenChange(false);
                onDeleted?.();
              }
            );
          }}
        >
          <FormAlert message={error} />
          <FormField id="delete-confirm" label={<>Type <span className="font-mono text-rose-700">{user.email}</span> to confirm</>}>
            <input id="delete-confirm" value={confirm} onChange={(event) => setConfirm(event.target.value)} autoComplete="off" className={controlClass} />
          </FormField>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={pending || !matches} className="bg-destructive text-white hover:bg-destructive/90">
              {pending && <LoaderCircle className="animate-spin" />}
              Delete permanently
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
