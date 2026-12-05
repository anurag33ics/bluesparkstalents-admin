import type { AdminSession, Permission } from "@/lib/types";
import { permissionKeys } from "@/lib/types";

/*
 * Permission catalogue and the escalation rules the API enforces. The console
 * uses them to hide or disable what a role can't do and server actions
 * re-check them, but apps/api (and lib/demo in development) make the decision.
 */

export type PermissionGroup = { label: string; permissions: Permission[] };

export const permissionMeta: Record<Permission, { label: string; description: string }> = {
  "users.view": { label: "View users", description: "See every account, profile and its activity history." },
  "users.manage": { label: "Manage users", description: "Create and edit accounts, change status and assign roles." },
  "users.delete": { label: "Delete users", description: "Permanently delete accounts." },
  "roles.manage": { label: "Manage roles", description: "Create roles and change what each role can do." },
  "employers.view": { label: "View employers", description: "See companies, their plans and their teams." },
  "employers.manage": { label: "Manage employers", description: "Approve sign-ups and suspend or reinstate companies." },
  "verifications.review": { label: "Review verifications", description: "Verify candidate documents or ask for changes." },
  "listings.review": { label: "Review listings", description: "Approve or reject hiring-portal listings." },
  "reports.view": { label: "View reports", description: "Open growth, revenue and review analytics." },
  "reports.export": { label: "Export reports", description: "Download reports and the activity log as CSV." },
  "audit.view": { label: "View activity log", description: "See the audit trail of every sensitive action." },
  "platform.manage": { label: "Manage platform", description: "Switch modules on or off and publish announcements." },
  "settings.manage": { label: "Manage settings", description: "Change platform configuration and security policy." },
};

export const permissionGroups: PermissionGroup[] = [
  { label: "Users", permissions: ["users.view", "users.manage", "users.delete"] },
  { label: "Access control", permissions: ["roles.manage"] },
  { label: "Employers", permissions: ["employers.view", "employers.manage"] },
  { label: "Talent operations", permissions: ["verifications.review", "listings.review"] },
  { label: "Insights", permissions: ["reports.view", "reports.export", "audit.view"] },
  { label: "Platform", permissions: ["platform.manage", "settings.manage"] },
];

export const allPermissions: Permission[] = [...permissionKeys];

/**
 * Held only by the Super Admin role and never grantable to another role, so
 * nobody else can rewrite access rules or the security policy.
 */
export const reservedPermissions: Permission[] = ["roles.manage", "settings.manage"];

/** Permissions a permission needs alongside it (managing implies viewing). */
export const impliedPermissions: Partial<Record<Permission, Permission[]>> = {
  "users.manage": ["users.view"],
  "users.delete": ["users.view", "users.manage"],
  "employers.manage": ["employers.view"],
  "reports.export": ["reports.view"],
};

/** Adds implied permissions and drops unknown or reserved ones. */
export function normalizePermissions(permissions: readonly string[]): Permission[] {
  const set = new Set<Permission>();
  for (const value of permissions) {
    if (!(allPermissions as string[]).includes(value)) continue;
    const permission = value as Permission;
    if (reservedPermissions.includes(permission)) continue;
    set.add(permission);
    for (const implied of impliedPermissions[permission] ?? []) set.add(implied);
  }
  return allPermissions.filter((permission) => set.has(permission));
}

export function can(session: Pick<AdminSession, "permissions">, permission: Permission) {
  return session.permissions.includes(permission);
}

export function deniedReason(permission: Permission) {
  return `Your role doesn't include "${permissionMeta[permission].label}". Ask a Super Admin for access.`;
}

/**
 * Privilege-escalation rule for assigning a role: a Super Admin can assign any
 * role; anyone else only a role whose permissions they already hold, and never
 * the Super Admin role.
 */
export function canAssignRole(
  session: Pick<AdminSession, "permissions" | "superAdmin">,
  role: { key: string; permissions: Permission[] }
) {
  if (session.superAdmin) return true;
  if (role.key === "super_admin") return false;
  return role.permissions.every((permission) => session.permissions.includes(permission));
}
