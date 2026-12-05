import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  ClipboardCheck,
  GraduationCap,
  IndianRupee,
  ListChecks,
  ScrollText,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { cn } from "cn";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { AreaChart } from "@/components/charts/area-chart";
import { FunnelChart } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { ApiErrorState } from "@/components/common/api-error-state";
import { PageHeader } from "@/components/common/page-header";
import { Panel, PanelBody, PanelHeader } from "@/components/common/panel";
import { PersonCell } from "@/components/common/person";
import { StatTile } from "@/components/common/stat-tile";
import { AccountStatusBadge, AccountTypeBadge, AlertIcon } from "@/components/common/status-badges";
import { AccountStatusMeter } from "@/components/dashboard/account-status-meter";
import { buttonVariants } from "@/components/ui/button";
import { getOverview, getSession } from "@/lib/api/admin";
import { formatDateOnly, formatMoney, formatNumber, formatRelative, fullName, percentChange, pluralize } from "@/lib/format";
import { requestTime } from "@/lib/request-time";

export const metadata: Metadata = { title: "Dashboard" };

function greeting(now: number, timeZone: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).format(new Date(now)));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  const [session, result] = await Promise.all([getSession(), getOverview()]);
  const failed = !result.ok ? result.error : !session.ok ? session.error : null;
  if (failed || !session.ok || !result.ok) {
    return (
      <>
        <PageHeader eyebrow="Overview" title="Dashboard" />
        {failed && <ApiErrorState error={failed} />}
      </>
    );
  }

  const now = requestTime();
  const { timeZone, permissions, user } = session.data;
  const can = (permission: (typeof permissions)[number]) => permissions.includes(permission);
  const data = result.data;
  const pendingTotal =
    (can("verifications.review") ? data.pending.verifications : 0) +
    (can("listings.review") ? data.pending.listings : 0) +
    (can("employers.manage") ? data.pending.companies : 0);
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone }).format(new Date(now));

  const approvals = [
    { label: "Candidate verifications", count: data.pending.verifications, href: "/approvals", icon: BadgeCheck, show: can("verifications.review") },
    { label: "Listing requests", count: data.pending.listings, href: "/approvals?tab=listings", icon: ListChecks, show: can("listings.review") },
    { label: "Employer sign-ups", count: data.pending.companies, href: "/approvals?tab=employers", icon: Building2, show: can("employers.manage") },
  ].filter((item) => item.show);

  return (
    <>
      <PageHeader
        eyebrow={today}
        title={`${greeting(now, timeZone)}, ${user.firstName}`}
        description="Here's what's happening across candidates, employers and your team."
        actions={
          <>
            {can("reports.view") && (
              <Link href="/reports" className={buttonVariants({ variant: "outline", size: "lg" })}>
                <TrendingUp /> Reports
              </Link>
            )}
            {pendingTotal > 0 && (
              <Link href="/approvals" className={buttonVariants({ size: "lg" })}>
                <ClipboardCheck /> Review {pluralize(pendingTotal, "approval")}
              </Link>
            )}
          </>
        }
      />

      {data.alerts.length > 0 && (
        <Panel className="mb-6 overflow-hidden">
          <ul className="divide-y divide-border/70">
            {data.alerts.slice(0, 4).map((alert) => (
              <li key={alert.id}>
                <Link
                  href={alert.href ?? "/dashboard"}
                  className="group flex items-start gap-3 px-5 py-3.5 outline-none transition-colors hover:bg-canvas focus-visible:bg-canvas"
                >
                  <AlertIcon severity={alert.severity} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] font-bold text-ink-900">{alert.title}</span>
                    <span className="block text-[13px] text-muted-foreground">{alert.body}</span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1 self-center text-[13px] font-semibold text-brand-700 group-hover:underline sm:inline-flex">
                    Open <ArrowRight className="size-3.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <section aria-label="Key numbers" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Total users"
          value={data.totals.users}
          icon={UsersRound}
          delta={percentChange(data.last30.registrations, data.previous30.registrations)}
          hint={`${formatNumber(data.last30.registrations)} joined in 30 days`}
        />
        <StatTile label="Candidates" value={data.totals.candidates} icon={GraduationCap} accent="cyan" hint="Talent accounts" />
        <StatTile
          label="Employer companies"
          value={data.totals.companies}
          icon={Building2}
          accent="teal"
          delta={percentChange(data.last30.companies, data.previous30.companies)}
          hint={`${formatNumber(data.totals.employerUsers)} team members`}
        />
        <StatTile label="Staff members" value={data.totals.staff} icon={ShieldCheck} accent="navy" hint="Admins, interviewers and recruiters" />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel>
          <PanelHeader title="Account status" description={`${formatNumber(data.totals.users)} accounts across every portal`} icon={<UsersRound />} />
          <PanelBody>
            <AccountStatusMeter active={data.totals.active} inactive={data.totals.inactive} pending={data.totals.pending} />
          </PanelBody>
        </Panel>

        {data.revenue ? (
          <Panel className="overflow-hidden">
            <div className="bg-[linear-gradient(135deg,#0b1533_0%,#1e3a8a_60%,#1d4ed8_100%)] px-5 py-5 text-white">
              <p className="flex items-center gap-1.5 text-xs font-bold tracking-[0.14em] text-spark-300 uppercase">
                <IndianRupee className="size-3.5" /> Revenue · last 30 days
              </p>
              <p className="mt-2 text-[2rem] leading-none font-extrabold tracking-tight">{formatMoney(data.revenue.last30)}</p>
              <RevenueDelta current={data.revenue.last30.amount} previous={data.revenue.previous30.amount} />
            </div>
            <PanelBody className="grid grid-cols-2 gap-3 pt-4">
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs text-slate-500">Plan payments</p>
                <p className="text-lg font-extrabold text-ink-900 tabular-nums">{formatNumber(data.revenue.payments)}</p>
              </div>
              <div className="rounded-xl bg-canvas p-3">
                <p className="text-xs text-slate-500">Failed payments</p>
                <p className={cn("text-lg font-extrabold tabular-nums", data.revenue.failedPayments ? "text-rose-700" : "text-ink-900")}>
                  {formatNumber(data.revenue.failedPayments)}
                </p>
              </div>
            </PanelBody>
          </Panel>
        ) : (
          <Panel>
            <PanelHeader title="New sign-ups" description="Accounts created in the last 30 days" icon={<UserPlus />} />
            <PanelBody>
              <p className="text-[2rem] leading-none font-extrabold text-ink-900">{formatNumber(data.last30.registrations)}</p>
              <p className="mt-2 text-[13px] text-muted-foreground">{formatNumber(data.previous30.registrations)} in the 30 days before</p>
            </PanelBody>
          </Panel>
        )}

        <Panel>
          <PanelHeader title="Pending approvals" description="Waiting on your team" icon={<ClipboardCheck />} />
          <PanelBody>
            {approvals.length === 0 ? (
              <p className="py-4 text-[13px] text-muted-foreground">Your role doesn&apos;t review submissions.</p>
            ) : (
              <ul className="space-y-2">
                {approvals.map((item) => (
                  <li key={item.label}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-3 rounded-xl bg-canvas px-3.5 py-3 outline-none transition-colors hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      <item.icon className="size-4.5 text-brand-700" />
                      <span className="flex-1 text-[13.5px] font-semibold text-ink-900">{item.label}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-bold tabular-nums",
                          item.count ? "bg-brand-700 text-white" : "bg-white text-slate-500 ring-1 ring-border"
                        )}
                      >
                        {formatNumber(item.count)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </PanelBody>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader title="User growth" description="Total accounts, last 90 days" icon={<TrendingUp />} />
          <PanelBody>
            <AreaChart points={data.growth} label="accounts" caption="Total accounts at the end of each day over the last 90 days" />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Candidate journey" description="Candidates who reached each milestone" icon={<GraduationCap />} />
          <PanelBody>
            <FunnelChart stages={data.funnel} caption="Candidates by journey milestone reached" />
          </PanelBody>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className={data.recentActivity ? "lg:col-span-2 lg:self-start" : "lg:col-span-3"}>
          <PanelHeader title="New registrations" description="Accounts created each week, last 8 weeks" icon={<UserPlus />} />
          <PanelBody>
            <ColumnChart
              categoryLabel="Week of"
              caption="New candidate and employer accounts per week over the last 8 weeks"
              series={[
                { key: "candidate", label: "Candidates", color: "var(--viz-series-1)" },
                { key: "employer", label: "Employer users", color: "var(--viz-series-2)" },
              ]}
              data={data.registrations.map((week) => ({
                label: formatDateOnly(week.week, { year: undefined }),
                values: { candidate: week.candidate, employer: week.employer },
              }))}
            />
          </PanelBody>
        </Panel>
        {data.recentActivity && (
          <Panel>
            <PanelHeader
              title="Recent activity"
              icon={<ScrollText />}
              action={
                <Link href="/activity" className="text-[13px] font-semibold text-brand-700 hover:underline">
                  View all
                </Link>
              }
            />
            <PanelBody>
              <ActivityFeed entries={data.recentActivity} now={now} timeZone={timeZone} />
            </PanelBody>
          </Panel>
        )}
      </div>

      {data.recentRegistrations && (
        <Panel className="mt-6">
          <PanelHeader
            title="Latest sign-ups"
            description="The newest accounts on the platform"
            icon={<UsersRound />}
            action={
              <Link href="/users" className="text-[13px] font-semibold text-brand-700 hover:underline">
                All users
              </Link>
            }
          />
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-160 text-left text-[13px]">
              <thead className="border-y border-border/70 bg-canvas text-xs text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-2.5 font-semibold">User</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Type</th>
                  <th scope="col" className="px-3 py-2.5 font-semibold">Status</th>
                  <th scope="col" className="px-5 py-2.5 text-right font-semibold">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {data.recentRegistrations.map((row) => (
                  <tr key={row.id} className="hover:bg-canvas/60">
                    <td className="px-5 py-3">
                      <PersonCell name={fullName(row)} email={row.email} href={`/users/${row.id}`} seed={row.id} />
                    </td>
                    <td className="px-3 py-3">
                      <AccountTypeBadge type={row.accountType} />
                      {row.company && <span className="ml-2 text-xs text-muted-foreground">{row.company.name}</span>}
                    </td>
                    <td className="px-3 py-3">
                      <AccountStatusBadge status={row.status} />
                    </td>
                    <td className="px-5 py-3 text-right text-muted-foreground">{formatRelative(row.createdAt, now)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}

function RevenueDelta({ current, previous }: { current: number; previous: number }) {
  const delta = percentChange(current, previous);
  if (delta === null) return <p className="mt-2 text-xs text-white/70">No revenue in the previous 30 days</p>;
  const up = delta >= 0;
  return (
    <p className="mt-2 text-xs text-white/75">
      <span className={cn("mr-1 rounded-full px-1.5 py-0.5 font-bold", up ? "bg-emerald-400/20 text-emerald-200" : "bg-rose-400/20 text-rose-200")}>
        {up ? "▲ +" : "▼ −"}
        {Math.abs(Math.round(delta * 100))}%
      </span>
      vs previous 30 days
    </p>
  );
}
