import "server-only";
import type { HttpMethod, Query, RequestOptions } from "@/lib/api/client";
import { failure, success, type ApiResult } from "@/lib/api/result";
import { auditPageSize, companyPageSize, rememberDays, userPageSize } from "@/lib/config";
import { allPermissions, canAssignRole, normalizePermissions } from "@/lib/permissions";
import {
  announcementSchema,
  companyDecisionSchema,
  companyStatusSchema,
  listingDecisionSchema,
  notificationPreferencesSchema,
  platformConfigSchema,
  profileSchema,
  roleSchema,
  securityPolicySchema,
  signInSchema,
  userCreateSchema,
  userStatusSchema,
  userUpdateSchema,
  validateWith,
  verificationDecisionSchema,
} from "@/lib/schemas";
import type {
  AccountStatus,
  AccountType,
  AdminSession,
  AuditEntry,
  AuditLog,
  CompanyList,
  CompanyStatus,
  Permission,
  Settings,
  UserList,
} from "@/lib/types";
import { accountStatuses, accountTypes, auditCategories, companyStatuses } from "@/lib/types";
import { accountTypeLabels } from "@/lib/labels";
import { defaultNotificationPreferences, demoPassword, type DemoUser, type DemoWorld } from "./seed";
import { nextId, world } from "./store";
import * as views from "./views";

/*
 * DEMO API - development only. Answers the same paths and shapes apps/api
 * serves (lib/api/admin.ts and lib/actions/*) from the in-memory store, and
 * enforces the same rules: session authentication, console access, a
 * permission per endpoint, privilege-escalation guards and an audit entry for
 * every sensitive change. The real API must implement each rule below.
 * Delete this folder once the API is live.
 */

const latencyMs = Number(process.env.DEMO_LATENCY_MS ?? 150);
const lockMinutes = 15;
const hour = 3_600_000;

type DemoOptions = RequestOptions & { token: string | null; ip: string | null };

type Actor = { user: DemoUser; permissions: Permission[]; superAdmin: boolean; roleName: string };

type Context = {
  world: DemoWorld;
  actor: Actor;
  params: Record<string, string>;
  query: Query;
  body: Record<string, unknown>;
  now: number;
  ip: string | null;
  token: string | null;
};

/** anonymous: no session; session: any signed-in account; console: staff with console access. */
type Access = "anonymous" | "session" | "console" | Permission;
type Handler = (context: Context) => ApiResult<unknown> | Promise<ApiResult<unknown>>;
type Route = { method: HttpMethod; pattern: RegExp; keys: string[]; access: Access; handler: Handler };

const routes: Route[] = [];

function route(method: HttpMethod, path: string, access: Access, handler: Handler) {
  const keys: string[] = [];
  const pattern = new RegExp(
    `^${path.replace(/:([a-zA-Z]+)/g, (_, key: string) => {
      keys.push(key);
      return "([^/]+)";
    })}$`
  );
  routes.push({ method, pattern, keys, access, handler });
}

export async function demoRequest<T>(method: HttpMethod, path: string, options: DemoOptions): Promise<ApiResult<T>> {
  if (latencyMs > 0) await new Promise((resolve) => setTimeout(resolve, latencyMs));

  const state = world();
  const now = Date.now();
  const [pathname] = path.split("?");

  for (const entry of routes) {
    if (entry.method !== method) continue;
    const match = entry.pattern.exec(pathname);
    if (!match) continue;

    let actor: Actor | null = null;
    if (entry.access !== "anonymous") {
      const authenticated = authenticate(state, options.token, now);
      if (!authenticated.ok) return authenticated as ApiResult<T>;
      actor = authenticated.data;
      if (entry.access !== "session") {
        const allowed = consoleAccess(state, actor, options.ip);
        if (!allowed.ok) return allowed as ApiResult<T>;
        if (entry.access !== "console" && !actor.permissions.includes(entry.access)) return forbidden() as ApiResult<T>;
      }
    }

    const params = Object.fromEntries(entry.keys.map((key, index) => [key, decodeURIComponent(match[index + 1])]));
    const result = await entry.handler({
      world: state,
      // Anonymous handlers never read the actor.
      actor: actor as Actor,
      params,
      query: options.query ?? {},
      body: (options.body ?? {}) as Record<string, unknown>,
      now,
      ip: options.ip,
      token: options.token,
    });
    // Hand out copies so callers can't mutate the store by accident.
    return (result.ok ? { ok: true, data: structuredClone(result.data) } : result) as ApiResult<T>;
  }
  return failure("not_found", `Demo API has no handler for ${method} ${pathname}.`);
}

/* ----------------------------------------------------------------------------
 * Authentication and authorisation
 * ------------------------------------------------------------------------- */

const forbidden = (message = "Your role doesn't allow this. Ask a Super Admin for access.") => failure("forbidden", message);
const conflict = (message: string, fieldErrors: Record<string, string> | null = null) => failure("conflict", message, fieldErrors);
const notFound = (what = "That item") => failure("not_found", `${what} no longer exists.`);
const invalid = (fieldErrors: Record<string, string>) =>
  failure("validation", "Some details need fixing. Check the highlighted fields.", fieldErrors);

function actorFor(state: DemoWorld, user: DemoUser): Actor {
  const role = state.roles.find((item) => item.id === user.roleId);
  const superAdmin = user.accountType === "staff" && role?.key === "super_admin";
  return {
    user,
    superAdmin,
    permissions: superAdmin ? [...allPermissions] : user.accountType === "staff" ? [...(role?.permissions ?? [])] : [],
    roleName: role?.name ?? accountTypeLabels[user.accountType],
  };
}

function authenticate(state: DemoWorld, token: string | null, now: number): ApiResult<Actor> {
  const session = token ? state.sessions.find((item) => item.token === token) : undefined;
  if (!session) return failure("unauthorized", "Your session has ended. Sign in again to continue.");
  const user = state.users.find((item) => item.id === session.userId);
  if (!user || user.status !== "active" || Date.parse(session.expiresAt) <= now) {
    state.sessions = state.sessions.filter((item) => item !== session);
    return failure("unauthorized", "Your session has ended. Sign in again to continue.");
  }
  user.lastActiveAt = new Date(now).toISOString();
  return success(actorFor(state, user));
}

function consoleAccess(state: DemoWorld, actor: Actor, ip: string | null): ApiResult<null> {
  if (actor.user.accountType !== "staff" || (!actor.superAdmin && actor.permissions.length === 0)) {
    return forbidden("Your account doesn't have access to the admin console.");
  }
  if (!ipAllowed(state.security.ipAllowlist, ip)) {
    return forbidden("The admin console can't be reached from your network. Ask a Super Admin to add it to the IP allowlist.");
  }
  return success(null);
}

/** IPv4 CIDR allowlist. Requests from this machine (dev server) are always allowed. */
function ipAllowed(allowlist: string[], ip: string | null) {
  if (!allowlist.length || !ip || ip === "::1" || ip.startsWith("127.") || !/^\d+\.\d+\.\d+\.\d+$/.test(ip)) return true;
  const toInt = (value: string) => value.split(".").reduce((total, part) => (total << 8) + Number(part), 0) >>> 0;
  const address = toInt(ip);
  return allowlist.some((range) => {
    const [base, bits = "32"] = range.split("/");
    const mask = Number(bits) === 0 ? 0 : (~0 << (32 - Number(bits))) >>> 0;
    return (address & mask) === (toInt(base) & mask);
  });
}

function sessionShape(actor: Actor): AdminSession {
  const role = world().roles.find((item) => item.id === actor.user.roleId);
  return {
    user: {
      id: actor.user.id,
      firstName: actor.user.firstName,
      lastName: actor.user.lastName,
      email: actor.user.email,
      title: actor.user.title,
    },
    role: role ? { id: role.id, key: role.key, name: role.name } : { id: "", key: "", name: actor.roleName },
    permissions: actor.permissions,
    superAdmin: actor.superAdmin,
    timeZone: actor.user.timeZone,
  };
}

function isSuperAdmin(state: DemoWorld, user: DemoUser) {
  return user.accountType === "staff" && state.roles.find((role) => role.id === user.roleId)?.key === "super_admin";
}

function activeSuperAdmins(state: DemoWorld) {
  return state.users.filter((user) => user.status === "active" && isSuperAdmin(state, user));
}

/** Rules for acting on another account. Returns a failure, or null when allowed. */
function guardTarget(context: Context, target: DemoUser, action: string) {
  if (target.id === context.actor.user.id) return conflict(`You can't ${action} your own account. Ask another Super Admin.`);
  if (isSuperAdmin(context.world, target) && !context.actor.superAdmin) return forbidden("Only a Super Admin can change another Super Admin's account.");
  return null;
}

function revokeSessions(state: DemoWorld, userId: string) {
  state.sessions = state.sessions.filter((session) => session.userId !== userId);
}

/* ----------------------------------------------------------------------------
 * Audit log
 * ------------------------------------------------------------------------- */

function audit(context: Context, entry: Omit<AuditEntry, "id" | "at" | "actor" | "ip">) {
  const actor = context.actor;
  context.world.audit.push({
    id: nextId("aud"),
    at: new Date(context.now).toISOString(),
    actor: actor ? { id: actor.user.id, name: views.fullName(actor.user), email: actor.user.email, role: actor.roleName } : null,
    ip: context.ip,
    ...entry,
  });
}

function diff<T extends Record<string, unknown>>(before: T, after: Partial<T>, fields: (keyof T & string)[]) {
  const show = (value: unknown) => (value === null || value === undefined || value === "" ? null : Array.isArray(value) ? value.join(", ") : String(value));
  return fields
    .filter((field) => field in after && show(before[field]) !== show(after[field]))
    .map((field) => ({ field, from: show(before[field]), to: show(after[field]) }));
}

/* ----------------------------------------------------------------------------
 * Query helpers
 * ------------------------------------------------------------------------- */

function text(value: Query[string]) {
  return typeof value === "string" && value.trim() ? value.trim().toLowerCase().slice(0, 120) : undefined;
}

function oneOf<T extends string>(value: Query[string], allowed: readonly T[]) {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

function paginate<T>(items: T[], value: Query[string], pageSize: number) {
  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(pages, Math.max(1, Number(value) || 1));
  return { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, pageSize };
}

const isoDate = (value: Query[string]) => (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : undefined);

/* ----------------------------------------------------------------------------
 * Auth
 * ------------------------------------------------------------------------- */

route("POST", "/auth/sessions", "anonymous", async (context) => {
  const input = await validateWith(signInSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const { email, password, remember } = input.data;
  const state = context.world;

  const throttle = state.failedSignIns[email];
  if (throttle?.lockedUntil && throttle.lockedUntil > context.now) {
    const minutes = Math.ceil((throttle.lockedUntil - context.now) / 60_000);
    return failure("rate_limited", `Too many failed attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`);
  }

  const user = state.users.find((item) => item.email.toLowerCase() === email);
  if (!user || password !== demoPassword) {
    const attempts = (throttle?.count ?? 0) + 1;
    const locked = attempts >= state.security.maxLoginAttempts;
    state.failedSignIns[email] = { count: locked ? 0 : attempts, lockedUntil: locked ? context.now + lockMinutes * 60_000 : null };
    if (user) {
      audit(context, {
        action: "auth.sign_in_failed",
        category: "auth",
        summary: locked ? `Locked ${user.email} after ${attempts} failed sign-ins` : `Failed sign-in for ${user.email}`,
        target: { type: "user", id: user.id, label: views.fullName(user) },
        changes: [],
        severity: locked || user.accountType === "staff" ? "critical" : "notice",
      });
    }
    return failure("unauthorized", "That email and password don't match. Check them and try again.");
  }

  if (user.status === "inactive") return forbidden("This account has been deactivated. Contact a Super Admin if you think this is a mistake.");
  if (user.status === "pending") return forbidden("Finish setting up your account from your invitation email first.");

  delete state.failedSignIns[email];
  const lifetime = remember ? rememberDays * 24 * hour : state.security.sessionTimeoutMinutes * 60_000;
  const session = {
    token: `demo_${crypto.randomUUID().replace(/-/g, "")}`,
    userId: user.id,
    createdAt: new Date(context.now).toISOString(),
    expiresAt: new Date(context.now + lifetime).toISOString(),
  };
  state.sessions.push(session);
  user.lastSignInAt = session.createdAt;
  user.lastActiveAt = session.createdAt;
  user.lastSignInIp = context.ip;

  context.actor = actorFor(state, user);
  audit(context, { action: "auth.signed_in", category: "auth", summary: `${views.fullName(user)} signed in`, target: null, changes: [], severity: "info" });
  return success({ token: session.token, expiresAt: session.expiresAt });
});

route("DELETE", "/auth/sessions/current", "session", (context) => {
  context.world.sessions = context.world.sessions.filter((session) => session.token !== context.token);
  audit(context, { action: "auth.signed_out", category: "auth", summary: `${views.fullName(context.actor.user)} signed out`, target: null, changes: [], severity: "info" });
  return success(null);
});

/* ----------------------------------------------------------------------------
 * Session, counts, overview
 * ------------------------------------------------------------------------- */

route("GET", "/admin/me", "console", (context) => success(sessionShape(context.actor)));

route("GET", "/admin/me/counts", "console", ({ world: state, actor, now }) => {
  const can = (permission: Permission) => actor.permissions.includes(permission);
  return success({
    pendingApprovals:
      (can("verifications.review") ? views.verificationQueue(state, "pending_review").length : 0) +
      (can("listings.review") ? views.listingQueue(state, "pending_approval").length : 0) +
      (can("employers.manage") ? state.companies.filter((company) => company.status === "pending").length : 0),
    alerts: views.computeAlerts(state, now, actor.permissions).length,
  });
});

route("GET", "/admin/alerts", "console", ({ world: state, actor, now }) => success(views.computeAlerts(state, now, actor.permissions)));

route("GET", "/admin/overview", "console", ({ world: state, actor, now }) => success(views.computeOverview(state, now, actor.permissions)));

/* ----------------------------------------------------------------------------
 * Users
 * ------------------------------------------------------------------------- */

route("GET", "/admin/users", "users.view", ({ world: state, query }) => {
  const q = text(query.q);
  const type = oneOf(query.type, accountTypes);
  const status = oneOf(query.status, accountStatuses);
  const role = typeof query.role === "string" ? query.role : undefined;
  const companyName = new Map(state.companies.map((company) => [company.id, company.name]));

  let base = state.users;
  if (q) {
    base = base.filter((user) =>
      [views.fullName(user), user.email, user.phone ?? "", user.companyId ? companyName.get(user.companyId) ?? "" : "", user.title ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }
  if (role) base = base.filter((user) => user.roleId === role);

  // Facet counts: each one reflects the other active filters.
  const typeBase = status ? base.filter((user) => user.status === status) : base;
  const statusBase = type ? base.filter((user) => user.accountType === type) : base;
  const counts: UserList["counts"] = {
    all: typeBase.length,
    type: Object.fromEntries(accountTypes.map((item) => [item, typeBase.filter((user) => user.accountType === item).length])) as Record<AccountType, number>,
    status: Object.fromEntries(accountStatuses.map((item) => [item, statusBase.filter((user) => user.status === item).length])) as Record<AccountStatus, number>,
  };

  const filtered = base.filter((user) => (!type || user.accountType === type) && (!status || user.status === status));
  const sort = oneOf(query.sort, ["newest", "oldest", "name", "last_active"] as const) ?? "newest";
  const sorted = [...filtered].sort((a, b) => {
    if (sort === "oldest") return Date.parse(a.createdAt) - Date.parse(b.createdAt);
    if (sort === "name") return views.fullName(a).localeCompare(views.fullName(b));
    if (sort === "last_active") return (b.lastActiveAt ? Date.parse(b.lastActiveAt) : 0) - (a.lastActiveAt ? Date.parse(a.lastActiveAt) : 0);
    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });

  const page = paginate(sorted, query.page, userPageSize);
  return success({ ...page, items: page.items.map((user) => views.toUserRow(state, user)), counts } satisfies UserList);
});

route("GET", "/admin/users/:id", "users.view", ({ world: state, params, now }) => {
  const user = state.users.find((item) => item.id === params.id);
  return user ? success(views.toUserDetail(state, user, now)) : notFound("That user");
});

route("POST", "/admin/users", "users.manage", async (context) => {
  const input = await validateWith(userCreateSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const data = input.data;
  const state = context.world;

  if (state.users.some((user) => user.email.toLowerCase() === data.email)) {
    return conflict("An account with this email already exists.", { email: "This email is already registered" });
  }

  const role = data.accountType === "staff" ? state.roles.find((item) => item.id === data.roleId) : undefined;
  if (data.accountType === "staff") {
    if (!role) return invalid({ roleId: "That role no longer exists" });
    if (!canAssignRole(sessionShape(context.actor), role)) return forbidden("You can't assign a role with more access than your own.");
  }

  const company = data.accountType === "employer" ? state.companies.find((item) => item.id === data.companyId) : undefined;
  if (data.accountType === "employer") {
    if (!company) return invalid({ companyId: "That company no longer exists" });
    if (company.status === "suspended" || company.status === "rejected") return conflict(`${company.name} is ${company.status}, so it can't add team members.`);
    const seatsUsed = state.users.filter((user) => user.companyId === company.id && user.status !== "inactive").length;
    if (seatsUsed >= company.plan.seats.total) {
      return conflict(`${company.name} has used all ${company.plan.seats.total} seats on its ${company.plan.name} plan.`, { companyId: "No free seats" });
    }
  }

  const user: DemoUser = {
    id: nextId("usr"),
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone || null,
    accountType: data.accountType,
    status: "pending",
    statusReason: null,
    statusChangedAt: null,
    roleId: role?.id ?? null,
    companyId: company?.id ?? null,
    employerRole: company ? (data.employerRole as DemoUser["employerRole"]) : null,
    title: data.title || null,
    emailVerified: false,
    timeZone: state.config.defaultTimeZone,
    createdAt: new Date(context.now).toISOString(),
    lastActiveAt: null,
    lastSignInAt: null,
    lastSignInIp: null,
    candidate:
      data.accountType === "candidate"
        ? {
            headline: "",
            city: "",
            stage: "profile",
            planName: null,
            verificationStatus: "not_started",
            listingStatus: "not_eligible",
            hiringStatus: "not_listed",
            submittedAt: null,
            listingRequestedAt: null,
          }
        : null,
  };
  state.users.push(user);
  if (user.accountType === "staff") state.notificationPrefs[user.id] = defaultNotificationPreferences();

  const where = role ? ` as ${role.name}` : company ? ` to ${company.name}` : ` as a ${accountTypeLabels[user.accountType].toLowerCase()}`;
  audit(context, {
    action: "user.created",
    category: "users",
    summary: `Invited ${views.fullName(user)}${where}`,
    target: { type: "user", id: user.id, label: views.fullName(user) },
    changes: [
      { field: "accountType", from: null, to: user.accountType },
      ...(role ? [{ field: "role", from: null, to: role.name }] : []),
    ],
    severity: user.accountType === "staff" ? "critical" : "notice",
  });
  return success(views.toUserRow(state, user));
});

route("PATCH", "/admin/users/:id", "users.manage", async (context) => {
  const target = context.world.users.find((item) => item.id === context.params.id);
  if (!target) return notFound("That user");
  if (isSuperAdmin(context.world, target) && !context.actor.superAdmin) return forbidden("Only a Super Admin can edit another Super Admin.");
  const input = await validateWith(userUpdateSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);

  const next = { ...input.data, phone: input.data.phone || null, title: input.data.title || null };
  const changes = diff(target, next, ["firstName", "lastName", "phone", "title"]);
  Object.assign(target, next);
  if (changes.length) {
    audit(context, {
      action: "user.updated",
      category: "users",
      summary: `Updated ${views.fullName(target)}'s profile`,
      target: { type: "user", id: target.id, label: views.fullName(target) },
      changes,
      severity: "info",
    });
  }
  return success(views.toUserRow(context.world, target));
});

route("POST", "/admin/users/:id/status", "users.manage", async (context) => {
  const state = context.world;
  const target = state.users.find((item) => item.id === context.params.id);
  if (!target) return notFound("That user");
  const blocked = guardTarget(context, target, "change the status of");
  if (blocked) return blocked;
  const input = await validateWith(userStatusSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const { status, reason } = input.data;

  if (target.status === status) return conflict(`This account is already ${status}.`);
  if (status === "inactive" && isSuperAdmin(state, target) && activeSuperAdmins(state).length <= 1) {
    return conflict("This is the only active Super Admin. Make someone else a Super Admin first.");
  }
  if (status === "active" && target.companyId) {
    const company = state.companies.find((item) => item.id === target.companyId);
    if (company && company.status !== "active") return conflict(`${company.name} is ${company.status}. Reinstate the company first.`);
  }

  const previous = target.status;
  target.status = status;
  target.statusReason = status === "inactive" ? reason : null;
  target.statusChangedAt = new Date(context.now).toISOString();
  if (status === "active") target.emailVerified = true;
  if (status === "inactive") revokeSessions(state, target.id);

  audit(context, {
    action: "user.status_changed",
    category: "users",
    summary: `${status === "active" ? "Activated" : "Deactivated"} ${views.fullName(target)}${status === "inactive" ? `: ${reason}` : ""}`,
    target: { type: "user", id: target.id, label: views.fullName(target) },
    changes: [{ field: "status", from: previous, to: status }],
    severity: target.accountType === "staff" ? "critical" : "notice",
  });
  return success(views.toUserRow(state, target));
});

route("PUT", "/admin/users/:id/role", "users.manage", (context) => {
  const state = context.world;
  const target = state.users.find((item) => item.id === context.params.id);
  if (!target) return notFound("That user");
  if (target.accountType !== "staff") return conflict("Only staff accounts have console roles.");
  const blocked = guardTarget(context, target, "change the role of");
  if (blocked) return blocked;

  const role = state.roles.find((item) => item.id === context.body.roleId);
  if (!role) return invalid({ roleId: "Choose a role" });
  if (!canAssignRole(sessionShape(context.actor), role)) return forbidden("You can't assign a role with more access than your own.");
  if (role.id === target.roleId) return conflict(`${views.fullName(target)} already has the ${role.name} role.`);
  if (isSuperAdmin(state, target) && target.status === "active" && activeSuperAdmins(state).length <= 1) {
    return conflict("This is the only active Super Admin. Make someone else a Super Admin first.");
  }

  const previous = state.roles.find((item) => item.id === target.roleId);
  target.roleId = role.id;
  audit(context, {
    action: "user.role_changed",
    category: "roles",
    summary: `Changed ${views.fullName(target)}'s role to ${role.name}`,
    target: { type: "user", id: target.id, label: views.fullName(target) },
    changes: [{ field: "role", from: previous?.name ?? null, to: role.name }],
    severity: "critical",
  });
  return success(views.toUserRow(state, target));
});

route("DELETE", "/admin/users/:id", "users.delete", (context) => {
  const state = context.world;
  const target = state.users.find((item) => item.id === context.params.id);
  if (!target) return notFound("That user");
  const blocked = guardTarget(context, target, "delete");
  if (blocked) return blocked;
  if (isSuperAdmin(state, target) && target.status === "active" && activeSuperAdmins(state).length <= 1) {
    return conflict("This is the only active Super Admin and can't be deleted.");
  }
  if (target.employerRole === "owner") {
    const company = state.companies.find((item) => item.id === target.companyId);
    return conflict(`${views.fullName(target)} owns ${company?.name ?? "a company"}. Transfer ownership in the employer portal first.`);
  }

  state.users = state.users.filter((user) => user.id !== target.id);
  revokeSessions(state, target.id);
  delete state.notificationPrefs[target.id];
  audit(context, {
    action: "user.deleted",
    category: "users",
    summary: `Deleted ${views.fullName(target)} (${target.email})`,
    target: { type: "user", id: target.id, label: views.fullName(target) },
    changes: [{ field: "account", from: target.accountType, to: null }],
    severity: "critical",
  });
  return success(null);
});

/* ----------------------------------------------------------------------------
 * Roles
 * ------------------------------------------------------------------------- */

route("GET", "/admin/roles", "console", ({ world: state, actor }) => {
  if (!actor.permissions.includes("users.view") && !actor.permissions.includes("roles.manage")) return forbidden();
  return success(state.roles.map((role) => views.toRole(state, role)));
});

function roleKey(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40);
}

route("POST", "/admin/roles", "roles.manage", async (context) => {
  const input = await validateWith(roleSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const state = context.world;
  const key = roleKey(input.data.name);
  if (state.roles.some((role) => role.name.toLowerCase() === input.data.name.toLowerCase() || role.key === key)) {
    return conflict("A role with this name already exists.", { name: "Choose a different name" });
  }

  const at = new Date(context.now).toISOString();
  const role = {
    id: nextId("role"),
    key,
    name: input.data.name,
    description: input.data.description,
    permissions: normalizePermissions(input.data.permissions),
    system: false,
    locked: false,
    createdAt: at,
    updatedAt: at,
  };
  state.roles.push(role);
  audit(context, {
    action: "role.created",
    category: "roles",
    summary: `Created the ${role.name} role`,
    target: { type: "role", id: role.id, label: role.name },
    changes: [{ field: "permissions", from: null, to: role.permissions.join(", ") || "none" }],
    severity: "critical",
  });
  return success(views.toRole(state, role));
});

route("PATCH", "/admin/roles/:id", "roles.manage", async (context) => {
  const state = context.world;
  const role = state.roles.find((item) => item.id === context.params.id);
  if (!role) return notFound("That role");
  if (role.locked) return conflict("The Super Admin role always has every permission and can't be changed.");
  const input = await validateWith(roleSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  if (role.system && input.data.name !== role.name) return invalid({ name: "System roles keep their name" });
  if (state.roles.some((item) => item.id !== role.id && item.name.toLowerCase() === input.data.name.toLowerCase())) {
    return conflict("A role with this name already exists.", { name: "Choose a different name" });
  }

  const next = { name: input.data.name, description: input.data.description, permissions: normalizePermissions(input.data.permissions) };
  const changes = diff(role, next, ["name", "description", "permissions"]);
  Object.assign(role, next, { updatedAt: new Date(context.now).toISOString() });
  if (changes.length) {
    audit(context, {
      action: "role.updated",
      category: "roles",
      summary: `Updated the ${role.name} role`,
      target: { type: "role", id: role.id, label: role.name },
      changes,
      severity: "critical",
    });
  }
  return success(views.toRole(state, role));
});

route("DELETE", "/admin/roles/:id", "roles.manage", (context) => {
  const state = context.world;
  const role = state.roles.find((item) => item.id === context.params.id);
  if (!role) return notFound("That role");
  if (role.system) return conflict("System roles can't be deleted.");
  const members = state.users.filter((user) => user.roleId === role.id).length;
  if (members) return conflict(`Move this role's ${members} member${members === 1 ? "" : "s"} to another role first.`);

  state.roles = state.roles.filter((item) => item.id !== role.id);
  audit(context, {
    action: "role.deleted",
    category: "roles",
    summary: `Deleted the ${role.name} role`,
    target: { type: "role", id: role.id, label: role.name },
    changes: [{ field: "permissions", from: role.permissions.join(", ") || "none", to: null }],
    severity: "critical",
  });
  return success(null);
});

/* ----------------------------------------------------------------------------
 * Employers
 * ------------------------------------------------------------------------- */

route("GET", "/admin/employers", "employers.view", ({ world: state, query }) => {
  const q = text(query.q);
  const status = oneOf(query.status, companyStatuses);
  const owners = new Map(state.users.filter((user) => user.employerRole === "owner").map((user) => [user.companyId, user]));

  const base = q
    ? state.companies.filter((company) =>
        [company.name, company.industry, company.headquarters, owners.get(company.id)?.email ?? "", owners.get(company.id) ? views.fullName(owners.get(company.id)!) : ""]
          .join(" ")
          .toLowerCase()
          .includes(q)
      )
    : state.companies;
  const counts = {
    all: base.length,
    ...Object.fromEntries(companyStatuses.map((item) => [item, base.filter((company) => company.status === item).length])),
  } as CompanyList["counts"];

  // Pending sign-ups first (oldest waiting first), then newest companies.
  const sorted = base
    .filter((company) => !status || company.status === status)
    .sort((a, b) => {
      if (a.status === "pending" && b.status === "pending") return Date.parse(a.registeredAt) - Date.parse(b.registeredAt);
      if (a.status === "pending" || b.status === "pending") return a.status === "pending" ? -1 : 1;
      return Date.parse(b.registeredAt) - Date.parse(a.registeredAt);
    });
  const page = paginate(sorted, query.page, companyPageSize);
  return success({ ...page, items: page.items.map((company) => views.toCompanyRow(state, company)), counts } satisfies CompanyList);
});

route("GET", "/admin/employers/options", "users.manage", ({ world: state }) =>
  success(
    state.companies
      .filter((company) => company.status === "active" || company.status === "pending")
      .map((company) => ({
        id: company.id,
        name: company.name,
        status: company.status,
        seatsLeft: company.plan.seats.total - state.users.filter((user) => user.companyId === company.id && user.status !== "inactive").length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  )
);

route("GET", "/admin/employers/:id", "employers.view", ({ world: state, params }) => {
  const company = state.companies.find((item) => item.id === params.id);
  return company ? success(views.toCompanyDetail(state, company)) : notFound("That company");
});

route("POST", "/admin/employers/:id/decision", "employers.manage", async (context) => {
  const state = context.world;
  const company = state.companies.find((item) => item.id === context.params.id);
  if (!company) return notFound("That company");
  if (company.status !== "pending") return conflict(`${company.name} was already reviewed.`);
  const input = await validateWith(companyDecisionSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const { decision, note } = input.data;
  const at = new Date(context.now).toISOString();

  company.status = decision === "approve" ? "active" : "rejected";
  company.reviewedAt = at;
  company.statusNote = decision === "reject" ? note : null;
  for (const member of state.users.filter((user) => user.companyId === company.id)) {
    if (decision === "approve" && member.emailVerified) {
      member.status = "active";
      member.statusChangedAt = at;
    }
    if (decision === "reject") {
      member.status = "inactive";
      member.statusReason = "Company sign-up rejected.";
      member.statusChangedAt = at;
      revokeSessions(state, member.id);
    }
  }

  audit(context, {
    action: "employer.decided",
    category: "employers",
    summary: `${decision === "approve" ? "Approved" : "Rejected"} ${company.name}'s employer account`,
    target: { type: "company", id: company.id, label: company.name },
    changes: [{ field: "status", from: "pending", to: company.status }],
    severity: decision === "reject" ? "notice" : "info",
  });
  return success(views.toCompanyRow(state, company));
});

route("POST", "/admin/employers/:id/status", "employers.manage", async (context) => {
  const state = context.world;
  const company = state.companies.find((item) => item.id === context.params.id);
  if (!company) return notFound("That company");
  const input = await validateWith(companyStatusSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const { status, reason } = input.data;
  const from: CompanyStatus = status === "suspended" ? "active" : "suspended";
  if (company.status !== from) return conflict(`${company.name} is ${company.status}, so it can't be ${status === "suspended" ? "suspended" : "reinstated"}.`);

  const at = new Date(context.now).toISOString();
  company.status = status;
  company.statusNote = status === "suspended" ? reason : null;
  for (const member of state.users.filter((user) => user.companyId === company.id)) {
    if (status === "suspended" && member.status === "active") {
      member.status = "inactive";
      member.statusReason = `Company suspended: ${reason}`;
      member.statusChangedAt = at;
      revokeSessions(state, member.id);
    }
    if (status === "active" && member.status === "inactive" && member.statusReason?.startsWith("Company suspended")) {
      member.status = "active";
      member.statusReason = null;
      member.statusChangedAt = at;
    }
  }

  audit(context, {
    action: "employer.status_changed",
    category: "employers",
    summary: `${status === "suspended" ? `Suspended ${company.name}: ${reason}` : `Reinstated ${company.name}`}`,
    target: { type: "company", id: company.id, label: company.name },
    changes: [{ field: "status", from, to: status }],
    severity: status === "suspended" ? "critical" : "notice",
  });
  return success(views.toCompanyRow(state, company));
});

/* ----------------------------------------------------------------------------
 * Review queues and decisions (apps/talent staff contract)
 * ------------------------------------------------------------------------- */

route("GET", "/staff/verifications", "verifications.review", ({ world: state, query }) =>
  success(views.verificationQueue(state, oneOf(query.status, ["not_started", "pending_review", "changes_required", "verified", "rejected"] as const) ?? "pending_review"))
);

route("GET", "/staff/listings", "listings.review", ({ world: state, query }) =>
  success(views.listingQueue(state, oneOf(query.status, ["not_eligible", "ready", "pending_approval", "listed", "paused", "rejected"] as const) ?? "pending_approval"))
);

route("POST", "/staff/candidates/:id/verification", "verifications.review", async (context) => {
  const state = context.world;
  const user = state.users.find((item) => item.id === context.params.id && item.candidate);
  if (!user?.candidate) return notFound("That candidate");
  if (user.candidate.verificationStatus !== "pending_review") return conflict("This submission was already reviewed.");
  const input = await validateWith(verificationDecisionSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const { decision, feedback } = input.data;

  const candidate = user.candidate;
  candidate.verificationStatus = decision;
  if (decision === "verified" && candidate.stage === "verification") candidate.stage = "ai_interview";
  state.decisions.push({
    id: nextId("dec"),
    candidateId: user.id,
    kind: "verification",
    outcome: decision,
    submittedAt: candidate.submittedAt ?? new Date(context.now).toISOString(),
    decidedAt: new Date(context.now).toISOString(),
    reviewerId: context.actor.user.id,
  });

  const verb = { verified: "Verified", changes_required: "Requested changes to", rejected: "Rejected" }[decision];
  audit(context, {
    action: "verification.decided",
    category: "verifications",
    summary: `${verb} ${views.fullName(user)}'s verification${feedback ? `: ${feedback.slice(0, 120)}` : ""}`,
    target: { type: "candidate", id: user.id, label: views.fullName(user) },
    changes: [{ field: "verificationStatus", from: "pending_review", to: decision }],
    severity: decision === "verified" ? "info" : "notice",
  });
  return success(null);
});

route("POST", "/staff/candidates/:id/listing", "listings.review", async (context) => {
  const state = context.world;
  const user = state.users.find((item) => item.id === context.params.id && item.candidate);
  if (!user?.candidate) return notFound("That candidate");
  if (user.candidate.listingStatus !== "pending_approval") return conflict("This listing request was already reviewed.");
  const input = await validateWith(listingDecisionSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const { decision, note } = input.data;

  const candidate = user.candidate;
  candidate.listingStatus = decision === "approve" ? "listed" : "rejected";
  if (decision === "approve") {
    candidate.stage = "hiring";
    candidate.hiringStatus = "available";
  }
  state.decisions.push({
    id: nextId("dec"),
    candidateId: user.id,
    kind: "listing",
    outcome: decision,
    submittedAt: candidate.listingRequestedAt ?? new Date(context.now).toISOString(),
    decidedAt: new Date(context.now).toISOString(),
    reviewerId: context.actor.user.id,
  });

  audit(context, {
    action: "listing.decided",
    category: "listings",
    summary: `${decision === "approve" ? "Approved" : "Rejected"} ${views.fullName(user)}'s hiring-portal listing${note ? `: ${note.slice(0, 120)}` : ""}`,
    target: { type: "candidate", id: user.id, label: views.fullName(user) },
    changes: [{ field: "listingStatus", from: "pending_approval", to: candidate.listingStatus }],
    severity: decision === "reject" ? "notice" : "info",
  });
  return success(null);
});

/* ----------------------------------------------------------------------------
 * Reports and audit log
 * ------------------------------------------------------------------------- */

route("GET", "/admin/reports", "reports.view", ({ world: state, query }) => {
  const from = isoDate(query.from);
  const to = isoDate(query.to);
  if (!from || !to || from > to) return invalid({ from: "Choose a valid date range" });
  return success(views.computeReports(state, from, to));
});

route("GET", "/admin/audit-logs", "audit.view", ({ world: state, query }) => {
  const q = text(query.q);
  const category = oneOf(query.category, auditCategories);
  const severity = oneOf(query.severity, ["info", "notice", "critical"] as const);
  const actor = typeof query.actor === "string" ? query.actor : undefined;
  const from = isoDate(query.from);
  const to = isoDate(query.to);

  const entries = state.audit
    .filter((entry) => {
      if (category && entry.category !== category) return false;
      if (severity && entry.severity !== severity) return false;
      if (actor && entry.actor?.id !== actor) return false;
      const key = views.dayKey(state, entry.at);
      if ((from && key < from) || (to && key > to)) return false;
      if (q) {
        const haystack = [entry.summary, entry.action, entry.actor?.name ?? "System", entry.actor?.email ?? "", entry.target?.label ?? "", entry.ip ?? ""]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  const actors = new Map<string, string>();
  for (const entry of state.audit) if (entry.actor) actors.set(entry.actor.id, entry.actor.name);
  return success({
    ...paginate(entries, query.page, auditPageSize),
    actors: [...actors.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)),
  } satisfies AuditLog);
});

/* ----------------------------------------------------------------------------
 * Platform
 * ------------------------------------------------------------------------- */

route("GET", "/admin/platform", "platform.manage", ({ world: state }) =>
  success({
    modules: state.modules,
    announcements: [...state.announcements].sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt)),
  })
);

route("PATCH", "/admin/platform/modules/:key", "platform.manage", (context) => {
  const item = context.world.modules.find((entry) => entry.key === context.params.key);
  if (!item) return notFound("That module");
  if (typeof context.body.enabled !== "boolean") return invalid({ enabled: "Choose on or off" });
  if (item.enabled === context.body.enabled) return success(item);

  item.enabled = context.body.enabled;
  item.updatedAt = new Date(context.now).toISOString();
  item.updatedBy = views.fullName(context.actor.user);
  audit(context, {
    action: "module.toggled",
    category: "platform",
    summary: `Turned ${item.enabled ? "on" : "off"} ${item.name}`,
    target: { type: "module", id: item.key, label: item.name },
    changes: [{ field: "enabled", from: String(!item.enabled), to: String(item.enabled) }],
    severity: "notice",
  });
  return success(item);
});

route("POST", "/admin/announcements", "platform.manage", async (context) => {
  const input = await validateWith(announcementSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const at = new Date(context.now).toISOString();
  const announcement = { id: nextId("ann"), ...input.data, endsAt: input.data.endsAt ?? null, createdBy: views.fullName(context.actor.user), createdAt: at, updatedAt: at };
  context.world.announcements.push(announcement);
  audit(context, {
    action: "announcement.created",
    category: "platform",
    summary: `${announcement.published ? "Published" : "Drafted"} the announcement "${announcement.title}"`,
    target: { type: "announcement", id: announcement.id, label: announcement.title },
    changes: [{ field: "audience", from: null, to: announcement.audience }],
    severity: "info",
  });
  return success(announcement);
});

route("PATCH", "/admin/announcements/:id", "platform.manage", async (context) => {
  const announcement = context.world.announcements.find((item) => item.id === context.params.id);
  if (!announcement) return notFound("That announcement");
  const input = await validateWith(announcementSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const next = { ...input.data, endsAt: input.data.endsAt ?? null };
  const changes = diff(announcement, next, ["title", "body", "audience", "tone", "published", "startsAt", "endsAt"]);
  Object.assign(announcement, next, { updatedAt: new Date(context.now).toISOString() });
  if (changes.length) {
    audit(context, {
      action: "announcement.updated",
      category: "platform",
      summary: `Updated the announcement "${announcement.title}"`,
      target: { type: "announcement", id: announcement.id, label: announcement.title },
      changes,
      severity: "info",
    });
  }
  return success(announcement);
});

route("DELETE", "/admin/announcements/:id", "platform.manage", (context) => {
  const announcement = context.world.announcements.find((item) => item.id === context.params.id);
  if (!announcement) return notFound("That announcement");
  context.world.announcements = context.world.announcements.filter((item) => item.id !== announcement.id);
  audit(context, {
    action: "announcement.deleted",
    category: "platform",
    summary: `Deleted the announcement "${announcement.title}"`,
    target: { type: "announcement", id: announcement.id, label: announcement.title },
    changes: [],
    severity: "notice",
  });
  return success(null);
});

/* ----------------------------------------------------------------------------
 * Settings
 * ------------------------------------------------------------------------- */

route("GET", "/admin/settings", "console", ({ world: state, actor }) => {
  const user = actor.user;
  return success({
    profile: { firstName: user.firstName, lastName: user.lastName, email: user.email, title: user.title ?? "", phone: user.phone ?? "", timeZone: user.timeZone },
    notifications: state.notificationPrefs[user.id] ?? defaultNotificationPreferences(),
    platform: actor.permissions.includes("settings.manage") ? state.config : null,
    security: actor.permissions.includes("settings.manage") ? state.security : null,
  } satisfies Settings);
});

route("PATCH", "/admin/me/profile", "console", async (context) => {
  const input = await validateWith(profileSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const user = context.actor.user;
  const next = { ...input.data, phone: input.data.phone || null, title: input.data.title || null };
  const changes = diff(user, next, ["firstName", "lastName", "title", "phone", "timeZone"]);
  Object.assign(user, next);
  if (changes.length) {
    audit(context, {
      action: "profile.updated",
      category: "users",
      summary: `${views.fullName(user)} updated their profile`,
      target: { type: "user", id: user.id, label: views.fullName(user) },
      changes,
      severity: "info",
    });
  }
  return success(null);
});

route("PUT", "/admin/me/notifications", "console", async (context) => {
  const input = await validateWith(notificationPreferencesSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  context.world.notificationPrefs[context.actor.user.id] = input.data;
  return success(input.data);
});

route("PATCH", "/admin/settings/platform", "settings.manage", async (context) => {
  const input = await validateWith(platformConfigSchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  const config = context.world.config;
  const changes = diff(config, input.data, Object.keys(input.data) as (keyof typeof config & string)[]);
  Object.assign(config, input.data);
  if (changes.length) {
    audit(context, {
      action: "settings.platform_updated",
      category: "settings",
      summary: changes.some((change) => change.field === "maintenanceMode")
        ? `Turned maintenance mode ${config.maintenanceMode ? "on" : "off"}`
        : "Updated the platform configuration",
      target: { type: "settings", id: "platform", label: "Platform configuration" },
      changes,
      severity: changes.some((change) => ["maintenanceMode", "candidateRegistration", "employerRegistration"].includes(change.field)) ? "critical" : "notice",
    });
  }
  return success(config);
});

route("PATCH", "/admin/settings/security", "settings.manage", async (context) => {
  const input = await validateWith(securityPolicySchema, context.body);
  if (!input.ok) return invalid(input.fieldErrors);
  if (input.data.ipAllowlist.length && context.ip && !ipAllowed(input.data.ipAllowlist, context.ip)) {
    return conflict("Your own network isn't in the allowlist, so saving it would lock you out.", { ipAllowlist: `Add ${context.ip} first` });
  }
  const security = context.world.security;
  const changes = diff(security, input.data, ["requireStaffMfa", "sessionTimeoutMinutes", "passwordMinLength", "maxLoginAttempts", "ipAllowlist"]);
  Object.assign(security, input.data);
  if (changes.length) {
    audit(context, {
      action: "settings.security_updated",
      category: "settings",
      summary: "Updated the security policy",
      target: { type: "settings", id: "security", label: "Security policy" },
      changes,
      severity: "critical",
    });
  }
  return success(security);
});
