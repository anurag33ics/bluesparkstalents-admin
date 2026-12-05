"use client";

import { useEffect } from "react";
import { ServerCrash, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { Panel } from "@/components/common/panel";

export default function PortalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Panel>
      <EmptyState
        icon={ServerCrash}
        title="This page couldn't load"
        description="Something went wrong on our side. Try again, and contact support if it keeps happening."
        action={
          <Button size="lg" onClick={reset}>
            <RotateCw />
            Try again
          </Button>
        }
      />
    </Panel>
  );
}
