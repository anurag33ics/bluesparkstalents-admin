import {
  BadgeCheck,
  Ban,
  Briefcase,
  CircleAlert,
  CircleCheck,
  CircleDashed,
  CirclePause,
  GraduationCap,
  Hourglass,
  Info,
  OctagonAlert,
  ShieldCheck,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { cn } from "cn";
import { Badge } from "@/components/ui/badge";
import {
  accountStatusLabels,
  accountTypeLabels,
  companyStatusLabels,
  listingLabels,
  verificationLabels,
} from "@/lib/labels";
import type { AccountStatus, AccountType, AlertSeverity, AuditSeverity, CompanyStatus, ListingStatus, VerificationStatus } from "@/lib/types";

/* Status colours always ship with an icon and a label, never colour alone. */

export function AccountStatusBadge({ status, className }: { status: AccountStatus; className?: string }) {
  const config = {
    active: { tone: "success", icon: CircleCheck },
    inactive: { tone: "danger", icon: Ban },
    pending: { tone: "warning", icon: Hourglass },
  } as const;
  const { tone, icon: Icon } = config[status];
  return (
    <Badge tone={tone} className={className}>
      <Icon />
      {accountStatusLabels[status]}
    </Badge>
  );
}

export function AccountTypeBadge({ type, className }: { type: AccountType; className?: string }) {
  const config = {
    candidate: { tone: "brand", icon: GraduationCap },
    employer: { tone: "cyan", icon: Briefcase },
    staff: { tone: "navy", icon: ShieldCheck },
  } as const;
  const { tone, icon: Icon } = config[type];
  return (
    <Badge tone={tone} className={className}>
      <Icon />
      {accountTypeLabels[type]}
    </Badge>
  );
}

export function CompanyStatusBadge({ status, className }: { status: CompanyStatus; className?: string }) {
  const config = {
    pending: { tone: "warning", icon: Hourglass },
    active: { tone: "success", icon: CircleCheck },
    suspended: { tone: "danger", icon: CirclePause },
    rejected: { tone: "neutral", icon: XCircle },
  } as const;
  const { tone, icon: Icon } = config[status];
  return (
    <Badge tone={tone} className={className}>
      <Icon />
      {companyStatusLabels[status]}
    </Badge>
  );
}

export function VerificationBadge({ status, className }: { status: VerificationStatus; className?: string }) {
  const config = {
    verified: { tone: "brand", icon: BadgeCheck },
    pending_review: { tone: "warning", icon: Hourglass },
    changes_required: { tone: "danger", icon: CircleAlert },
    rejected: { tone: "danger", icon: XCircle },
    not_started: { tone: "neutral", icon: CircleDashed },
  } as const;
  const { tone, icon: Icon } = config[status];
  return (
    <Badge tone={tone} className={className}>
      <Icon />
      {verificationLabels[status]}
    </Badge>
  );
}

export function ListingBadge({ status, className }: { status: ListingStatus; className?: string }) {
  const config = {
    listed: { tone: "success", icon: CircleCheck },
    pending_approval: { tone: "warning", icon: Hourglass },
    ready: { tone: "cyan", icon: CircleDashed },
    paused: { tone: "neutral", icon: CirclePause },
    rejected: { tone: "danger", icon: XCircle },
    not_eligible: { tone: "neutral", icon: CircleDashed },
  } as const;
  const { tone, icon: Icon } = config[status];
  return (
    <Badge tone={tone} className={className}>
      <Icon />
      {listingLabels[status]}
    </Badge>
  );
}

const severityLabels: Record<AuditSeverity, string> = { info: "Info", notice: "Notice", critical: "Critical" };

export function SeverityBadge({ severity, className }: { severity: AuditSeverity; className?: string }) {
  const config = {
    info: { tone: "neutral", icon: Info },
    notice: { tone: "warning", icon: TriangleAlert },
    critical: { tone: "danger", icon: OctagonAlert },
  } as const;
  const { tone, icon: Icon } = config[severity];
  return (
    <Badge tone={tone} className={className}>
      <Icon />
      {severityLabels[severity]}
    </Badge>
  );
}

export function AlertIcon({ severity, className }: { severity: AlertSeverity; className?: string }) {
  const config = {
    critical: { icon: OctagonAlert, style: "bg-rose-50 text-rose-600 ring-rose-100" },
    warning: { icon: TriangleAlert, style: "bg-amber-50 text-amber-600 ring-amber-100" },
    info: { icon: Info, style: "bg-brand-50 text-brand-600 ring-brand-100" },
  } as const;
  const { icon: Icon, style } = config[severity];
  return (
    <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg ring-1", style, className)}>
      <Icon className="size-4" aria-label={severity} />
    </span>
  );
}
