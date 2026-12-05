import type { IsoDate, IsoDateTime } from "@/lib/types";

/*
 * Formatting helpers. Everything that depends on the clock or a time zone takes
 * them as arguments, so a server render and the client hydration produce the
 * same text.
 */

const locale = "en-IN";

export function formatNumber(value: number) {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatCompact(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatPercent(value: number, digits = 0) {
  return `${(value * 100).toFixed(digits)}%`;
}

/** Salaries are in rupees per year: 1850000 -> "₹18.5 LPA". */
export function formatSalary(amount: number) {
  const lakhs = amount / 100_000;
  return `₹${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1)} LPA`;
}

export function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function formatDate(value: IsoDateTime, timeZone: string) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone }).format(
    new Date(value)
  );
}

export function formatDateTime(value: IsoDateTime, timeZone: string) {
  return new Intl.DateTimeFormat(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone,
  }).format(new Date(value));
}

export function formatTime(value: IsoDateTime, timeZone: string) {
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).format(new Date(value));
}

export function formatWeekday(value: IsoDateTime, timeZone: string) {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone }).format(
    new Date(value)
  );
}

/** Calendar dates have no time zone, so format them in UTC to keep the day stable. */
export function formatDateOnly(date: IsoDate, options: Intl.DateTimeFormatOptions = {}) {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    ...options,
  }).format(new Date(`${date}T00:00:00Z`));
}

/** "YYYY-MM" to "Oct 2026". */
export function formatMonth(month: string) {
  return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`)
  );
}

/** "2021-03" .. "2024-08" (or current) to "3 yrs 5 mos". */
export function formatTenure(startMonth: string, endMonth: string | null, now: number) {
  const [sy, sm] = startMonth.split("-").map(Number);
  const end = endMonth ? endMonth.split("-").map(Number) : [new Date(now).getUTCFullYear(), new Date(now).getUTCMonth() + 1];
  const months = Math.max(1, (end[0] - sy) * 12 + (end[1] - sm) + 1);
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years ? `${years} yr${years > 1 ? "s" : ""}` : "", rest ? `${rest} mo${rest > 1 ? "s" : ""}` : ""]
    .filter(Boolean)
    .join(" ");
}

const relativeUnits: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

/** Pass the same `now` to server and client renders to avoid hydration mismatches. */
export function formatRelative(value: IsoDateTime, now: number) {
  const seconds = Math.round((Date.parse(value) - now) / 1000);
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  for (const [unit, size] of relativeUnits) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  }
  return "just now";
}

/** Today / Yesterday / weekday date, for grouping feeds by day. */
export function dayLabel(value: IsoDateTime, now: number, timeZone: string) {
  const key = (time: number) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(time));
  const day = key(Date.parse(value));
  if (day === key(now)) return "Today";
  if (day === key(now - 86_400_000)) return "Yesterday";
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "short", timeZone }).format(
    new Date(value)
  );
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

export function formatExperience(years: number) {
  if (years === 0) return "Fresher";
  return `${years} yr${years === 1 ? "" : "s"} exp`;
}

/** Signed change vs a previous value: "+12%" / "-4%"; null when there's no baseline. */
export function percentChange(current: number, previous: number) {
  if (previous === 0) return null;
  return (current - previous) / previous;
}

/**
 * Wall-clock date and time in a time zone to an ISO instant, e.g.
 * ("2026-11-12", "14:30", "Asia/Kolkata") -> "2026-11-12T09:00:00.000Z".
 */
export function zonedToIso(date: string, time: string, timeZone: string) {
  const asUtc = Date.parse(`${date}T${time}:00Z`);
  const offset = zoneOffsetMs(asUtc, timeZone);
  // Re-check at the adjusted instant so DST edges land on the right offset.
  const adjusted = asUtc - offset;
  return new Date(asUtc - zoneOffsetMs(adjusted, timeZone)).toISOString();
}

/** ISO instant to { date: "YYYY-MM-DD", time: "HH:mm" } in a time zone. */
export function isoToZoned(value: IsoDateTime, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(value))
      .map((part) => [part.type, part.value])
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function zoneOffsetMs(instant: number, timeZone: string) {
  const { date, time } = isoToZoned(new Date(instant).toISOString(), timeZone);
  return Date.parse(`${date}T${time}:00Z`) - Math.floor(instant / 60_000) * 60_000;
}

/** Money arrives in minor units (paise): { amount: 299900, currency: "INR" } -> "₹2,999". */
export function formatMoney(money: { amount: number; currency: string }, options: { compact?: boolean } = {}) {
  const major = money.amount / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
    notation: options.compact ? "compact" : "standard",
    maximumFractionDigits: options.compact ? 1 : major % 1 === 0 ? 0 : 2,
  }).format(major);
}

export function fullName(person: { firstName: string; lastName: string }) {
  return `${person.firstName} ${person.lastName}`.trim();
}
