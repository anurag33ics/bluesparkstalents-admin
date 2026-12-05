import type { Metadata } from "next";
import { BadgeCheck, Building2, CreditCard, IndianRupee, ListChecks, MapPin, Timer, TrendingUp, UserPlus } from "lucide-react";
import { AreaChart } from "@/components/charts/area-chart";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { ApiErrorState } from "@/components/common/api-error-state";
import { PageHeader } from "@/components/common/page-header";
import { Panel, PanelBody, PanelHeader } from "@/components/common/panel";
import { StatTile } from "@/components/common/stat-tile";
import { ExportReportButton } from "@/components/reports/export-report-button";
import { RangeFilter } from "@/components/reports/range-filter";
import { getReports, getSession } from "@/lib/api/admin";
import { companyStatusLabels } from "@/lib/labels";
import { formatDateOnly, formatMoney, formatNumber, percentChange } from "@/lib/format";
import { parseReportRange } from "@/lib/query";
import { requestTime } from "@/lib/request-time";
import { companyStatuses } from "@/lib/types";

export const metadata: Metadata = { title: "Reports & Analytics" };

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const timeZone = session.ok ? session.data.timeZone : "Asia/Kolkata";
  const today = new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(requestTime()));
  const range = parseReportRange(params, today);
  const result = await getReports(range.from, range.to);
  const canExport = session.ok && session.data.permissions.includes("reports.export");

  const period = `${formatDateOnly(range.from)} – ${formatDateOnly(range.to)}`;
  if (!result.ok) {
    return (
      <>
        <PageHeader eyebrow="Insights" title="Reports & Analytics" description={period} />
        <RangeFilter key={`${range.from}:${range.to}`} preset={range.preset} from={range.from} to={range.to} today={today} />
        <ApiErrorState className="mt-6" error={result.error} />
      </>
    );
  }

  const report = result.data;
  const { totals, previous } = report;
  const vs = "vs previous period";
  const bucketLabel = { day: "Day", week: "Week of", month: "Month" }[report.bucket];
  const label = (date: string) => (report.bucket === "month" ? formatDateOnly(date, { day: undefined }) : formatDateOnly(date, { year: undefined }));
  const decided = report.verificationOutcomes.verified + report.verificationOutcomes.changes_required + report.verificationOutcomes.rejected;

  return (
    <>
      <PageHeader
        eyebrow="Insights"
        title="Reports & Analytics"
        description={`${period} · grouped by ${report.bucket} · compared with the ${formatNumber(Math.round((Date.parse(range.to) - Date.parse(range.from)) / 86_400_000) + 1)} days before`}
        actions={canExport && <ExportReportButton report={report} />}
      />
      <RangeFilter key={`${range.from}:${range.to}`} preset={range.preset} from={range.from} to={range.to} today={today} />

      <section aria-label="Totals" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="New accounts" value={totals.registrations} icon={UserPlus} delta={percentChange(totals.registrations, previous.registrations)} deltaLabel={vs} />
        <StatTile label="Revenue" value={formatMoney(totals.revenue)} icon={IndianRupee} accent="navy" delta={percentChange(totals.revenue.amount, previous.revenue.amount)} deltaLabel={vs} />
        <StatTile
          label="Verifications decided"
          value={totals.verificationsDecided}
          icon={BadgeCheck}
          accent="cyan"
          delta={percentChange(totals.verificationsDecided, previous.verificationsDecided)}
          deltaLabel={vs}
        />
        <StatTile
          label="Average review time"
          value={totals.avgReviewHours === null ? "—" : `${totals.avgReviewHours} h`}
          icon={Timer}
          accent="teal"
          upIsGood={false}
          delta={totals.avgReviewHours !== null && previous.avgReviewHours ? percentChange(totals.avgReviewHours, previous.avgReviewHours) : null}
          deltaLabel={totals.avgReviewHours !== null && previous.avgReviewHours ? vs : "submission to decision"}
        />
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Revenue" description={`Captured plan payments per ${report.bucket}, in rupees`} icon={<TrendingUp />} />
          <PanelBody>
            <AreaChart
              points={report.series.map((point) => ({ date: point.date, value: Math.round(point.revenue / 100) }))}
              label="rupees"
              caption={`Captured revenue per ${report.bucket} from ${period}`}
            />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Payments" description="Plan purchases through Razorpay" icon={<CreditCard />} />
          <PanelBody className="space-y-5">
            <dl className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: "Captured", value: totals.payments },
                { label: "Failed", value: totals.failedPayments },
                { label: "Refunded", value: totals.refunds },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-canvas p-3">
                  <dt className="text-xs text-slate-500">{item.label}</dt>
                  <dd className="text-lg font-extrabold text-ink-900 tabular-nums">{formatNumber(item.value)}</dd>
                </div>
              ))}
            </dl>
            {report.paymentMethods.length ? (
              <BarList
                caption="Captured revenue by payment method"
                items={report.paymentMethods.map((method) => ({ label: method.label, value: Math.round(method.amount / 100), hint: `· ${formatNumber(method.count)}` }))}
              />
            ) : (
              <p className="text-[13px] text-muted-foreground">No captured payments in this period.</p>
            )}
            <p className="text-[11.5px] text-muted-foreground">Bars show rupees captured; the count of payments follows each value.</p>
          </PanelBody>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <PanelHeader title="Registrations" description={`New accounts per ${report.bucket}`} icon={<UserPlus />} />
          <PanelBody>
            <ColumnChart
              categoryLabel={bucketLabel}
              caption={`New candidate and employer accounts per ${report.bucket} from ${period}`}
              series={[
                { key: "candidates", label: "Candidates", color: "var(--viz-series-1)" },
                { key: "employers", label: "Employer users", color: "var(--viz-series-2)" },
              ]}
              data={report.series.map((point) => ({ label: label(point.date), values: { candidates: point.candidates, employers: point.employers } }))}
            />
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Verification outcomes" description={`${formatNumber(decided)} decisions in this period`} icon={<ListChecks />} />
          <PanelBody className="space-y-5">
            <BarList
              caption="Verification decisions by outcome"
              items={[
                { label: "Verified", value: report.verificationOutcomes.verified },
                { label: "Changes requested", value: report.verificationOutcomes.changes_required },
                { label: "Rejected", value: report.verificationOutcomes.rejected },
              ]}
            />
            <p className="text-[13px] text-slate-600">
              <span className="font-bold text-ink-900">{formatNumber(totals.listingsApproved)}</span> listing{totals.listingsApproved === 1 ? "" : "s"} approved for the hiring
              portal.
            </p>
          </PanelBody>
        </Panel>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader title="Where new candidates are" description="Top cities by registrations" icon={<MapPin />} />
          <PanelBody>
            {report.topCities.length ? (
              <BarList caption="New candidates by city" items={report.topCities} />
            ) : (
              <p className="text-[13px] text-muted-foreground">No candidate registrations in this period.</p>
            )}
          </PanelBody>
        </Panel>
        <Panel>
          <PanelHeader title="Employer sign-ups" description={`${formatNumber(totals.companies)} companies registered in this period, by current status`} icon={<Building2 />} />
          <PanelBody>
            <BarList caption="Companies registered in this period by status" items={companyStatuses.map((status) => ({ label: companyStatusLabels[status], value: report.companyStatus[status] }))} />
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}
