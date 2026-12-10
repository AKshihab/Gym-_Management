import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export type Tone = "neutral" | "paid" | "partial" | "due" | "info" | "muted";

const tones: Record<Tone, string> = {
  neutral: "border-steel text-ash",
  paid: "border-paid/40 bg-paid/10 text-paid",
  partial: "border-partial/40 bg-partial/10 text-partial",
  due: "border-red/50 bg-red/10 text-red-bright",
  info: "border-chalk/30 bg-chalk/5 text-chalk",
  muted: "border-iron bg-iron text-smoke",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-xs border px-2 text-xs font-semibold whitespace-nowrap",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
