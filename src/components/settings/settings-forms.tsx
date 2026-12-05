"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useFormik, type FormikErrors, type FormikTouched } from "formik";
import { LoaderCircle, Save } from "lucide-react";
import { FormAlert, FormField, NativeSelect, controlClass } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { updateNotificationPreferences, updatePlatformConfig, updateProfile, updateSecurityPolicy } from "@/lib/actions/platform";
import type { ApiResult } from "@/lib/api/result";
import { notificationTopicMeta } from "@/lib/labels";
import { notificationPreferencesSchema, platformConfigSchema, profileSchema, securityPolicySchema } from "@/lib/schemas";
import type { NotificationPreferences, PlatformConfig, ProfileInput, SecurityPolicy } from "@/lib/types";
import { notificationTopics } from "@/lib/types";

/* Shared ------------------------------------------------------------------------ */

function useTimeZones(current: string) {
  return useMemo(() => {
    const zones = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
    return zones.includes(current) ? zones : [current, ...zones];
  }, [current]);
}

function SaveBar({ dirty, submitting, error }: { dirty: boolean; submitting: boolean; error: string | null }) {
  return (
    <div className="space-y-3 border-t border-border/70 pt-4">
      <FormAlert message={error} />
      <div className="flex items-center justify-end gap-3">
        {dirty && <span className="text-xs text-muted-foreground">You have unsaved changes</span>}
        <Button type="submit" size="lg" disabled={!dirty || submitting}>
          {submitting ? <LoaderCircle className="animate-spin" /> : <Save />}
          Save changes
        </Button>
      </div>
    </div>
  );
}

function SwitchRow({ id, label, description, checked, onChange, children }: { id: string; label: string; description: string; checked: boolean; onChange: (checked: boolean) => void; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-border/80 p-4">
      <div className="flex items-start justify-between gap-4">
        <label htmlFor={id} className="cursor-pointer">
          <span className="block text-[13.5px] font-semibold text-ink-900">{label}</span>
          <span className="block text-xs text-muted-foreground">{description}</span>
        </label>
        <Switch id={id} checked={checked} onCheckedChange={onChange} />
      </div>
      {children}
    </div>
  );
}

/** Formik wiring every settings form shares: submit through an action, surface API errors, toast on success. */
function useSettingsForm<T extends object>(initialValues: T, schema: { validate: (value: unknown, options: object) => Promise<unknown> }, action: (values: T) => Promise<ApiResult<unknown>>, success: string) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useFormik<T>({
    initialValues,
    enableReinitialize: true,
    validate: async (values) => {
      try {
        await schema.validate(values, { abortEarly: false });
        return {};
      } catch (error) {
        const errors: Record<string, string> = {};
        for (const issue of (error as { inner?: { path?: string; message: string }[] }).inner ?? []) {
          const key = issue.path?.replace(/\[\d+\]$/, "");
          if (key && !errors[key]) errors[key] = issue.message;
        }
        return errors as FormikErrors<T>;
      }
    },
    onSubmit: async (values, helpers) => {
      setFormError(null);
      const result = await action(values);
      if (!result.ok) {
        if (result.error.fieldErrors) helpers.setErrors(result.error.fieldErrors as FormikErrors<T>);
        setFormError(result.error.message);
        return;
      }
      toast.success(success);
      helpers.resetForm({ values });
    },
  });
  const error = (field: keyof T & string) =>
    ((form.touched as FormikTouched<Record<string, unknown>>)[field] || form.submitCount > 0) && (form.errors as Record<string, string | undefined>)[field];
  return { form, formError, error };
}

/* Profile ------------------------------------------------------------------------ */

export function ProfileForm({ profile }: { profile: ProfileInput & { email: string } }) {
  const { email, ...initial } = profile;
  const { form, formError, error } = useSettingsForm<ProfileInput>(initial, profileSchema, updateProfile, "Profile saved");
  const zones = useTimeZones(form.values.timeZone);
  const input = (name: keyof ProfileInput) => ({
    id: `profile-${name}`,
    name,
    value: form.values[name],
    onChange: form.handleChange,
    onBlur: form.handleBlur,
    "aria-invalid": Boolean(error(name)),
    className: controlClass,
  });

  return (
    <form noValidate onSubmit={form.handleSubmit} className="max-w-2xl space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="profile-firstName" label="First name" required error={error("firstName")}>
          <input {...input("firstName")} />
        </FormField>
        <FormField id="profile-lastName" label="Last name" required error={error("lastName")}>
          <input {...input("lastName")} />
        </FormField>
      </div>
      <FormField id="profile-email" label="Email" hint="Your sign-in email. Ask another Super Admin to change it.">
        <input id="profile-email" value={email} disabled className={controlClass} />
      </FormField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="profile-title" label="Job title" error={error("title")}>
          <input {...input("title")} />
        </FormField>
        <FormField id="profile-phone" label="Phone" error={error("phone")}>
          <input {...input("phone")} type="tel" />
        </FormField>
      </div>
      <FormField id="profile-timeZone" label="Time zone" error={error("timeZone")} hint="Dates and times in the console use this zone.">
        <NativeSelect id="profile-timeZone" name="timeZone" value={form.values.timeZone} onChange={form.handleChange}>
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {zone.replace(/_/g, " ")}
            </option>
          ))}
        </NativeSelect>
      </FormField>
      <SaveBar dirty={form.dirty} submitting={form.isSubmitting} error={formError} />
    </form>
  );
}

/* Notifications -------------------------------------------------------------------- */

export function NotificationsForm({ preferences }: { preferences: NotificationPreferences }) {
  const { form, formError } = useSettingsForm<NotificationPreferences>(preferences, notificationPreferencesSchema, updateNotificationPreferences, "Notification preferences saved");

  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-4">
      <div className="relative overflow-x-auto rounded-xl border border-border/80">
        <table className="w-full min-w-120 text-left text-[13px]">
          <caption className="sr-only">Notification preferences by topic and channel</caption>
          <thead className="bg-canvas text-xs text-slate-500">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">Topic</th>
              <th scope="col" className="w-24 px-4 py-2.5 text-center font-semibold">Email</th>
              <th scope="col" className="w-24 px-4 py-2.5 text-center font-semibold">In console</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {notificationTopics.map((topic) => (
              <tr key={topic}>
                <th scope="row" className="px-4 py-3 font-normal">
                  <span className="block font-semibold text-ink-900">{notificationTopicMeta[topic].label}</span>
                  <span className="block text-xs text-muted-foreground">{notificationTopicMeta[topic].description}</span>
                </th>
                {(["email", "inApp"] as const).map((channel) => (
                  <td key={channel} className="px-4 py-3 text-center">
                    <Checkbox
                      aria-label={`${notificationTopicMeta[topic].label} by ${channel === "email" ? "email" : "in console"}`}
                      checked={form.values[topic][channel]}
                      onCheckedChange={(checked) => form.setFieldValue(`${topic}.${channel}`, checked === true)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <SaveBar dirty={form.dirty} submitting={form.isSubmitting} error={formError} />
    </form>
  );
}

/* Platform configuration ---------------------------------------------------------------- */

export function PlatformConfigForm({ config }: { config: PlatformConfig }) {
  const { form, formError, error } = useSettingsForm<PlatformConfig>(config, platformConfigSchema, updatePlatformConfig, "Platform configuration saved");
  const zones = useTimeZones(form.values.defaultTimeZone);
  const toggle = (name: keyof PlatformConfig) => (checked: boolean) => form.setFieldValue(name, checked);

  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-6">
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField id="cfg-name" label="Platform name" required error={error("platformName")}>
          <input id="cfg-name" name="platformName" value={form.values.platformName} onChange={form.handleChange} onBlur={form.handleBlur} className={controlClass} />
        </FormField>
        <FormField id="cfg-tz" label="Default time zone" error={error("defaultTimeZone")} hint="Used for reports, schedules and new accounts.">
          <NativeSelect id="cfg-tz" name="defaultTimeZone" value={form.values.defaultTimeZone} onChange={form.handleChange}>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone.replace(/_/g, " ")}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField id="cfg-email" label="Support email" required error={error("supportEmail")}>
          <input id="cfg-email" name="supportEmail" type="email" value={form.values.supportEmail} onChange={form.handleChange} onBlur={form.handleBlur} className={controlClass} />
        </FormField>
        <FormField id="cfg-phone" label="Support phone" error={error("supportPhone")}>
          <input id="cfg-phone" name="supportPhone" type="tel" value={form.values.supportPhone} onChange={form.handleChange} onBlur={form.handleBlur} className={controlClass} />
        </FormField>
      </section>

      <section className="space-y-3">
        <h3 className="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">Registration and reviews</h3>
        <SwitchRow id="cfg-candidates" label="Candidate registration" description="New candidates can sign up on the website." checked={form.values.candidateRegistration} onChange={toggle("candidateRegistration")} />
        <SwitchRow id="cfg-employers" label="Employer registration" description="New companies can sign up for the employer portal." checked={form.values.employerRegistration} onChange={toggle("employerRegistration")} />
        <SwitchRow
          id="cfg-approval"
          label="Approve employers before they search"
          description="New companies wait in Approvals until an admin approves them."
          checked={form.values.employerApprovalRequired}
          onChange={toggle("employerApprovalRequired")}
        />
        <FormField id="cfg-sla" label="Verification review target (hours)" error={error("verificationSlaHours")} hint="Submissions older than this raise a backlog alert." className="max-w-xs">
          <input id="cfg-sla" name="verificationSlaHours" type="number" min={4} max={240} value={form.values.verificationSlaHours} onChange={form.handleChange} onBlur={form.handleBlur} className={controlClass} />
        </FormField>
      </section>

      <section className="space-y-3">
        <h3 className="text-[11px] font-bold tracking-[0.12em] text-slate-500 uppercase">Maintenance</h3>
        <SwitchRow
          id="cfg-maintenance"
          label="Maintenance mode"
          description="Candidates and employers see the message below instead of their portals. The admin console stays available."
          checked={form.values.maintenanceMode}
          onChange={toggle("maintenanceMode")}
        >
          {form.values.maintenanceMode && (
            <FormField id="cfg-maintenance-message" label="Message for visitors" required error={error("maintenanceMessage")} className="mt-4">
              <textarea
                id="cfg-maintenance-message"
                name="maintenanceMessage"
                rows={2}
                maxLength={240}
                value={form.values.maintenanceMessage}
                onChange={form.handleChange}
                onBlur={form.handleBlur}
                className={`${controlClass} h-auto py-2`}
              />
            </FormField>
          )}
        </SwitchRow>
      </section>

      <SaveBar dirty={form.dirty} submitting={form.isSubmitting} error={formError} />
    </form>
  );
}

/* Security policy ---------------------------------------------------------------------- */

type SecurityValues = Omit<SecurityPolicy, "ipAllowlist"> & { ipAllowlist: string };

export function SecurityPolicyForm({ policy }: { policy: SecurityPolicy }) {
  const toPolicy = (values: SecurityValues): SecurityPolicy => ({
    ...values,
    sessionTimeoutMinutes: Number(values.sessionTimeoutMinutes),
    passwordMinLength: Number(values.passwordMinLength),
    maxLoginAttempts: Number(values.maxLoginAttempts),
    ipAllowlist: values.ipAllowlist.split(/[\s,]+/).map((item) => item.trim()).filter(Boolean),
  });
  const { form, formError, error } = useSettingsForm<SecurityValues>(
    { ...policy, ipAllowlist: policy.ipAllowlist.join("\n") },
    { validate: (value, options) => securityPolicySchema.validate(toPolicy(value as SecurityValues), options) },
    (values) => updateSecurityPolicy(toPolicy(values)),
    "Security policy saved"
  );
  const number = (name: "sessionTimeoutMinutes" | "passwordMinLength" | "maxLoginAttempts", min: number, max: number) => ({
    id: `sec-${name}`,
    name,
    type: "number",
    min,
    max,
    value: form.values[name],
    onChange: form.handleChange,
    onBlur: form.handleBlur,
    className: controlClass,
  });

  return (
    <form noValidate onSubmit={form.handleSubmit} className="space-y-6">
      <SwitchRow
        id="sec-mfa"
        label="Require two-factor authentication for staff"
        description="Staff must confirm every sign-in with an authenticator app. Enforced by the auth service."
        checked={form.values.requireStaffMfa}
        onChange={(checked) => form.setFieldValue("requireStaffMfa", checked)}
      />
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <FormField id="sec-sessionTimeoutMinutes" label="Session timeout (minutes)" error={error("sessionTimeoutMinutes")} hint="Without “Keep me signed in”.">
          <input {...number("sessionTimeoutMinutes", 15, 1440)} />
        </FormField>
        <FormField id="sec-passwordMinLength" label="Minimum password length" error={error("passwordMinLength")}>
          <input {...number("passwordMinLength", 10, 64)} />
        </FormField>
        <FormField id="sec-maxLoginAttempts" label="Failed sign-ins before lockout" error={error("maxLoginAttempts")} hint="Locks the account for 15 minutes.">
          <input {...number("maxLoginAttempts", 3, 20)} />
        </FormField>
      </section>
      <FormField
        id="sec-ipAllowlist"
        label="Admin console IP allowlist"
        error={error("ipAllowlist")}
        hint="One IPv4 address or CIDR range per line. Leave empty to allow any network. Your current network must be included."
      >
        <textarea
          id="sec-ipAllowlist"
          name="ipAllowlist"
          rows={4}
          value={form.values.ipAllowlist}
          onChange={form.handleChange}
          onBlur={form.handleBlur}
          placeholder={"203.0.113.0/24\n198.51.100.7"}
          className={`${controlClass} h-auto py-2 font-mono text-[13px]`}
        />
      </FormField>
      <SaveBar dirty={form.dirty} submitting={form.isSubmitting} error={formError} />
    </form>
  );
}
