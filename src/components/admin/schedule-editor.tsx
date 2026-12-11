"use client";

import { useActionState, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { addPlanItem, movePlanItem, removePlanItem, updatePlanItem } from "@/app/admin/workouts/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { groupByDay } from "@/lib/domain/workouts";
import { EXERCISE_CATEGORY_LABEL } from "@/lib/validation/schemas";
import { keepValues } from "@/components/ui/keep-values";

type Item = { id: string; day_of_week: number; position: number; exercise_id: string; sets: number; reps: string; rest_seconds: number | null; notes: string | null; exercise: { name: string; category: string } };
type Exercise = { id: string; name: string; category: string; default_sets: number; default_reps: string };

/** Seven day columns (stacked on small screens). Each row saves on its own. */
export function ScheduleEditor({ planId, items, exercises }: { planId: string; items: Item[]; exercises: Exercise[] }) {
  const days = groupByDay(items);
  return (
    <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
      {days.map((d) => (
        <section key={d.day} aria-labelledby={`day-${d.day}`} className="flex flex-col rounded-panel border border-iron bg-coal">
          <header className="flex items-center justify-between border-b border-iron px-4 py-3">
            <h3 id={`day-${d.day}`} className="font-semibold text-chalk">{d.label}</h3>
            <span className="text-sm text-smoke">{d.items.length === 0 ? "Rest" : `${d.items.length} ${d.items.length === 1 ? "exercise" : "exercises"}`}</span>
          </header>
          <ol className="flex flex-col divide-y divide-iron">
            {d.items.map((item, i) => (
              <ItemRow key={item.id} item={item} first={i === 0} last={i === d.items.length - 1} />
            ))}
          </ol>
          <AddRow planId={planId} day={d.day} dayLabel={d.label} exercises={exercises} />
        </section>
      ))}
    </div>
  );
}

function ItemRow({ item, first, last }: { item: Item; first: boolean; last: boolean }) {
  const [state, formAction, pending] = useActionState(updatePlanItem.bind(null, item.id), INITIAL_RESULT);
  const [moving, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<ActionResult>) => start(async () => { const r = await fn(); setError(r.ok ? null : r.error); });
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-chalk">
          {item.exercise.name}
          <span className="block text-xs font-normal text-smoke">{EXERCISE_CATEGORY_LABEL[item.exercise.category as "chest"]}</span>
        </p>
        <div className="flex shrink-0">
          <Button size="sm" variant="ghost" className="px-2" disabled={first || moving} onClick={() => run(() => movePlanItem(item.id, "up"))} aria-label={`Move ${item.exercise.name} up`}><ArrowUp aria-hidden /></Button>
          <Button size="sm" variant="ghost" className="px-2" disabled={last || moving} onClick={() => run(() => movePlanItem(item.id, "down"))} aria-label={`Move ${item.exercise.name} down`}><ArrowDown aria-hidden /></Button>
          <Button size="sm" variant="ghost" className="px-2" disabled={moving} onClick={() => run(() => removePlanItem(item.id))} aria-label={`Remove ${item.exercise.name}`}><X aria-hidden /></Button>
        </div>
      </div>
      <form action={formAction} {...keepValues(formAction)} className="grid grid-cols-3 gap-2">
        <input type="hidden" name="exercise_id" value={item.exercise_id} />
        <input type="hidden" name="day_of_week" value={item.day_of_week} />
        <label className="flex flex-col gap-1 text-xs text-smoke">Sets<Input name="sets" type="number" min={1} max={20} defaultValue={item.sets} className="h-8 px-2 text-sm" /></label>
        <label className="flex flex-col gap-1 text-xs text-smoke">Reps<Input name="reps" defaultValue={item.reps} className="h-8 px-2 text-sm" /></label>
        <label className="flex flex-col gap-1 text-xs text-smoke">Rest (s)<Input name="rest_seconds" type="number" min={0} max={600} defaultValue={item.rest_seconds ?? ""} className="h-8 px-2 text-sm" /></label>
        <label className="col-span-3 flex flex-col gap-1 text-xs text-smoke">Notes<Input name="notes" defaultValue={item.notes ?? ""} className="h-8 px-2 text-sm" /></label>
        <div className="col-span-3 flex items-center justify-between gap-2">
          <span className="text-xs" role="status">{!state.ok ? <span className="text-red-bright">{state.error}</span> : error ? <span className="text-red-bright">{error}</span> : state.message ? <span className="text-paid">{state.message}</span> : null}</span>
          <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
        </div>
      </form>
    </li>
  );
}

function AddRow({ planId, day, dayLabel, exercises }: { planId: string; day: number; dayLabel: string; exercises: Exercise[] }) {
  const [open, setOpen] = useState(false);
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("10");
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await addPlanItem(planId, p, f);
    if (r.ok) setOpen(false);
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  if (!open)
    return (
      <div className="mt-auto border-t border-iron p-3">
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Add an exercise on ${dayLabel}`}><Plus aria-hidden />Add exercise</Button>
      </div>
    );
  return (
    <form action={formAction} {...keepValues(formAction)} className="mt-auto grid gap-3 border-t border-iron p-4" noValidate>
      {!state.ok && !state.fieldErrors ? <Notice tone="error">{state.error}</Notice> : null}
      <input type="hidden" name="day_of_week" value={day} />
      <Field label="Exercise" htmlFor={`add-ex-${day}`} error={err("exercise_id")}>
        <Select
          id={`add-ex-${day}`}
          name="exercise_id"
          defaultValue=""
          onChange={(e) => {
            const ex = exercises.find((x) => x.id === e.target.value);
            if (ex) { setSets(String(ex.default_sets)); setReps(ex.default_reps); }
          }}
        >
          <option value="" disabled>Choose</option>
          {exercises.map((e) => <option key={e.id} value={e.id}>{e.name} ({EXERCISE_CATEGORY_LABEL[e.category as "chest"]})</option>)}
        </Select>
      </Field>
      <div className="grid grid-cols-3 gap-2">
        <Field label="Sets" htmlFor={`add-sets-${day}`} error={err("sets")}><Input id={`add-sets-${day}`} name="sets" type="number" min={1} max={20} value={sets} onChange={(e) => setSets(e.target.value)} /></Field>
        <Field label="Reps" htmlFor={`add-reps-${day}`} error={err("reps")}><Input id={`add-reps-${day}`} name="reps" value={reps} onChange={(e) => setReps(e.target.value)} /></Field>
        <Field label="Rest (s)" htmlFor={`add-rest-${day}`} error={err("rest_seconds")}><Input id={`add-rest-${day}`} name="rest_seconds" type="number" min={0} max={600} /></Field>
      </div>
      <Field label="Notes" htmlFor={`add-notes-${day}`} error={err("notes")}><Input id={`add-notes-${day}`} name="notes" /></Field>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
        <Button size="sm" type="submit" disabled={pending}>{pending ? "Adding…" : "Add"}</Button>
      </div>
    </form>
  );
}
