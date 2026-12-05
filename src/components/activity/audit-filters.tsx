"use client";

import { X } from "lucide-react";
import { cn } from "cn";
import { NativeSelect, controlClass } from "@/components/common/form-field";
import { useQueryState } from "@/components/common/query-state";
import { SearchInput } from "@/components/common/search-input";
import { auditCategoryLabels } from "@/lib/labels";
import { auditCategories } from "@/lib/types";

export function AuditFilters({ actors }: { actors: { id: string; name: string }[] }) {
  const { params, update, reset } = useQueryState();
  const filtered = ["q", "category", "actor", "severity", "from", "to"].some((key) => params.get(key));

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_10rem_12rem_9rem_9.5rem_9.5rem_auto]">
      <SearchInput id="audit-search" label="Search the activity log" placeholder="Action, person, email, target or IP" className="sm:col-span-2 xl:col-span-1" />
      <label htmlFor="audit-category" className="sr-only">
        Category
      </label>
      <NativeSelect id="audit-category" value={params.get("category") ?? ""} onChange={(event) => update({ category: event.target.value || null })}>
        <option value="">All categories</option>
        {auditCategories.map((category) => (
          <option key={category} value={category}>
            {auditCategoryLabels[category]}
          </option>
        ))}
      </NativeSelect>
      <label htmlFor="audit-actor" className="sr-only">
        Person
      </label>
      <NativeSelect id="audit-actor" value={params.get("actor") ?? ""} onChange={(event) => update({ actor: event.target.value || null })}>
        <option value="">Anyone</option>
        {actors.map((actor) => (
          <option key={actor.id} value={actor.id}>
            {actor.name}
          </option>
        ))}
      </NativeSelect>
      <label htmlFor="audit-severity" className="sr-only">
        Severity
      </label>
      <NativeSelect id="audit-severity" value={params.get("severity") ?? ""} onChange={(event) => update({ severity: event.target.value || null })}>
        <option value="">Any severity</option>
        <option value="critical">Critical</option>
        <option value="notice">Notice</option>
        <option value="info">Info</option>
      </NativeSelect>
      <label htmlFor="audit-from" className="sr-only">
        From date
      </label>
      <input id="audit-from" type="date" value={params.get("from") ?? ""} onChange={(event) => update({ from: event.target.value || null })} className={cn(controlClass)} />
      <label htmlFor="audit-to" className="sr-only">
        To date
      </label>
      <input id="audit-to" type="date" value={params.get("to") ?? ""} onChange={(event) => update({ to: event.target.value || null })} className={cn(controlClass)} />
      <button
        type="button"
        disabled={!filtered}
        onClick={() => reset()}
        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold text-slate-600 outline-none transition-colors hover:bg-white hover:text-ink-900 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-40"
      >
        <X className="size-4" /> Clear
      </button>
    </div>
  );
}
