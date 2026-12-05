import {
  Building2,
  ChartColumnBig,
  ClipboardCheck,
  KeyRound,
  LayoutDashboard,
  Megaphone,
  ScrollText,
  Settings,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import type { Permission, ShellCounts } from "@/lib/types";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Other path prefixes that should highlight this item. */
  match?: string[];
  badge?: keyof ShellCounts;
  /** Shown when the session holds any of these. Presentation only; the API enforces access. */
  anyOf?: Permission[];
};

export type NavGroup = { label: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Manage",
    items: [
      { href: "/users", label: "Users", icon: UsersRound, anyOf: ["users.view"] },
      { href: "/roles", label: "Roles & Permissions", icon: KeyRound, anyOf: ["roles.manage", "users.view"] },
      { href: "/employers", label: "Employers", icon: Building2, anyOf: ["employers.view"] },
    ],
  },
  {
    label: "Operations",
    items: [
      {
        href: "/approvals",
        label: "Approvals",
        icon: ClipboardCheck,
        badge: "pendingApprovals",
        anyOf: ["verifications.review", "listings.review", "employers.manage"],
      },
      { href: "/platform", label: "Platform", icon: Megaphone, anyOf: ["platform.manage"] },
    ],
  },
  {
    label: "Insights",
    items: [
      { href: "/reports", label: "Reports & Analytics", icon: ChartColumnBig, anyOf: ["reports.view"] },
      { href: "/activity", label: "Activity Log", icon: ScrollText, anyOf: ["audit.view"] },
    ],
  },
];

export const settingsItem: NavItem = { href: "/settings", label: "Settings", icon: Settings };

export function isActive(pathname: string, item: NavItem) {
  return [item.href, ...(item.match ?? [])].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function visible(item: NavItem, permissions: Permission[]) {
  return !item.anyOf || item.anyOf.some((permission) => permissions.includes(permission));
}
