"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, CircleHelp, LoaderCircle, LogOut, Menu, Search, ShieldCheck, UserRound } from "lucide-react";
import { cn } from "cn";
import { AlertIcon } from "@/components/common/status-badges";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { signOut } from "@/lib/actions/auth";
import { supportEmail } from "@/lib/config";
import { formatRelative, fullName, initials } from "@/lib/format";
import type { Alert, ShellCounts } from "@/lib/types";
import { useConsole } from "./console-context";
import { SidebarContent } from "./sidebar";

function UserSearch() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <form
      role="search"
      className="relative w-full max-w-xl min-w-0"
      onSubmit={(event) => {
        event.preventDefault();
        const q = input.current?.value.trim() ?? "";
        router.push(q ? `/users?q=${encodeURIComponent(q)}` : "/users");
      }}
    >
      <label htmlFor="global-search" className="sr-only">
        Search users
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
      <input
        ref={input}
        id="global-search"
        type="search"
        placeholder="Search users by name, email or company"
        className="h-10 w-full rounded-xl border border-border bg-canvas pr-16 pl-10 text-sm text-ink-900 outline-none transition-[border-color,box-shadow,background-color] placeholder:text-slate-400 hover:border-brand-200 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-border bg-white px-1.5 py-0.5 font-sans text-[11px] font-semibold text-slate-500 sm:block">
        Ctrl K
      </kbd>
    </form>
  );
}

function AlertBell({ alerts, now }: { alerts: Alert[]; now: number }) {
  const [open, setOpen] = useState(false);
  const urgent = alerts.some((alert) => alert.severity !== "info");

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={alerts.length ? `Alerts, ${alerts.length} open` : "Alerts"}
            className="relative grid size-10 place-items-center rounded-xl text-slate-600 outline-none transition-colors hover:bg-brand-50 hover:text-brand-800 focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-brand-50"
          />
        }
      >
        <Bell className="size-5" />
        {alerts.length > 0 && (
          <span
            className={cn(
              "absolute top-1.5 right-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full px-1 text-[10px] font-bold text-white ring-2 ring-white",
              urgent ? "bg-rose-600" : "bg-brand-700"
            )}
          >
            {alerts.length > 9 ? "9+" : alerts.length}
          </span>
        )}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(25rem,calc(100vw-1.5rem))] p-0">
        <div className="border-b border-border/80 px-4 py-3">
          <p className="text-sm font-bold text-ink-900">Needs attention</p>
          <p className="text-xs text-muted-foreground">Raised automatically from live platform data</p>
        </div>
        {alerts.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing needs your attention right now.</p>
        ) : (
          <ul className="max-h-96 divide-y divide-border/70 overflow-y-auto">
            {alerts.map((alert) => (
              <li key={alert.id}>
                <Link
                  href={alert.href ?? "/dashboard"}
                  onClick={() => setOpen(false)}
                  className="flex gap-3 px-4 py-3 outline-none transition-colors hover:bg-canvas focus-visible:bg-canvas"
                >
                  <AlertIcon severity={alert.severity} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] leading-snug font-semibold text-ink-900">{alert.title}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{alert.body}</span>
                    <span className="mt-1 block text-[11px] text-slate-400">Since {formatRelative(alert.createdAt, now)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}

function UserMenu() {
  const router = useRouter();
  const { session } = useConsole();
  const [pending, startTransition] = useTransition();
  const name = fullName(session.user);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-xl py-1 pr-2 pl-1 outline-none transition-colors hover:bg-brand-50 focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:bg-brand-50"
          />
        }
      >
        <span className="grid size-8 place-items-center rounded-lg bg-linear-to-br from-ink-800 to-brand-700 text-xs font-bold text-white">
          {initials(name)}
        </span>
        <span className="hidden text-left leading-tight md:block">
          <span className="block text-[13px] font-bold text-ink-900">{name}</span>
          <span className="block text-[11px] text-muted-foreground">{session.role.name}</span>
        </span>
        <ChevronDown className="hidden size-4 text-slate-400 md:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <span className="block text-[13px] font-bold text-ink-900">{name}</span>
            <span className="block truncate text-xs font-normal">{session.user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="py-1.5" onClick={() => router.push("/settings")}>
          <UserRound /> Profile & preferences
        </DropdownMenuItem>
        {session.superAdmin && (
          <DropdownMenuItem className="py-1.5" onClick={() => router.push("/settings?tab=security")}>
            <ShieldCheck /> Security policy
          </DropdownMenuItem>
        )}
        <DropdownMenuItem className="py-1.5" onClick={() => (window.location.href = `mailto:${supportEmail}`)}>
          <CircleHelp /> Help &amp; support
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="py-1.5" disabled={pending} onClick={() => startTransition(() => signOut())}>
          {pending ? <LoaderCircle className="animate-spin" /> : <LogOut />} Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Topbar({ counts, alerts, now }: { counts: ShellCounts; alerts: Alert[]; now: number }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { can } = useConsole();

  return (
    <header className="sticky top-0 z-20 border-b border-border/80 bg-white/85 backdrop-blur-xl supports-backdrop-filter:bg-white/75">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Open navigation" onClick={() => setMenuOpen(true)}>
          <Menu className="size-5" />
        </Button>
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetContent side="left" className="w-[17rem] gap-0 p-0" showCloseButton={false}>
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarContent counts={counts} onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>

        {can("users.view") ? <UserSearch /> : <span className="flex-1" />}

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <AlertBell alerts={alerts} now={now} />
          <span aria-hidden className="mx-1 hidden h-6 w-px bg-border sm:block" />
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
