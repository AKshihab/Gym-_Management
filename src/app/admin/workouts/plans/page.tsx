import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { WorkoutNav } from "@/components/admin/workout-nav";
import { WorkoutPlanForm } from "@/components/admin/workout-plan-form";
import { Badge } from "@/components/ui/badge";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { Table, TBody, Td, Th, THead, Tr } from "@/components/ui/table";
import { requireRole } from "@/lib/auth/session";
import { listPlans } from "@/lib/data/admin/workouts";
import { saveWorkoutPlan } from "../actions";

const LEVEL: Record<string, string> = { beginner: "Beginner", intermediate: "Intermediate", advanced: "Advanced" };

export default function PlansPage() {
  return (
    <AdminPage title="Workout plans" description="A plan is a weekly schedule. Open one to add exercises day by day.">
      <WorkoutNav current="/admin/workouts/plans" />
      <Suspense fallback={<PanelSkeleton rows={6} />}>
        <List />
      </Suspense>
    </AdminPage>
  );
}

async function List() {
  await requireRole(["admin", "trainer"]);
  const plans = await listPlans();
  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <Panel>
        {plans.length === 0 ? <EmptyState title="No plans yet." body="Create the first one with the form." /> : (
          <Table>
            <THead><Tr><Th>Plan</Th><Th>Level</Th><Th className="text-right">Exercises</Th><Th className="text-right">Members</Th><Th>Website</Th></Tr></THead>
            <TBody>
              {plans.map((p) => (
                <Tr key={p.id}>
                  <Td>
                    <Link href={`/admin/workouts/plans/${p.id}`} className="font-semibold text-chalk hover:underline">{p.name}</Link>
                    {p.goal ? <span className="block text-xs text-smoke">{p.goal}</span> : null}
                  </Td>
                  <Td className="text-ash">{LEVEL[p.level]}</Td>
                  <Td className="text-right">{p.item_count}</Td>
                  <Td className="text-right">{p.active_members}</Td>
                  <Td>{p.is_public ? <Badge tone="info">Shown</Badge> : <Badge tone="muted">Hidden</Badge>}</Td>
                </Tr>
              ))}
            </TBody>
          </Table>
        )}
      </Panel>
      <Panel>
        <PanelHeader title="New plan" description="You'll add the exercises on the next screen." />
        <PanelBody><WorkoutPlanForm action={saveWorkoutPlan.bind(null, null)} submitLabel="Create plan" /></PanelBody>
      </Panel>
    </div>
  );
}
