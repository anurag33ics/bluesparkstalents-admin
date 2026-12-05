import Link from "next/link";
import { CloudOff, Lock, SearchX, ServerCrash, ShieldAlert } from "lucide-react";
import type { ApiFailure } from "@/lib/api/result";
import { Panel } from "./panel";
import { EmptyState } from "./empty-state";
import { RetryButton } from "./retry-button";

const icons = {
  unconfigured: CloudOff,
  network: CloudOff,
  unauthorized: Lock,
  forbidden: ShieldAlert,
  not_found: SearchX,
} as const;

const titles: Partial<Record<ApiFailure["kind"], string>> = {
  unconfigured: "Service not connected",
  network: "We couldn't connect",
  unauthorized: "You've been signed out",
  forbidden: "You don't have access",
  not_found: "Not found",
};

/** Full-panel state for a failed read. */
export function ApiErrorState({ error, className }: { error: ApiFailure; className?: string }) {
  const Icon = icons[error.kind as keyof typeof icons] ?? ServerCrash;
  return (
    <Panel className={className}>
      <EmptyState
        icon={Icon}
        title={titles[error.kind] ?? "Something went wrong"}
        description={error.message}
        action={
          error.kind === "forbidden" ? (
            <Link href="/dashboard" className="text-sm font-semibold text-brand-700 hover:underline">
              Back to dashboard
            </Link>
          ) : error.kind === "not_found" ? null : (
            <RetryButton />
          )
        }
      />
    </Panel>
  );
}
