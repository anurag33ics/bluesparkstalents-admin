import { cn } from "cn";
import { formatNumber } from "@/lib/format";

/**
 * Ranked horizontal bars, one hue (identity is the label, not the colour).
 * Values print at the bar tip, so nothing depends on hover.
 */
export function BarList({
  items,
  caption,
  color = "var(--viz-series-1)",
  className,
}: {
  items: { label: string; value: number; hint?: string }[];
  caption: string;
  color?: string;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <figure className={className}>
      <figcaption className="sr-only">{caption}</figcaption>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.label} className="grid grid-cols-[minmax(6rem,9rem)_minmax(0,1fr)] items-center gap-3">
            <span className="truncate text-[13px] font-medium text-slate-700" title={item.label}>
              {item.label}
            </span>
            <span className="flex items-center gap-2">
              <span className="h-3 min-w-1 rounded-r-[4px]" style={{ width: `${(item.value / max) * 82}%`, background: color }} />
              <span className="shrink-0 text-xs font-bold text-ink-900 tabular-nums">
                {formatNumber(item.value)}
                {item.hint && <span className="ml-1 font-medium text-slate-400">{item.hint}</span>}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** Engagement funnel: ordered stages on the validated ordinal blue ramp, with step conversion. */
export function FunnelChart({ stages, caption }: { stages: { stage: string; count: number }[]; caption: string }) {
  const max = Math.max(1, stages[0]?.count ?? 1);
  const ramp = ["bg-viz-funnel-1", "bg-viz-funnel-2", "bg-viz-funnel-3", "bg-viz-funnel-4", "bg-viz-funnel-5"];
  return (
    <figure>
      <figcaption className="sr-only">{caption}</figcaption>
      <ol className="space-y-2.5">
        {stages.map((stage, index) => {
          const previous = index ? stages[index - 1].count : null;
          const conversion = previous ? Math.round((stage.count / previous) * 100) : null;
          return (
            <li key={stage.stage}>
              <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
                <span className="font-semibold text-slate-700">{stage.stage}</span>
                <span className="text-xs text-slate-500">
                  <span className="font-bold text-ink-900 tabular-nums">{formatNumber(stage.count)}</span>
                  {conversion !== null && <span className="ml-1.5">· {conversion}% of previous</span>}
                </span>
              </div>
              <div className="h-3.5 rounded-[4px] bg-slate-100">
                <div className={cn("h-full rounded-[4px]", ramp[index % ramp.length])} style={{ width: `${Math.max(1.5, (stage.count / max) * 100)}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
