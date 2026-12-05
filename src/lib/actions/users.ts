"use server";

import { getRoles } from "@/lib/api/admin";
import { failure, type ApiResult } from "@/lib/api/result";
import { canAssignRole } from "@/lib/permissions";
import { userCreateSchema, userStatusSchema, userUpdateSchema } from "@/lib/schemas";
import type { UserRow } from "@/lib/types";
import { idOrNull, invalidId, mutate, requirePermission, validated } from "./helpers";

export async function createUser(values: unknown): Promise<ApiResult<UserRow>> {
  const allowed = await requirePermission("users.manage");
  if (!allowed.ok) return allowed;
  const input = await validated(userCreateSchema, values);
  if (!input.ok) return input;

  if (input.data.accountType === "staff") {
    const roles = await getRoles();
    if (!roles.ok) return roles;
    const role = roles.data.find((item) => item.id === input.data.roleId);
    if (!role) return failure("validation", "Choose a role.", { roleId: "That role no longer exists" });
    if (!canAssignRole(allowed.data, role)) return failure("forbidden", "You can't assign a role with more access than your own.");
  }
  return mutate("POST", "/admin/users", input.data);
}

export async function updateUser(userId: unknown, values: unknown): Promise<ApiResult<UserRow>> {
  const allowed = await requirePermission("users.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(userId);
  if (!id) return invalidId();
  const input = await validated(userUpdateSchema, values);
  if (!input.ok) return input;
  return mutate("PATCH", `/admin/users/${id}`, input.data);
}

export async function setUserStatus(userId: unknown, values: unknown): Promise<ApiResult<UserRow>> {
  const allowed = await requirePermission("users.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(userId);
  if (!id) return invalidId();
  if (id === allowed.data.user.id) return failure("conflict", "You can't change your own status.");
  const input = await validated(userStatusSchema, values);
  if (!input.ok) return input;
  return mutate("POST", `/admin/users/${id}/status`, input.data);
}

export async function assignRole(userId: unknown, roleId: unknown): Promise<ApiResult<UserRow>> {
  const allowed = await requirePermission("users.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(userId);
  const role = idOrNull(roleId);
  if (!id || !role) return invalidId();
  if (id === allowed.data.user.id) return failure("conflict", "You can't change your own role.");
  return mutate("PUT", `/admin/users/${id}/role`, { roleId: role });
}

export async function deleteUser(userId: unknown): Promise<ApiResult<null>> {
  const allowed = await requirePermission("users.delete");
  if (!allowed.ok) return allowed;
  const id = idOrNull(userId);
  if (!id) return invalidId();
  if (id === allowed.data.user.id) return failure("conflict", "You can't delete your own account.");
  return mutate("DELETE", `/admin/users/${id}`);
}
