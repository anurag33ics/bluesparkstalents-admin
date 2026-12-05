"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { cn } from "cn";
import type { ShellCounts } from "@/lib/types";
import { BrandMark } from "./brand";
import { useConsole } from "./console-context";
import { isActive, navGroups, settingsItem, visible, type NavItem } from "./nav";

function NavLink({ item, counts, onNavigate }: { item: NavItem; counts: ShellCounts; onNavigate?: () => void }) {
  const pathname = usePathname();
  const active = isActive(pathname, item);
  const count = item.badge ? counts[item.badge] : 0;
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-[13.5px] font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        active ? "bg-brand-50 text-brand-800" : "text-slate-600 hover:bg-slate-50 hover:text-ink-900"
      )}
    >
      {active && <span aria-hidden className="absolute top-2 bottom-2 -left-3 w-1 rounded-r-full bg-linear-to-b from-spark-400 to-brand-600" />}
      <Icon className={cn("size-4.5 shrink-0", active ? "text-brand-700" : "text-slate-400 group-hover:text-brand-600")} />
      <span className="truncate">{item.label}</span>
      {count > 0 && (
        <span className="ml-auto rounded-full bg-brand-700 px-1.5 py-px text-[11px] font-bold text-white tabular-nums">
          {count > 99 ? "99+" : count}
          <span className="sr-only"> waiting</span>
        </span>
      )}
    </Link>
  );
}

export function SidebarContent({ counts, onNavigate }: { counts: ShellCounts; onNavigate?: () => void }) {
  const { session } = useConsole();

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center px-5">
        <BrandMark />
      </div>

      <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 pt-3 pb-4">
        {navGroups.map((group) => {
          const items = group.items.filter((item) => visible(item, session.permissions));
          if (!items.length) return null;
          return (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[10.5px] font-bold tracking-[0.14em] text-slate-400 uppercase">{group.label}</p>
              <div className="space-y-0.5">
                {items.map((item) => (
                  <NavLink key={item.href} item={item} counts={counts} onNavigate={onNavigate} />
                ))}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-border/80 p-3">
        <div className="rounded-2xl bg-linear-to-br from-ink-950 via-ink-900 to-brand-800 p-4 text-white">
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-spark-300 uppercase">
            <ShieldCheck className="size-3.5" />
            {session.superAdmin ? "Unrestricted access" : "Your access"}
          </p>
          <p className="mt-1.5 text-[15px] font-extrabold">{session.role.name}</p>
          <p className="mt-0.5 text-[11.5px] text-white/65">
            {session.superAdmin ? "Every module, roles and security." : `${session.permissions.length} permission${session.permissions.length === 1 ? "" : "s"} granted`}
          </p>
        </div>
        <NavLink item={settingsItem} counts={counts} onNavigate={onNavigate} />
      </div>
    </div>
  );
}

export function Sidebar({ counts }: { counts: ShellCounts }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[17rem] border-r border-border/80 bg-white lg:block">
      <SidebarContent counts={counts} />
    </aside>
  );
}
