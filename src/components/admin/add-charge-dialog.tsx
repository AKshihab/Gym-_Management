"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { keepValues } from "@/components/ui/keep-values";

/** One-off charges such as a locker or a replaced card. Membership charges come from assigning a plan. */
export function AddChargeDialog({ action, month }: { action: (prev: ActionResult, form: FormData) => Promise<ActionResult>; month: string }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, form: FormData) => {
    const result = await action(prev, form);
    if (result.ok) setOpen(false);
    return result;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        Add charge
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add a charge" description="For something other than a membership, like a locker or a lost card.">
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          <Field label="What it's for" htmlFor="ac-desc" error={err("description")} required>
            <Input id="ac-desc" name="description" required maxLength={200} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Amount (৳)" htmlFor="ac-amount" error={err("amount")} required>
              <Input id="ac-amount" name="amount" type="number" min={1} step="any" required />
            </Field>
            <Field label="Month" htmlFor="ac-month" error={err("period_month")} required>
              <Input id="ac-month" name="period_month" type="month" defaultValue={month} required />
            </Field>
            <Field label="Due by" htmlFor="ac-due" error={err("due_date")}>
              <Input id="ac-due" name="due_date" type="date" />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Adding…" : "Add charge"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
