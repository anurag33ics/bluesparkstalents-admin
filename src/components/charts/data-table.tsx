import { formatNumber } from "@/lib/format";

/** The table twin every chart carries, so no value is reachable only by hovering. */
export function ChartDataTable({
  caption,
  columns,
  rows,
}: {
  caption: string;
  columns: string[];
  rows: { label: string; values: (number | string)[] }[];
}) {
  return (
    <details className="group mt-3">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md text-xs font-semibold text-brand-700 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Show data table</span>
        <span className="hidden group-open:inline">Hide data table</span>
      </summary>
      <div className="mt-2 max-h-64 overflow-auto rounded-xl ring-1 ring-border/80">
        <table className="w-full text-left text-xs">
          <caption className="sr-only">{caption}</caption>
          <thead className="sticky top-0 bg-canvas text-slate-500">
            <tr>
              {columns.map((column, index) => (
                <th key={column} scope="col" className={index === 0 ? "px-3 py-2 font-semibold" : "px-3 py-2 text-right font-semibold"}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row" className="px-3 py-1.5 font-medium text-slate-700">
                  {row.label}
                </th>
                {row.values.map((value, index) => (
                  <td key={index} className="px-3 py-1.5 text-right text-ink-900 tabular-nums">
                    {typeof value === "number" ? formatNumber(value) : value}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
