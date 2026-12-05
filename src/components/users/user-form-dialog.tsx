"use client";

import { useState, type ReactElement } from "react";
import { useFormik } from "formik";
import { LoaderCircle } from "lucide-react";
import { FormAlert, FormField, NativeSelect, controlClass } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createUser, updateUser } from "@/lib/actions/users";
import { accountTypeLabels, employerRoleLabels } from "@/lib/labels";
import { canAssignRole } from "@/lib/permissions";
import { userCreateSchema, userUpdateSchema } from "@/lib/schemas";
import type { CompanyOption, StaffRole, UserCreateInput, UserDetail, UserRow } from "@/lib/types";
import { accountTypes } from "@/lib/types";
import { useConsole } from "@/components/shell/console-context";

type Mode = { kind: "create"; roles: StaffRole[]; companies: CompanyOption[] } | { kind: "edit"; user: UserRow | UserDetail };

const empty: UserCreateInput = {
  accountType: "staff",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  title: "",
  roleId: "",
  companyId: "",
  employerRole: "",
};

/** Invite a new account, or edit an existing one's profile details. */
export function UserFormDialog({
  mode,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  mode: Mode;
  trigger?: ReactElement;
  /** Controlled use, e.g. opened from a row menu. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = controlledOpen ?? ownOpen;
  const setOpen = (next: boolean) => (onOpenChange ? onOpenChange(next) : setOwnOpen(next));
  const [formError, setFormError] = useState<string | null>(null);
  const { session } = useConsole();
  const creating = mode.kind === "create";

  const initialValues: UserCreateInput = creating
    ? empty
    : {
        ...empty,
        accountType: mode.user.accountType,
        firstName: mode.user.firstName,
        lastName: mode.user.lastName,
        email: mode.user.email,
        phone: mode.user.phone ?? "",
        title: "title" in mode.user ? (mode.user.title ?? "") : "",
      };

  const form = useFormik<UserCreateInput>({
    initialValues,
    enableReinitialize: true,
    validationSchema: creating ? userCreateSchema : userUpdateSchema,
    onSubmit: async (values, helpers) => {
      setFormError(null);
      const result = creating ? await createUser(values) : await updateUser(mode.user.id, values);
      if (!result.ok) {
        if (result.error.fieldErrors) helpers.setErrors(result.error.fieldErrors);
        setFormError(result.error.message);
        return;
      }
      toast.success(creating ? "Invitation sent" : "Profile updated", creating ? `${values.email} will get an email to finish setting up the account.` : undefined);
      setOpen(false);
      helpers.resetForm();
    },
  });

  const error = (field: keyof UserCreateInput) => (form.touched[field] || form.submitCount > 0) && form.errors[field];
  const field = (name: keyof UserCreateInput) => ({
    id: `user-${name}`,
    name,
    value: form.values[name] as string,
    onChange: form.handleChange,
    onBlur: form.handleBlur,
    "aria-invalid": Boolean(error(name)),
    "aria-describedby": error(name) ? `user-${name}-error` : undefined,
  });

  const assignable = creating ? mode.roles.filter((role) => canAssignRole(session, role)) : [];
  const companies = creating ? mode.companies : [];
  const type = form.values.accountType;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setFormError(null);
          form.resetForm();
        }
      }}
    >
      {trigger && <DialogTrigger render={trigger} />}
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-ink-900">{creating ? "Invite a user" : "Edit profile"}</DialogTitle>
          <DialogDescription>
            {creating
              ? "They'll get an email to verify their address and set a password. The account stays pending until then."
              : `Update ${mode.user.firstName}'s contact details. Email changes go through the account owner.`}
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={form.handleSubmit} className="space-y-4">
          <FormAlert message={formError} />

          {creating && (
            <fieldset>
              <legend className="mb-1.5 text-[13px] font-semibold text-ink-900">Account type</legend>
              <div className="grid grid-cols-3 gap-2">
                {accountTypes.map((option) => (
                  <label
                    key={option}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-border px-3 py-2.5 text-[13px] font-semibold text-slate-700 transition-colors has-checked:border-brand-500 has-checked:bg-brand-50 has-checked:text-brand-800 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
                  >
                    <input
                      type="radio"
                      name="accountType"
                      value={option}
                      checked={type === option}
                      onChange={form.handleChange}
                      className="sr-only"
                    />
                    {accountTypeLabels[option]}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="user-firstName" label="First name" required error={error("firstName")}>
              <input {...field("firstName")} autoComplete="off" className={controlClass} />
            </FormField>
            <FormField id="user-lastName" label="Last name" required error={error("lastName")}>
              <input {...field("lastName")} autoComplete="off" className={controlClass} />
            </FormField>
          </div>

          <FormField id="user-email" label="Email" required={creating} error={error("email")} hint={creating ? undefined : "Only the account owner can change their email."}>
            <input {...field("email")} type="email" disabled={!creating} autoComplete="off" className={controlClass} />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="user-phone" label="Phone" error={error("phone")}>
              <input {...field("phone")} type="tel" placeholder="+91 98123 45670" className={controlClass} />
            </FormField>
            {type !== "candidate" && (
              <FormField id="user-title" label={type === "employer" ? "Designation" : "Job title"} error={error("title")}>
                <input {...field("title")} className={controlClass} placeholder={type === "employer" ? "HR Manager" : "Operations Lead"} />
              </FormField>
            )}
          </div>

          {creating && type === "staff" && (
            <FormField id="user-roleId" label="Console role" required error={error("roleId")} hint="You can only assign roles whose access you already have.">
              <NativeSelect {...field("roleId")}>
                <option value="">Choose a role</option>
                {assignable.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                    {role.permissions.length === 0 && !role.locked ? " (no console access)" : ""}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}

          {creating && type === "employer" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_10rem]">
              <FormField id="user-companyId" label="Company" required error={error("companyId")}>
                <NativeSelect {...field("companyId")}>
                  <option value="">Choose a company</option>
                  {companies.map((company) => (
                    <option key={company.id} value={company.id} disabled={company.seatsLeft <= 0}>
                      {company.name}
                      {company.status === "pending" ? " (pending approval)" : ""}
                      {company.seatsLeft <= 0 ? " (no free seats)" : ` · ${company.seatsLeft} seat${company.seatsLeft === 1 ? "" : "s"} left`}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
              <FormField id="user-employerRole" label="Team role" required error={error("employerRole")}>
                <NativeSelect {...field("employerRole")}>
                  <option value="">Choose</option>
                  {(["admin", "recruiter", "viewer"] as const).map((role) => (
                    <option key={role} value={role}>
                      {employerRoleLabels[role]}
                    </option>
                  ))}
                </NativeSelect>
              </FormField>
            </div>
          )}

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={form.isSubmitting}>
              {form.isSubmitting && <LoaderCircle className="animate-spin" />}
              {creating ? "Send invitation" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
