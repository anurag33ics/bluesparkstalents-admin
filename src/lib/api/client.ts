import "server-only";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { sessionCookieName } from "@/lib/config";
import { failure, type ApiErrorKind, type ApiFailure, type ApiResult } from "./result";

/*
 * Server-side client for the admin endpoints of apps/api. The API owns
 * authentication, permissions, escalation rules and the audit log; this
 * client forwards the signed-in admin's session token and maps responses to
 * ApiResult values.
 *
 * Modes:
 * - live:         API_URL is set.
 * - demo:         API_URL is unset and we're under `next dev` (or
 *                 ADMIN_DEMO_MODE=true). Requests are answered by the
 *                 in-memory implementation in lib/demo, which enforces the
 *                 same rules, so every workflow can be used before the API
 *                 exists. Delete lib/demo once it's live.
 * - unconfigured: neither; screens show a "service not connected" state.
 */

const apiUrl = (process.env.API_URL ?? "").replace(/\/+$/, "");
const timeoutMs = 15_000;

export type ApiMode = "live" | "demo" | "unconfigured";

export function apiMode(): ApiMode {
  if (apiUrl) return "live";
  if (process.env.ADMIN_DEMO_MODE === "true" || process.env.NODE_ENV === "development") return "demo";
  return "unconfigured";
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type QueryValue = string | number | boolean | null | undefined | string[];
export type Query = Record<string, QueryValue>;

export type RequestOptions = {
  method?: HttpMethod;
  query?: Query;
  body?: unknown;
  /** Sign-in is the only call made without a session. */
  anonymous?: boolean;
};

/** The visitor's address, for the API's audit log and sign-in throttling. */
async function clientIp() {
  const list = await headers();
  return list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip") || null;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  // Admin data is per user and per request: never prerender it.
  await connection();
  const method = options.method ?? "GET";
  const mode = apiMode();

  if (mode === "unconfigured") {
    return failure("unconfigured", "The admin API isn't connected yet, so we can't load this right now.");
  }

  const token = (await cookies()).get(sessionCookieName)?.value ?? null;
  if (!token && !options.anonymous) return failure("unauthorized", fallbackMessages.unauthorized);
  const ip = await clientIp();

  if (mode === "demo") {
    const { demoRequest } = await import("@/lib/demo/router");
    return demoRequest<T>(method, path, { ...options, token, ip });
  }

  const url = new URL(`${apiUrl}/v1${path}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (Array.isArray(value)) {
      if (value.length) url.searchParams.set(key, value.join(","));
    } else if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const requestHeaders: Record<string, string> = { Accept: "application/json" };
  if (token && !options.anonymous) requestHeaders.Authorization = `Bearer ${token}`;
  if (ip) requestHeaders["X-Forwarded-For"] = ip;
  let body: BodyInit | undefined;
  if (options.body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(url, { method, headers: requestHeaders, body, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
  } catch (error) {
    console.error(`[api] ${method} ${path} failed to connect`, error);
    return failure("network", fallbackMessages.network);
  }

  if (response.status === 204) return { ok: true, data: undefined as T };

  const payload: unknown = await response.json().catch(() => null);
  if (response.ok) return { ok: true, data: payload as T };

  if (response.status >= 500) console.error(`[api] ${method} ${path} returned ${response.status}`, payload);
  return { ok: false, error: toFailure(response.status, payload) };
}

/** Error body every apps/api endpoint returns on 4xx/5xx. */
type ErrorBody = {
  error?: { code?: string; message?: string; fields?: Record<string, string> };
};

const kindByStatus: Record<number, ApiErrorKind> = {
  400: "validation",
  401: "unauthorized",
  403: "forbidden",
  404: "not_found",
  409: "conflict",
  422: "validation",
  429: "rate_limited",
};

export const fallbackMessages: Record<ApiErrorKind, string> = {
  unconfigured: "The admin API isn't connected yet.",
  network: "We couldn't reach our servers. Check your connection and try again.",
  unauthorized: "Your session has ended. Sign in again to continue.",
  forbidden: "You don't have permission to do that.",
  not_found: "We couldn't find what you were looking for.",
  conflict: "That changed while you were working. Refresh the page and try again.",
  validation: "Some details need fixing. Check the highlighted fields.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  server: "Something went wrong on our side. Please try again in a few minutes.",
};

function toFailure(status: number, payload: unknown): ApiFailure {
  const kind = kindByStatus[status] ?? "server";
  const body = (payload ?? {}) as ErrorBody;

  return {
    kind,
    // Only 4xx messages are written for people; 5xx bodies may carry internals.
    message: status < 500 && body.error?.message ? body.error.message : fallbackMessages[kind],
    fieldErrors: status < 500 ? (body.error?.fields ?? null) : null,
  };
}
