import * as Yup from "yup";
import {
  accountTypes,
  announcementAudiences,
  announcementTones,
  notificationTopics,
  permissionKeys,
  type CheckStatus,
  type VerificationCheckKey,
} from "@/lib/types";

/*
 * Input schemas shared by client forms (instant feedback) and server actions
 * (which re-validate, because actions are public endpoints).
 */

const trimmed = (max: number) => Yup.string().trim().max(max, `Keep it under ${max} characters`);

const personName = (label: string) =>
  trimmed(60)
    .min(1, `Enter the ${label}`)
    .matches(/^[\p{L}\p{M}' .-]+$/u, `Use letters only in the ${label}`)
    .required(`Enter the ${label}`);

const email = Yup.string().trim().lowercase().email("Enter a valid email address").max(254).required("Enter an email address");

const phone = Yup.string()
  .trim()
  .max(20)
  .matches(/^$|^\+?[0-9][0-9 -]{6,18}$/, "Enter a valid phone number, e.g. +91 98123 45670")
  .default("");

/* Auth ------------------------------------------------------------------------ */

export const signInSchema = Yup.object({
  email: Yup.string().trim().lowercase().email("Enter a valid email address").max(254).required("Enter your work email"),
  password: Yup.string().max(200).required("Enter your password"),
  remember: Yup.boolean().default(false),
});

/* Users ----------------------------------------------------------------------- */

export const userCreateSchema = Yup.object({
  accountType: Yup.mixed<(typeof accountTypes)[number]>().oneOf([...accountTypes], "Choose an account type").required("Choose an account type"),
  firstName: personName("first name"),
  lastName: personName("last name"),
  email,
  phone,
  title: trimmed(80).default(""),
  roleId: Yup.string()
    .default("")
    .when("accountType", {
      is: "staff",
      then: (schema) => schema.required("Choose a role"),
      otherwise: (schema) => schema.transform(() => ""),
    }),
  companyId: Yup.string()
    .default("")
    .when("accountType", {
      is: "employer",
      then: (schema) => schema.required("Choose a company"),
      otherwise: (schema) => schema.transform(() => ""),
    }),
  employerRole: Yup.mixed<"admin" | "recruiter" | "viewer" | "">()
    .default("")
    .when("accountType", {
      is: "employer",
      then: (schema) => schema.oneOf(["admin", "recruiter", "viewer"], "Choose a team role").required("Choose a team role"),
      otherwise: (schema) => schema.transform(() => ""),
    }),
});

export const userUpdateSchema = Yup.object({
  firstName: personName("first name"),
  lastName: personName("last name"),
  phone,
  title: trimmed(80).default(""),
});

export const userStatusSchema = Yup.object({
  status: Yup.mixed<"active" | "inactive">().oneOf(["active", "inactive"]).required(),
  reason: trimmed(500).default("").when("status", {
    is: "inactive",
    then: (schema) => schema.min(5, "Give a short reason (at least 5 characters)").required("Give a reason"),
  }),
});

/* Roles ----------------------------------------------------------------------- */

export const roleSchema = Yup.object({
  name: trimmed(40).min(3, "Use at least 3 characters").required("Name the role"),
  description: trimmed(200).default(""),
  permissions: Yup.array(Yup.mixed<(typeof permissionKeys)[number]>().oneOf([...permissionKeys]).required())
    .default([])
    .required(),
});

/* Employers and reviews --------------------------------------------------------- */

export const companyDecisionSchema = Yup.object({
  decision: Yup.mixed<"approve" | "reject">().oneOf(["approve", "reject"]).required(),
  note: trimmed(1000).default("").when("decision", {
    is: "reject",
    then: (schema) => schema.min(10, "Tell the company why (at least 10 characters)").required("Tell the company why"),
  }),
});

export const companyStatusSchema = Yup.object({
  status: Yup.mixed<"active" | "suspended">().oneOf(["active", "suspended"]).required(),
  reason: trimmed(500).default("").when("status", {
    is: "suspended",
    then: (schema) => schema.min(5, "Give a short reason (at least 5 characters)").required("Give a reason"),
  }),
});

const checkKeys: VerificationCheckKey[] = ["identity", "resume", "education", "experience", "skills"];
const checkStatuses: CheckStatus[] = ["pending", "approved", "changes_required", "rejected"];

/** Same rules as apps/talent's verificationDecisionSchema. */
export const verificationDecisionSchema = Yup.object({
  decision: Yup.mixed<"verified" | "changes_required" | "rejected">().oneOf(["verified", "changes_required", "rejected"]).required(),
  feedback: trimmed(2000).default("").when("decision", {
    is: (value: string) => value !== "verified",
    then: (schema) => schema.min(10, "Tell the candidate what to fix (at least 10 characters)").required("Tell the candidate what to fix"),
  }),
  checks: Yup.array(
    Yup.object({
      key: Yup.mixed<VerificationCheckKey>().oneOf(checkKeys).required(),
      status: Yup.mixed<CheckStatus>().oneOf(checkStatuses).required(),
      comment: trimmed(500).default(""),
    })
  )
    .length(checkKeys.length, "Review every check")
    .required()
    .test("verified-needs-approvals", "Approve every check before verifying", function (checks) {
      return this.parent.decision !== "verified" || (checks ?? []).every((check) => check.status === "approved");
    }),
});

export const listingDecisionSchema = Yup.object({
  decision: Yup.mixed<"approve" | "reject">().oneOf(["approve", "reject"]).required(),
  note: trimmed(1000).default("").when("decision", {
    is: "reject",
    then: (schema) => schema.min(10, "Tell the candidate why (at least 10 characters)").required("Tell the candidate why"),
  }),
});

/* Platform -------------------------------------------------------------------- */

const isoInstant = Yup.string().test("iso", "Pick a valid date and time", (value) => !value || !Number.isNaN(Date.parse(value)));

export const announcementSchema = Yup.object({
  title: trimmed(90).min(4, "Use at least 4 characters").required("Add a title"),
  body: trimmed(600).min(10, "Say a little more (at least 10 characters)").required("Write the announcement"),
  audience: Yup.mixed<(typeof announcementAudiences)[number]>().oneOf([...announcementAudiences]).required(),
  tone: Yup.mixed<(typeof announcementTones)[number]>().oneOf([...announcementTones]).required(),
  published: Yup.boolean().default(false),
  startsAt: isoInstant.required("Pick when it starts"),
  endsAt: isoInstant
    .nullable()
    .default(null)
    .test("after-start", "End after the start time", function (value) {
      return !value || !this.parent.startsAt || Date.parse(value) > Date.parse(this.parent.startsAt);
    }),
});

/* Settings -------------------------------------------------------------------- */

export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || !value || value.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const timeZone = Yup.string().required("Choose a time zone").test("tz", "Choose a valid time zone", isTimeZone);

export const profileSchema = Yup.object({
  firstName: personName("first name"),
  lastName: personName("last name"),
  title: trimmed(80).default(""),
  phone,
  timeZone,
});

export const platformConfigSchema = Yup.object({
  platformName: trimmed(60).min(2, "Use at least 2 characters").required("Name the platform"),
  supportEmail: email,
  supportPhone: phone,
  defaultTimeZone: timeZone,
  candidateRegistration: Yup.boolean().required(),
  employerRegistration: Yup.boolean().required(),
  employerApprovalRequired: Yup.boolean().required(),
  verificationSlaHours: Yup.number().typeError("Enter a number of hours").integer("Use whole hours").min(4, "At least 4 hours").max(240, "At most 240 hours").required(),
  maintenanceMode: Yup.boolean().required(),
  maintenanceMessage: trimmed(240).default("").when("maintenanceMode", {
    is: true,
    then: (schema) => schema.min(10, "Tell visitors what's happening (at least 10 characters)").required("Tell visitors what's happening"),
  }),
});

const cidr = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}(\/(3[0-2]|[12]?\d))?$/;

export const securityPolicySchema = Yup.object({
  requireStaffMfa: Yup.boolean().required(),
  sessionTimeoutMinutes: Yup.number().typeError("Enter minutes").integer().min(15, "At least 15 minutes").max(1440, "At most 24 hours").required(),
  passwordMinLength: Yup.number().typeError("Enter a length").integer().min(10, "At least 10 characters").max(64, "At most 64").required(),
  maxLoginAttempts: Yup.number().typeError("Enter a number").integer().min(3, "At least 3").max(20, "At most 20").required(),
  ipAllowlist: Yup.array(Yup.string().trim().matches(cidr, "Use an IPv4 address or CIDR range, e.g. 203.0.113.0/24").required())
    .max(50, "Up to 50 ranges")
    .default([]),
});

export const notificationPreferencesSchema = Yup.object(
  Object.fromEntries(
    notificationTopics.map((topic) => [topic, Yup.object({ email: Yup.boolean().required(), inApp: Yup.boolean().required() }).required()])
  ) as Record<(typeof notificationTopics)[number], Yup.ObjectSchema<{ email: boolean; inApp: boolean }>>
);

/* Shared ---------------------------------------------------------------------- */

export async function validateWith<S extends Yup.AnySchema>(
  schema: S,
  input: unknown
): Promise<{ ok: true; data: Yup.InferType<S> } | { ok: false; fieldErrors: Record<string, string> }> {
  try {
    const data = await schema.validate(input, { abortEarly: false, stripUnknown: true });
    return { ok: true, data };
  } catch (error) {
    if (error instanceof Yup.ValidationError) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of error.inner.length ? error.inner : [error]) {
        if (issue.path && !fieldErrors[issue.path]) fieldErrors[issue.path] = issue.message;
      }
      return { ok: false, fieldErrors };
    }
    throw error;
  }
}
