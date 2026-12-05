import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Building2, CreditCard, ScrollText, SearchX, UsersRound } from "lucide-react";
import { cn } from "cn";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { ApiErrorState } from "@/components/common/api-error-state";
import { EmptyState } from "@/components/common/empty-state";
import { LinkTabs } from "@/components/common/link-tabs";
import { PageHeader } from "@/components/common/page-header";
import { Pagination } from "@/components/common/pagination";
import { Panel } from "@/components/common/panel";
import { PersonCell } from "@/components/common/person";
import { PendingRegion, QueryStateProvider } from "@/components/common/query-state";
import { SearchInput } from "@/components/common/search-input";
import { AccountStatusBadge, CompanyStatusBadge } from "@/components/common/status-badges";
import { CompanyActions } from "@/components/employers/company-actions";
import { CompanySheet } from "@/components/employers/company-sheet";
import { getCompanies, getCompany, getSession } from "@/lib/api/admin";
import { companyStatusLabels, employerRoleLabels } from "@/lib/labels";
import { formatDate, formatDateOnly, formatNumber, formatRelative } from "@/lib/format";
import { flatParams, hrefWith, idParam, parseCompanyQuery } from "@/lib/query";
import { requestTime } from "@/lib/request-time";
import { companyStatuses } from "@/lib/types";

export const metadata: Metadata = { title: "Employers" };

function Meter({ used, total, label }: { used: number; total: number; label: string }) {
  const ratio = total ? Math.min(1, used / total) : 0;
  return (
    <div className="w-28">
      <div className="flex justify-between text-[11.5px] text-slate-500">
        <span>{label}</span>
        <span className="font-semibold text-ink-900 tabular-nums">
          {formatNumber(used)}/{formatNumber(total)}
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-brand-100" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={used}>
        <div className={cn("h-full rounded-full", ratio > 0.9 ? "bg-amber-500" : "bg-brand-600")} style={{ width: `${ratio * 100}%` }} />
      </div>
    </div>
  );
}

export default async function EmployersPage({ searchParams }: PageProps<"/employers">) {
  const params = await searchParams;
  const query = parseCompanyQuery(params);
  const companyId = idParam(params.company);
  const [session, result, detail] = await Promise.all([getSession(), getCompanies(query), companyId ? getCompany(companyId) : null]);

  const header = (
    <PageHeader eyebrow="Manage" title="Employers" description="Hiring companies on the employer portal: sign-ups, plans, teams and account status." />
  );
  if (!result.ok) {
    return (
      <>
        {header}
        <ApiErrorState error={result.error} />
      </>
    );
  }

  const now = requestTime();
  const timeZone = session.ok ? session.data.timeZone : "Asia/Kolkata";
  const { items, total, page, pageSize, counts } = result.data;
  const flat = flatParams(params);
  const tabs = [
    { key: "all", label: "All", href: hrefWith("/employers", { q: query.q }), count: counts.all },
    ...companyStatuses.map((status) => ({
      key: status,
      label: status === "pending" ? "Pending approval" : companyStatusLabels[status],
      href: hrefWith("/employers", { q: query.q, status }),
      count: counts[status],
    })),
  ];

  return (
    <>
      {header}

      <Suspense>
        <QueryStateProvider>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <LinkTabs label="Company status" active={query.status ?? "all"} tabs={tabs} />
            <SearchInput id="company-search" label="Search companies" placeholder="Company, industry, city or owner" className="lg:w-80" />
          </div>

          <PendingRegion className="mt-4">
            <Panel className="overflow-hidden">
              {items.length === 0 ? (
                <EmptyState icon={SearchX} title="No companies match" description="Try another search or status." />
              ) : (
                <div className="relative overflow-x-auto">
                  <table className="w-full min-w-240 text-left text-[13px]">
                    <caption className="sr-only">Employer companies</caption>
                    <thead className="border-b border-border/70 bg-canvas text-xs text-slate-500">
                      <tr>
                        <th scope="col" className="px-5 py-3 font-semibold">Company</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Owner</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Plan</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Usage</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Status</th>
                        <th scope="col" className="px-3 py-3 font-semibold">Registered</th>
                        <th scope="col" className="px-5 py-3 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {items.map((company) => (
                        <tr key={company.id} className={cn("transition-colors hover:bg-canvas/60", company.id === companyId && "bg-brand-50/50")}>
                          <td className="px-5 py-3">
                            <Link
                              href={hrefWith("/employers", { ...flat, company: company.id })}
                              scroll={false}
                              className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                            >
                              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                                <Building2 className="size-4.5" />
                              </span>
                              <span className="min-w-0">
                                <span className="block font-semibold text-ink-900 hover:text-brand-700 hover:underline">{company.name}</span>
                                <span className="block text-xs text-muted-foreground">
                                  {company.industry} · {company.headquarters} · {company.size}
                                </span>
                              </span>
                            </Link>
                          </td>
                          <td className="max-w-60 px-3 py-3">
                            {company.owner ? (
                              <span className="block min-w-0">
                                <span className="block truncate font-semibold text-ink-900">{company.owner.name}</span>
                                <span className="block truncate text-xs text-muted-foreground">
                                  {company.owner.designation} · {company.owner.email}
                                </span>
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-3 font-semibold text-ink-900">{company.plan.name}</td>
                          <td className="px-3 py-3">
                            <div className="flex gap-4">
                              <Meter label="Credits" used={company.plan.resumeCredits.used} total={company.plan.resumeCredits.total} />
                              <Meter label="Seats" used={company.plan.seats.used} total={company.plan.seats.total} />
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <CompanyStatusBadge status={company.status} />
                          </td>
                          <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                            {company.status === "pending" ? <span className="font-semibold text-amber-700">{formatRelative(company.registeredAt, now)}</span> : formatDate(company.registeredAt, timeZone)}
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex justify-end">
                              <CompanyActions company={company} size="compact" />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>
            <div className="mt-4">
              <Pagination path="/employers" params={flat} page={page} pageSize={pageSize} total={total} noun="companies" />
            </div>
          </PendingRegion>
        </QueryStateProvider>

        {detail && !detail.ok && (
          <div className="mt-6">
            <ApiErrorState error={detail.error} />
          </div>
        )}
        {detail?.ok && (
          <CompanySheet company={detail.data}>
            {detail.data.statusNote && (
              <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-[13px] text-rose-900">
                <strong>{companyStatusLabels[detail.data.status]}:</strong> {detail.data.statusNote}
              </p>
            )}
            <CompanyActions company={detail.data} />
            <p className="text-[13.5px] leading-relaxed text-slate-700">{detail.data.about}</p>

            <dl className="grid grid-cols-2 gap-3 text-[13px]">
              {[
                { label: "Registered", value: formatDate(detail.data.registeredAt, timeZone) },
                { label: "Reviewed", value: detail.data.reviewedAt ? formatDate(detail.data.reviewedAt, timeZone) : "Not yet" },
                { label: "Last active", value: detail.data.lastActiveAt ? formatRelative(detail.data.lastActiveAt, now) : "—" },
                { label: "Company size", value: `${detail.data.size} employees` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-canvas p-3">
                  <dt className="text-xs text-slate-500">{item.label}</dt>
                  <dd className="font-semibold text-ink-900">{item.value}</dd>
                </div>
              ))}
            </dl>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-ink-900">
                <CreditCard className="size-4 text-brand-700" /> {detail.data.plan.name} plan
              </h3>
              <div className="flex flex-wrap gap-6 rounded-xl border border-border/80 p-4">
                <Meter label="Resume credits" used={detail.data.plan.resumeCredits.used} total={detail.data.plan.resumeCredits.total} />
                <Meter label="Seats" used={detail.data.plan.seats.used} total={detail.data.plan.seats.total} />
                <p className="text-[12.5px] text-slate-600">
                  Renews <span className="font-semibold text-ink-900">{formatDateOnly(detail.data.plan.renewsAt)}</span>
                </p>
              </div>
            </section>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-ink-900">
                <UsersRound className="size-4 text-brand-700" /> Team ({detail.data.members.length})
              </h3>
              <ul className="divide-y divide-border/70 rounded-xl border border-border/80">
                {detail.data.members.map((member) => (
                  <li key={member.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                    <PersonCell name={member.name} email={member.email} href={`/users/${member.id}`} seed={member.id} />
                    <span className="flex shrink-0 flex-col items-end gap-1 text-xs text-muted-foreground">
                      <span className="font-semibold text-slate-700">{employerRoleLabels[member.employerRole]}</span>
                      <AccountStatusBadge status={member.status} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h3 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-ink-900">
                <ScrollText className="size-4 text-brand-700" /> Activity
              </h3>
              <ActivityFeed entries={detail.data.activity} now={now} timeZone={timeZone} empty="No admin activity for this company yet." />
            </section>
          </CompanySheet>
        )}
      </Suspense>
    </>
  );
}
