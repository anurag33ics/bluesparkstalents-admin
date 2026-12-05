import { FlaskConical } from "lucide-react";

/** Marks sample data whenever the console runs on the development mock instead of apps/api. */
export function DemoBanner() {
  return (
    <div className="border-b border-cyan-200/70 bg-linear-to-r from-cyan-50 via-white to-brand-50 px-4 py-2 sm:px-6">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-ink-800">
        <span className="inline-flex items-center gap-1.5 font-bold">
          <FlaskConical className="size-3.5 text-spark-600" />
          Demo data
        </span>
        <span className="text-slate-600">
          The admin API isn&apos;t connected, so the console runs on sample data in server memory. Changes last until the dev server restarts.
          Sign out and back in as another demo account to check each role&apos;s access.
        </span>
      </p>
    </div>
  );
}
