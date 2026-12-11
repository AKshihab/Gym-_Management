"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { keepValues } from "@/components/ui/keep-values";

export type PlanValues = {
  name: string;
  duration_months: number;
  price: number;
  price_confirmed: boolean;
  benefits: string[];
  description: string | null;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
};

const EMPTY: PlanValues = { name: "", duration_months: 1, price: 0, price_confirmed: false, benefits: [], description: null, is_featured: false, is_active: true, sort_order: 0 };

/** Add or edit a plan in a dialog. */
export function PlanForm({ action, values, mode }: { action: (prev: ActionResult, form: FormData) => Promise<ActionResult>; values?: PlanValues; mode: "create" | "edit" }) {
  const v = values ?? EMPTY;
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, form: FormData) => {
    const result = await action(prev, form);
    if (result.ok) setOpen(false);
    return result;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);

  return (
    <>
      {mode === "create" ? (
        <Button onClick={() => setOpen(true)}>
          <Plus aria-hidden />
          Add plan
        </Button>
      ) : (
        <Button size="sm" variant="outline" onClick={() => setOpen(true)} aria-label={`Edit ${v.name}`}>
          <Pencil aria-hidden />
          Edit
        </Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={mode === "create" ? "Add a plan" : `Edit ${v.name}`}>
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
            <Field label="Name" htmlFor="pf-name" error={err("name")} required>
              <Input id="pf-name" name="name" defaultValue={v.name} required />
            </Field>
            <Field label="Length" htmlFor="pf-duration" error={err("duration_months")}>
              <Select id="pf-duration" name="duration_months" defaultValue={String(v.duration_months)}>
                <option value="1">1 month</option>
                <option value="3">3 months</option>
                <option value="6">6 months</option>
                <option value="12">12 months</option>
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Price (৳)" htmlFor="pf-price" error={err("price")} required>
              <Input id="pf-price" name="price" type="number" min={0} step="1" defaultValue={v.price} required />
            </Field>
            <Field label="Order on the website" htmlFor="pf-sort" error={err("sort_order")} hint="Lower numbers come first.">
              <Input id="pf-sort" name="sort_order" type="number" min={0} max={100} defaultValue={v.sort_order} />
            </Field>
          </div>
          <label className="flex items-start gap-2 text-sm text-ash">
            <input type="checkbox" name="confirm_price" defaultChecked={v.price_confirmed} className="mt-0.5 size-4 accent-red" />
            <span>
              This is the real price.
              <span className="block text-smoke">Until you tick this, the website marks the price as a sample.</span>
            </span>
          </label>
          <Field label="Benefits" htmlFor="pf-benefits" error={err("benefits")} hint="One per line, up to 12.">
            <Textarea id="pf-benefits" name="benefits" rows={5} defaultValue={v.benefits.join("\n")} />
          </Field>
          <Field label="Short description" htmlFor="pf-description" error={err("description")}>
            <Textarea id="pf-description" name="description" rows={2} className="min-h-16" defaultValue={v.description ?? ""} />
          </Field>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-ash">
              <input type="checkbox" name="is_featured" defaultChecked={v.is_featured} className="size-4 accent-red" />
              Mark as recommended
            </label>
            <label className="flex items-center gap-2 text-sm text-ash">
              <input type="checkbox" name="is_active" defaultChecked={v.is_active} className="size-4 accent-red" />
              On sale
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : mode === "create" ? "Add plan" : "Save plan"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
