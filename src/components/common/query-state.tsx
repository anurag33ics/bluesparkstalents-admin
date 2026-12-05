"use client";

import { createContext, useCallback, useContext, useTransition, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { cn } from "cn";

/*
 * Search and filter state lives in the URL. Controls call `update`, which
 * replaces the query string inside a transition; result regions read
 * `isPending` to hold the previous render at reduced opacity while the server
 * renders the next one (no skeleton flash, no layout jump).
 */

type Changes = Record<string, string | string[] | number | boolean | null | undefined>;

type QueryState = {
  params: URLSearchParams;
  isPending: boolean;
  update: (changes: Changes, options?: { keepPage?: boolean }) => void;
  reset: (keep?: string[]) => void;
};

const QueryStateContext = createContext<QueryState | null>(null);

export function QueryStateProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const navigate = useCallback(
    (next: URLSearchParams) => {
      const qs = next.toString();
      startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
    },
    [pathname, router]
  );

  const update = useCallback(
    (changes: Changes, options: { keepPage?: boolean } = {}) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === undefined || value === null || value === false || value === "" || (Array.isArray(value) && value.length === 0)) {
          next.delete(key);
        } else {
          next.set(key, Array.isArray(value) ? value.join(",") : value === true ? "1" : String(value));
        }
      }
      if (!options.keepPage) next.delete("page");
      navigate(next);
    },
    [navigate, searchParams]
  );

  const reset = useCallback(
    (keep: string[] = []) => {
      const next = new URLSearchParams();
      for (const key of keep) {
        const value = searchParams.get(key);
        if (value) next.set(key, value);
      }
      navigate(next);
    },
    [navigate, searchParams]
  );

  return (
    <QueryStateContext.Provider value={{ params: new URLSearchParams(searchParams.toString()), isPending, update, reset }}>
      {children}
    </QueryStateContext.Provider>
  );
}

export function useQueryState() {
  const context = useContext(QueryStateContext);
  if (!context) throw new Error("useQueryState must be used inside <QueryStateProvider>");
  return context;
}

/** Read a comma-separated list param. */
export function useListParam(key: string) {
  const { params } = useQueryState();
  return (params.get(key) ?? "").split(",").filter(Boolean);
}

/** Wrap results so they dim while a new query is loading. */
export function PendingRegion({ children, className }: { children: ReactNode; className?: string }) {
  const { isPending } = useQueryState();
  return (
    <div className={cn("relative transition-opacity duration-200", isPending && "pointer-events-none opacity-55", className)} aria-busy={isPending}>
      {isPending && (
        <div className="absolute inset-x-0 top-24 z-10 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-semibold text-brand-800 shadow-lg ring-1 ring-brand-100">
            <LoaderCircle className="size-4 animate-spin" />
            Updating results…
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
