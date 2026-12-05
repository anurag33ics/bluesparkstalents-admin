"use client";

import { useState } from "react";
import { formatNumber } from "@/lib/format";
import { ChartDataTable } from "./data-table";
import { compactTick, niceTicks, useWidth } from "./use-width";

type Series = { key: string; label: string; color: string };
type Datum = { label: string; values: Record<string, number> };

const pad = { top: 12, right: 8, bottom: 26, left: 34 };

/** Column with a 4px rounded data end and a square baseline end. */
function columnPath(x: number, y: number, width: number, barHeight: number) {
  if (barHeight <= 0) return "";
  const r = Math.min(4, width / 2, barHeight);
  const bottom = y + barHeight;
  return `M${x},${bottom}V${y + r}Q${x},${y} ${x + r},${y}H${x + width - r}Q${x + width},${y} ${x + width},${y + r}V${bottom}Z`;
}

/** Grouped columns for a few series on one shared scale (never a second axis). */
export function ColumnChart({
  data,
  series,
  caption,
  height = 200,
  categoryLabel = "Period",
}: {
  data: Datum[];
  series: Series[];
  caption: string;
  height?: number;
  /** Heading of the first column in the data-table twin. */
  categoryLabel?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const max = Math.max(1, ...data.flatMap((datum) => series.map((s) => datum.values[s.key] ?? 0)));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - pad.left - pad.right);
  const plotHeight = height - pad.top - pad.bottom;
  const band = data.length ? plotWidth / data.length : 0;
  const barWidth = Math.min(24, Math.max(4, (band * 0.62 - (series.length - 1) * 2) / series.length));
  const groupWidth = barWidth * series.length + (series.length - 1) * 2;
  const y = (value: number) => pad.top + plotHeight - (value / top) * plotHeight;

  return (
    <div>
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-label="Legend">
        {series.map((s) => (
          <li key={s.key} className="inline-flex items-center gap-1.5">
            <span aria-hidden className="size-2.5 rounded-[3px]" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
      </ul>
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && (
          <svg width={width} height={height} role="img" aria-label={caption} className="overflow-visible">
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} stroke="var(--viz-grid)" strokeWidth={1} />
                <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[10.5px] tabular-nums">
                  {compactTick(tick)}
                </text>
              </g>
            ))}
            {data.map((datum, index) => {
              const groupX = pad.left + index * band + (band - groupWidth) / 2;
              return (
                <g key={datum.label}>
                  {series.map((s, seriesIndex) => {
                    const value = datum.values[s.key] ?? 0;
                    const barY = y(value);
                    return (
                      <path
                        key={s.key}
                        d={columnPath(groupX + seriesIndex * (barWidth + 2), barY, barWidth, pad.top + plotHeight - barY)}
                        fill={s.color}
                        opacity={active === null || active === index ? 1 : 0.45}
                        className="transition-opacity"
                      />
                    );
                  })}
                  <text x={pad.left + index * band + band / 2} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[10.5px]">
                    {datum.label}
                  </text>
                  {/* Hit target: the whole band, bigger than the marks. */}
                  <rect
                    x={pad.left + index * band}
                    y={pad.top}
                    width={band}
                    height={plotHeight}
                    fill="transparent"
                    tabIndex={0}
                    aria-label={`${datum.label}: ${series.map((s) => `${s.label} ${formatNumber(datum.values[s.key] ?? 0)}`).join(", ")}`}
                    onPointerEnter={() => setActive(index)}
                    onPointerLeave={() => setActive(null)}
                    onFocus={() => setActive(index)}
                    onBlur={() => setActive(null)}
                    className="outline-none"
                  />
                </g>
              );
            })}
            <line x1={pad.left} x2={width - pad.right} y1={pad.top + plotHeight} y2={pad.top + plotHeight} stroke="#cdd8ea" strokeWidth={1} />
          </svg>
        )}
        {active !== null && width > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 w-40 -translate-x-1/2 rounded-xl bg-white p-2.5 text-xs shadow-lg ring-1 ring-foreground/10"
            style={{ left: Math.min(Math.max(80, pad.left + active * band + band / 2), width - 80) }}
          >
            <p className="mb-1.5 font-semibold text-slate-500">{data[active].label}</p>
            {series.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                <span className="font-extrabold text-ink-900 tabular-nums">{formatNumber(data[active].values[s.key] ?? 0)}</span>
                <span className="text-slate-500">{s.label}</span>
              </p>
            ))}
          </div>
        )}
      </div>
      <ChartDataTable
        caption={caption}
        columns={[categoryLabel, ...series.map((s) => s.label)]}
        rows={data.map((datum) => ({ label: datum.label, values: series.map((s) => datum.values[s.key] ?? 0) }))}
      />
    </div>
  );
}
