import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Page-width wrapper shared by the public sections. */
export function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("mx-auto w-full max-w-[1228px] px-5 sm:px-6", className)}>{children}</div>;
}

export function SectionTitle({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cn("reveal-rise display text-[clamp(2.5rem,5vw,3.9rem)]", className)}>
      <span>{children}</span>
    </h2>
  );
}
