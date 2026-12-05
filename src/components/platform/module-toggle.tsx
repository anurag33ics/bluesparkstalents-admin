"use client";

import { useOptimistic, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { setModuleEnabled } from "@/lib/actions/platform";
import type { PlatformModule } from "@/lib/types";

/** Optimistic on/off switch; reverts and explains if the API refuses. */
export function ModuleToggle({ module }: { module: PlatformModule }) {
  const [pending, startTransition] = useTransition();
  const [enabled, setEnabled] = useOptimistic(module.enabled);

  return (
    <span className="inline-flex items-center gap-2">
      {pending && <LoaderCircle className="size-4 animate-spin text-brand-600" aria-hidden />}
      <Switch
        checked={enabled}
        aria-label={`${module.name}: ${enabled ? "on" : "off"}`}
        disabled={pending}
        onCheckedChange={(checked) =>
          startTransition(async () => {
            setEnabled(checked);
            const result = await setModuleEnabled(module.key, checked);
            if (!result.ok) toast.error(`Couldn't change ${module.name}`, result.error.message);
            else toast.success(`${module.name} turned ${checked ? "on" : "off"}`, checked ? "It's available again straight away." : "Users see it as unavailable until you turn it back on.");
          })
        }
      />
    </span>
  );
}
