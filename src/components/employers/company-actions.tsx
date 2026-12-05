"use client";

import { useState, useTransition } from "react";
import { CircleCheck, CirclePause, LoaderCircle, PlayCircle, XCircle } from "lucide-react";
import { FormAlert, FormField, controlClass } from "@/components/common/form-field";
import { useConsole } from "@/components/shell/console-context";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { decideCompany, setCompanyStatus } from "@/lib/actions/reviews";
import type { CompanyStatus } from "@/lib/types";

type Action = "approve" | "reject" | "suspend" | "reinstate";

const copy: Record<Action, { title: (name: string) => string; body: string; button: string; noteLabel: string; required: boolean; danger: boolean }> = {
  approve: {
    title: (name) => `Approve ${name}?`,
    body: "The company can start searching talent straight away. Team members who verified their email become active.",
    button: "Approve company",
    noteLabel: "Note for the activity log (optional)",
    required: false,
    danger: false,
  },
  reject: {
    title: (name) => `Reject ${name}?`,
    body: "The sign-up is closed and the team can't sign in. The company sees your reason in the rejection email.",
    button: "Reject sign-up",
    noteLabel: "Reason shared with the company",
    required: true,
    danger: true,
  },
  suspend: {
    title: (name) => `Suspend ${name}?`,
    body: "Every team member is signed out and blocked until you reinstate the company. Candidates they contacted keep their messages.",
    button: "Suspend company",
    noteLabel: "Reason",
    required: true,
    danger: true,
  },
  reinstate: {
    title: (name) => `Reinstate ${name}?`,
    body: "Team members who were blocked by the suspension can sign in again.",
    button: "Reinstate company",
    noteLabel: "Note (optional)",
    required: false,
    danger: false,
  },
};

/** Approve/reject a pending sign-up, or suspend/reinstate an active company. */
export function CompanyActions({ company, size = "default" }: { company: { id: string; name: string; status: CompanyStatus }; size?: "default" | "compact" }) {
  const { can } = useConsole();
  const [action, setAction] = useState<Action | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  if (!can("employers.manage")) return null;

  const available: Action[] =
    company.status === "pending" ? ["approve", "reject"] : company.status === "active" ? ["suspend"] : company.status === "suspended" ? ["reinstate"] : [];
  if (!available.length) return null;
  const meta = action ? copy[action] : null;
  const compact = size === "compact";

  const submit = () =>
    startTransition(async () => {
      if (!action) return;
      setError(null);
      const result =
        action === "approve" || action === "reject"
          ? await decideCompany(company.id, { decision: action, note })
          : await setCompanyStatus(company.id, { status: action === "suspend" ? "suspended" : "active", reason: note });
      if (!result.ok) {
        setError(result.error.fieldErrors ? Object.values(result.error.fieldErrors)[0] : result.error.message);
        return;
      }
      toast.success(
        { approve: `${company.name} approved`, reject: `${company.name} rejected`, suspend: `${company.name} suspended`, reinstate: `${company.name} reinstated` }[action]
      );
      setAction(null);
      setNote("");
    });

  const icons = { approve: CircleCheck, reject: XCircle, suspend: CirclePause, reinstate: PlayCircle };
  const labels = { approve: "Approve", reject: "Reject", suspend: "Suspend", reinstate: "Reinstate" };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {available.map((item) => {
          const Icon = icons[item];
          const danger = copy[item].danger;
          return (
            <Button
              key={item}
              size={compact ? "sm" : "lg"}
              variant={item === "approve" ? "default" : "outline"}
              className={danger ? "text-rose-700 hover:bg-rose-50 hover:text-rose-800" : undefined}
              onClick={() => setAction(item)}
            >
              <Icon /> {labels[item]}
            </Button>
          );
        })}
      </div>

      <Dialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAction(null);
            setNote("");
            setError(null);
          }
        }}
      >
        {meta && action && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold text-ink-900">{meta.title(company.name)}</DialogTitle>
              <DialogDescription>{meta.body}</DialogDescription>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                submit();
              }}
            >
              <FormAlert message={error} />
              <FormField id="company-note" label={meta.noteLabel} required={meta.required}>
                <textarea
                  id="company-note"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={3}
                  maxLength={1000}
                  className={`${controlClass} h-auto py-2`}
                />
              </FormField>
              <DialogFooter>
                <Button type="button" variant="outline" size="lg" onClick={() => setAction(null)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="lg"
                  disabled={pending || (meta.required && note.trim().length < (action === "reject" ? 10 : 5))}
                  className={meta.danger ? "bg-destructive text-white hover:bg-destructive/90" : undefined}
                >
                  {pending && <LoaderCircle className="animate-spin" />}
                  {meta.button}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
