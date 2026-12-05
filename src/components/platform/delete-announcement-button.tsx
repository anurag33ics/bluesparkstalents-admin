"use client";

import { Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/common/confirm-button";
import { Button } from "@/components/ui/button";
import { deleteAnnouncement } from "@/lib/actions/platform";

export function DeleteAnnouncementButton({ id, title }: { id: string; title: string }) {
  return (
    <ConfirmButton
      trigger={
        <Button variant="ghost" size="icon-lg" aria-label={`Delete ${title}`} className="text-rose-700 hover:bg-rose-50 hover:text-rose-800">
          <Trash2 className="size-4" />
        </Button>
      }
      title="Delete this announcement?"
      description={`"${title}" disappears from every portal straight away. This can't be undone.`}
      confirmLabel="Delete announcement"
      successMessage="Announcement deleted"
      onConfirm={() => deleteAnnouncement(id)}
    />
  );
}
