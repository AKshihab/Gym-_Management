"use client";

import { useActionState } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { keepValues } from "@/components/ui/keep-values";
import { usePhotoPicker } from "@/components/ui/use-photo-picker";

type Values = { name: string; goal: string | null; level: string; description: string | null; is_public: boolean; summary: string | null; image_url: string | null };

/** Plan details and the website settings: "Show on website" needs a one-line summary. */
export function WorkoutPlanForm({ action, values, submitLabel }: { action: (p: ActionResult, f: FormData) => Promise<ActionResult>; values?: Values; submitLabel: string }) {
  const v = values ?? { name: "", goal: null, level: "beginner", description: null, is_public: false, summary: null, image_url: null };
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const picker = usePhotoPicker();
  return (
    <form action={formAction} {...keepValues(formAction)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {!state.ok ? <div className="sm:col-span-2"><Notice tone="error">{state.error}</Notice></div> : null}
      <Field label="Plan name" htmlFor="wp-name" error={err("name")} required><Input id="wp-name" name="name" defaultValue={v.name} required /></Field>
      <Field label="Level" htmlFor="wp-level" error={err("level")}>
        <Select id="wp-level" name="level" defaultValue={v.level}>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </Select>
      </Field>
      <Field label="Goal" htmlFor="wp-goal" error={err("goal")} hint="For example: build strength, lose fat" className="sm:col-span-2"><Input id="wp-goal" name="goal" defaultValue={v.goal ?? ""} /></Field>
      <Field label="Notes for members" htmlFor="wp-desc" error={err("description")} className="sm:col-span-2"><Textarea id="wp-desc" name="description" rows={3} defaultValue={v.description ?? ""} /></Field>
      <fieldset className="grid gap-4 rounded-panel border border-iron p-4 sm:col-span-2 sm:grid-cols-2">
        <legend className="px-1 text-sm font-semibold text-chalk">On the website</legend>
        <label className="flex items-center gap-2 text-sm text-ash sm:col-span-2">
          <input type="checkbox" name="is_public" defaultChecked={v.is_public} className="size-4 accent-red" />
          Show on the website&apos;s Programs page
        </label>
        <Field label="One-line summary" htmlFor="wp-summary" error={err("summary")} className="sm:col-span-2"><Input id="wp-summary" name="summary" maxLength={300} defaultValue={v.summary ?? ""} /></Field>
        <Field label={v.image_url ? "Replace picture" : "Picture"} htmlFor="wp-img" error={picker.error ?? err("image")} hint="JPG, PNG or WebP. Big phone photos are made smaller automatically." className="sm:col-span-2">
          <Input id="wp-img" name="image" type="file" onChange={picker.onChange} accept="image/jpeg,image/png,image/webp" className="py-1.5 file:mr-3 file:border-0 file:bg-iron file:px-3 file:py-1 file:text-chalk" />
        </Field>
      </fieldset>
      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        {state.ok && state.message ? <span role="status" className="text-sm text-paid">{state.message}</span> : null}
        <Button type="submit" disabled={pending || picker.busy}>{picker.busy ? "Making the photo smaller…" : pending ? "Saving…" : submitLabel}</Button>
      </div>
    </form>
  );
}
