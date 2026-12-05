"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarRange, LoaderCircle } from "lucide-react";
import { cn } from "cn";
import { controlClass } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import type { ReportPreset } from "@/lib/query";

const presets: { key: Exclude<ReportPreset, "custom">; label: string }[] = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
  { key: "12m", label: "12 months" },
];

/** Preset ranges plus a custom from/to, kept in the URL so reports can be shared. */
export function RangeFilter({ preset, from, to, today }: { preset: ReportPreset; from: string; to: string; today: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [custom, setCustom] = useState({ from, to });
  const invalid = !custom.from || !custom.to || custom.from > custom.to;

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-white p-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Report period" className="flex flex-wrap items-center gap-1">
        {presets.map((item) => (
          <Link
            key={item.key}
            href={item.key === "30d" ? "/reports" : `/reports?range=${item.key}`}
            scroll={false}
            aria-current={preset === item.key ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center rounded-lg px-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              preset === item.key ? "bg-ink-900 text-white" : "text-slate-600 hover:bg-brand-50 hover:text-brand-800"
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (invalid) return;
          startTransition(() => router.push(`/reports?range=custom&from=${custom.from}&to=${custom.to}`, { scroll: false }));
        }}
      >
        <CalendarRange className={cn("size-4", preset === "custom" ? "text-brand-700" : "text-slate-400")} aria-hidden />
        <label htmlFor="range-from" className="sr-only">
          From
        </label>
        <input id="range-from" type="date" max={today} value={custom.from} onChange={(event) => setCustom((value) => ({ ...value, from: event.target.value }))} className={cn(controlClass, "h-9 w-auto")} />
        <span className="text-xs text-slate-500">to</span>
        <label htmlFor="range-to" className="sr-only">
          To
        </label>
        <input id="range-to" type="date" max={today} value={custom.to} onChange={(event) => setCustom((value) => ({ ...value, to: event.target.value }))} className={cn(controlClass, "h-9 w-auto")} />
        <Button type="submit" size="lg" variant={preset === "custom" ? "default" : "outline"} disabled={invalid || pending}>
          {pending && <LoaderCircle className="animate-spin" />}
          Apply
        </Button>
      </form>
    </div>
  );
}
