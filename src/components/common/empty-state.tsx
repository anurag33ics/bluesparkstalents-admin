import type { ComponentType, ReactNode } from "react";
import { cn } from "cn";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "px-4 py-8" : "px-6 py-14", className)}>
      <span className="relative grid size-14 place-items-center rounded-2xl bg-linear-to-br from-brand-50 to-cyan-50 text-brand-700 ring-1 ring-brand-100">
        <Icon className="size-6" />
        <span aria-hidden className="absolute -top-1 -right-1 size-2.5 rounded-full bg-spark-400 ring-2 ring-white" />
      </span>
      <h3 className="mt-4 text-[15px] font-bold text-ink-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted-foreground">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
