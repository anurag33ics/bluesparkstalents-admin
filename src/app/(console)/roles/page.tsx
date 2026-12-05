import type { Metadata } from "next";
import Link from "next/link";
import { Check, Crown, KeyRound, Lock, Minus, Pencil, Plus, ShieldCheck, UsersRound } from "lucide-react";
import { cn } from "cn";
import { ApiErrorState } from "@/components/common/api-error-state";
import { PageHeader } from "@/components/common/page-header";
import { Panel, PanelBody, PanelHeader } from "@/components/common/panel";
import { DeleteRoleButton } from "@/components/roles/delete-role-button";
import { RoleFormDialog } from "@/components/roles/role-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getRoles, getSession } from "@/lib/api/admin";
import { pluralize } from "@/lib/format";
import { permissionGroups, permissionMeta, reservedPermissions } from "@/lib/permissions";

export const metadata: Metadata = { title: "Roles & Permissions" };

export default async function RolesPage() {
  const [session, result] = await Promise.all([getSession(), getRoles()]);
  const header = (actions?: React.ReactNode) => (
    <PageHeader
      eyebrow="Access control"
      title="Roles & Permissions"
      description="Decide what each staff role can do in the admin console. Candidates and employers never get console access."
      actions={actions}
    />
  );
  if (!result.ok) {
    return (
      <>
        {header()}
        <ApiErrorState error={result.error} />
      </>
    );
  }

  const canManage = session.ok && session.data.permissions.includes("roles.manage");
  const roles = result.data;

  return (
    <>
      {header(
        canManage && (
          <RoleFormDialog
            trigger={
              <Button size="lg">
                <Plus /> New role
              </Button>
            }
          />
        )
      )}

      {!canManage && (
        <p className="mb-6 flex items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-[13px] text-brand-900">
          <Lock className="size-4 shrink-0" /> You can see roles, but only a Super Admin can change them.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {roles.map((role) => (
          <Panel key={role.id} className={cn("flex flex-col", role.locked && "border-ink-900/20 ring-1 ring-ink-900/10")}>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl",
                    role.locked ? "bg-linear-to-br from-ink-900 to-brand-700 text-white" : "bg-brand-50 text-brand-700"
                  )}
                >
                  {role.locked ? <Crown className="size-5" /> : <KeyRound className="size-5" />}
                </span>
                <div className="flex flex-wrap justify-end gap-1.5">
                  {role.system ? <Badge tone="navy">System</Badge> : <Badge tone="cyan">Custom</Badge>}
                  {role.locked && (
                    <Badge tone="neutral">
                      <Lock /> Locked
                    </Badge>
                  )}
                </div>
              </div>
              <h2 className="mt-3 text-[16px] font-bold text-ink-900">{role.name}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">{role.description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-slate-600">
                <Link href={`/users?type=staff&role=${role.id}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
                  <UsersRound className="size-3.5" /> {pluralize(role.memberCount, "member")}
                </Link>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" />
                  {role.locked ? "All permissions" : role.permissions.length ? pluralize(role.permissions.length, "permission") : "No console access"}
                </span>
              </div>
            </div>
            {canManage && !role.locked && (
              <div className="flex items-center justify-between gap-2 border-t border-border/70 px-3 py-2">
                <RoleFormDialog
                  role={role}
                  trigger={
                    <Button variant="ghost" size="lg">
                      <Pencil /> Edit permissions
                    </Button>
                  }
                />
                {!role.system && <DeleteRoleButton role={role} />}
              </div>
            )}
            {canManage && !role.locked && !role.system && role.memberCount > 0 && (
              <p className="px-5 pb-3 text-[11.5px] text-muted-foreground">Move its members to another role before deleting it.</p>
            )}
          </Panel>
        ))}
      </div>

      <Panel className="mt-6 overflow-hidden">
        <PanelHeader title="Permission matrix" description="Every role against every module permission" icon={<ShieldCheck />} />
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-200 text-left text-[13px]">
            <caption className="sr-only">Permissions granted to each role</caption>
            <thead className="border-y border-border/70 bg-canvas text-xs text-slate-500">
              <tr>
                <th scope="col" className="sticky left-0 z-10 bg-canvas px-5 py-3 font-semibold">
                  Permission
                </th>
                {roles.map((role) => (
                  <th key={role.id} scope="col" className="px-3 py-3 text-center font-semibold whitespace-nowrap">
                    {role.name}
                  </th>
                ))}
              </tr>
            </thead>
            {permissionGroups.map((group) => (
              <tbody key={group.label} className="divide-y divide-border/60 border-b border-border/70">
                <tr>
                  <th colSpan={roles.length + 1} scope="colgroup" className="bg-white px-5 pt-4 pb-1 text-[11px] font-bold tracking-[0.12em] text-slate-400 uppercase">
                    {group.label}
                  </th>
                </tr>
                {group.permissions.map((permission) => (
                  <tr key={permission}>
                    <th scope="row" className="sticky left-0 z-10 bg-white px-5 py-2.5 font-medium text-slate-700">
                      {permissionMeta[permission].label}
                      {reservedPermissions.includes(permission) && <Lock className="ml-1.5 inline size-3 -translate-y-px text-slate-400" aria-label="Super Admin only" />}
                    </th>
                    {roles.map((role) => {
                      const granted = role.locked || role.permissions.includes(permission);
                      return (
                        <td key={role.id} className="px-3 py-2.5 text-center">
                          {granted ? (
                            <Check className="mx-auto size-4 text-emerald-600" aria-label="Granted" />
                          ) : (
                            <Minus className="mx-auto size-4 text-slate-300" aria-label="Not granted" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <PanelBody className="pt-4 text-xs text-muted-foreground">
          <Lock className="mr-1 inline size-3 -translate-y-px" /> Managing roles and platform settings is reserved for the Super Admin role, so no
          other role can grant itself more access.
        </PanelBody>
      </Panel>
    </>
  );
}
