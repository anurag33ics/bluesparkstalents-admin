import Link from "next/link";
import { cn } from "cn";

export function BrandMark({ className, href = "/dashboard" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
    >
      <span className="relative grid size-9 place-items-center rounded-xl bg-linear-to-br from-brand-500 via-brand-700 to-ink-900 text-lg font-extrabold text-white shadow-[0_8px_20px_-8px_var(--brand-600)] transition-transform duration-300 group-hover:scale-105">
        B
        <span aria-hidden className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-spark-400 ring-2 ring-white" />
      </span>
      <span className="leading-none">
        <span className="block text-[17px] font-bold tracking-tight text-ink-900">
          Bluespark<span className="text-brand-600">Talents</span>
        </span>
        <span className="mt-1 block text-[10px] font-bold tracking-[0.18em] text-spark-600 uppercase">Admin console</span>
      </span>
    </Link>
  );
}
