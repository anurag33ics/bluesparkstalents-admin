import { Bot, OctagonAlert } from "lucide-react";
import { Avatar } from "@/components/common/person";
import { auditCategoryLabels } from "@/lib/labels";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { AuditEntry } from "@/lib/types";

/** Compact audit trail for side panels (dashboard, user and company pages). */
export function ActivityFeed({ entries, now, timeZone, empty = "No activity yet." }: { entries: AuditEntry[]; now: number; timeZone: string; empty?: string }) {
  if (!entries.length) return <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>;
  return (
    <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[17px] before:w-px before:bg-border">
      {entries.map((entry) => (
        <li key={entry.id} className="relative flex gap-3">
          {entry.actor ? (
            <Avatar name={entry.actor.name} seed={entry.actor.id} className="ring-4 ring-white" />
          ) : (
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500 ring-4 ring-white">
              <Bot className="size-4" />
            </span>
          )}
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[13px] leading-snug text-ink-900">
              {entry.severity === "critical" && <OctagonAlert className="mr-1 inline size-3.5 -translate-y-px text-rose-600" aria-label="Critical" />}
              {entry.summary}
            </p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              {entry.actor?.name ?? "System"} · {auditCategoryLabels[entry.category]} ·{" "}
              <time dateTime={entry.at} title={formatDateTime(entry.at, timeZone)}>
                {formatRelative(entry.at, now)}
              </time>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
