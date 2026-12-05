import type {
  AccountStatus,
  AccountType,
  AnnouncementAudience,
  AnnouncementTone,
  AuditCategory,
  CheckStatus,
  CompanyStatus,
  EmployerRole,
  HiringStatus,
  ListingStatus,
  NotificationTopic,
  Portal,
  StageKey,
  UserSort,
  VerificationCheckKey,
  VerificationStatus,
} from "@/lib/types";

export const accountTypeLabels: Record<AccountType, string> = {
  candidate: "Candidate",
  employer: "Employer",
  staff: "Staff",
};

export const accountStatusLabels: Record<AccountStatus, string> = {
  active: "Active",
  inactive: "Inactive",
  pending: "Pending",
};

export const userSortLabels: Record<UserSort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  name: "Name (A–Z)",
  last_active: "Recently active",
};

export const employerRoleLabels: Record<EmployerRole, string> = {
  owner: "Owner",
  admin: "Admin",
  recruiter: "Recruiter",
  viewer: "Viewer",
};

export const stageLabels: Record<StageKey, string> = {
  profile: "Profile",
  plan: "Plan",
  verification: "Verification",
  ai_interview: "AI interview",
  expert_interview: "Expert interview",
  listing: "Listing",
  hiring: "Hiring",
};

export const verificationLabels: Record<VerificationStatus, string> = {
  not_started: "Not started",
  pending_review: "Pending review",
  changes_required: "Changes required",
  verified: "Verified",
  rejected: "Rejected",
};

export const listingLabels: Record<ListingStatus, string> = {
  not_eligible: "Not eligible",
  ready: "Ready to request",
  pending_approval: "Pending approval",
  listed: "Listed",
  paused: "Paused",
  rejected: "Rejected",
};

export const hiringLabels: Record<HiringStatus, string> = {
  not_listed: "Not listed",
  available: "Available",
  shortlisted: "Shortlisted",
  interviewing: "Interviewing",
  offer_received: "Offer received",
  hired: "Hired",
  not_selected: "Not selected",
};

export const checkLabels: Record<VerificationCheckKey, string> = {
  identity: "Identity",
  resume: "Resume",
  education: "Education",
  experience: "Work experience",
  skills: "Skills",
};

export const checkStatusLabels: Record<CheckStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  changes_required: "Needs changes",
  rejected: "Rejected",
};

export const companyStatusLabels: Record<CompanyStatus, string> = {
  pending: "Pending approval",
  active: "Active",
  suspended: "Suspended",
  rejected: "Rejected",
};

export const auditCategoryLabels: Record<AuditCategory, string> = {
  auth: "Sign-in",
  users: "Users",
  roles: "Roles",
  employers: "Employers",
  verifications: "Verifications",
  listings: "Listings",
  platform: "Platform",
  settings: "Settings",
};

export const audienceLabels: Record<AnnouncementAudience, string> = {
  everyone: "Everyone",
  candidates: "Candidates",
  employers: "Employers",
  staff: "Staff",
};

export const toneLabels: Record<AnnouncementTone, string> = {
  info: "Information",
  success: "Good news",
  warning: "Warning",
};

export const portalLabels: Record<Portal, string> = {
  website: "Website",
  talent: "Talent portal",
  employers: "Employer portal",
};

export const notificationTopicMeta: Record<NotificationTopic, { label: string; description: string }> = {
  employer_signups: { label: "Employer sign-ups", description: "A company registers and waits for approval." },
  verification_backlog: { label: "Verification backlog", description: "Submissions wait longer than the review target." },
  failed_payments: { label: "Failed payments", description: "Plan payments fail or are refunded." },
  security_events: { label: "Security events", description: "Role changes, deactivations and failed sign-ins on staff accounts." },
  weekly_digest: { label: "Weekly digest", description: "Growth, revenue and review numbers every Monday." },
};
