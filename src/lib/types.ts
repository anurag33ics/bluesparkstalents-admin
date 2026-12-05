/*
 * Admin console data contract. Every shape here is what apps/api returns from
 * the endpoints in lib/api/admin.ts and accepts from lib/actions/*. Candidate
 * and payment types mirror apps/talent (lib/journey/types.ts); employer roles
 * and plans mirror apps/employers (lib/types.ts).
 */

/** ISO 8601 instant, e.g. "2026-11-12T09:30:00.000Z". */
export type IsoDateTime = string;

/** Calendar date, e.g. "2026-11-12". */
export type IsoDate = string;

/** Minor units (paise for INR), as apps/talent sends money. */
export type Money = { amount: number; currency: string };

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

/* ----------------------------------------------------------------------------
 * Roles and permissions
 * ------------------------------------------------------------------------- */

export const permissionKeys = [
  "users.view",
  "users.manage",
  "users.delete",
  "roles.manage",
  "employers.view",
  "employers.manage",
  "verifications.review",
  "listings.review",
  "reports.view",
  "reports.export",
  "audit.view",
  "platform.manage",
  "settings.manage",
] as const;

export type Permission = (typeof permissionKeys)[number];

/** Roles every deployment has. Talent's `Role` type uses the last three. */
export type SystemRoleKey = "super_admin" | "admin" | "interviewer" | "recruiter";

export type StaffRole = {
  id: string;
  /** Stable identifier; system roles use SystemRoleKey. */
  key: string;
  name: string;
  description: string;
  permissions: Permission[];
  /** System roles can't be deleted. */
  system: boolean;
  /** Super Admin: permissions can't be changed. */
  locked: boolean;
  memberCount: number;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

export type RoleRef = { id: string; key: string; name: string };

export type RoleInput = { name: string; description: string; permissions: Permission[] };

/* ----------------------------------------------------------------------------
 * Session
 * ------------------------------------------------------------------------- */

export type AdminSession = {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    title: string | null;
  };
  role: RoleRef;
  permissions: Permission[];
  /** Holder of the Super Admin role: unrestricted, and the only one who can manage roles and settings. */
  superAdmin: boolean;
  timeZone: string;
};

export type ShellCounts = {
  pendingApprovals: number;
  alerts: number;
};

/* ----------------------------------------------------------------------------
 * Candidates (journey shapes from apps/talent)
 * ------------------------------------------------------------------------- */

export const stageKeys = ["profile", "plan", "verification", "ai_interview", "expert_interview", "listing", "hiring"] as const;

export type StageKey = (typeof stageKeys)[number];

export type VerificationStatus = "not_started" | "pending_review" | "changes_required" | "verified" | "rejected";

export type ListingStatus = "not_eligible" | "ready" | "pending_approval" | "listed" | "paused" | "rejected";

export type HiringStatus =
  | "not_listed"
  | "available"
  | "shortlisted"
  | "interviewing"
  | "offer_received"
  | "hired"
  | "not_selected";

export type CandidateSnapshot = {
  headline: string;
  city: string;
  /** Stage the candidate is working on now. */
  stage: StageKey;
  planName: string | null;
  verificationStatus: VerificationStatus;
  listingStatus: ListingStatus;
  hiringStatus: HiringStatus;
};

/** GET /staff/verifications and /staff/listings (apps/talent contract). */
export type ReviewQueueItem = {
  candidateId: string;
  name: string;
  email: string;
  headline: string;
  planName: string | null;
  submittedAt: IsoDateTime;
  verificationStatus: VerificationStatus;
  listingStatus: ListingStatus;
};

export type VerificationCheckKey = "identity" | "resume" | "education" | "experience" | "skills";

export type CheckStatus = "pending" | "approved" | "changes_required" | "rejected";

/** POST /staff/candidates/:id/verification (apps/talent contract). */
export type VerificationDecisionInput = {
  decision: "verified" | "changes_required" | "rejected";
  feedback: string;
  checks: { key: VerificationCheckKey; status: CheckStatus; comment: string }[];
};

/** POST /staff/candidates/:id/listing (apps/talent contract). */
export type ListingDecisionInput = {
  decision: "approve" | "reject";
  note: string;
};

/* ----------------------------------------------------------------------------
 * Users
 * ------------------------------------------------------------------------- */

export const accountTypes = ["candidate", "employer", "staff"] as const;
export type AccountType = (typeof accountTypes)[number];

/** pending: invited or email not verified yet; inactive: deactivated by an admin. */
export const accountStatuses = ["active", "inactive", "pending"] as const;
export type AccountStatus = (typeof accountStatuses)[number];

export type EmployerRole = "owner" | "admin" | "recruiter" | "viewer";

export const userSorts = ["newest", "oldest", "name", "last_active"] as const;
export type UserSort = (typeof userSorts)[number];

export type UserRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  accountType: AccountType;
  status: AccountStatus;
  /** Staff only. */
  role: RoleRef | null;
  /** Employer users only. */
  company: { id: string; name: string } | null;
  employerRole: EmployerRole | null;
  /** Candidates only. */
  stage: StageKey | null;
  createdAt: IsoDateTime;
  lastActiveAt: IsoDateTime | null;
};

export type UserQuery = {
  q?: string;
  type?: AccountType;
  status?: AccountStatus;
  role?: string;
  sort?: UserSort;
  page?: number;
};

export type UserList = Paged<UserRow> & {
  counts: { all: number; type: Record<AccountType, number>; status: Record<AccountStatus, number> };
};

export type UserDetail = UserRow & {
  /** Job title for staff, designation for employer users. */
  title: string | null;
  emailVerified: boolean;
  statusReason: string | null;
  statusChangedAt: IsoDateTime | null;
  lastSignInAt: IsoDateTime | null;
  lastSignInIp: string | null;
  activeSessions: number;
  candidate: CandidateSnapshot | null;
  /** Audit entries where this user is the actor or the target, newest first. */
  activity: AuditEntry[];
};

export type UserCreateInput = {
  accountType: AccountType;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  title: string;
  roleId: string;
  companyId: string;
  employerRole: Exclude<EmployerRole, "owner"> | "";
};

export type UserUpdateInput = Pick<UserCreateInput, "firstName" | "lastName" | "phone" | "title">;

export type UserStatusInput = { status: Exclude<AccountStatus, "pending">; reason: string };

/* ----------------------------------------------------------------------------
 * Employers
 * ------------------------------------------------------------------------- */

export const companyStatuses = ["pending", "active", "suspended", "rejected"] as const;
export type CompanyStatus = (typeof companyStatuses)[number];

export type CompanyPlan = {
  name: string;
  resumeCredits: { used: number; total: number };
  seats: { used: number; total: number };
  renewsAt: IsoDate;
};

export type CompanyRow = {
  id: string;
  name: string;
  industry: string;
  size: string;
  headquarters: string;
  website: string;
  status: CompanyStatus;
  plan: CompanyPlan;
  owner: { id: string; name: string; email: string; designation: string } | null;
  memberCount: number;
  registeredAt: IsoDateTime;
  reviewedAt: IsoDateTime | null;
  lastActiveAt: IsoDateTime | null;
};

export type CompanyQuery = { q?: string; status?: CompanyStatus; page?: number };

export type CompanyList = Paged<CompanyRow> & { counts: Record<CompanyStatus | "all", number> };

export type CompanyMember = {
  id: string;
  name: string;
  email: string;
  employerRole: EmployerRole;
  status: AccountStatus;
  lastActiveAt: IsoDateTime | null;
};

export type CompanyDetail = CompanyRow & {
  about: string;
  statusNote: string | null;
  members: CompanyMember[];
  activity: AuditEntry[];
};

/** GET /admin/employers/options: companies that can take new team members. */
export type CompanyOption = { id: string; name: string; status: CompanyStatus; seatsLeft: number };

export type CompanyDecisionInput = { decision: "approve" | "reject"; note: string };

export type CompanyStatusInput = { status: "active" | "suspended"; reason: string };

/* ----------------------------------------------------------------------------
 * Overview
 * ------------------------------------------------------------------------- */

export type AlertSeverity = "info" | "warning" | "critical";

export type Alert = {
  id: string;
  severity: AlertSeverity;
  title: string;
  body: string;
  href: string | null;
  createdAt: IsoDateTime;
};

export type Overview = {
  totals: {
    users: number;
    candidates: number;
    companies: number;
    employerUsers: number;
    staff: number;
    active: number;
    inactive: number;
    pending: number;
  };
  /** New accounts and companies in the last 30 days vs the 30 before. */
  last30: { registrations: number; companies: number };
  previous30: { registrations: number; companies: number };
  /** Captured plan payments, last 30 days vs the 30 before. Null without reports.view. */
  revenue: {
    last30: Money;
    previous30: Money;
    payments: number;
    previousPayments: number;
    failedPayments: number;
  } | null;
  /** Total accounts at the end of each day, last 90 days. */
  growth: { date: IsoDate; value: number }[];
  /** New accounts per week, last 8 weeks; `week` is the week's Monday. */
  registrations: { week: IsoDate; candidate: number; employer: number; staff: number }[];
  /** Candidates by journey stage reached. */
  funnel: { stage: string; count: number }[];
  pending: { verifications: number; listings: number; companies: number };
  /** Null without users.view. */
  recentRegistrations: UserRow[] | null;
  /** Null without audit.view. */
  recentActivity: AuditEntry[] | null;
  alerts: Alert[];
};

/* ----------------------------------------------------------------------------
 * Reports
 * ------------------------------------------------------------------------- */

export type ReportBucket = "day" | "week" | "month";

export type ReportPoint = {
  /** Start of the bucket. */
  date: IsoDate;
  candidates: number;
  employers: number;
  staff: number;
  /** Captured revenue in minor units. */
  revenue: number;
  payments: number;
  verifications: number;
};

export type ReportTotals = {
  registrations: number;
  candidates: number;
  employers: number;
  companies: number;
  revenue: Money;
  payments: number;
  failedPayments: number;
  refunds: number;
  verificationsDecided: number;
  listingsApproved: number;
  /** Mean hours from verification submission to decision; null with no decisions. */
  avgReviewHours: number | null;
};

export type Reports = {
  range: { from: IsoDate; to: IsoDate };
  bucket: ReportBucket;
  series: ReportPoint[];
  totals: ReportTotals;
  /** Same metrics for the equally long period just before `range`. */
  previous: ReportTotals;
  verificationOutcomes: { verified: number; changes_required: number; rejected: number };
  paymentMethods: { label: string; count: number; amount: number }[];
  topCities: { label: string; value: number }[];
  companyStatus: Record<CompanyStatus, number>;
};

/* ----------------------------------------------------------------------------
 * Audit log
 * ------------------------------------------------------------------------- */

export const auditCategories = ["auth", "users", "roles", "employers", "verifications", "listings", "platform", "settings"] as const;
export type AuditCategory = (typeof auditCategories)[number];

export type AuditSeverity = "info" | "notice" | "critical";

export type AuditEntry = {
  id: string;
  at: IsoDateTime;
  /** null for system events. */
  actor: { id: string; name: string; email: string; role: string } | null;
  /** Machine name, e.g. "user.status_changed". */
  action: string;
  category: AuditCategory;
  summary: string;
  target: { type: "user" | "role" | "company" | "candidate" | "module" | "announcement" | "settings"; id: string; label: string } | null;
  changes: { field: string; from: string | null; to: string | null }[];
  ip: string | null;
  severity: AuditSeverity;
};

export type AuditQuery = {
  q?: string;
  category?: AuditCategory;
  actor?: string;
  severity?: AuditSeverity;
  from?: IsoDate;
  to?: IsoDate;
  page?: number;
};

export type AuditLog = Paged<AuditEntry> & { actors: { id: string; name: string }[] };

/* ----------------------------------------------------------------------------
 * Platform
 * ------------------------------------------------------------------------- */

export type Portal = "website" | "talent" | "employers";

export type PlatformModule = {
  key: string;
  name: string;
  description: string;
  portal: Portal;
  enabled: boolean;
  updatedAt: IsoDateTime;
  updatedBy: string | null;
};

export const announcementAudiences = ["everyone", "candidates", "employers", "staff"] as const;
export type AnnouncementAudience = (typeof announcementAudiences)[number];

export const announcementTones = ["info", "success", "warning"] as const;
export type AnnouncementTone = (typeof announcementTones)[number];

export type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: AnnouncementAudience;
  tone: AnnouncementTone;
  published: boolean;
  startsAt: IsoDateTime;
  endsAt: IsoDateTime | null;
  createdBy: string;
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
};

export type AnnouncementInput = {
  title: string;
  body: string;
  audience: AnnouncementAudience;
  tone: AnnouncementTone;
  published: boolean;
  startsAt: IsoDateTime;
  endsAt: IsoDateTime | null;
};

export type Platform = { modules: PlatformModule[]; announcements: Announcement[] };

/* ----------------------------------------------------------------------------
 * Settings
 * ------------------------------------------------------------------------- */

export type PlatformConfig = {
  platformName: string;
  supportEmail: string;
  supportPhone: string;
  defaultTimeZone: string;
  candidateRegistration: boolean;
  employerRegistration: boolean;
  employerApprovalRequired: boolean;
  verificationSlaHours: number;
  maintenanceMode: boolean;
  maintenanceMessage: string;
};

export type SecurityPolicy = {
  requireStaffMfa: boolean;
  sessionTimeoutMinutes: number;
  passwordMinLength: number;
  maxLoginAttempts: number;
  /** CIDR ranges allowed to reach the admin console; empty allows any. */
  ipAllowlist: string[];
};

export const notificationTopics = ["employer_signups", "verification_backlog", "failed_payments", "security_events", "weekly_digest"] as const;
export type NotificationTopic = (typeof notificationTopics)[number];

export type NotificationPreferences = Record<NotificationTopic, { email: boolean; inApp: boolean }>;

export type ProfileInput = { firstName: string; lastName: string; title: string; phone: string; timeZone: string };

export type Settings = {
  profile: ProfileInput & { email: string };
  notifications: NotificationPreferences;
  /** Present only for Super Admins (settings.manage). */
  platform: PlatformConfig | null;
  security: SecurityPolicy | null;
};

/* ----------------------------------------------------------------------------
 * Auth
 * ------------------------------------------------------------------------- */

/** POST /auth/sessions response. */
export type SessionToken = { token: string; expiresAt: IsoDateTime };
