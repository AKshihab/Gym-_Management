import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const TONES = {
  neutral: "",
  good: "text-paid",
  warn: "text-partial",
  bad: "text-red-bright",
} as const;

export function StatCard({ label, value, hint, tone = "neutral" }: { label: string; value: ReactNode; hint?: ReactNode; tone?: keyof typeof TONES }) {
  return (
    <div className="rounded-panel border border-iron bg-coal px-5 py-4">
      <p className="text-sm text-smoke">{label}</p>
      <p className={cn("mt-1 text-3xl font-extrabold tabular-nums text-chalk", TONES[tone])}>{value}</p>
      {hint ? <p className="mt-1 text-xs text-smoke">{hint}</p> : null}
    </div>
  );
}
