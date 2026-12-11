import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { StatCard } from "@/components/admin/stat-card";
import { WorkoutNav } from "@/components/admin/workout-nav";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { listAssignments, listExercises, listPlans } from "@/lib/data/admin/workouts";

export default function WorkoutsPage() {
  return (
    <AdminPage title="Workout management" description="Build weekly plans from the exercise library, assign them, and track members' lifts.">
      <WorkoutNav current="/admin/workouts" />
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <Overview />
      </Suspense>
    </AdminPage>
  );
}

async function Overview() {
  await requireRole(["admin", "trainer"]);
  const [plans, exercises, active] = await Promise.all([listPlans(), listExercises(), listAssignments(true)]);
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Plans" value={plans.length} hint={`${plans.filter((p) => p.is_public).length} on the website`} />
        <StatCard label="Exercises" value={exercises.length} />
        <StatCard label="Members on a plan" value={active.length} />
      </div>
      <Panel>
        <PanelHeader title="Plans" actions={<Link href="/admin/workouts/plans" className="text-sm text-ash hover:text-chalk">All plans</Link>} />
        {plans.length === 0 ? <EmptyState title="No plans yet." body="Create one from the Plans tab." /> : (
          <ul className="divide-y divide-iron">
            {plans.slice(0, 8).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <Link href={`/admin/workouts/plans/${p.id}`} className="font-semibold text-chalk hover:underline">{p.name}</Link>
                <span className="text-sm text-smoke">{p.item_count} exercises, {p.active_members} {p.active_members === 1 ? "member" : "members"}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
