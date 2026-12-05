import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Ban, Check, GraduationCap, Hourglass, IdCard, ScrollText } from "lucide-react";
import { cn } from "cn";
import { ActivityFeed } from "@/components/activity/activity-feed";
import { ApiErrorState } from "@/components/common/api-error-state";
import { Panel, PanelBody, PanelHeader } from "@/components/common/panel";
import { Avatar } from "@/components/common/person";
import { AccountStatusBadge, AccountTypeBadge, ListingBadge, VerificationBadge } from "@/components/common/status-badges";
import { Badge } from "@/components/ui/badge";
import { UserActions } from "@/components/users/user-actions";
import { getRoles, getSession, getUser } from "@/lib/api/admin";
import { employerRoleLabels, hiringLabels, stageLabels } from "@/lib/labels";
import { formatDate, formatDateTime, formatRelative, fullName } from "@/lib/format";
import { requestTime } from "@/lib/request-time";
import { stageKeys } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/users/[userId]">): Promise<Metadata> {
  const { userId } = await params;
  const user = await getUser(userId);
  return { title: user.ok ? fullName(user.data) : "User" };
}

export default async function UserPage({ params }: PageProps<"/users/[userId]">) {
  const { userId } = await params;
  const [session, result, roles] = await Promise.all([getSession(), getUser(userId), getRoles()]);

  const back = (
    <Link href="/users" className="mb-4 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-semibold text-slate-600 outline-none hover:text-brand-700 focus-visible:ring-3 focus-visible:ring-ring/50">
      <ArrowLeft className="size-4" /> All users
    </Link>
  );
  if (!result.ok) {
    return (
      <>
        {back}
        <ApiErrorState error={result.error} />
      </>
    );
  }

  const user = result.data;
  const now = requestTime();
  const timeZone = session.ok ? session.data.timeZone : "Asia/Kolkata";
  const name = fullName(user);
  const canAudit = session.ok && session.data.permissions.includes("audit.view");

  const details: { label: string; value: React.ReactNode }[] = [
    { label: "Email", value: user.email },
    { label: "Phone", value: user.phone ?? "Not added" },
    ...(user.accountType !== "candidate" ? [{ label: user.accountType === "employer" ? "Designation" : "Job title", value: user.title ?? "Not added" }] : []),
    ...(user.company
      ? [
          {
            label: "Company",
            value: (
              <Link href={`/employers?company=${user.company.id}`} className="font-semibold text-brand-700 hover:underline">
                {user.company.name}
                {user.employerRole && <span className="font-normal text-muted-foreground"> · {employerRoleLabels[user.employerRole]}</span>}
              </Link>
            ),
          },
        ]
      : []),
    { label: "Joined", value: formatDate(user.createdAt, timeZone) },
    { label: "Email verified", value: user.emailVerified ? "Yes" : "Not yet" },
    { label: "Last active", value: user.lastActiveAt ? formatRelative(user.lastActiveAt, now) : "Never" },
    {
      label: "Last sign-in",
      value: user.lastSignInAt ? (
        <>
          {formatDateTime(user.lastSignInAt, timeZone)}
          {user.lastSignInIp && <span className="block font-mono text-xs text-muted-foreground">from {user.lastSignInIp}</span>}
        </>
      ) : (
        "Never"
      ),
    },
    { label: "Active sessions", value: user.activeSessions },
  ];

  return (
    <>
      {back}

      <Panel className="overflow-hidden">
        <div className="h-20 bg-[linear-gradient(120deg,#0b1533_0%,#1e3a8a_55%,#0891b2_100%)]" />
        <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="-mt-8 flex min-w-0 items-end gap-4">
            <Avatar name={name} seed={user.id} className="size-20 rounded-2xl text-2xl ring-4 ring-white" />
            <div className="min-w-0 pb-1">
              <h1 className="truncate text-2xl font-extrabold tracking-tight text-ink-900">{name}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <AccountTypeBadge type={user.accountType} />
                <AccountStatusBadge status={user.status} />
                {user.role && <Badge tone="violet">{user.role.name}</Badge>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <UserActions user={user} roles={roles.ok ? roles.data : []} variant="buttons" />
          </div>
        </div>
      </Panel>

      {user.status !== "active" && (
        <div
          role="status"
          className={cn(
            "mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3 text-[13px]",
            user.status === "inactive" ? "border-rose-200 bg-rose-50 text-rose-900" : "border-amber-200 bg-amber-50 text-amber-900"
          )}
        >
          {user.status === "inactive" ? <Ban className="mt-0.5 size-4 shrink-0" /> : <Hourglass className="mt-0.5 size-4 shrink-0" />}
          <p>
            {user.status === "inactive" ? (
              <>
                <strong>Deactivated</strong>
                {user.statusChangedAt && <> {formatRelative(user.statusChangedAt, now)}</>}
                {user.statusReason && <>: {user.statusReason}</>}. They can&apos;t sign in until the account is activated again.
              </>
            ) : (
              <>
                <strong>Pending.</strong> {name} hasn&apos;t verified their email or accepted the invitation yet. Activating the account marks it as
                verified.
              </>
            )}
          </p>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Panel>
            <PanelHeader title="Account details" icon={<IdCard />} />
            <PanelBody>
              <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                {details.map((item) => (
                  <div key={item.label} className="min-w-0">
                    <dt className="text-xs font-semibold text-slate-500">{item.label}</dt>
                    <dd className="mt-0.5 text-[13.5px] break-words text-ink-900">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </PanelBody>
          </Panel>

          {user.candidate && (
            <Panel>
              <PanelHeader
                title="Candidate journey"
                description={[user.candidate.headline, user.candidate.city].filter(Boolean).join(" · ") || "Profile not filled in yet"}
                icon={<GraduationCap />}
              />
              <PanelBody className="space-y-5">
                <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7" aria-label="Journey stages">
                  {stageKeys.map((stage, index) => {
                    const current = stageKeys.indexOf(user.candidate!.stage);
                    const state = index < current ? "done" : index === current ? "current" : "upcoming";
                    return (
                      <li
                        key={stage}
                        aria-current={state === "current" ? "step" : undefined}
                        className={cn(
                          "rounded-xl px-3 py-2.5 text-[12.5px] ring-1",
                          state === "done" && "bg-brand-50 text-brand-800 ring-brand-100",
                          state === "current" && "bg-ink-900 text-white ring-ink-900",
                          state === "upcoming" && "bg-white text-slate-500 ring-border"
                        )}
                      >
                        <span className="flex items-center gap-1 text-[10.5px] font-bold tracking-wide uppercase opacity-80">
                          {state === "done" && <Check className="size-3" aria-label="Done" />}
                          Step {index + 1}
                        </span>
                        <span className="mt-0.5 block font-semibold">{stageLabels[stage]}</span>
                      </li>
                    );
                  })}
                </ol>
                <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">Plan</dt>
                    <dd className="mt-1 text-[13.5px] font-semibold text-ink-900">{user.candidate.planName ?? "No plan yet"}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">Verification</dt>
                    <dd className="mt-1">
                      <VerificationBadge status={user.candidate.verificationStatus} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">Listing</dt>
                    <dd className="mt-1">
                      <ListingBadge status={user.candidate.listingStatus} />
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">Hiring</dt>
                    <dd className="mt-1 text-[13.5px] font-semibold text-ink-900">{hiringLabels[user.candidate.hiringStatus]}</dd>
                  </div>
                </dl>
                {(user.candidate.verificationStatus === "pending_review" || user.candidate.listingStatus === "pending_approval") && (
                  <Link href={user.candidate.verificationStatus === "pending_review" ? "/approvals" : "/approvals?tab=listings"} className="inline-flex text-[13px] font-semibold text-brand-700 hover:underline">
                    Review in Approvals →
                  </Link>
                )}
              </PanelBody>
            </Panel>
          )}
        </div>

        <Panel className="self-start">
          <PanelHeader
            title="Activity history"
            description="Changes to this account and actions they took"
            icon={<ScrollText />}
            action={
              canAudit ? (
                <Link href={`/activity?q=${encodeURIComponent(user.email)}`} className="text-[13px] font-semibold text-brand-700 hover:underline">
                  Full log
                </Link>
              ) : undefined
            }
          />
          <PanelBody>
            <ActivityFeed entries={user.activity} now={now} timeZone={timeZone} empty="No recorded activity for this account yet." />
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}
