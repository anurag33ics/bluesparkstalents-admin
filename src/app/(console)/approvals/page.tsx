import type { Metadata } from "next";
import Link from "next/link";
import { Building2, PartyPopper, ShieldAlert } from "lucide-react";
import { ListingReviewButtons, VerificationReviewButton } from "@/components/approvals/review-dialogs";
import { ApiErrorState } from "@/components/common/api-error-state";
import { EmptyState } from "@/components/common/empty-state";
import { LinkTabs } from "@/components/common/link-tabs";
import { PageHeader } from "@/components/common/page-header";
import { Panel } from "@/components/common/panel";
import { PersonCell } from "@/components/common/person";
import { CompanyActions } from "@/components/employers/company-actions";
import { getCompanies, getListingQueue, getSession, getVerificationQueue } from "@/lib/api/admin";
import { formatDateTime, formatRelative } from "@/lib/format";
import { first } from "@/lib/query";
import { requestTime } from "@/lib/request-time";
import type { ReviewQueueItem } from "@/lib/types";

export const metadata: Metadata = { title: "Approvals" };

const allTabs = [
  { key: "verifications", label: "Candidate verifications", permission: "verifications.review" },
  { key: "listings", label: "Listing requests", permission: "listings.review" },
  { key: "employers", label: "Employer sign-ups", permission: "employers.manage" },
] as const;

type Tab = (typeof allTabs)[number]["key"];

export default async function ApprovalsPage({ searchParams }: PageProps<"/approvals">) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const header = <PageHeader eyebrow="Operations" title="Approvals" description="Everything waiting on a decision from your team, oldest first." />;
  if (!session.ok) {
    return (
      <>
        {header}
        <ApiErrorState error={session.error} />
      </>
    );
  }

  const tabs = allTabs.filter((tab) => session.data.permissions.includes(tab.permission));
  if (!tabs.length) {
    return (
      <>
        {header}
        <Panel>
          <EmptyState icon={ShieldAlert} title="Nothing for your role to review" description="Approvals need permission to review verifications, listings or employers." />
        </Panel>
      </>
    );
  }

  const requested = first(params.tab);
  const tab: Tab = tabs.find((item) => item.key === requested)?.key ?? tabs[0].key;
  const can = (key: Tab) => tabs.some((item) => item.key === key);

  const [verifications, listings, companies] = await Promise.all([
    can("verifications") ? getVerificationQueue("pending_review") : null,
    can("listings") ? getListingQueue("pending_approval") : null,
    can("employers") ? getCompanies({ status: "pending" }) : null,
  ]);
  const now = requestTime();
  const timeZone = session.data.timeZone;

  const count = (key: Tab) =>
    key === "verifications" ? (verifications?.ok ? verifications.data.length : undefined) : key === "listings" ? (listings?.ok ? listings.data.length : undefined) : companies?.ok ? companies.data.total : undefined;

  const queueTable = (items: ReviewQueueItem[], kind: "verification" | "listing") => (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-200 text-left text-[13px]">
        <caption className="sr-only">{kind === "verification" ? "Verification submissions" : "Listing requests"} waiting for review</caption>
        <thead className="border-b border-border/70 bg-canvas text-xs text-slate-500">
          <tr>
            <th scope="col" className="px-5 py-3 font-semibold">Candidate</th>
            <th scope="col" className="px-3 py-3 font-semibold">Headline</th>
            <th scope="col" className="px-3 py-3 font-semibold">Plan</th>
            <th scope="col" className="px-3 py-3 font-semibold">{kind === "verification" ? "Submitted" : "Requested"}</th>
            <th scope="col" className="px-5 py-3 text-right font-semibold">Decision</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {items.map((item) => (
            <tr key={item.candidateId} className="hover:bg-canvas/60">
              <td className="max-w-72 px-5 py-3">
                <PersonCell name={item.name} email={item.email} href={`/users/${item.candidateId}`} seed={item.candidateId} />
              </td>
              <td className="max-w-64 truncate px-3 py-3 text-slate-600">{item.headline || "—"}</td>
              <td className="px-3 py-3 text-slate-600">{item.planName ?? "—"}</td>
              <td className="px-3 py-3 whitespace-nowrap">
                <time dateTime={item.submittedAt} title={formatDateTime(item.submittedAt, timeZone)} className="font-semibold text-ink-900">
                  {formatRelative(item.submittedAt, now)}
                </time>
              </td>
              <td className="px-5 py-3 text-right">{kind === "verification" ? <VerificationReviewButton item={item} /> : <ListingReviewButtons item={item} />}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const allClear = (title: string) => <EmptyState icon={PartyPopper} title={title} description="New submissions show up here as soon as they arrive." />;

  return (
    <>
      {header}
      <LinkTabs
        className="mb-4"
        label="Approval queues"
        active={tab}
        tabs={tabs.map((item) => ({ key: item.key, label: item.label, href: item.key === tabs[0].key ? "/approvals" : `/approvals?tab=${item.key}`, count: count(item.key) }))}
      />

      {tab === "verifications" && verifications && (
        verifications.ok ? (
          <Panel className="overflow-hidden">{verifications.data.length ? queueTable(verifications.data, "verification") : allClear("No verifications waiting")}</Panel>
        ) : (
          <ApiErrorState error={verifications.error} />
        )
      )}

      {tab === "listings" && listings && (
        listings.ok ? (
          <Panel className="overflow-hidden">{listings.data.length ? queueTable(listings.data, "listing") : allClear("No listing requests waiting")}</Panel>
        ) : (
          <ApiErrorState error={listings.error} />
        )
      )}

      {tab === "employers" && companies && (
        companies.ok ? (
          <Panel className="overflow-hidden">
            {companies.data.items.length === 0 ? (
              allClear("No employer sign-ups waiting")
            ) : (
              <ul className="divide-y divide-border/70">
                {companies.data.items.map((company) => (
                  <li key={company.id} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                        <Building2 className="size-5" />
                      </span>
                      <div className="min-w-0">
                        <Link href={`/employers?company=${company.id}`} className="font-bold text-ink-900 hover:text-brand-700 hover:underline">
                          {company.name}
                        </Link>
                        <p className="text-[13px] text-muted-foreground">
                          {company.industry} · {company.size} employees · {company.headquarters}
                        </p>
                        {company.owner && (
                          <p className="mt-1 text-[12.5px] text-slate-600">
                            Registered by <span className="font-semibold text-ink-900">{company.owner.name}</span>, {company.owner.designation} ({company.owner.email}) ·{" "}
                            {formatRelative(company.registeredAt, now)}
                          </p>
                        )}
                      </div>
                    </div>
                    <CompanyActions company={company} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        ) : (
          <ApiErrorState error={companies.error} />
        )
      )}
    </>
  );
}
