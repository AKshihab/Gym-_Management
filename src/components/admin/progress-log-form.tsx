"use client";

import { useActionState, useRef } from "react";
import { addProgressLog } from "@/app/admin/workouts/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { keepValues } from "@/components/ui/keep-values";

/** Staff log for any member; the portal passes its own action, which logs for the signed-in member only. */
export function ProgressLogForm({ memberId, exercises, today, action = addProgressLog }: { memberId: string; exercises: Array<{ id: string; name: string }>; today: string; action?: (p: ActionResult, f: FormData) => Promise<ActionResult> }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) ref.current?.reset();
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form ref={ref} action={formAction} {...keepValues(formAction)} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6" noValidate>
      <input type="hidden" name="member_id" value={memberId} />
      <Field label="Exercise" htmlFor="pl-ex" error={err("exercise_id")} className="lg:col-span-2">
        <Select id="pl-ex" name="exercise_id" defaultValue="">
          <option value="">General note</option>
          {exercises.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </Select>
      </Field>
      <Field label="Date" htmlFor="pl-date" error={err("logged_on")}><Input id="pl-date" name="logged_on" type="date" defaultValue={today} max={today} /></Field>
      <Field label="Sets" htmlFor="pl-sets" error={err("sets")}><Input id="pl-sets" name="sets" type="number" min={1} max={50} /></Field>
      <Field label="Reps" htmlFor="pl-reps" error={err("reps")}><Input id="pl-reps" name="reps" /></Field>
      <Field label="Weight (kg)" htmlFor="pl-kg" error={err("weight_kg")}><Input id="pl-kg" name="weight_kg" type="number" min={0} step="0.5" inputMode="decimal" /></Field>
      <Field label="Notes" htmlFor="pl-notes" error={err("notes")} className="sm:col-span-2 lg:col-span-5"><Input id="pl-notes" name="notes" /></Field>
      <div className="flex items-end"><Button type="submit" disabled={pending} className="w-full">{pending ? "Saving…" : "Log it"}</Button></div>
      <div className="sm:col-span-2 lg:col-span-6" aria-live="polite">
        {!state.ok && !state.fieldErrors ? <Notice tone="error">{state.error}</Notice> : state.ok && state.message ? <p className="text-sm text-paid">{state.message}</p> : null}
      </div>
    </form>
  );
}
