"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Notice } from "@/components/ui/states";

/** A button that asks first, then runs a server action and reports its message or error. */
export function ConfirmButton({
  action,
  label,
  title,
  body,
  confirmLabel,
  variant = "outline",
  size = "sm",
  icon,
}: {
  action: () => Promise<ActionResult>;
  label: string;
  title: string;
  body: ReactNode;
  confirmLabel: string;
  variant?: "primary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md";
  icon?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  return (
    <>
      <Button variant={variant} size={size} onClick={() => { setResult(null); setOpen(true); }}>
        {icon}
        {label}
      </Button>
      <Dialog open={open} onClose={() => !pending && setOpen(false)} title={title} description={body}>
        {result && !result.ok ? (
          <div className="mb-4">
            <Notice tone="error">{result.error}</Notice>
          </div>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await action();
                setResult(r);
                if (r.ok) setOpen(false);
              })
            }
          >
            {pending ? "Working…" : confirmLabel}
          </Button>
        </div>
      </Dialog>
      {result?.ok && result.message ? (
        <p role="status" className="sr-only">
          {result.message}
        </p>
      ) : null}
    </>
  );
}
