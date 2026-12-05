"use client";

import { useState, type ReactElement } from "react";
import { useFormik } from "formik";
import { LoaderCircle } from "lucide-react";
import { FormAlert, FormField, NativeSelect, controlClass } from "@/components/common/form-field";
import { useConsole } from "@/components/shell/console-context";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { saveAnnouncement } from "@/lib/actions/platform";
import { isoToZoned, zonedToIso } from "@/lib/format";
import { audienceLabels, toneLabels } from "@/lib/labels";
import { announcementSchema } from "@/lib/schemas";
import type { Announcement } from "@/lib/types";
import { announcementAudiences, announcementTones } from "@/lib/types";

type Values = {
  title: string;
  body: string;
  audience: Announcement["audience"];
  tone: Announcement["tone"];
  published: boolean;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
};

/** Create or edit an announcement. Times are entered in the admin's own time zone. */
export function AnnouncementDialog({ announcement, trigger, now }: { announcement?: Announcement; trigger: ReactElement; now: number }) {
  const { timeZone } = useConsole();
  const [open, setOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const start = isoToZoned(announcement?.startsAt ?? new Date(now).toISOString(), timeZone);
  const end = announcement?.endsAt ? isoToZoned(announcement.endsAt, timeZone) : { date: "", time: "" };

  const form = useFormik<Values>({
    initialValues: {
      title: announcement?.title ?? "",
      body: announcement?.body ?? "",
      audience: announcement?.audience ?? "everyone",
      tone: announcement?.tone ?? "info",
      published: announcement?.published ?? true,
      startDate: start.date,
      startTime: start.time,
      endDate: end.date,
      endTime: end.time || "23:59",
    },
    enableReinitialize: true,
    validate: async (values) => {
      try {
        await announcementSchema.validate(toInput(values), { abortEarly: false });
        return {};
      } catch (error) {
        const errors: Record<string, string> = {};
        for (const issue of (error as { inner: { path?: string; message: string }[] }).inner ?? []) {
          const key = issue.path === "startsAt" ? "startDate" : issue.path === "endsAt" ? "endDate" : issue.path;
          if (key && !errors[key]) errors[key] = issue.message;
        }
        return errors;
      }
    },
    onSubmit: async (values, helpers) => {
      setFormError(null);
      const result = await saveAnnouncement(announcement?.id ?? null, toInput(values));
      if (!result.ok) {
        setFormError(result.error.message);
        return;
      }
      toast.success(announcement ? "Announcement updated" : values.published ? "Announcement published" : "Draft saved");
      setOpen(false);
      helpers.resetForm();
    },
  });

  function toInput(values: Values) {
    return {
      title: values.title,
      body: values.body,
      audience: values.audience,
      tone: values.tone,
      published: values.published,
      startsAt: values.startDate && values.startTime ? zonedToIso(values.startDate, values.startTime, timeZone) : "",
      endsAt: values.endDate ? zonedToIso(values.endDate, values.endTime || "23:59", timeZone) : null,
    };
  }

  const error = (field: keyof Values) => (form.touched[field] || form.submitCount > 0) && form.errors[field];

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setFormError(null);
          form.resetForm();
        }
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-ink-900">{announcement ? "Edit announcement" : "New announcement"}</DialogTitle>
          <DialogDescription>Shown as a banner in the portals of the audience you pick, between the start and end times.</DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={form.handleSubmit} className="space-y-4">
          <FormAlert message={formError} />
          <FormField id="ann-title" label="Title" required error={error("title")}>
            <input id="ann-title" name="title" value={form.values.title} onChange={form.handleChange} onBlur={form.handleBlur} maxLength={90} className={controlClass} />
          </FormField>
          <FormField id="ann-body" label="Message" required error={error("body")} hint={`${form.values.body.length}/600`}>
            <textarea
              id="ann-body"
              name="body"
              rows={3}
              maxLength={600}
              value={form.values.body}
              onChange={form.handleChange}
              onBlur={form.handleBlur}
              className={`${controlClass} h-auto py-2`}
            />
          </FormField>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="ann-audience" label="Audience">
              <NativeSelect id="ann-audience" name="audience" value={form.values.audience} onChange={form.handleChange}>
                {announcementAudiences.map((audience) => (
                  <option key={audience} value={audience}>
                    {audienceLabels[audience]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <FormField id="ann-tone" label="Style">
              <NativeSelect id="ann-tone" name="tone" value={form.values.tone} onChange={form.handleChange}>
                {announcementTones.map((tone) => (
                  <option key={tone} value={tone}>
                    {toneLabels[tone]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="ann-start" label="Starts" required error={error("startDate")}>
              <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
                <input id="ann-start" type="date" name="startDate" value={form.values.startDate} onChange={form.handleChange} className={controlClass} />
                <input aria-label="Start time" type="time" name="startTime" value={form.values.startTime} onChange={form.handleChange} className={controlClass} />
              </div>
            </FormField>
            <FormField id="ann-end" label="Ends" error={error("endDate")} hint="Leave empty to keep it up until you remove it.">
              <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
                <input id="ann-end" type="date" name="endDate" value={form.values.endDate} onChange={form.handleChange} className={controlClass} />
                <input aria-label="End time" type="time" name="endTime" value={form.values.endTime} onChange={form.handleChange} className={controlClass} />
              </div>
            </FormField>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl bg-canvas p-3">
            <Checkbox id="ann-published" checked={form.values.published} onCheckedChange={(checked) => form.setFieldValue("published", checked === true)} className="mt-0.5" />
            <Label htmlFor="ann-published" className="cursor-pointer flex-col items-start gap-0.5">
              <span className="text-[13px] font-semibold text-ink-900">Publish</span>
              <span className="text-xs font-normal text-muted-foreground">Unpublished announcements are saved as drafts and never shown.</span>
            </Label>
          </div>
          <p className="text-xs text-muted-foreground">Times are in {timeZone}.</p>
          <DialogFooter>
            <Button type="button" variant="outline" size="lg" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="lg" disabled={form.isSubmitting}>
              {form.isSubmitting && <LoaderCircle className="animate-spin" />}
              {announcement ? "Save changes" : form.values.published ? "Publish" : "Save draft"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
