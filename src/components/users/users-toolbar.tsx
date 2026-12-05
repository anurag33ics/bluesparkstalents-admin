"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "cn";
import { NativeSelect, controlClass } from "@/components/common/form-field";
import { useQueryState } from "@/components/common/query-state";
import { accountStatusLabels, userSortLabels } from "@/lib/labels";
import { formatNumber } from "@/lib/format";
import type { AccountStatus, AccountType, RoleRef, UserList, UserSort } from "@/lib/types";
import { accountStatuses, accountTypes, userSorts } from "@/lib/types";

const tabLabels: Record<AccountType, string> = { candidate: "Candidates", employer: "Employers", staff: "Staff" };

/** Search, account-type tabs, status/role filters and sort, all kept in the URL. */
export function UsersToolbar({ counts, roles }: { counts: UserList["counts"]; roles: RoleRef[] }) {
  const { params, update, reset } = useQueryState();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  // Debounced search: the URL (and the server query) follows typing after 300 ms.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const timer = setTimeout(() => update({ q: q.trim() || null }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const type = params.get("type") as AccountType | null;
  const filtered = ["q", "type", "status", "role"].some((key) => params.get(key));
  const tabs: { key: AccountType | null; label: string; count: number }[] = [
    { key: null, label: "All users", count: counts.all },
    ...accountTypes.map((key) => ({ key, label: tabLabels[key], count: counts.type[key] })),
  ];

  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="Account type" className="-mx-1 overflow-x-auto pb-1">
        <div className="flex min-w-max items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-border/80">
          {tabs.map((tab) => {
            const selected = (tab.key ?? null) === type;
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => update({ type: tab.key, role: tab.key === "staff" || !tab.key ? params.get("role") : null })}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-lg px-3 text-[13px] font-semibold whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                  selected ? "bg-ink-900 text-white shadow-sm" : "text-slate-600 hover:bg-brand-50 hover:text-brand-800"
                )}
              >
                {tab.label}
                <span className={cn("rounded-full px-1.5 text-[11px] font-bold tabular-nums", selected ? "bg-white/15 text-white" : "bg-slate-100 text-slate-600")}>
                  {formatNumber(tab.count)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_11rem_12rem_11rem_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <label htmlFor="user-search" className="sr-only">
            Search users
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <input
            id="user-search"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Name, email, phone or company"
            className={cn(controlClass, "pl-9")}
          />
        </div>
        <label className="sr-only" htmlFor="user-status">
          Status
        </label>
        <NativeSelect id="user-status" value={params.get("status") ?? ""} onChange={(event) => update({ status: event.target.value || null })}>
          <option value="">Any status</option>
          {accountStatuses.map((status: AccountStatus) => (
            <option key={status} value={status}>
              {accountStatusLabels[status]} ({formatNumber(counts.status[status])})
            </option>
          ))}
        </NativeSelect>
        <label className="sr-only" htmlFor="user-role">
          Staff role
        </label>
        <NativeSelect
          id="user-role"
          value={params.get("role") ?? ""}
          disabled={type !== null && type !== "staff"}
          onChange={(event) => update({ role: event.target.value || null })}
        >
          <option value="">Any staff role</option>
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </NativeSelect>
        <label className="sr-only" htmlFor="user-sort">
          Sort
        </label>
        <NativeSelect id="user-sort" value={params.get("sort") ?? "newest"} onChange={(event) => update({ sort: event.target.value === "newest" ? null : (event.target.value as UserSort) })}>
          {userSorts.map((sort) => (
            <option key={sort} value={sort}>
              {userSortLabels[sort]}
            </option>
          ))}
        </NativeSelect>
        <button
          type="button"
          disabled={!filtered}
          onClick={() => {
            setQ("");
            reset(["sort"]);
          }}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-600 outline-none transition-colors hover:bg-white hover:text-ink-900 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
        >
          <X className="size-4" /> Clear
        </button>
      </div>
    </div>
  );
}
