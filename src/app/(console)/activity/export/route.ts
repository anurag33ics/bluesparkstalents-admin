import { NextResponse, type NextRequest } from "next/server";
import { csvCell } from "@/components/reports/csv";
import { getAuditLog, getSession } from "@/lib/api/admin";
import { parseAuditQuery, type RawSearchParams } from "@/lib/query";
import type { AuditEntry } from "@/lib/types";

/*
 * GET /admin/activity/export: the filtered audit log as CSV. Route handlers
 * don't pass through the console layout, so this re-checks the session and
 * both permissions itself; the API checks audit.view again on every page.
 */

const maxRows = 10_000;

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session.ok) {
    return NextResponse.json({ error: { message: session.error.message } }, { status: session.error.kind === "unauthorized" ? 401 : 403 });
  }
  const { permissions } = session.data;
  if (!permissions.includes("audit.view") || !permissions.includes("reports.export")) {
    return NextResponse.json({ error: { message: "Exporting the activity log needs View activity log and Export reports." } }, { status: 403 });
  }

  const params: RawSearchParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const query = parseAuditQuery(params);
  const entries: AuditEntry[] = [];
  for (let page = 1; entries.length < maxRows; page += 1) {
    const result = await getAuditLog({ ...query, page });
    if (!result.ok) return NextResponse.json({ error: { message: result.error.message } }, { status: 502 });
    entries.push(...result.data.items);
    if (page * result.data.pageSize >= result.data.total) break;
  }

  const rows = [
    ["Time (UTC)", "Actor", "Actor email", "Actor role", "Action", "Category", "Severity", "Summary", "Target type", "Target", "Changes", "IP address"],
    ...entries.map((entry) => [
      entry.at,
      entry.actor?.name ?? "System",
      entry.actor?.email ?? "",
      entry.actor?.role ?? "",
      entry.action,
      entry.category,
      entry.severity,
      entry.summary,
      entry.target?.type ?? "",
      entry.target?.label ?? "",
      entry.changes.map((change) => `${change.field}: ${change.from ?? "∅"} → ${change.to ?? "∅"}`).join("; "),
      entry.ip ?? "",
    ]),
  ];
  const csv = `﻿${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`;
  const stamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="bluespark-activity-log-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
