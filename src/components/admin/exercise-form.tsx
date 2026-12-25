"use client";

import { useActionState, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { EXERCISE_CATEGORIES, EXERCISE_CATEGORY_LABEL } from "@/lib/validation/schemas";
import { keepValues } from "@/components/ui/keep-values";
import { usePhotoPicker } from "@/components/ui/use-photo-picker";

type Values = { name: string; category: string; instructions: string | null; default_sets: number; default_reps: string };

export function ExerciseForm({ action, values, mode }: { action: (p: ActionResult, f: FormData) => Promise<ActionResult>; values?: Values; mode: "create" | "edit" }) {
  const v = values ?? { name: "", category: "chest", instructions: null, default_sets: 3, default_reps: "10" };
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) setOpen(false);
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const picker = usePhotoPicker();
  return (
    <>
      {mode === "create" ? (
        <Button onClick={() => setOpen(true)}><Plus aria-hidden />Add exercise</Button>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Edit ${v.name}`}><Pencil aria-hidden />Edit</Button>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title={mode === "create" ? "Add an exercise" : `Edit ${v.name}`}>
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          <div className="grid gap-4 sm:grid-cols-[1fr_160px]">
            <Field label="Name" htmlFor="ex-name" error={err("name")} required>
              <Input id="ex-name" name="name" defaultValue={v.name} required />
            </Field>
            <Field label="Muscle group" htmlFor="ex-cat" error={err("category")}>
              <Select id="ex-cat" name="category" defaultValue={v.category}>
                {EXERCISE_CATEGORIES.map((c) => <option key={c} value={c}>{EXERCISE_CATEGORY_LABEL[c]}</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Default sets" htmlFor="ex-sets" error={err("default_sets")}>
              <Input id="ex-sets" name="default_sets" type="number" min={1} max={20} defaultValue={v.default_sets} />
            </Field>
            <Field label="Default reps" htmlFor="ex-reps" error={err("default_reps")} hint="Like 8-12 or 30 s">
              <Input id="ex-reps" name="default_reps" defaultValue={v.default_reps} />
            </Field>
          </div>
          <Field label="How to do it" htmlFor="ex-ins" error={err("instructions")}>
            <Textarea id="ex-ins" name="instructions" rows={4} defaultValue={v.instructions ?? ""} />
          </Field>
          <Field label="Picture" htmlFor="ex-img" error={picker.error ?? err("image")} hint="JPG, PNG or WebP. Big phone photos are made smaller automatically.">
            <Input id="ex-img" name="image" type="file" onChange={picker.onChange} accept="image/jpeg,image/png,image/webp" className="py-1.5 file:mr-3 file:border-0 file:bg-iron file:px-3 file:py-1 file:text-chalk" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending || picker.busy}>{picker.busy ? "Making the photo smaller…" : pending ? "Saving…" : mode === "create" ? "Add exercise" : "Save exercise"}</Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
