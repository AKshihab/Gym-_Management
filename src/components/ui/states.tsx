import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Shown when a list has nothing in it: says what goes here and offers the action that fills it. */
export function EmptyState({
  title,
  body,
  action,
  className,
}: {
  title: string;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-start gap-2 px-5 py-10", className)}>
      <p className="font-semibold text-chalk">{title}</p>
      {body ? <p className="measure text-sm text-smoke">{body}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xs bg-iron/70", className)} aria-hidden />;
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="Loading"
      className={cn("inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent", className)}
    />
  );
}

/** Generic loading block for streamed dashboard sections. */
export function PanelSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="rounded-panel border border-iron bg-coal p-5">
      <Skeleton className="mb-5 h-5 w-40" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full" />
        ))}
      </div>
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "warn" | "error" | "success"; children: ReactNode }) {
  const tones = {
    info: "border-chalk/20 bg-chalk/5 text-ash",
    warn: "border-partial/40 bg-partial/10 text-partial",
    error: "border-red/50 bg-red/10 text-red-bright",
    success: "border-paid/40 bg-paid/10 text-paid",
  } as const;
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("rounded-xs border px-4 py-3 text-sm", tones[tone])}>
      {children}
    </div>
  );
}
