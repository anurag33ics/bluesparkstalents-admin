import type { Metadata } from "next";
import { Blocks, Megaphone, Pencil, Plus } from "lucide-react";
import { cn } from "cn";
import { ApiErrorState } from "@/components/common/api-error-state";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { Panel, PanelBody, PanelHeader } from "@/components/common/panel";
import { AnnouncementDialog } from "@/components/platform/announcement-dialog";
import { DeleteAnnouncementButton } from "@/components/platform/delete-announcement-button";
import { ModuleToggle } from "@/components/platform/module-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPlatform, getSession } from "@/lib/api/admin";
import { audienceLabels, portalLabels } from "@/lib/labels";
import { formatDateTime, formatRelative } from "@/lib/format";
import { requestTime } from "@/lib/request-time";
import type { Announcement, Portal } from "@/lib/types";

export const metadata: Metadata = { title: "Platform" };

function announcementState(announcement: Announcement, now: number) {
  if (!announcement.published) return { label: "Draft", tone: "neutral" } as const;
  if (Date.parse(announcement.startsAt) > now) return { label: "Scheduled", tone: "cyan" } as const;
  if (announcement.endsAt && Date.parse(announcement.endsAt) <= now) return { label: "Ended", tone: "neutral" } as const;
  return { label: "Live", tone: "success" } as const;
}

const toneBar = { info: "bg-brand-500", success: "bg-emerald-500", warning: "bg-amber-500" };

export default async function PlatformPage() {
  const [session, result] = await Promise.all([getSession(), getPlatform()]);
  const header = (actions?: React.ReactNode) => (
    <PageHeader eyebrow="Operations" title="Platform" description="Switch platform modules on or off and publish announcements to each portal." actions={actions} />
  );
  if (!result.ok) {
    return (
      <>
        {header()}
        <ApiErrorState error={result.error} />
      </>
    );
  }

  const now = requestTime();
  const timeZone = session.ok ? session.data.timeZone : "Asia/Kolkata";
  const { modules, announcements } = result.data;
  const portals: Portal[] = ["talent", "employers", "website"];

  return (
    <>
      {header(
        <AnnouncementDialog
          now={now}
          trigger={
            <Button size="lg">
              <Plus /> New announcement
            </Button>
          }
        />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <PanelHeader title="Modules" description="Turning a module off hides it in its portal and blocks its API endpoints" icon={<Blocks />} />
          <PanelBody className="space-y-5">
            {portals.map((portal) => (
              <section key={portal} aria-labelledby={`portal-${portal}`}>
                <h3 id={`portal-${portal}`} className="mb-2 text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">
                  {portalLabels[portal]}
                </h3>
                <ul className="divide-y divide-border/70 rounded-xl border border-border/80">
                  {modules
                    .filter((module) => module.portal === portal)
                    .map((module) => (
                      <li key={module.key} className="flex items-center justify-between gap-4 px-4 py-3">
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-[13.5px] font-semibold text-ink-900">
                            {module.name}
                            {!module.enabled && <Badge tone="warning">Off</Badge>}
                          </p>
                          <p className="text-xs text-muted-foreground">{module.description}</p>
                          {module.updatedBy && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              Changed by {module.updatedBy} {formatRelative(module.updatedAt, now)}
                            </p>
                          )}
                        </div>
                        <ModuleToggle module={module} />
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </PanelBody>
        </Panel>

        <Panel className="self-start">
          <PanelHeader title="Announcements" description="Banners shown inside the portals" icon={<Megaphone />} />
          <PanelBody>
            {announcements.length === 0 ? (
              <EmptyState compact icon={Megaphone} title="No announcements" description="Create one to tell candidates, employers or staff about changes." />
            ) : (
              <ul className="space-y-3">
                {announcements.map((announcement) => {
                  const state = announcementState(announcement, now);
                  return (
                    <li key={announcement.id} className="relative overflow-hidden rounded-xl border border-border/80 py-3 pr-3 pl-5">
                      <span aria-hidden className={cn("absolute inset-y-0 left-0 w-1.5", toneBar[announcement.tone])} />
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge tone={state.tone}>{state.label}</Badge>
                            <Badge tone="brand">{audienceLabels[announcement.audience]}</Badge>
                          </div>
                          <p className="mt-1.5 text-[14px] font-bold text-ink-900">{announcement.title}</p>
                          <p className="mt-0.5 text-[13px] text-slate-600">{announcement.body}</p>
                          <p className="mt-1.5 text-[11.5px] text-muted-foreground">
                            {formatDateTime(announcement.startsAt, timeZone)}
                            {announcement.endsAt ? ` → ${formatDateTime(announcement.endsAt, timeZone)}` : " · no end date"} · by {announcement.createdBy}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <AnnouncementDialog
                            announcement={announcement}
                            now={now}
                            trigger={
                              <Button variant="ghost" size="icon-lg" aria-label={`Edit ${announcement.title}`}>
                                <Pencil className="size-4" />
                              </Button>
                            }
                          />
                          <DeleteAnnouncementButton id={announcement.id} title={announcement.title} />
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </PanelBody>
        </Panel>
      </div>
    </>
  );
}

