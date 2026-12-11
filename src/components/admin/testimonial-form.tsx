"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Textarea } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { Notice } from "@/components/ui/states";

type Values = { author_name: string; author_detail: string | null; quote: string; is_published: boolean; sort_order: number };

export function TestimonialForm({ action, values }: { action: (p: ActionResult, f: FormData) => Promise<ActionResult>; values?: Values }) {
  const v = values ?? { author_name: "", author_detail: null, quote: "", is_published: true, sort_order: 0 };
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) setOpen(false);
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <>
      {values ? (
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Edit ${v.author_name}'s testimonial`}><Pencil aria-hidden />Edit</Button>
      ) : (
        <Button size="sm" onClick={() => setOpen(true)}><Plus aria-hidden />Add testimonial</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={values ? "Edit testimonial" : "Add a testimonial"} description="Use real words from a member, with their permission.">
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok && !state.fieldErrors ? <Notice tone="error">{state.error}</Notice> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" htmlFor="tm-name" error={err("author_name")} required><Input id="tm-name" name="author_name" maxLength={80} defaultValue={v.author_name} /></Field>
            <Field label="Detail" htmlFor="tm-detail" error={err("author_detail")} hint="Like: Member since 2023"><Input id="tm-detail" name="author_detail" maxLength={80} defaultValue={v.author_detail ?? ""} /></Field>
          </div>
          <Field label="What they said" htmlFor="tm-quote" error={err("quote")} required><Textarea id="tm-quote" name="quote" rows={4} maxLength={500} defaultValue={v.quote} /></Field>
          <div className="grid items-end gap-4 sm:grid-cols-2">
            <Field label="Order" htmlFor="tm-order" error={err("sort_order")} hint="Lower numbers show first."><Input id="tm-order" name="sort_order" type="number" min={0} max={999} defaultValue={v.sort_order} /></Field>
            <label className="flex h-10 items-center gap-2 text-sm text-ash"><input type="checkbox" name="is_published" defaultChecked={v.is_published} className="size-4 accent-red" />Show on the website</label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save testimonial"}</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
