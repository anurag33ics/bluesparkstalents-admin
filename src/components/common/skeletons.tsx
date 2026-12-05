import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";

/* Route-level loading shells shaped like the screens they stand in for. */

export function HeaderSkeleton() {
  return (
    <div className="mb-6 space-y-2.5">
      <Skeleton className="h-3 w-24 rounded-full" />
      <Skeleton className="h-8 w-72 rounded-lg" />
      <Skeleton className="h-4 w-96 max-w-full rounded-full" />
    </div>
  );
}

export function CardSkeleton({ className, lines = 3 }: { className?: string; lines?: number }) {
  return (
    <div className={cn("rounded-2xl border border-border/80 bg-card p-5", className)}>
      <div className="flex items-center gap-3">
        <Skeleton className="size-11 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2 rounded-full" />
          <Skeleton className="h-3 w-1/3 rounded-full" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {Array.from({ length: lines }, (_, index) => (
          <Skeleton key={index} className="h-3 rounded-full" style={{ width: `${90 - index * 15}%` }} />
        ))}
      </div>
    </div>
  );
}

export function StatRowSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="rounded-2xl border border-border/80 bg-card p-5">
          <Skeleton className="h-3 w-24 rounded-full" />
          <Skeleton className="mt-3 h-7 w-20 rounded-lg" />
          <Skeleton className="mt-3 h-3 w-28 rounded-full" />
        </div>
      ))}
    </div>
  );
}

export function GridSkeleton({ count = 6, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3", className)}>
      {Array.from({ length: count }, (_, index) => (
        <CardSkeleton key={index} lines={4} />
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-card p-2">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 border-b border-border/60 px-3 py-3.5 last:border-0">
          <Skeleton className="size-9 rounded-xl" />
          <Skeleton className="h-3.5 w-40 rounded-full" />
          <Skeleton className="ml-auto h-3.5 w-24 rounded-full" />
          <Skeleton className="hidden h-3.5 w-20 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <HeaderSkeleton />
      <StatRowSkeleton />
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <CardSkeleton className="lg:col-span-2" lines={6} />
        <CardSkeleton lines={6} />
      </div>
    </div>
  );
}
