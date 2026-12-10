import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/** Dashboard surface. Panels are the only rounded containers in the system. */
export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <section className={cn("rounded-panel border border-iron bg-coal", className)}>{children}</section>;
}

export function PanelHeader({
  title,
  description,
  actions,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("flex flex-wrap items-start justify-between gap-3 border-b border-iron px-5 py-4", className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-chalk">{title}</h2>
        {description ? <p className="mt-0.5 text-sm text-smoke">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

export function PanelBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("p-5", className)}>{children}</div>;
}
