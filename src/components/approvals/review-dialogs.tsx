"use client";

import { useState, useTransition } from "react";
import { BadgeCheck, CircleCheck, LoaderCircle, XCircle } from "lucide-react";
import { cn } from "cn";
import { FormAlert, FormField, NativeSelect, controlClass } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { decideListing, decideVerification } from "@/lib/actions/reviews";
import { checkLabels, checkStatusLabels } from "@/lib/labels";
import type { CheckStatus, ReviewQueueItem, VerificationCheckKey, VerificationDecisionInput } from "@/lib/types";

const checkKeys = Object.keys(checkLabels) as VerificationCheckKey[];
const checkStatuses: CheckStatus[] = ["approved", "changes_required", "rejected", "pending"];

const decisions = [
  { value: "verified", label: "Verify", hint: "Every check passed", icon: BadgeCheck, tone: "has-checked:border-emerald-500 has-checked:bg-emerald-50 has-checked:text-emerald-800" },
  { value: "changes_required", label: "Request changes", hint: "The candidate can fix and resubmit", icon: CircleCheck, tone: "has-checked:border-amber-500 has-checked:bg-amber-50 has-checked:text-amber-800" },
  { value: "rejected", label: "Reject", hint: "Ends verification for this submission", icon: XCircle, tone: "has-checked:border-rose-500 has-checked:bg-rose-50 has-checked:text-rose-800" },
] as const;

function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  return { pending, error, setError, fieldErrors, setFieldErrors, startTransition };
}

/** Record a verification decision with a status and comment per check (apps/talent contract). */
export function VerificationReviewButton({ item }: { item: ReviewQueueItem }) {
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState<VerificationDecisionInput["decision"]>("verified");
  const [feedback, setFeedback] = useState("");
  const [checks, setChecks] = useState(() => checkKeys.map((key) => ({ key, status: "approved" as CheckStatus, comment: "" })));
  const { pending, error, setError, fieldErrors, setFieldErrors, startTransition } = useAction();

  const reset = () => {
    setDecision("verified");
    setFeedback("");
    setChecks(checkKeys.map((key) => ({ key, status: "approved" as CheckStatus, comment: "" })));
    setError(null);
    setFieldErrors({});
  };
  const allApproved = checks.every((check) => check.status === "approved");

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Review
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) reset();
        }}
      >
        <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-ink-900">Review {item.name}</DialogTitle>
            <DialogDescription>
              {item.headline} · {item.planName ?? "No plan"} · {item.email}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                setError(null);
                setFieldErrors({});
                const result = await decideVerification(item.candidateId, { decision, feedback, checks });
                if (!result.ok) {
                  setFieldErrors(result.error.fieldErrors ?? {});
                  setError(result.error.message);
                  return;
                }
                toast.success(
                  { verified: `${item.name} is verified`, changes_required: "Changes requested", rejected: "Verification rejected" }[decision],
                  "The candidate has been notified."
                );
                setOpen(false);
                reset();
              });
            }}
          >
            <FormAlert message={error} />

            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold text-ink-900">Checks</legend>
              <ul className="divide-y divide-border/70 rounded-xl border border-border/80">
                {checks.map((check, index) => (
                  <li key={check.key} className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-[9rem_11rem_minmax(0,1fr)] sm:items-center">
                    <span className="text-[13px] font-semibold text-ink-900">{checkLabels[check.key]}</span>
                    <label className="sr-only" htmlFor={`check-${check.key}`}>
                      {checkLabels[check.key]} status
                    </label>
                    <NativeSelect
                      id={`check-${check.key}`}
                      value={check.status}
                      className="h-9"
                      onChange={(event) =>
                        setChecks((current) => current.map((item, i) => (i === index ? { ...item, status: event.target.value as CheckStatus } : item)))
                      }
                    >
                      {checkStatuses.map((status) => (
                        <option key={status} value={status}>
                          {checkStatusLabels[status]}
                        </option>
                      ))}
                    </NativeSelect>
                    <label className="sr-only" htmlFor={`comment-${check.key}`}>
                      {checkLabels[check.key]} comment
                    </label>
                    <input
                      id={`comment-${check.key}`}
                      value={check.comment}
                      maxLength={500}
                      placeholder={check.status === "approved" ? "Comment (optional)" : "What needs fixing?"}
                      onChange={(event) =>
                        setChecks((current) => current.map((item, i) => (i === index ? { ...item, comment: event.target.value } : item)))
                      }
                      className={cn(controlClass, "h-9")}
                    />
                  </li>
                ))}
              </ul>
              {fieldErrors.checks && <p className="mt-1.5 text-xs font-medium text-destructive">{fieldErrors.checks}</p>}
            </fieldset>

            <fieldset>
              <legend className="mb-2 text-[13px] font-semibold text-ink-900">Decision</legend>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {decisions.map((option) => (
                  <label
                    key={option.value}
                    className={cn(
                      "flex cursor-pointer gap-2.5 rounded-xl border border-border p-3 text-slate-700 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                      option.tone,
                      option.value === "verified" && !allApproved && "cursor-not-allowed opacity-50"
                    )}
                  >
                    <input
                      type="radio"
                      name="decision"
                      value={option.value}
                      className="sr-only"
                      disabled={option.value === "verified" && !allApproved}
                      checked={decision === option.value}
                      onChange={() => setDecision(option.value)}
                    />
                    <option.icon className="mt-0.5 size-4 shrink-0" />
                    <span>
                      <span className="block text-[13px] font-bold">{option.label}</span>
                      <span className="block text-[11.5px] opacity-80">{option.value === "verified" && !allApproved ? "Approve every check first" : option.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <FormField
              id="verification-feedback"
              label={decision === "verified" ? "Message to the candidate (optional)" : "What should the candidate do?"}
              required={decision !== "verified"}
              error={fieldErrors.feedback}
            >
              <textarea
                id="verification-feedback"
                rows={3}
                maxLength={2000}
                value={feedback}
                onChange={(event) => setFeedback(event.target.value)}
                className={`${controlClass} h-auto py-2`}
              />
            </FormField>

            <DialogFooter>
              <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="lg" disabled={pending || (decision === "verified" && !allApproved)}>
                {pending && <LoaderCircle className="animate-spin" />}
                Submit decision
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Approve or reject a hiring-portal listing request (apps/talent contract). */
export function ListingReviewButtons({ item }: { item: ReviewQueueItem }) {
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [note, setNote] = useState("");
  const { pending, error, setError, startTransition } = useAction();

  return (
    <>
      <div className="flex justify-end gap-2">
        <Button size="sm" onClick={() => setDecision("approve")}>
          Approve
        </Button>
        <Button size="sm" variant="outline" className="text-rose-700 hover:bg-rose-50 hover:text-rose-800" onClick={() => setDecision("reject")}>
          Reject
        </Button>
      </div>
      <Dialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDecision(null);
            setNote("");
            setError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-ink-900">
              {decision === "approve" ? `List ${item.name} for employers?` : `Reject ${item.name}'s listing?`}
            </DialogTitle>
            <DialogDescription>
              {decision === "approve"
                ? "Their profile appears in employer search with the visibility settings they chose."
                : "They stay off the hiring portal. Tell them what to change before they request again."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              startTransition(async () => {
                setError(null);
                const result = await decideListing(item.candidateId, { decision, note });
                if (!result.ok) {
                  setError(result.error.fieldErrors ? Object.values(result.error.fieldErrors)[0] : result.error.message);
                  return;
                }
                toast.success(decision === "approve" ? `${item.name} is listed` : "Listing rejected", "The candidate has been notified.");
                setDecision(null);
                setNote("");
              });
            }}
          >
            <FormAlert message={error} />
            <FormField id="listing-note" label={decision === "approve" ? "Note (optional)" : "Reason shared with the candidate"} required={decision === "reject"}>
              <textarea id="listing-note" rows={3} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className={`${controlClass} h-auto py-2`} />
            </FormField>
            <DialogFooter>
              <Button type="button" variant="outline" size="lg" onClick={() => setDecision(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                size="lg"
                disabled={pending || (decision === "reject" && note.trim().length < 10)}
                className={decision === "reject" ? "bg-destructive text-white hover:bg-destructive/90" : undefined}
              >
                {pending && <LoaderCircle className="animate-spin" />}
                {decision === "approve" ? "Approve listing" : "Reject listing"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
