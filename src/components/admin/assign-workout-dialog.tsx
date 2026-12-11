"use client";

import { useActionState, useState } from "react";
import { assignWorkout } from "@/app/admin/workouts/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { keepValues } from "@/components/ui/keep-values";

type Opt = { id: string; label: string };

export function AssignWorkoutDialog({ members, plans, trainers, today, memberId, planId, label = "Assign workout" }: { members: Opt[]; plans: Opt[]; trainers: Opt[]; today: string; memberId?: string; planId?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await assignWorkout(p, f);
    if (r.ok) setOpen(false);
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <>
      <Button onClick={() => setOpen(true)} disabled={plans.length === 0}>{label}</Button>
      {state.ok && state.message ? <p role="status" className="text-sm text-paid">{state.message}</p> : null}
      <Dialog open={open} onClose={() => setOpen(false)} title="Assign a workout plan" description="A member follows one plan at a time; this replaces their current one.">
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          <Field label="Member" htmlFor="aw-member" error={err("member_id")} required>
            <Select id="aw-member" name="member_id" defaultValue={memberId ?? ""}>
              <option value="" disabled>Choose a member</option>
              {members.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </Select>
          </Field>
          <Field label="Plan" htmlFor="aw-plan" error={err("plan_id")} required>
            <Select id="aw-plan" name="plan_id" defaultValue={planId ?? ""}>
              <option value="" disabled>Choose a plan</option>
              {plans.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </Select>
          </Field>
          <Field label="Trainer" htmlFor="aw-trainer" error={err("trainer_id")}>
            <Select id="aw-trainer" name="trainer_id" defaultValue="">
              <option value="">No trainer</option>
              {trainers.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Starts" htmlFor="aw-start" error={err("start_date")} required><Input id="aw-start" name="start_date" type="date" defaultValue={today} /></Field>
            <Field label="Ends" htmlFor="aw-end" error={err("end_date")} hint="Leave empty to keep it open."><Input id="aw-end" name="end_date" type="date" /></Field>
          </div>
          <Field label="Notes for the member" htmlFor="aw-notes" error={err("notes")}><Textarea id="aw-notes" name="notes" rows={2} className="min-h-16" /></Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Assigning…" : "Assign plan"}</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
