/*
 * Result types shared by the data layer, server actions and client components
 * (same contract as apps/talent). Expected failures are values, not
 * exceptions, so every screen can render a proper error state.
 */

export type ApiErrorKind =
  | "unconfigured"
  | "network"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "validation"
  | "rate_limited"
  | "server";

export type ApiFailure = {
  kind: ApiErrorKind;
  message: string;
  /** Field path to message, e.g. { "email": "Enter a valid email" }. */
  fieldErrors: Record<string, string> | null;
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiFailure };

export function failure(
  kind: ApiErrorKind,
  message: string,
  fieldErrors: Record<string, string> | null = null
): { ok: false; error: ApiFailure } {
  return { ok: false, error: { kind, message, fieldErrors } };
}

export function success<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}
