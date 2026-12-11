"use client";

import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/states";

export default function PortalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4">
      <Notice tone="error">This page didn&apos;t load. Check your connection and try again.</Notice>
      <Button variant="outline" onClick={reset}>Try again</Button>
    </div>
  );
}
