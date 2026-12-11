import type { ReactNode } from "react";

/** Standard admin page frame: heading row with optional actions, then content. */
export function AdminPage({ title, description, actions, children }: { title: string; description?: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="heading text-3xl sm:text-4xl">{title}</h1>
          {description ? <p className="mt-1.5 max-w-2xl text-smoke">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6 flex flex-col gap-6">{children}</div>
    </div>
  );
}
