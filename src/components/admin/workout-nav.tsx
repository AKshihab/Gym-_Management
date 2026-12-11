import Link from "next/link";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/admin/workouts", label: "Overview" },
  { href: "/admin/workouts/plans", label: "Plans" },
  { href: "/admin/workouts/exercises", label: "Exercise library" },
  { href: "/admin/workouts/assignments", label: "Assignments" },
  { href: "/admin/workouts/progress", label: "Progress" },
] as const;

export function WorkoutNav({ current }: { current: (typeof LINKS)[number]["href"] }) {
  return (
    <nav aria-label="Workout sections" className="flex gap-1 overflow-x-auto border-b border-iron">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={current === l.href ? "page" : undefined} className={cn("-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors", current === l.href ? "border-red text-chalk" : "border-transparent text-smoke hover:text-chalk")}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
