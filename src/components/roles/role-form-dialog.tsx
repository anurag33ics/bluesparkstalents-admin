"use client";

import { useState, type ReactElement } from "react";
import { useFormik } from "formik";
import { Lock, LoaderCircle } from "lucide-react";
import { FormAlert, FormField, controlClass } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { createRole, updateRole } from "@/lib/actions/roles";
import { impliedPermissions, normalizePermissions, permissionGroups, permissionMeta, reservedPermissions } from "@/lib/permissions";
import { roleSchema } from "@/lib/schemas";
import type { Permission, RoleInput, StaffRole } from "@/lib/types";

/** Create a custom role, or change a role's description and module permissions. */
export function RoleFormDialog({ role, trigger }: { role?: StaffRole; trigger: ReactElement }) {
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const form = useFormik<RoleInput>({
    initialValues: { name: role?.name ?? "", description: role?.description ?? "", permissions: role?.permissions ?? [] },
    enableReinitialize: true,
    validationSchema: roleSchema,
    onSubmit: async (values, helpers) => {
      setFormError(null);
      const result = role ? await updateRole(role.id, values) : await createRole(values);
      if (!result.ok) {
        if (result.error.fieldErrors) helpers.setErrors(result.error.fieldErrors);
        setFormError(result.error.message);
        return;
      }
      toast.success(role ? `${values.name} updated` : `${values.name} created`, "Changes apply to every member on their next page load.");
      setOpen(false);
      helpers.resetForm();
    },
  });

  const toggle = (permission: Permission, checked: boolean) => {
    const current = new Set(form.values.permissions);
    if (checked) current.add(permission);
    else {
      current.delete(permission);
      // Dropping a view permission also drops what depends on it.
      for (const [dependent, needs] of Object.entries(impliedPermissions)) {
        if (needs?.includes(permission)) current.delete(dependent as Permission);
      }
    }
    void form.setFieldValue("permissions", normalizePermissions([...current]));
  };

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
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-ink-900">{role ? `Edit ${role.name}` : "Create a role"}</DialogTitle>
          <DialogDescription>
            Choose what members of this role can do in the admin console. Managing a module includes viewing it.
          </DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={form.handleSubmit} className="space-y-4">
          <FormAlert message={formError} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[16rem_minmax(0,1fr)]">
            <FormField
              id="role-name"
              label="Role name"
              required
              error={(form.touched.name || form.submitCount > 0) && form.errors.name}
              hint={role?.system ? "System roles keep their name." : undefined}
            >
              <input
                id="role-name"
                name="name"
                value={form.values.name}
                onChange={form.handleChange}
                onBlur={form.handleBlur}
                disabled={role?.system}
                className={controlClass}
                placeholder="e.g. Content Moderator"
              />
            </FormField>
            <FormField id="role-description" label="Description" error={form.touched.description && form.errors.description}>
              <input
                id="role-description"
                name="description"
                value={form.values.description}
                onChange={form.handleChange}
                onBlur={form.handleBlur}
                className={controlClass}
                placeholder="What this role is for"
              />
            </FormField>
          </div>

          <fieldset className="space-y-3">
            <legend className="mb-1 text-[13px] font-semibold text-ink-900">
              Permissions <span className="font-normal text-muted-foreground">({form.values.permissions.length} selected)</span>
            </legend>
            {permissionGroups.map((group) => (
              <div key={group.label} className="rounded-xl border border-border/80 p-3">
                <p className="mb-2 text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">{group.label}</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.permissions.map((permission) => {
                    const reserved = reservedPermissions.includes(permission);
                    const id = `perm-${permission}`;
                    return (
                      <label
                        key={permission}
                        htmlFor={id}
                        className={`flex gap-2.5 rounded-lg p-2 ${reserved ? "cursor-not-allowed bg-slate-50" : "cursor-pointer hover:bg-canvas"}`}
                      >
                        <Checkbox
                          id={id}
                          className="mt-0.5"
                          disabled={reserved}
                          checked={form.values.permissions.includes(permission)}
                          onCheckedChange={(checked) => toggle(permission, checked === true)}
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-900">
                            {permissionMeta[permission].label}
                            {reserved && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-ink-900 px-1.5 py-px text-[10px] font-bold text-white">
                                <Lock className="size-2.5" /> Super Admin only
                              </span>
                            )}
                          </span>
                          <span className="block text-xs text-muted-foreground">{permissionMeta[permission].description}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </fieldset>

          <DialogFooter className="pt-1">
            <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={form.isSubmitting}>
              {form.isSubmitting && <LoaderCircle className="animate-spin" />}
              {role ? "Save role" : "Create role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
