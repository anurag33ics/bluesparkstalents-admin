"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { AdminSession, Permission } from "@/lib/types";

/*
 * The signed-in admin, available to client components for presentation
 * decisions (hiding or disabling what a role can't do). The API still
 * enforces every permission.
 */

type ConsoleContextValue = {
  session: AdminSession;
  timeZone: string;
  demo: boolean;
  can: (permission: Permission) => boolean;
};

const ConsoleContext = createContext<ConsoleContextValue | null>(null);

export function ConsoleProvider({ session, demo, children }: { session: AdminSession; demo: boolean; children: ReactNode }) {
  const value: ConsoleContextValue = {
    session,
    timeZone: session.timeZone,
    demo,
    can: (permission) => session.permissions.includes(permission),
  };
  return <ConsoleContext.Provider value={value}>{children}</ConsoleContext.Provider>;
}

export function useConsole() {
  const context = useContext(ConsoleContext);
  if (!context) throw new Error("useConsole must be used inside <ConsoleProvider>");
  return context;
}
