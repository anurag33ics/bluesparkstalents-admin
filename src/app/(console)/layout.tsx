import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { ApiErrorState } from "@/components/common/api-error-state";
import { EmptyState } from "@/components/common/empty-state";
import { Panel } from "@/components/common/panel";
import { BrandMark } from "@/components/shell/brand";
import { ConsoleProvider } from "@/components/shell/console-context";
import { DemoBanner } from "@/components/shell/demo-banner";
import { SignOutButton } from "@/components/shell/sign-out-button";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getAlerts, getSession, getShellCounts } from "@/lib/api/admin";
import { apiMode } from "@/lib/api/client";
import { requestTime } from "@/lib/request-time";

/*
 * Every console route needs a signed-in staff member with console access.
 * The API decides (from the session cookie): 401 sends the visitor to sign in,
 * 403 explains they have no access. proxy.ts only pre-filters requests
 * without a session cookie.
 */
export default async function ConsoleLayout({ children }: LayoutProps<"/">) {
  const session = await getSession();

  if (!session.ok && session.error.kind === "unauthorized") redirect("/login");

  if (!session.ok) {
    return (
      <div className="grid min-h-dvh place-items-center bg-canvas p-4">
        <div className="w-full max-w-lg">
          <BrandMark className="mb-6" href="/login" />
          {session.error.kind === "forbidden" ? (
            <Panel>
              <EmptyState
                icon={ShieldAlert}
                title="No access to the admin console"
                description={session.error.message}
                action={<SignOutButton>Sign in with another account</SignOutButton>}
              />
            </Panel>
          ) : (
            <ApiErrorState error={session.error} />
          )}
        </div>
      </div>
    );
  }

  const [counts, alerts] = await Promise.all([getShellCounts(), getAlerts()]);
  const demo = apiMode() === "demo";

  return (
    <ConsoleProvider session={session.data} demo={demo}>
      <TooltipProvider>
        <div className="min-h-dvh bg-canvas">
          <Sidebar counts={counts.ok ? counts.data : { pendingApprovals: 0, alerts: 0 }} />
          <div className="flex min-h-dvh flex-col lg:pl-[17rem]">
            {demo && <DemoBanner />}
            <Topbar counts={counts.ok ? counts.data : { pendingApprovals: 0, alerts: 0 }} alerts={alerts.ok ? alerts.data : []} now={requestTime()} />
            <main id="main" className="mx-auto w-full max-w-[90rem] flex-1 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
              {children}
            </main>
          </div>
        </div>
        <Toaster />
      </TooltipProvider>
    </ConsoleProvider>
  );
}
