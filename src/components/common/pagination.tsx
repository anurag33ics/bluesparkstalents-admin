import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { formatNumber } from "@/lib/format";
import { hrefWith } from "@/lib/query";

function pageList(page: number, pages: number) {
  const set = new Set([1, pages, page - 1, page, page + 1].filter((value) => value >= 1 && value <= pages));
  const sorted = [...set].sort((a, b) => a - b);
  const result: (number | "gap")[] = [];
  sorted.forEach((value, index) => {
    if (index && value - sorted[index - 1] > 1) result.push("gap");
    result.push(value);
  });
  return result;
}

/** Link-based pagination that keeps the rest of the query string. */
export function Pagination({
  path,
  params,
  page,
  pageSize,
  total,
  noun = "results",
}: {
  path: string;
  params: Record<string, string>;
  page: number;
  pageSize: number;
  total: number;
  noun?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const href = (target: number) => hrefWith(path, { ...params, page: target === 1 ? undefined : target });
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const linkClass =
    "grid h-9 min-w-9 place-items-center rounded-lg px-2 text-sm font-semibold text-slate-600 outline-none transition-colors hover:bg-brand-50 hover:text-brand-800 focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
      <p className="text-[13px] text-muted-foreground">
        Showing <span className="font-semibold text-ink-900">{formatNumber(from)}–{formatNumber(to)}</span> of{" "}
        <span className="font-semibold text-ink-900">{formatNumber(total)}</span> {noun}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          {page > 1 ? (
            <Link href={href(page - 1)} className={linkClass} aria-label="Previous page" scroll={false}>
              <ChevronLeft className="size-4" />
            </Link>
          ) : (
            <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-hidden>
              <ChevronLeft className="size-4" />
            </span>
          )}
          {pageList(page, pages).map((item, index) =>
            item === "gap" ? (
              <span key={`gap-${index}`} className="px-1 text-slate-400" aria-hidden>
                …
              </span>
            ) : (
              <Link
                key={item}
                href={href(item)}
                scroll={false}
                aria-current={item === page ? "page" : undefined}
                className={cn(linkClass, item === page && "bg-brand-700 text-white hover:bg-brand-700 hover:text-white")}
              >
                {item}
              </Link>
            )
          )}
          {page < pages ? (
            <Link href={href(page + 1)} className={linkClass} aria-label="Next page" scroll={false}>
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span className={cn(linkClass, "pointer-events-none opacity-40")} aria-hidden>
              <ChevronRight className="size-4" />
            </span>
          )}
        </div>
      )}
    </nav>
  );
}
