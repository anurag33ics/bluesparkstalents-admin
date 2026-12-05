"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Globe, MapPin, Users } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CompanyStatusBadge } from "@/components/common/status-badges";

/** Company details in a side sheet. Open state lives in ?company= so it can be linked to. */
export function CompanySheet({
  company,
  children,
}: {
  company: { name: string; status: Parameters<typeof CompanyStatusBadge>[0]["status"]; industry: string; headquarters: string; website: string; memberCount: number };
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const close = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete("company");
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  return (
    <Sheet open onOpenChange={(open) => !open && close()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-border/80 bg-[linear-gradient(120deg,#f5f7fc_0%,#eaf1ff_100%)] p-5">
          <div className="flex flex-wrap items-center gap-2">
            <CompanyStatusBadge status={company.status} />
          </div>
          <SheetTitle className="mt-2 text-xl font-extrabold text-ink-900">{company.name}</SheetTitle>
          <SheetDescription className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            <span>{company.industry}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3.5" /> {company.headquarters}
            </span>
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5" /> {company.memberCount} member{company.memberCount === 1 ? "" : "s"}
            </span>
            <Link href={company.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
              <Globe className="size-3.5" /> Website
            </Link>
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-6 p-5">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
