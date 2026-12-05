"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { apiRequest } from "@/lib/api/client";
import type { ApiResult } from "@/lib/api/result";
import { sessionCookieName } from "@/lib/config";
import { signInSchema } from "@/lib/schemas";
import type { SessionToken } from "@/lib/types";
import { validated } from "./helpers";

/*
 * Sign-in goes through apps/api (POST /auth/sessions), which checks the
 * password, MFA, throttling and account status and returns an opaque session
 * token. We keep it in an httpOnly cookie the browser can't read; every API
 * call forwards it as a bearer token.
 */

/** Only same-app paths, never another origin or the sign-in page itself. */
function safeNext(value: unknown) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/dashboard";
  if (value === "/login" || value.startsWith("/login?") || value.length > 512) return "/dashboard";
  return value;
}

export async function signIn(values: unknown, next: unknown): Promise<ApiResult<{ redirectTo: string }>> {
  const input = await validated(signInSchema, values);
  if (!input.ok) return input;

  const result = await apiRequest<SessionToken>("/auth/sessions", { method: "POST", body: input.data, anonymous: true });
  if (!result.ok) return result;

  (await cookies()).set(sessionCookieName, result.data.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    // Without "keep me signed in" the cookie ends with the browser session.
    expires: input.data.remember ? new Date(result.data.expiresAt) : undefined,
  });
  return { ok: true, data: { redirectTo: safeNext(next) } };
}

export async function signOut() {
  // Revoke the session server-side too; the cookie goes either way.
  await apiRequest<null>("/auth/sessions/current", { method: "DELETE" });
  (await cookies()).delete({ name: sessionCookieName, path: "/" });
  redirect("/login");
}
