"use client";

import { useActionState, useState } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { formatBDT } from "@/lib/format";
import { keepValues } from "@/components/ui/keep-values";

type Plan = { id: string; name: string; duration_months: number; price: number; is_active: boolean };

export function AssignMembershipDialog({
  action,
  plans,
  defaultStart,
  label = "Assign membership",
}: {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  plans: Plan[];
  /** Continues from the current expiry, or today when it has lapsed. */
  defaultStart: string;
  label?: string;
}) {
  const active = plans.filter((p) => p.is_active);
  const [open, setOpen] = useState(false);
  const [planId, setPlanId] = useState(active[0]?.id ?? "");
  const [price, setPrice] = useState(String(active[0]?.price ?? ""));
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, form: FormData) => {
    const result = await action(prev, form);
    if (result.ok) setOpen(false);
    return result;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} disabled={active.length === 0} title={active.length === 0 ? "Add a plan first" : undefined}>
        {label}
      </Button>
      {state.ok && state.message ? (
        <p role="status" className="text-sm text-paid">
          {state.message}
        </p>
      ) : null}
      <Dialog open={open} onClose={() => setOpen(false)} title={label} description="Adds the plan's months and a charge for its price. Payments are recorded separately.">
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          <Field label="Plan" htmlFor="am-plan" error={err("plan_id")} required>
            <Select
              id="am-plan"
              name="plan_id"
              value={planId}
              onChange={(e) => {
                setPlanId(e.target.value);
                const p = active.find((x) => x.id === e.target.value);
                if (p) setPrice(String(p.price));
              }}
            >
              {active.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.duration_months} {p.duration_months === 1 ? "month" : "months"}), {formatBDT(p.price)}
                </option>
              ))}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" htmlFor="am-start" error={err("start_date")} required>
              <Input id="am-start" name="start_date" type="date" defaultValue={defaultStart} required />
            </Field>
            <Field label="Price (৳)" htmlFor="am-price" error={err("price")} hint="Change it for a discount.">
              <Input id="am-price" name="price" type="number" min={0} step="1" value={price} onChange={(e) => setPrice(e.target.value)} />
            </Field>
          </div>
          <label className="flex items-center gap-2 text-sm text-ash">
            <input type="checkbox" name="charge_joining_fee" className="size-4 accent-red" />
            Charge the joining fee too
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Adding…" : "Add membership"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
