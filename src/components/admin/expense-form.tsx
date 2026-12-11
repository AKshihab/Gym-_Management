"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { Notice } from "@/components/ui/states";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABEL } from "@/lib/validation/schemas";

export type EntryValues = { amount: number; category: string; date: string; description: string | null };
type Action = (p: ActionResult, f: FormData) => Promise<ActionResult>;

/** Shared by expenses and other income: amount, category, date, note. */
export function LedgerEntryForm({
  action,
  values,
  noun,
  dateField,
  dateLabel,
  categories,
  today,
}: {
  action: Action;
  values?: EntryValues;
  noun: "expense" | "income";
  dateField: "spent_on" | "received_on";
  dateLabel: string;
  categories: Array<{ value: string; label: string }>;
  today: string;
}) {
  const v = values ?? { amount: 0, category: categories[0]!.value, date: today, description: null };
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) setOpen(false);
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const id = (k: string) => `${noun}-${k}`;
  const title = values ? `Edit ${noun}` : noun === "expense" ? "Add an expense" : "Add other income";
  return (
    <>
      {values ? (
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Edit this ${noun}`}><Pencil aria-hidden />Edit</Button>
      ) : (
        <Button size="sm" variant={noun === "expense" ? "primary" : "outline"} onClick={() => setOpen(true)}><Plus aria-hidden />{noun === "expense" ? "Add expense" : "Add income"}</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={title} description={noun === "income" ? "Membership and joining fees are counted from payments. Add only other income here." : undefined}>
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok && !state.fieldErrors ? <Notice tone="error">{state.error}</Notice> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Amount (৳)" htmlFor={id("amount")} error={err("amount")} required>
              <Input id={id("amount")} name="amount" type="number" inputMode="decimal" min={0.01} step="0.01" defaultValue={values ? v.amount : ""} required />
            </Field>
            <Field label="Category" htmlFor={id("category")} error={err("category")}>
              <Select id={id("category")} name="category" defaultValue={v.category}>
                {categories.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Select>
            </Field>
          </div>
          <Field label={dateLabel} htmlFor={id("date")} error={err(dateField)} required>
            <Input id={id("date")} name={dateField} type="date" defaultValue={v.date} max={today} required />
          </Field>
          <Field label="Note" htmlFor={id("note")} error={err("description")}>
            <Textarea id={id("note")} name="description" rows={2} className="min-h-16" maxLength={300} defaultValue={v.description ?? ""} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : values ? "Save" : noun === "expense" ? "Add expense" : "Add income"}</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

const EXPENSE_OPTIONS = EXPENSE_CATEGORIES.map((c) => ({ value: c, label: EXPENSE_CATEGORY_LABEL[c] }));

export function ExpenseForm({ action, values, today }: { action: Action; values?: EntryValues; today: string }) {
  return <LedgerEntryForm action={action} values={values} today={today} noun="expense" dateField="spent_on" dateLabel="Paid on" categories={EXPENSE_OPTIONS} />;
}
