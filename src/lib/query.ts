import type { AuditQuery, CompanyQuery, IsoDate, UserQuery } from "@/lib/types";
import { accountStatuses, accountTypes, auditCategories, companyStatuses, userSorts } from "@/lib/types";

/*
 * Search, filter and pagination state lives in the URL so views can be shared
 * and survive Back. These helpers turn untrusted search params into typed
 * queries, dropping anything unexpected, and build links back.
 */

export type RawSearchParams = Record<string, string | string[] | undefined>;

export function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function text(value: string | string[] | undefined, max = 120) {
  const result = first(value)?.trim().slice(0, max);
  return result || undefined;
}

function oneOf<T extends string>(value: string | string[] | undefined, allowed: readonly T[]) {
  const result = first(value);
  return result && (allowed as readonly string[]).includes(result) ? (result as T) : undefined;
}

function page(value: string | string[] | undefined) {
  const parsed = Number.parseInt(first(value) ?? "", 10);
  return Number.isFinite(parsed) && parsed > 1 ? Math.min(parsed, 10_000) : undefined;
}

/** Plain identifiers only, because they end up in API paths and queries. */
export function idParam(value: string | string[] | undefined) {
  const result = first(value);
  return result && /^[A-Za-z0-9_-]{1,80}$/.test(result) ? result : undefined;
}

export function dateParam(value: string | string[] | undefined): IsoDate | undefined {
  const result = first(value);
  if (!result || !/^\d{4}-\d{2}-\d{2}$/.test(result)) return undefined;
  return Number.isNaN(Date.parse(`${result}T00:00:00Z`)) ? undefined : result;
}

export function parseUserQuery(params: RawSearchParams): UserQuery {
  return {
    q: text(params.q),
    type: oneOf(params.type, accountTypes),
    status: oneOf(params.status, accountStatuses),
    role: idParam(params.role),
    sort: oneOf(params.sort, userSorts),
    page: page(params.page),
  };
}

export function parseCompanyQuery(params: RawSearchParams): CompanyQuery {
  return { q: text(params.q), status: oneOf(params.status, companyStatuses), page: page(params.page) };
}

export function parseAuditQuery(params: RawSearchParams): AuditQuery {
  return {
    q: text(params.q),
    category: oneOf(params.category, auditCategories),
    actor: idParam(params.actor),
    severity: oneOf(params.severity, ["info", "notice", "critical"] as const),
    from: dateParam(params.from),
    to: dateParam(params.to),
    page: page(params.page),
  };
}

export const reportPresets = ["7d", "30d", "90d", "12m", "custom"] as const;
export type ReportPreset = (typeof reportPresets)[number];

/** Report range from ?range= (preset) or ?from=&to= (custom), clamped to two years. */
export function parseReportRange(params: RawSearchParams, today: IsoDate): { preset: ReportPreset; from: IsoDate; to: IsoDate } {
  const preset = oneOf(params.range, reportPresets) ?? "30d";
  const shift = (date: IsoDate, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

  if (preset === "custom") {
    let from = dateParam(params.from) ?? shift(today, -29);
    let to = dateParam(params.to) ?? today;
    if (to > today) to = today;
    if (from > to) [from, to] = [to, from];
    if (Date.parse(to) - Date.parse(from) > 730 * 86_400_000) from = shift(to, -730);
    return { preset, from, to };
  }

  const days = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 }[preset];
  return { preset, from: shift(today, -(days - 1)), to: today };
}

export function hrefWith(path: string, params: Record<string, string | number | string[] | undefined | null | boolean>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === false || value === "") continue;
    if (Array.isArray(value)) {
      if (value.length) search.set(key, value.join(","));
    } else {
      search.set(key, value === true ? "1" : String(value));
    }
  }
  const qs = search.toString();
  return qs ? `${path}?${qs}` : path;
}

/** Current params as a plain object, for building pagination links in server components. */
export function flatParams(params: RawSearchParams) {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    const item = first(value);
    if (item) result[key] = item;
  }
  return result;
}
