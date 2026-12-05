"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RetryButton({ label = "Try again" }: { label?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button variant="outline" size="lg" disabled={pending} onClick={() => startTransition(() => router.refresh())}>
      {pending ? <LoaderCircle className="animate-spin" /> : <RotateCw />}
      {label}
    </Button>
  );
}
