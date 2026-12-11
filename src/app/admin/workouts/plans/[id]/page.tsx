import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { AssignWorkoutDialog } from "@/components/admin/assign-workout-dialog";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ScheduleEditor } from "@/components/admin/schedule-editor";
import { WorkoutNav } from "@/components/admin/workout-nav";
import { WorkoutPlanForm } from "@/components/admin/workout-plan-form";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { getPlan, listExercises, memberOptions, trainerOptions } from "@/lib/data/admin/workouts";
import { todayInDhaka } from "@/lib/domain/membership";
import { deleteWorkoutPlan, saveWorkoutPlan } from "../../actions";

export default function PlanPage({ params }: PageProps<"/admin/workouts/plans/[id]">) {
  return (
    <Suspense fallback={<div className="p-6"><PanelSkeleton rows={8} /></div>}>
      <Editor params={params} />
    </Suspense>
  );
}

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  await requireRole(["admin", "trainer"]);
  const { id } = await params;
  const [found, exercises, members, trainers] = await Promise.all([getPlan(id), listExercises(), memberOptions(), trainerOptions()]);
  if (!found) notFound();
  const { plan, items } = found;
  return (
    <AdminPage
      title={plan.name}
      description={plan.goal ?? "Weekly schedule"}
      actions={
        <>
          <AssignWorkoutDialog
            planId={id}
            today={todayInDhaka()}
            label="Assign to a member"
            members={members.map((m) => ({ id: m.id, label: `${m.full_name} (${m.member_code})` }))}
            plans={[{ id, label: plan.name }]}
            trainers={trainers.map((t) => ({ id: t.id, label: t.full_name }))}
          />
          <ConfirmButton action={deleteWorkoutPlan.bind(null, id)} variant="danger" label="Delete plan" title={`Delete ${plan.name}?`} body="Its schedule is deleted. Plans members are still following can't be deleted." confirmLabel="Delete plan" />
        </>
      }
    >
      <WorkoutNav current="/admin/workouts/plans" />
      <ScheduleEditor planId={id} items={items} exercises={exercises} />
      <Panel>
        <PanelHeader title="Plan details" />
        <PanelBody>
          <WorkoutPlanForm action={saveWorkoutPlan.bind(null, id)} submitLabel="Save plan" values={{ name: plan.name, goal: plan.goal, level: plan.level, description: plan.description, is_public: plan.is_public, summary: plan.summary, image_url: plan.image_url }} />
        </PanelBody>
      </Panel>
    </AdminPage>
  );
}
