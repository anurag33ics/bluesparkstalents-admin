"use client";

import { Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/common/confirm-button";
import { Button } from "@/components/ui/button";
import { deleteRole } from "@/lib/actions/roles";
import type { StaffRole } from "@/lib/types";

export function DeleteRoleButton({ role }: { role: StaffRole }) {
  return (
    <ConfirmButton
      trigger={
        <Button variant="ghost" size="lg" className="text-rose-700 hover:bg-rose-50 hover:text-rose-800" disabled={role.memberCount > 0}>
          <Trash2 /> Delete
        </Button>
      }
      title={`Delete the ${role.name} role?`}
      description="The role and its permissions are removed. This is recorded in the activity log and can't be undone."
      confirmLabel="Delete role"
      successMessage={`${role.name} deleted`}
      onConfirm={() => deleteRole(role.id)}
    />
  );
}
