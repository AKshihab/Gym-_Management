import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { ExerciseForm } from "@/components/admin/exercise-form";
import { WorkoutNav } from "@/components/admin/workout-nav";
import { Panel } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { listExercises, type ExerciseCategory } from "@/lib/data/admin/workouts";
import { cn } from "@/lib/utils";
import { EXERCISE_CATEGORIES, EXERCISE_CATEGORY_LABEL } from "@/lib/validation/schemas";
import { deleteExercise, saveExercise } from "../actions";

export default function ExercisesPage({ searchParams }: PageProps<"/admin/workouts/exercises">) {
  return (
    <AdminPage title="Exercise library" description="The building blocks for every plan." actions={<ExerciseForm mode="create" action={saveExercise.bind(null, null)} />}>
      <WorkoutNav current="/admin/workouts/exercises" />
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Library({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(["admin", "trainer"]);
  const sp = await searchParams;
  const cat = typeof sp.category === "string" && (EXERCISE_CATEGORIES as readonly string[]).includes(sp.category) ? (sp.category as ExerciseCategory) : undefined;
  const exercises = await listExercises(cat);
  const chip = (active: boolean) => cn("inline-flex h-8 shrink-0 items-center rounded-xs border px-3 text-sm font-semibold", active ? "border-chalk bg-chalk text-ink" : "border-steel text-ash hover:border-smoke hover:text-chalk");
  return (
    <>
      <nav aria-label="Muscle groups" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
        <Link href="/admin/workouts/exercises" className={chip(!cat)} aria-current={!cat ? "page" : undefined}>All</Link>
        {EXERCISE_CATEGORIES.map((c) => (
          <Link key={c} href={`/admin/workouts/exercises?category=${c}`} className={chip(cat === c)} aria-current={cat === c ? "page" : undefined}>{EXERCISE_CATEGORY_LABEL[c]}</Link>
        ))}
      </nav>
      {exercises.length === 0 ? <Panel><EmptyState title="No exercises here yet." body="Add one with the Add exercise button." /></Panel> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {exercises.map((e) => (
            <Panel key={e.id} className="flex flex-col overflow-hidden">
              {e.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element -- admin-uploaded images on the storage domain
                <img src={e.image_url} alt="" className="aspect-[16/9] w-full object-cover" loading="lazy" />
              ) : null}
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-chalk">{e.name}</h2>
                  <span className="text-sm whitespace-nowrap text-smoke">{EXERCISE_CATEGORY_LABEL[e.category]}</span>
                </div>
                <p className="text-sm text-ash">{e.default_sets} sets of {e.default_reps}</p>
                {e.instructions ? <p className="line-clamp-3 text-sm text-smoke">{e.instructions}</p> : null}
                <div className="mt-auto flex gap-1 pt-2">
                  <ExerciseForm mode="edit" action={saveExercise.bind(null, e.id)} values={{ name: e.name, category: e.category, instructions: e.instructions, default_sets: e.default_sets, default_reps: e.default_reps }} />
                  <ConfirmButton action={deleteExercise.bind(null, e.id)} variant="ghost" label="Delete" title={`Delete ${e.name}?`} body="Exercises used in a plan can't be deleted." confirmLabel="Delete exercise" />
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}
