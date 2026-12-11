import { Suspense } from "react";
import { ProgressChart } from "@/components/admin/progress-chart";
import { ProgressLogForm } from "@/components/admin/progress-log-form";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { portalProgress, portalWorkout } from "@/lib/data/portal";
import { todayInDhaka } from "@/lib/domain/membership";
import { bestLiftSeries, groupByDay, weekdayOf } from "@/lib/domain/workouts";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { addMyProgressLog } from "../actions";

export default function PortalWorkout() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading text-3xl sm:text-4xl">Workout</h1>
        <p className="mt-1 text-smoke">Your week, and the lifts you&apos;ve logged.</p>
      </div>
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Plan />
      </Suspense>
    </div>
  );
}

async function Plan() {
  const session = await requireRole(["member"], "/portal/login");
  const memberId = session.memberId!;
  const today = todayInDhaka();
  const [workout, { logs, exercises }] = await Promise.all([portalWorkout(memberId), portalProgress(memberId)]);
  const todayNo = weekdayOf(today);
  const lifted = [...new Map(logs.filter((l) => l.exercise_id && l.weight_kg !== null).map((l) => [l.exercise_id!, l.exercise_name ?? "Exercise"])).entries()];
  const first = lifted[0];
  const series = first ? bestLiftSeries(logs, first[0]) : [];

  return (
    <>
      {!workout ? (
        <Panel><EmptyState title="No workout plan yet." body="Ask a trainer to set one up for you." /></Panel>
      ) : (
        <Panel>
          <PanelHeader title={workout.planName} description={`From ${formatDate(workout.startDate)}${workout.endDate ? ` to ${formatDate(workout.endDate)}` : ""}${workout.trainerName ? `, with ${workout.trainerName}` : ""}`} />
          <PanelBody className="flex flex-col gap-4">
            {workout.notes ? <p className="text-ash">{workout.notes}</p> : null}
            <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {groupByDay(workout.items).map((d) => (
                <li key={d.day} className={cn("rounded-panel border p-4", d.day === todayNo ? "border-red/60" : "border-iron")}>
                  <p className="flex items-center justify-between font-semibold text-chalk">
                    {d.label}
                    {d.day === todayNo ? <span className="text-xs font-semibold text-red-bright">Today</span> : null}
                  </p>
                  {d.items.length === 0 ? <p className="mt-2 text-sm text-smoke">Rest day</p> : (
                    <ul className="mt-2 flex flex-col gap-1.5 text-sm">
                      {d.items.map((i) => (
                        <li key={i.id}>
                          <span className="flex justify-between gap-3"><span className="text-ash">{i.exercise.name}</span><span className="whitespace-nowrap text-smoke">{i.sets} × {i.reps}</span></span>
                          {i.notes ? <span className="block text-xs text-smoke">{i.notes}</span> : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          </PanelBody>
        </Panel>
      )}

      <Panel>
        <PanelHeader title="Log a workout" description="Write down what you lifted to track your progress." />
        <PanelBody><ProgressLogForm memberId={memberId} exercises={exercises} today={today} action={addMyProgressLog} /></PanelBody>
      </Panel>

      {first && series.length > 0 ? (
        <Panel>
          <PanelHeader title={`Best lift: ${first[1]}`} />
          <PanelBody><ProgressChart data={series} exercise={first[1]} /></PanelBody>
        </Panel>
      ) : null}
    </>
  );
}
