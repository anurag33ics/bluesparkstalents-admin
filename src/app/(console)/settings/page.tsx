import type { Metadata } from "next";
import { Bell, Lock, Settings2, ShieldCheck, UserRound } from "lucide-react";
import { ApiErrorState } from "@/components/common/api-error-state";
import { LinkTabs } from "@/components/common/link-tabs";
import { PageHeader } from "@/components/common/page-header";
import { Panel, PanelBody, PanelHeader } from "@/components/common/panel";
import { NotificationsForm, PlatformConfigForm, ProfileForm, SecurityPolicyForm } from "@/components/settings/settings-forms";
import { getSettings } from "@/lib/api/admin";
import { first } from "@/lib/query";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: PageProps<"/settings">) {
  const [params, result] = await Promise.all([searchParams, getSettings()]);
  const header = <PageHeader eyebrow="Workspace" title="Settings" description="Your profile and notifications, and for Super Admins the platform configuration and security policy." />;
  if (!result.ok) {
    return (
      <>
        {header}
        <ApiErrorState error={result.error} />
      </>
    );
  }

  const settings = result.data;
  // Platform and security only exist in the response for Super Admins.
  const tabs = [
    { key: "profile", label: "Profile" },
    { key: "notifications", label: "Notifications" },
    ...(settings.platform ? [{ key: "platform", label: "Platform configuration" }] : []),
    ...(settings.security ? [{ key: "security", label: "Security" }] : []),
  ];
  const requested = first(params.tab);
  const tab = tabs.find((item) => item.key === requested)?.key ?? "profile";

  return (
    <>
      {header}
      <LinkTabs
        className="mb-6"
        label="Settings sections"
        active={tab}
        tabs={tabs.map((item) => ({ key: item.key, label: item.label, href: item.key === "profile" ? "/settings" : `/settings?tab=${item.key}` }))}
      />

      {!settings.platform && (requested === "platform" || requested === "security") && (
        <p className="mb-6 flex items-center gap-2 rounded-2xl border border-brand-100 bg-brand-50/60 px-4 py-3 text-[13px] text-brand-900">
          <Lock className="size-4 shrink-0" /> Platform configuration and security are only available to Super Admins.
        </p>
      )}

      {tab === "profile" && (
        <Panel>
          <PanelHeader title="Your profile" description="How you appear in the activity log and to other admins" icon={<UserRound />} />
          <PanelBody>
            <ProfileForm profile={settings.profile} />
          </PanelBody>
        </Panel>
      )}

      {tab === "notifications" && (
        <Panel>
          <PanelHeader title="Notification preferences" description="What we tell you about, and where" icon={<Bell />} />
          <PanelBody>
            <NotificationsForm preferences={settings.notifications} />
          </PanelBody>
        </Panel>
      )}

      {tab === "platform" && settings.platform && (
        <Panel>
          <PanelHeader title="Platform configuration" description="Applies to every portal. Changes are recorded in the activity log." icon={<Settings2 />} />
          <PanelBody>
            <PlatformConfigForm config={settings.platform} />
          </PanelBody>
        </Panel>
      )}

      {tab === "security" && settings.security && (
        <Panel>
          <PanelHeader title="Security policy" description="Sign-in rules for staff accounts. Every change is a critical audit event." icon={<ShieldCheck />} />
          <PanelBody>
            <SecurityPolicyForm policy={settings.security} />
          </PanelBody>
        </Panel>
      )}
    </>
  );
}
