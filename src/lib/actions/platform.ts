"use server";

import { failure, type ApiResult } from "@/lib/api/result";
import { announcementSchema, notificationPreferencesSchema, platformConfigSchema, profileSchema, securityPolicySchema } from "@/lib/schemas";
import type { Announcement, NotificationPreferences, PlatformConfig, PlatformModule, SecurityPolicy } from "@/lib/types";
import { idOrNull, invalidId, mutate, requirePermission, validated } from "./helpers";
import { getSession } from "@/lib/api/admin";

/* Modules and announcements --------------------------------------------------- */

export async function setModuleEnabled(moduleKey: unknown, enabled: unknown): Promise<ApiResult<PlatformModule>> {
  const allowed = await requirePermission("platform.manage");
  if (!allowed.ok) return allowed;
  const key = idOrNull(moduleKey);
  if (!key) return invalidId();
  if (typeof enabled !== "boolean") return failure("validation", "Invalid request.");
  return mutate("PATCH", `/admin/platform/modules/${key}`, { enabled });
}

export async function saveAnnouncement(announcementId: unknown, values: unknown): Promise<ApiResult<Announcement>> {
  const allowed = await requirePermission("platform.manage");
  if (!allowed.ok) return allowed;
  const input = await validated(announcementSchema, values);
  if (!input.ok) return input;
  if (announcementId === null) return mutate("POST", "/admin/announcements", input.data);
  const id = idOrNull(announcementId);
  if (!id) return invalidId();
  return mutate("PATCH", `/admin/announcements/${id}`, input.data);
}

export async function deleteAnnouncement(announcementId: unknown): Promise<ApiResult<null>> {
  const allowed = await requirePermission("platform.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(announcementId);
  if (!id) return invalidId();
  return mutate("DELETE", `/admin/announcements/${id}`);
}

/* Settings -------------------------------------------------------------------- */

export async function updateProfile(values: unknown): Promise<ApiResult<null>> {
  const session = await getSession();
  if (!session.ok) return session;
  const input = await validated(profileSchema, values);
  if (!input.ok) return input;
  return mutate("PATCH", "/admin/me/profile", input.data);
}

export async function updateNotificationPreferences(values: unknown): Promise<ApiResult<NotificationPreferences>> {
  const session = await getSession();
  if (!session.ok) return session;
  const input = await validated(notificationPreferencesSchema, values);
  if (!input.ok) return input;
  return mutate("PUT", "/admin/me/notifications", input.data);
}

export async function updatePlatformConfig(values: unknown): Promise<ApiResult<PlatformConfig>> {
  const allowed = await requirePermission("settings.manage");
  if (!allowed.ok) return allowed;
  const input = await validated(platformConfigSchema, values);
  if (!input.ok) return input;
  return mutate("PATCH", "/admin/settings/platform", input.data);
}

export async function updateSecurityPolicy(values: unknown): Promise<ApiResult<SecurityPolicy>> {
  const allowed = await requirePermission("settings.manage");
  if (!allowed.ok) return allowed;
  const input = await validated(securityPolicySchema, values);
  if (!input.ok) return input;
  return mutate("PATCH", "/admin/settings/security", input.data);
}
