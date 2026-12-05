"use server";

import type { ApiResult } from "@/lib/api/result";
import { companyDecisionSchema, companyStatusSchema, listingDecisionSchema, verificationDecisionSchema } from "@/lib/schemas";
import type { CompanyRow } from "@/lib/types";
import { idOrNull, invalidId, mutate, requirePermission, validated } from "./helpers";

/* Candidate reviews use the existing apps/talent staff endpoints. */

export async function decideVerification(candidateId: unknown, values: unknown): Promise<ApiResult<null>> {
  const allowed = await requirePermission("verifications.review");
  if (!allowed.ok) return allowed;
  const id = idOrNull(candidateId);
  if (!id) return invalidId();
  const input = await validated(verificationDecisionSchema, values);
  if (!input.ok) return input;
  return mutate("POST", `/staff/candidates/${id}/verification`, input.data);
}

export async function decideListing(candidateId: unknown, values: unknown): Promise<ApiResult<null>> {
  const allowed = await requirePermission("listings.review");
  if (!allowed.ok) return allowed;
  const id = idOrNull(candidateId);
  if (!id) return invalidId();
  const input = await validated(listingDecisionSchema, values);
  if (!input.ok) return input;
  return mutate("POST", `/staff/candidates/${id}/listing`, input.data);
}

/* Employers */

export async function decideCompany(companyId: unknown, values: unknown): Promise<ApiResult<CompanyRow>> {
  const allowed = await requirePermission("employers.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(companyId);
  if (!id) return invalidId();
  const input = await validated(companyDecisionSchema, values);
  if (!input.ok) return input;
  return mutate("POST", `/admin/employers/${id}/decision`, input.data);
}

export async function setCompanyStatus(companyId: unknown, values: unknown): Promise<ApiResult<CompanyRow>> {
  const allowed = await requirePermission("employers.manage");
  if (!allowed.ok) return allowed;
  const id = idOrNull(companyId);
  if (!id) return invalidId();
  const input = await validated(companyStatusSchema, values);
  if (!input.ok) return input;
  return mutate("POST", `/admin/employers/${id}/status`, input.data);
}
