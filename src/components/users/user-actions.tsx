"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CircleCheck, Eye, KeyRound, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useConsole } from "@/components/shell/console-context";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { StaffRole, UserDetail, UserRow } from "@/lib/types";
import { DeleteUserDialog, RoleDialog, StatusDialog } from "./user-dialogs";
import { UserFormDialog } from "./user-form-dialog";

type Dialog = "edit" | "status" | "role" | "delete" | null;

/**
 * Every action on an account, for a table row (menu) or the detail page
 * (buttons). Items a role can't use are hidden or disabled; the API enforces.
 */
export function UserActions({
  user,
  roles,
  variant = "menu",
}: {
  user: UserRow | UserDetail;
  roles: StaffRole[];
  variant?: "menu" | "buttons";
}) {
  const router = useRouter();
  const { session, can } = useConsole();
  const [dialog, setDialog] = useState<Dialog>(null);

  const self = user.id === session.user.id;
  const protectedTarget = user.role?.key === "super_admin" && !session.superAdmin;
  const manage = can("users.manage") && !protectedTarget;
  const activate = user.status !== "active";
  const close = (open: boolean) => !open && setDialog(null);

  const dialogs = (
    <>
      <UserFormDialog mode={{ kind: "edit", user }} open={dialog === "edit"} onOpenChange={close} />
      <StatusDialog user={user} activate={activate} open={dialog === "status"} onOpenChange={close} />
      {user.accountType === "staff" && <RoleDialog user={user} currentRole={user.role} roles={roles} open={dialog === "role"} onOpenChange={close} />}
      <DeleteUserDialog user={user} open={dialog === "delete"} onOpenChange={close} onDeleted={variant === "buttons" ? () => router.replace("/users") : undefined} />
    </>
  );

  if (variant === "buttons") {
    return (
      <>
        {manage && (
          <Button variant="outline" size="lg" onClick={() => setDialog("edit")}>
            <Pencil /> Edit
          </Button>
        )}
        {manage && user.accountType === "staff" && !self && (
          <Button variant="outline" size="lg" onClick={() => setDialog("role")}>
            <KeyRound /> Change role
          </Button>
        )}
        {manage && !self && (
          <Button
            variant="outline"
            size="lg"
            onClick={() => setDialog("status")}
            className={activate ? undefined : "text-rose-700 hover:bg-rose-50 hover:text-rose-800"}
          >
            {activate ? <CircleCheck /> : <Ban />}
            {activate ? "Activate" : "Deactivate"}
          </Button>
        )}
        {can("users.delete") && !protectedTarget && !self && (
          <Button variant="outline" size="lg" onClick={() => setDialog("delete")} className="text-rose-700 hover:bg-rose-50 hover:text-rose-800">
            <Trash2 /> Delete
          </Button>
        )}
        {dialogs}
      </>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="ghost" size="icon-lg" aria-label={`Actions for ${user.firstName} ${user.lastName}`} />}>
          <MoreHorizontal className="size-4.5" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52 p-1.5">
          <DropdownMenuItem className="py-1.5" onClick={() => router.push(`/users/${user.id}`)}>
            <Eye /> View details
          </DropdownMenuItem>
          {manage && (
            <DropdownMenuItem className="py-1.5" onClick={() => setDialog("edit")}>
              <Pencil /> Edit profile
            </DropdownMenuItem>
          )}
          {manage && user.accountType === "staff" && !self && (
            <DropdownMenuItem className="py-1.5" onClick={() => setDialog("role")}>
              <KeyRound /> Change role
            </DropdownMenuItem>
          )}
          {manage && !self && (
            <DropdownMenuItem className="py-1.5" onClick={() => setDialog("status")}>
              {activate ? <CircleCheck /> : <Ban />}
              {activate ? "Activate" : "Deactivate"}
            </DropdownMenuItem>
          )}
          {can("users.delete") && !protectedTarget && !self && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" className="py-1.5" onClick={() => setDialog("delete")}>
                <Trash2 /> Delete account
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {dialogs}
    </>
  );
}
