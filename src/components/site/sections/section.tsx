import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page-width wrapper shared by the public sections. */
export function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1440px] px-5 sm:px-8", className)}>{children}</div>;
}

export function SectionTitle({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn("reveal-rise heading text-4xl sm:text-5xl", className)}>
      <span>{children}</span>
    </h2>
  );
}
