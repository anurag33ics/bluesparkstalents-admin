import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Bot, Download, SearchX } from "lucide-react";
import { AuditFilters } from "@/components/activity/audit-filters";
import { ApiErrorState } from "@/components/common/api-error-state";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Panel } from "@/components/common/panel";
import { Avatar } from "@/components/common/person";
import { PendingRegion, QueryStateProvider } from "@/components/common/query-state";
import { SeverityBadge } from "@/components/common/status-badges";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { getAuditLog, getSession } from "@/lib/api/admin";
import { auditCategoryLabels } from "@/lib/labels";
import { formatDateTime } from "@/lib/format";
import { flatParams, hrefWith, parseAuditQuery } from "@/lib/query";
import type { AuditEntry } from "@/lib/types";

export const metadata: Metadata = { title: "Activity Log" };

function targetHref(target: NonNullable<AuditEntry["target"]>) {
  switch (target.type) {
    case "user":
    case "candidate":
      return `/users/${target.id}`;
    case "company":
      return `/employers?company=${target.id}`;
    case "role":
      return "/roles";
    case "module":
    case "announcement":
      return "/platform";
    case "settings":
      return `/settings?tab=${target.id === "security" ? "security" : "platform"}`;
  }
}

export default async function ActivityPage({ searchParams }: PageProps<"/activity">) {
  const params = await searchParams;
  const query = parseAuditQuery(params);
  const [session, result] = await Promise.all([getSession(), getAuditLog(query)]);
  const canExport = session.ok && session.data.permissions.includes("reports.export");
  const timeZone = session.ok ? session.data.timeZone : "Asia/Kolkata";
  const flat = flatParams(params);

  const header = (
    <PageHeader
      eyebrow="Insights"
      title="Activity Log"
      description="An append-only record of sign-ins and every sensitive change: who did what, to what, when and from where."
      actions={
        canExport && (
          <a href={hrefWith("/admin/activity/export", { ...flat, page: undefined })} className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Download /> Export CSV
          </a>
        )
      }
    />
  );
  if (!result.ok) {
    return (
      <>
        {header}
        <ApiErrorState error={result.error} />
      </>
    );
  }

  const { items, total, page, pageSize, actors } = result.data;

  return (
    <>
      {header}
      <Suspense>
        <QueryStateProvider>
          <AuditFilters actors={actors} />
          <PendingRegion className="mt-4">
            <Panel className="overflow-hidden">
              {items.length === 0 ? (
                <EmptyState icon={SearchX} title="No matching activity" description="Try a wider date range or fewer filters." />
              ) : (
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-240 text-left text-[13px]">
                    <caption className="sr-only">Audit log entries, newest first</caption>
                    <thead className="border-b border-border/70 bg-canvas text-xs text-slate-500">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-semibold">When</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Who</th>
                        <th scope="col" className="px-3 py-3 font-semibold">What happened</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Category</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Severity</th>
                        <th scope="col" className="px-5 py-3 font-semibold">IP address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60 align-top">
                      {items.map((entry) => (
                        <tr key={entry.id} className="hover:bg-canvas/60">
                          <td className="px-5 py-3 whitespace-nowrap text-slate-600">
                            <time dateTime={entry.at}>{formatDateTime(entry.at, timeZone)}</time>
                          </td>
                          <td className="px-3 py-3">
                            <span className="flex items-center gap-2.5">
                              {entry.actor ? (
                                <Avatar name={entry.actor.name} seed={entry.actor.id} className="size-8 rounded-lg" />
                              ) : (
                                <span className="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-500">
                                  <Bot className="size-4" />
                                </span>
                              )}
                              <span className="min-w-0">
                                <span className="block font-semibold whitespace-nowrap text-ink-900">{entry.actor?.name ?? "System"}</span>
                                <span className="block text-xs whitespace-nowrap text-muted-foreground">{entry.actor?.role ?? "Automated"}</span>
                              </span>
                            </span>
                          </td>
                          <td className="max-w-md px-3 py-3">
                            <p className="text-ink-900">{entry.summary}</p>
                            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                              {entry.action}
                              {entry.target && (
                                <>
                                  {" · "}
                                  <Link href={targetHref(entry.target)} className="font-sans text-xs font-semibold text-brand-700 hover:underline">
                                    {entry.target.label}
                                  </Link>
                                </>
                              )}
                            </p>
                            {entry.changes.length > 0 && (
                              <details className="group mt-1.5">
                                <summary className="cursor-pointer list-none text-xs font-semibold text-brand-700 hover:underline [&::-webkit-details-marker]:hidden">
                                  <span className="group-open:hidden">Show {entry.changes.length} change{entry.changes.length === 1 ? "" : "s"}</span>
                                  <span className="hidden group-open:inline">Hide changes</span>
                                </summary>
                                <dl className="mt-2 space-y-1 rounded-lg bg-canvas p-2.5 text-xs">
                                  {entry.changes.map((change) => (
                                    <div key={change.field} className="grid grid-cols-[8rem_minmax(0,1fr)] gap-2">
                                      <dt className="font-mono text-slate-500">{change.field}</dt>
                                      <dd className="break-words text-ink-900">
                                        <span className="text-rose-700 line-through decoration-rose-300">{change.from ?? "∅"}</span>
                                        {" → "}
                                        <span className="font-semibold text-emerald-700">{change.to ?? "∅"}</span>
                                      </dd>
                                    </div>
                                  ))}
                                </dl>
                              </details>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <Badge tone="neutral">{auditCategoryLabels[entry.category]}</Badge>
                          </td>
                          <td className="px-3 py-3">
                            <SeverityBadge severity={entry.severity} />
                          </td>
                          <td className="px-5 py-3 font-mono text-xs whitespace-nowrap text-slate-500">{entry.ip ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <div className="mt-4">
              <Pagination path="/activity" params={flat} page={page} pageSize={pageSize} total={total} noun="entries" />
            </div>
          </PendingRegion>
        </QueryStateProvider>
      </Suspense>
    </>
  );
}
