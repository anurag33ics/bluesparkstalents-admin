import { Ban, CircleCheck, Hourglass } from "lucide-react";
import { formatNumber, formatPercent } from "@/lib/format";

/**
 * Part-to-whole of account states: one segmented bar with 2px surface gaps,
 * status colours that always carry an icon and a label, counts in text.
 */
export function AccountStatusMeter({ active, inactive, pending }: { active: number; inactive: number; pending: number }) {
  const total = Math.max(1, active + inactive + pending);
  const segments = [
    { key: "active", label: "Active", value: active, bar: "bg-emerald-500", icon: CircleCheck, iconClass: "text-emerald-600" },
    { key: "pending", label: "Pending", value: pending, bar: "bg-amber-400", icon: Hourglass, iconClass: "text-amber-600" },
    { key: "inactive", label: "Inactive", value: inactive, bar: "bg-rose-500", icon: Ban, iconClass: "text-rose-600" },
  ];

  return (
    <figure>
      <figcaption className="sr-only">
        Accounts by status: {segments.map((segment) => `${segment.label} ${formatNumber(segment.value)}`).join(", ")}
      </figcaption>
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {segments.map((segment) =>
          segment.value ? (
            <span key={segment.key} className={`${segment.bar} h-full first:rounded-l-full last:rounded-r-full`} style={{ width: `${(segment.value / total) * 100}%` }} />
          ) : null
        )}
      </div>
      <ul className="mt-4 space-y-2.5">
        {segments.map((segment) => (
          <li key={segment.key} className="flex items-center justify-between gap-3 text-[13px]">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <segment.icon className={`size-4 ${segment.iconClass}`} aria-hidden />
              {segment.label}
            </span>
            <span className="text-slate-500 tabular-nums">
              <span className="font-bold text-ink-900">{formatNumber(segment.value)}</span> · {formatPercent(segment.value / total)}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
