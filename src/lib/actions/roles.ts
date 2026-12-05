"use server";

import type { ApiResult } from "@/lib/api/result";
import { roleSchema } from "@/lib/schemas";
import type { StaffRole } from "@/lib/types";
import { idOrNull, invalidId, mutate, requirePermission, validated } from "./helpers";

export async function createRole(values: unknown): Promise<ApiResult<StaffRole>> {
  const allowed = await requirePermission("roles.manage");
  if (!allowed.ok) return allowed;
  const input = await validated(roleSchema, values);
  if (!input.ok) return input;
  return mutate("POST", "/admin/roles", input.data);
}

export async function updateRole(roleId: unknown, values: unknown): Promise<ApiResult<StaffRole>> {
  const allowed = await requirePermission("roles.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(roleId);
  if (!id) return invalidId();
  const input = await validated(roleSchema, values);
  if (!input.ok) return input;
  return mutate("PATCH", `/admin/roles/${id}`, input.data);
}

export async function deleteRole(roleId: unknown): Promise<ApiResult<null>> {
  const allowed = await requirePermission("roles.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(roleId);
  if (!id) return invalidId();
  return mutate("DELETE", `/admin/roles/${id}`);
}
