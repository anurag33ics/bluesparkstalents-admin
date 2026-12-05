"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "cn";
import { controlClass } from "./form-field";
import { useQueryState } from "./query-state";

/** Keyword box bound to ?q=, debounced so the server query follows typing. */
export function SearchInput({ id, label, placeholder, className }: { id: string; label: string; placeholder: string; className?: string }) {
  const { params, update } = useQueryState();
  const [value, setValue] = useState(params.get("q") ?? "");
  const first = useRef(true);
  const current = params.get("q") ?? "";

  // Follow external changes (e.g. "Clear filters").
  const [synced, setSynced] = useState(current);
  if (synced !== current) {
    setSynced(current);
    setValue(current);
  }

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (value.trim() === current) return;
    const timer = setTimeout(() => update({ q: value.trim() || null }), 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
      <input id={id} type="search" value={value} onChange={(event) => setValue(event.target.value)} placeholder={placeholder} className={cn(controlClass, "pl-9")} />
    </div>
  );
}
