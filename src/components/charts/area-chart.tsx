"use client";

import { useState } from "react";
import { formatDateOnly, formatNumber } from "@/lib/format";
import { ChartDataTable } from "./data-table";
import { compactTick, niceTicks, useWidth } from "./use-width";

type Point = { date: string; value: number };

const height = 240;
const pad = { top: 16, right: 44, bottom: 28, left: 38 };

/**
 * Single-series trend: 2px line over a 10% wash, crosshair that snaps to the
 * nearest day, end-point marker with a surface ring and its value labelled.
 */
export function AreaChart({ points, label, caption }: { points: Point[]; label: string; caption: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const max = Math.max(1, ...points.map((point) => point.value));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];
  const plotWidth = Math.max(0, width - pad.left - pad.right);
  const plotHeight = height - pad.top - pad.bottom;
  const x = (index: number) => pad.left + (points.length > 1 ? (index / (points.length - 1)) * plotWidth : plotWidth / 2);
  const y = (value: number) => pad.top + plotHeight - (value / top) * plotHeight;

  const line = points.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join("");
  const area = points.length ? `${line}L${x(points.length - 1)},${pad.top + plotHeight}L${x(0)},${pad.top + plotHeight}Z` : "";
  const labelEvery = Math.max(1, Math.ceil(points.length / 6));
  const last = points.length - 1;

  const pick = (clientX: number, element: SVGElement) => {
    const bounds = element.getBoundingClientRect();
    const ratio = (clientX - bounds.left - pad.left) / Math.max(1, plotWidth);
    setActive(Math.max(0, Math.min(last, Math.round(ratio * last))));
  };

  return (
    <div>
      <div ref={ref} className="relative" style={{ height }}>
        {width > 0 && points.length > 0 && (
          <svg
            width={width}
            height={height}
            role="img"
            aria-label={caption}
            tabIndex={0}
            className="overflow-visible outline-none focus-visible:ring-3 focus-visible:ring-ring/40 rounded-lg"
            onPointerMove={(event) => pick(event.clientX, event.currentTarget)}
            onPointerLeave={() => setActive(null)}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") setActive((current) => Math.min(last, (current ?? -1) + 1));
              if (event.key === "ArrowLeft") setActive((current) => Math.max(0, (current ?? last + 1) - 1));
              if (event.key === "Escape") setActive(null);
            }}
            onBlur={() => setActive(null)}
          >
            {ticks.map((tick) => (
              <g key={tick}>
                <line x1={pad.left} x2={pad.left + plotWidth} y1={y(tick)} y2={y(tick)} stroke="var(--viz-grid)" strokeWidth={1} />
                <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-slate-400 text-[10.5px] tabular-nums">
                  {compactTick(tick)}
                </text>
              </g>
            ))}
            {points.map((point, index) =>
              index % labelEvery === 0 || index === last ? (
                <text key={point.date} x={x(index)} y={height - 8} textAnchor="middle" className="fill-slate-500 text-[10.5px]">
                  {formatDateOnly(point.date, { year: undefined })}
                </text>
              ) : null
            )}
            <path d={area} fill="var(--viz-series-1)" opacity={0.1} />
            <path d={line} fill="none" stroke="var(--viz-series-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

            {/* End marker + direct label */}
            <circle cx={x(last)} cy={y(points[last].value)} r={6} fill="white" />
            <circle cx={x(last)} cy={y(points[last].value)} r={4} fill="var(--viz-series-1)" />
            <text x={x(last) + 10} y={y(points[last].value)} dy="0.32em" className="fill-ink-900 text-[11px] font-bold tabular-nums">
              {compactTick(points[last].value)}
            </text>

            {active !== null && (
              <g pointerEvents="none">
                <line x1={x(active)} x2={x(active)} y1={pad.top} y2={pad.top + plotHeight} stroke="#94a3b8" strokeWidth={1} />
                <circle cx={x(active)} cy={y(points[active].value)} r={6} fill="white" />
                <circle cx={x(active)} cy={y(points[active].value)} r={4} fill="var(--viz-series-1)" />
              </g>
            )}
          </svg>
        )}
        {active !== null && width > 0 && (
          <div
            role="status"
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl bg-white px-3 py-2 text-xs whitespace-nowrap shadow-lg ring-1 ring-foreground/10"
            style={{ left: Math.min(Math.max(70, x(active)), width - 70) }}
          >
            <p className="flex items-center gap-2">
              <span aria-hidden className="h-0.5 w-3 rounded-full bg-(--viz-series-1)" />
              <span className="text-sm font-extrabold text-ink-900 tabular-nums">{formatNumber(points[active].value)}</span>
              <span className="text-slate-500">{label}</span>
            </p>
            <p className="mt-0.5 text-slate-500">{formatDateOnly(points[active].date, { weekday: "short" })}</p>
          </div>
        )}
      </div>
      <ChartDataTable
        caption={caption}
        columns={["Date", label]}
        rows={points.map((point) => ({ label: formatDateOnly(point.date), values: [point.value] }))}
      />
    </div>
  );
}
