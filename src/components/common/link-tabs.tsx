import Link from "next/link";
import { cn } from "cn";
import { formatNumber } from "@/lib/format";

export type LinkTab = { key: string; label: string; href: string; count?: number };

/** URL-driven tabs, so each view can be linked to and survives a refresh. */
export function LinkTabs({ tabs, active, className, label }: { tabs: LinkTab[]; active: string; className?: string; label: string }) {
  return (
    <nav aria-label={label} className={cn("relative -mx-1 overflow-x-auto pb-1", className)}>
      <ul className="flex min-w-max items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-border/80">
        {tabs.map((tab) => {
          const selected = tab.key === active;
          return (
            <li key={tab.key}>
              <Link
                href={tab.href}
                scroll={false}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected ? "bg-ink-900 text-white shadow-sm" : "text-slate-600 hover:bg-brand-50 hover:text-brand-800"
                )}
              >
                {tab.label}
                {tab.count !== undefined && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 text-[11px] font-bold tabular-nums",
                      selected ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {formatNumber(tab.count)}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
