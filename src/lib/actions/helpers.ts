import "server-only";
import { refresh } from "next/cache";
import type * as Yup from "yup";
import { getSession } from "@/lib/api/admin";
import { apiRequest, type HttpMethod } from "@/lib/api/client";
import { failure, type ApiResult } from "@/lib/api/result";
import { deniedReason } from "@/lib/permissions";
import { validateWith } from "@/lib/schemas";
import type { AdminSession, Permission } from "@/lib/types";

/*
 * Server actions are public POST endpoints, so each one re-validates its input
 * and re-checks the caller's permission here before calling the API, and the
 * API re-checks auth, permissions and escalation rules on its side. Nothing
 * from the client is trusted.
 */

const invalidMessage = "Some details need fixing. Check the highlighted fields.";

export async function validated<S extends Yup.AnySchema>(schema: S, input: unknown): Promise<ApiResult<Yup.InferType<S>>> {
  const result = await validateWith(schema, input);
  return result.ok ? { ok: true, data: result.data } : failure("validation", invalidMessage, result.fieldErrors);
}

/** Calls the API and, on success, refreshes the page so server data is current. */
export async function mutate<T>(method: Exclude<HttpMethod, "GET">, path: string, body?: unknown): Promise<ApiResult<T>> {
  const result = await apiRequest<T>(path, { method, body });
  if (result.ok) refresh();
  return result;
}

/** IDs end up in API paths, so only accept plain identifiers. */
export function idOrNull(value: unknown): string | null {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(value) ? value : null;
}

export const invalidId = () => failure("validation", "That item no longer exists. Refresh the page and try again.");

/** Defence in depth; the API makes the real decision. */
export async function requirePermission(permission: Permission): Promise<ApiResult<AdminSession>> {
  const session = await getSession();
  if (!session.ok) return session;
  if (!session.data.permissions.includes(permission)) return failure("forbidden", deniedReason(permission));
  return session;
}
