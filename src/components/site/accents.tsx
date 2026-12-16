import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = { plain: "text-chalk", red: "text-red-bright", onLight: "text-red-deep" };

/** Small spaced label above a title. */
export function Eyebrow({ children, tone = "red", className }: { children: ReactNode; tone?: keyof typeof tones; className?: string }) {
  return <p className={cn("text-xs font-bold uppercase tracking-[3px]", tones[tone], className)}>{children}</p>;
}

/** The red half of a two-tone title. */
export function Accent({ children }: { children: ReactNode }) {
  return <em className="not-italic text-red">{children}</em>;
}

export function UnderLink({ href, children, className }: { href: ComponentProps<typeof Link>["href"]; children: ReactNode; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 border-b border-red pb-2 text-[13px] font-bold uppercase tracking-wide text-chalk transition-colors hover:border-current",
        className,
      )}
    >
      {children}
      <ArrowUpRight className="size-4" aria-hidden />
    </Link>
  );
}
