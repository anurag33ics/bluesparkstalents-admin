import "server-only";
import { cache } from "react";
import { apiRequest, type Query } from "./client";
import type {
  AdminSession,
  Alert,
  AuditLog,
  AuditQuery,
  CompanyDetail,
  CompanyList,
  CompanyOption,
  CompanyQuery,
  IsoDate,
  ListingStatus,
  Overview,
  Platform,
  Reports,
  ReviewQueueItem,
  Settings,
  ShellCounts,
  StaffRole,
  UserDetail,
  UserList,
  UserQuery,
  VerificationStatus,
} from "@/lib/types";

/*
 * Admin reads. Screens load data through these functions only, so the paths
 * below are the full read contract with apps/api. The API checks the caller's
 * permissions on every endpoint and answers 403 when they're missing.
 * Single-value reads use React `cache` so a layout and page share one call.
 */

export const getSession = cache(() => apiRequest<AdminSession>("/admin/me"));

export const getShellCounts = cache(() => apiRequest<ShellCounts>("/admin/me/counts"));

export const getAlerts = cache(() => apiRequest<Alert[]>("/admin/alerts"));

export const getOverview = cache(() => apiRequest<Overview>("/admin/overview"));

export function getUsers(query: UserQuery) {
  return apiRequest<UserList>("/admin/users", { query: query as Query });
}

export const getUser = cache((userId: string) => apiRequest<UserDetail>(`/admin/users/${encodeURIComponent(userId)}`));

export const getRoles = cache(() => apiRequest<StaffRole[]>("/admin/roles"));

export function getCompanies(query: CompanyQuery) {
  return apiRequest<CompanyList>("/admin/employers", { query: query as Query });
}

export const getCompany = cache((companyId: string) =>
  apiRequest<CompanyDetail>(`/admin/employers/${encodeURIComponent(companyId)}`)
);

export const getCompanyOptions = cache(() => apiRequest<CompanyOption[]>("/admin/employers/options"));

/* Review queues: the existing apps/talent staff endpoints. */

export const getVerificationQueue = cache((status: VerificationStatus) =>
  apiRequest<ReviewQueueItem[]>("/staff/verifications", { query: { status } })
);

export const getListingQueue = cache((status: ListingStatus) =>
  apiRequest<ReviewQueueItem[]>("/staff/listings", { query: { status } })
);

export const getReports = cache((from: IsoDate, to: IsoDate) => apiRequest<Reports>("/admin/reports", { query: { from, to } }));

export function getAuditLog(query: AuditQuery) {
  return apiRequest<AuditLog>("/admin/audit-logs", { query: query as Query });
}

export const getPlatform = cache(() => apiRequest<Platform>("/admin/platform"));

export const getSettings = cache(() => apiRequest<Settings>("/admin/settings"));
