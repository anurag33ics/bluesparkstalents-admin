import type { ComponentType, ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "cn";
import { formatNumber } from "@/lib/format";

/**
 * Stat tile: label, value (proportional figures), optional delta vs a named
 * period. Delta colour = direction × whether up is good, always with an arrow.
 */
export function StatTile({
  label,
  value,
  icon: Icon,
  delta,
  deltaLabel,
  upIsGood = true,
  hint,
  accent = "brand",
}: {
  label: string;
  value: number | string;
  icon: ComponentType<{ className?: string }>;
  /** Fractional change, e.g. 0.12 for +12%. */
  delta?: number | null;
  deltaLabel?: string;
  upIsGood?: boolean;
  hint?: ReactNode;
  accent?: "brand" | "cyan" | "navy" | "teal";
}) {
  const accents = {
    brand: "bg-brand-50 text-brand-700 ring-brand-100",
    cyan: "bg-cyan-50 text-cyan-700 ring-cyan-100",
    navy: "bg-ink-900 text-white ring-ink-800",
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
  };
  const up = (delta ?? 0) >= 0;
  const good = up === upIsGood;

  return (
    <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgb(16_24_40/0.04)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-semibold text-muted-foreground">{label}</p>
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl ring-1", accents[accent])}>
          <Icon className="size-4.5" />
        </span>
      </div>
      <p className="mt-1 text-[1.75rem] leading-none font-extrabold tracking-tight text-ink-900">
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
      <div className="mt-3 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {delta !== undefined && delta !== null && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-bold",
              good ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
            )}
          >
            {up ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
            {up ? "+" : "−"}
            {Math.abs(Math.round(delta * 100))}%
            <span className="sr-only">{up ? "increase" : "decrease"}</span>
          </span>
        )}
        {deltaLabel && <span className="text-muted-foreground">{deltaLabel}</span>}
        {hint && <span className="text-muted-foreground">{hint}</span>}
      </div>
    </div>
  );
}
