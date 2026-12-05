"use client";

import { useTransition, type ReactNode } from "react";
import { LoaderCircle, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";

export function SignOutButton({ children = "Sign out", variant = "outline" }: { children?: ReactNode; variant?: "outline" | "default" }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button variant={variant} size="lg" disabled={pending} onClick={() => startTransition(() => signOut())}>
      {pending ? <LoaderCircle className="animate-spin" /> : <LogOut />}
      {children}
    </Button>
  );
}
