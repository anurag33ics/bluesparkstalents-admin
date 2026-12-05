import "server-only";
import type {
  Alert,
  AuditEntry,
  CompanyDetail,
  CompanyRow,
  CompanyStatus,
  IsoDate,
  ListingStatus,
  Overview,
  Permission,
  ReportBucket,
  ReportPoint,
  Reports,
  ReportTotals,
  ReviewQueueItem,
  RoleRef,
  StaffRole,
  UserDetail,
  UserRow,
  VerificationStatus,
} from "@/lib/types";
import { companyStatuses, stageKeys } from "@/lib/types";
import type { DemoCompany, DemoRole, DemoUser, DemoWorld } from "./seed";

/*
 * DEMO VIEWS - development only. Turn stored records into the response shapes
 * apps/api serves. Every number is computed from the records, nothing is
 * hard-coded. Days are bucketed in the platform's time zone.
 */

const hour = 3_600_000;
const day = 24 * hour;

export const fullName = (user: { firstName: string; lastName: string }) => `${user.firstName} ${user.lastName}`;

export function dayKey(world: DemoWorld, value: string | number) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: world.config.defaultTimeZone }).format(new Date(value));
}

function shiftDay(date: IsoDate, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * day).toISOString().slice(0, 10);
}

function daysBetween(from: IsoDate, to: IsoDate) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / day) + 1;
}

/** Monday of the week a calendar date falls in. */
function weekStart(date: IsoDate) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  return shiftDay(date, -((weekday + 6) % 7));
}

/* ----------------------------------------------------------------------------
 * Users, roles and companies
 * ------------------------------------------------------------------------- */

export function roleRef(world: DemoWorld, roleId: string | null): RoleRef | null {
  const role = roleId ? world.roles.find((item) => item.id === roleId) : undefined;
  return role ? { id: role.id, key: role.key, name: role.name } : null;
}

export function toRole(world: DemoWorld, role: DemoRole): StaffRole {
  return { ...role, memberCount: world.users.filter((user) => user.roleId === role.id).length };
}

export function toUserRow(world: DemoWorld, user: DemoUser): UserRow {
  const company = user.companyId ? world.companies.find((item) => item.id === user.companyId) : undefined;
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    phone: user.phone,
    accountType: user.accountType,
    status: user.status,
    role: roleRef(world, user.roleId),
    company: company ? { id: company.id, name: company.name } : null,
    employerRole: user.employerRole,
    stage: user.candidate?.stage ?? null,
    createdAt: user.createdAt,
    lastActiveAt: user.lastActiveAt,
  };
}

function newestFirst(entries: AuditEntry[]) {
  return [...entries].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

export function toUserDetail(world: DemoWorld, user: DemoUser, now: number): UserDetail {
  const candidate = user.candidate;
  return {
    ...toUserRow(world, user),
    title: user.title,
    emailVerified: user.emailVerified,
    statusReason: user.statusReason,
    statusChangedAt: user.statusChangedAt,
    lastSignInAt: user.lastSignInAt,
    lastSignInIp: user.lastSignInIp,
    activeSessions: world.sessions.filter((session) => session.userId === user.id && Date.parse(session.expiresAt) > now).length,
    candidate: candidate
      ? {
          headline: candidate.headline,
          city: candidate.city,
          stage: candidate.stage,
          planName: candidate.planName,
          verificationStatus: candidate.verificationStatus,
          listingStatus: candidate.listingStatus,
          hiringStatus: candidate.hiringStatus,
        }
      : null,
    activity: newestFirst(world.audit.filter((entry) => entry.actor?.id === user.id || entry.target?.id === user.id)).slice(0, 20),
  };
}

export function toCompanyRow(world: DemoWorld, company: DemoCompany): CompanyRow {
  const members = world.users.filter((user) => user.companyId === company.id);
  const owner = members.find((user) => user.employerRole === "owner");
  return {
    id: company.id,
    name: company.name,
    industry: company.industry,
    size: company.size,
    headquarters: company.headquarters,
    website: company.website,
    status: company.status,
    plan: { ...company.plan, seats: { ...company.plan.seats, used: members.filter((user) => user.status !== "inactive").length } },
    owner: owner ? { id: owner.id, name: fullName(owner), email: owner.email, designation: owner.title ?? "" } : null,
    memberCount: members.length,
    registeredAt: company.registeredAt,
    reviewedAt: company.reviewedAt,
    lastActiveAt: company.lastActiveAt,
  };
}

export function toCompanyDetail(world: DemoWorld, company: DemoCompany): CompanyDetail {
  const members = world.users.filter((user) => user.companyId === company.id);
  const ids = new Set([company.id, ...members.map((member) => member.id)]);
  return {
    ...toCompanyRow(world, company),
    about: company.about,
    statusNote: company.statusNote,
    members: members.map((member) => ({
      id: member.id,
      name: fullName(member),
      email: member.email,
      employerRole: member.employerRole ?? "viewer",
      status: member.status,
      lastActiveAt: member.lastActiveAt,
    })),
    activity: newestFirst(world.audit.filter((entry) => entry.target && ids.has(entry.target.id))).slice(0, 15),
  };
}

/* ----------------------------------------------------------------------------
 * Review queues (apps/talent staff contract)
 * ------------------------------------------------------------------------- */

function queueItem(user: DemoUser, submittedAt: string): ReviewQueueItem {
  const candidate = user.candidate!;
  return {
    candidateId: user.id,
    name: fullName(user),
    email: user.email,
    headline: candidate.headline,
    planName: candidate.planName,
    submittedAt,
    verificationStatus: candidate.verificationStatus,
    listingStatus: candidate.listingStatus,
  };
}

export function verificationQueue(world: DemoWorld, status: VerificationStatus) {
  return world.users
    .filter((user) => user.candidate?.verificationStatus === status && user.candidate.submittedAt)
    .map((user) => queueItem(user, user.candidate!.submittedAt!))
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
}

export function listingQueue(world: DemoWorld, status: ListingStatus) {
  return world.users
    .filter((user) => user.candidate?.listingStatus === status && user.candidate.listingRequestedAt)
    .map((user) => queueItem(user, user.candidate!.listingRequestedAt!))
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
}

/* ----------------------------------------------------------------------------
 * Alerts: conditions that need someone's attention, derived from the data.
 * ------------------------------------------------------------------------- */

export function computeAlerts(world: DemoWorld, now: number, permissions: Permission[]): Alert[] {
  const alerts: Alert[] = [];
  const sla = world.config.verificationSlaHours;

  if (permissions.includes("verifications.review")) {
    const overdue = verificationQueue(world, "pending_review").filter((item) => now - Date.parse(item.submittedAt) > sla * hour);
    if (overdue.length) {
      const worst = overdue.some((item) => now - Date.parse(item.submittedAt) > 2 * sla * hour);
      alerts.push({
        id: "alert_verification_backlog",
        severity: worst ? "critical" : "warning",
        title: `${overdue.length} verification${overdue.length === 1 ? "" : "s"} past the ${sla}-hour target`,
        body: "Candidates can't book interviews until they're verified. Review the oldest submissions first.",
        href: "/approvals",
        createdAt: overdue[0].submittedAt,
      });
    }
  }

  if (permissions.includes("employers.manage")) {
    const pending = world.companies.filter((company) => company.status === "pending");
    if (pending.length) {
      const oldest = pending.reduce((a, b) => (a.registeredAt < b.registeredAt ? a : b));
      alerts.push({
        id: "alert_employer_signups",
        severity: now - Date.parse(oldest.registeredAt) > 48 * hour ? "warning" : "info",
        title: `${pending.length} employer sign-up${pending.length === 1 ? "" : "s"} awaiting approval`,
        body: "Approved companies can start searching talent straight away.",
        href: "/approvals?tab=employers",
        createdAt: oldest.registeredAt,
      });
    }
  }

  if (permissions.includes("listings.review")) {
    const waiting = listingQueue(world, "pending_approval").filter((item) => now - Date.parse(item.submittedAt) > 24 * hour);
    if (waiting.length) {
      alerts.push({
        id: "alert_listing_backlog",
        severity: "info",
        title: `${waiting.length} listing request${waiting.length === 1 ? "" : "s"} waiting over a day`,
        body: "Verified candidates are waiting to appear in employer search.",
        href: "/approvals?tab=listings",
        createdAt: waiting[0].submittedAt,
      });
    }
  }

  if (permissions.includes("reports.view")) {
    const failed = world.payments.filter((payment) => payment.status === "failed" && now - Date.parse(payment.createdAt) < 24 * hour);
    if (failed.length) {
      alerts.push({
        id: "alert_failed_payments",
        severity: failed.length >= 3 ? "warning" : "info",
        title: `${failed.length} failed payment${failed.length === 1 ? "" : "s"} in the last 24 hours`,
        body: "Check the payment gateway if failures keep rising.",
        href: "/reports?range=7d",
        createdAt: failed[failed.length - 1].createdAt,
      });
    }
  }

  if (permissions.includes("audit.view")) {
    const failedSignIns = world.audit.filter((entry) => entry.action === "auth.sign_in_failed" && now - Date.parse(entry.at) < 24 * hour);
    if (failedSignIns.length) {
      alerts.push({
        id: "alert_failed_sign_ins",
        severity: failedSignIns.length >= 3 ? "critical" : "warning",
        title: `${failedSignIns.length} failed sign-in${failedSignIns.length === 1 ? "" : "s"} on staff accounts today`,
        body: "Repeated failures can mean someone is guessing passwords.",
        href: "/activity?category=auth",
        createdAt: failedSignIns[failedSignIns.length - 1].at,
      });
    }
  }

  if (world.config.maintenanceMode) {
    alerts.push({
      id: "alert_maintenance",
      severity: "warning",
      title: "Maintenance mode is on",
      body: "Candidates and employers see the maintenance message instead of their portals.",
      href: "/settings?tab=platform",
      createdAt: new Date(now).toISOString(),
    });
  }

  const order = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

/* ----------------------------------------------------------------------------
 * Overview
 * ------------------------------------------------------------------------- */

export function computeOverview(world: DemoWorld, now: number, permissions: Permission[]): Overview {
  const users = world.users;
  const count = (predicate: (user: DemoUser) => boolean) => users.filter(predicate).length;
  const inWindow = (value: string, fromDaysAgo: number, toDaysAgo: number) => {
    const time = Date.parse(value);
    return time > now - fromDaysAgo * day && time <= now - toDaysAgo * day;
  };

  const captured = (from: number, to: number) => world.payments.filter((payment) => payment.status === "captured" && inWindow(payment.createdAt, from, to));
  const sum = (list: { amount: number }[]) => list.reduce((total, payment) => total + payment.amount, 0);

  const today = dayKey(world, now);
  const growth = Array.from({ length: 90 }, (_, index) => {
    const date = shiftDay(today, index - 89);
    return { date, value: users.filter((user) => dayKey(world, user.createdAt) <= date).length };
  });

  const thisWeek = weekStart(today);
  const registrations = Array.from({ length: 8 }, (_, index) => {
    const week = shiftDay(thisWeek, (index - 7) * 7);
    const end = shiftDay(week, 6);
    const inWeek = users.filter((user) => {
      const key = dayKey(world, user.createdAt);
      return key >= week && key <= end;
    });
    return {
      week,
      candidate: inWeek.filter((user) => user.accountType === "candidate").length,
      employer: inWeek.filter((user) => user.accountType === "employer").length,
      staff: inWeek.filter((user) => user.accountType === "staff").length,
    };
  });

  const candidates = users.filter((user) => user.candidate);
  // Five milestones, one per step of the validated ordinal ramp.
  const funnel = [
    { stage: "Registered", count: candidates.length },
    { stage: "Bought a plan", count: candidates.filter((user) => stageKeys.indexOf(user.candidate!.stage) > stageKeys.indexOf("plan")).length },
    { stage: "Verified", count: candidates.filter((user) => user.candidate!.verificationStatus === "verified").length },
    { stage: "Listed for employers", count: candidates.filter((user) => ["listed", "paused"].includes(user.candidate!.listingStatus)).length },
    { stage: "Hired", count: candidates.filter((user) => user.candidate!.hiringStatus === "hired").length },
  ];

  return {
    totals: {
      users: users.length,
      candidates: count((user) => user.accountType === "candidate"),
      companies: world.companies.length,
      employerUsers: count((user) => user.accountType === "employer"),
      staff: count((user) => user.accountType === "staff"),
      active: count((user) => user.status === "active"),
      inactive: count((user) => user.status === "inactive"),
      pending: count((user) => user.status === "pending"),
    },
    last30: {
      registrations: count((user) => inWindow(user.createdAt, 30, 0)),
      companies: world.companies.filter((company) => inWindow(company.registeredAt, 30, 0)).length,
    },
    previous30: {
      registrations: count((user) => inWindow(user.createdAt, 60, 30)),
      companies: world.companies.filter((company) => inWindow(company.registeredAt, 60, 30)).length,
    },
    revenue: permissions.includes("reports.view")
      ? {
          last30: { amount: sum(captured(30, 0)), currency: "INR" },
          previous30: { amount: sum(captured(60, 30)), currency: "INR" },
          payments: captured(30, 0).length,
          previousPayments: captured(60, 30).length,
          failedPayments: world.payments.filter((payment) => payment.status === "failed" && inWindow(payment.createdAt, 30, 0)).length,
        }
      : null,
    growth,
    registrations,
    funnel,
    pending: {
      verifications: verificationQueue(world, "pending_review").length,
      listings: listingQueue(world, "pending_approval").length,
      companies: world.companies.filter((company) => company.status === "pending").length,
    },
    recentRegistrations: permissions.includes("users.view")
      ? [...users].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 7).map((user) => toUserRow(world, user))
      : null,
    recentActivity: permissions.includes("audit.view") ? newestFirst(world.audit).slice(0, 8) : null,
    alerts: computeAlerts(world, now, permissions),
  };
}

/* ----------------------------------------------------------------------------
 * Reports
 * ------------------------------------------------------------------------- */

function totalsFor(world: DemoWorld, from: IsoDate, to: IsoDate): ReportTotals {
  const inRange = (value: string) => {
    const key = dayKey(world, value);
    return key >= from && key <= to;
  };
  const registered = world.users.filter((user) => inRange(user.createdAt));
  const payments = world.payments.filter((payment) => inRange(payment.createdAt));
  const captured = payments.filter((payment) => payment.status === "captured");
  const verifications = world.decisions.filter((decision) => decision.kind === "verification" && inRange(decision.decidedAt));
  const hours = verifications.map((decision) => (Date.parse(decision.decidedAt) - Date.parse(decision.submittedAt)) / hour);

  return {
    registrations: registered.length,
    candidates: registered.filter((user) => user.accountType === "candidate").length,
    employers: registered.filter((user) => user.accountType === "employer").length,
    companies: world.companies.filter((company) => inRange(company.registeredAt)).length,
    revenue: { amount: captured.reduce((total, payment) => total + payment.amount, 0), currency: "INR" },
    payments: captured.length,
    failedPayments: payments.filter((payment) => payment.status === "failed").length,
    refunds: payments.filter((payment) => payment.status === "refunded").length,
    verificationsDecided: verifications.length,
    listingsApproved: world.decisions.filter((decision) => decision.kind === "listing" && decision.outcome === "approve" && inRange(decision.decidedAt)).length,
    avgReviewHours: hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null,
  };
}

export function computeReports(world: DemoWorld, from: IsoDate, to: IsoDate): Reports {
  const length = daysBetween(from, to);
  const bucket: ReportBucket = length <= 31 ? "day" : length <= 120 ? "week" : "month";
  const bucketOf = (date: IsoDate) => (bucket === "day" ? date : bucket === "week" ? weekStart(date) : `${date.slice(0, 7)}-01`);

  const starts: IsoDate[] = [];
  for (let date = from; date <= to; date = shiftDay(date, 1)) {
    const start = bucketOf(date);
    if (starts[starts.length - 1] !== start) starts.push(start);
  }
  const points = new Map<IsoDate, ReportPoint>(
    starts.map((date) => [date, { date, candidates: 0, employers: 0, staff: 0, revenue: 0, payments: 0, verifications: 0 }])
  );
  const pointFor = (value: string) => {
    const key = dayKey(world, value);
    return key >= from && key <= to ? points.get(bucketOf(key)) : undefined;
  };

  for (const user of world.users) {
    const point = pointFor(user.createdAt);
    if (!point) continue;
    if (user.accountType === "candidate") point.candidates += 1;
    else if (user.accountType === "employer") point.employers += 1;
    else point.staff += 1;
  }
  for (const payment of world.payments) {
    const point = payment.status === "captured" ? pointFor(payment.createdAt) : undefined;
    if (!point) continue;
    point.revenue += payment.amount;
    point.payments += 1;
  }
  for (const decision of world.decisions) {
    const point = decision.kind === "verification" ? pointFor(decision.decidedAt) : undefined;
    if (point) point.verifications += 1;
  }

  const inRange = (value: string) => {
    const key = dayKey(world, value);
    return key >= from && key <= to;
  };

  const outcomes = { verified: 0, changes_required: 0, rejected: 0 };
  for (const decision of world.decisions) {
    if (decision.kind === "verification" && inRange(decision.decidedAt) && decision.outcome in outcomes) {
      outcomes[decision.outcome as keyof typeof outcomes] += 1;
    }
  }

  const methods = new Map<string, { count: number; amount: number }>();
  for (const payment of world.payments) {
    if (payment.status !== "captured" || !inRange(payment.createdAt)) continue;
    const entry = methods.get(payment.method) ?? { count: 0, amount: 0 };
    entry.count += 1;
    entry.amount += payment.amount;
    methods.set(payment.method, entry);
  }

  const cities = new Map<string, number>();
  for (const user of world.users) {
    if (user.candidate && inRange(user.createdAt)) cities.set(user.candidate.city, (cities.get(user.candidate.city) ?? 0) + 1);
  }

  const companyStatus = Object.fromEntries(companyStatuses.map((status) => [status, 0])) as Record<CompanyStatus, number>;
  for (const company of world.companies) if (inRange(company.registeredAt)) companyStatus[company.status] += 1;

  return {
    range: { from, to },
    bucket,
    series: [...points.values()],
    totals: totalsFor(world, from, to),
    previous: totalsFor(world, shiftDay(from, -length), shiftDay(from, -1)),
    verificationOutcomes: outcomes,
    paymentMethods: [...methods.entries()].map(([label, value]) => ({ label, ...value })).sort((a, b) => b.amount - a.amount),
    topCities: [...cities.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value).slice(0, 6),
    companyStatus,
  };
}
