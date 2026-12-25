"use client";

import { useActionState, useRef } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { usePhotoPicker } from "@/components/ui/use-photo-picker";
import { Notice } from "@/components/ui/states";
import { GALLERY_CATEGORIES, GALLERY_CATEGORY_LABEL } from "@/lib/validation/schemas";

type Action = (p: ActionResult, f: FormData) => Promise<ActionResult>;

/** Adds a photo. The form clears itself after a successful upload. */
export function GalleryUploadForm({ action }: { action: Action }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) ref.current?.reset();
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const picker = usePhotoPicker();
  return (
    <form ref={ref} action={formAction} {...keepValues(formAction)} className="grid gap-4 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end" noValidate>
      {!state.ok && !state.fieldErrors ? <div className="sm:col-span-4"><Notice tone="error">{state.error}</Notice></div> : null}
      <Field label="Photo" htmlFor="gl-file" error={picker.error ?? err("image")} hint="JPG, PNG or WebP. Big phone photos are made smaller automatically." required>
        <Input id="gl-file" name="image" type="file" onChange={picker.onChange} accept="image/jpeg,image/png,image/webp" className="py-1.5 file:mr-3 file:border-0 file:bg-iron file:px-3 file:py-1 file:text-chalk" />
      </Field>
      <Field label="Caption" htmlFor="gl-caption" error={err("caption")}><Input id="gl-caption" name="caption" maxLength={120} /></Field>
      <Field label="Category" htmlFor="gl-cat" error={err("category")}>
        <Select id="gl-cat" name="category" defaultValue="interior">
          {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{GALLERY_CATEGORY_LABEL[c]}</option>)}
        </Select>
      </Field>
      <input type="hidden" name="is_published" value="on" />
      <Button type="submit" disabled={pending || picker.busy}>{picker.busy ? "Making the photo smaller…" : pending ? "Uploading…" : "Add photo"}</Button>
      {state.ok && state.message ? <p role="status" className="text-sm text-paid sm:col-span-4">{state.message}</p> : null}
    </form>
  );
}

/** Adds a YouTube video. The form clears itself after it is added. */
export function GalleryVideoForm({ action }: { action: Action }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) ref.current?.reset();
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form ref={ref} action={formAction} {...keepValues(formAction)} className="grid gap-4 sm:grid-cols-[1fr_1fr_160px_auto] sm:items-end" noValidate>
      {!state.ok && !state.fieldErrors ? <div className="sm:col-span-4"><Notice tone="error">{state.error}</Notice></div> : null}
      <Field label="YouTube link" htmlFor="gv-url" error={err("youtube_url")} hint="Upload the video to YouTube (it can be Unlisted), then paste its link here." required>
        <Input id="gv-url" name="youtube_url" type="url" inputMode="url" placeholder="https://youtu.be/…" />
      </Field>
      <Field label="Caption" htmlFor="gv-caption" error={err("caption")}><Input id="gv-caption" name="caption" maxLength={120} /></Field>
      <Field label="Category" htmlFor="gv-cat" error={err("category")}>
        <Select id="gv-cat" name="category" defaultValue="training">
          {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{GALLERY_CATEGORY_LABEL[c]}</option>)}
        </Select>
      </Field>
      <input type="hidden" name="is_published" value="on" />
      <Button type="submit" disabled={pending}>{pending ? "Adding…" : "Add video"}</Button>
      {state.ok && state.message ? <p role="status" className="text-sm text-paid sm:col-span-4">{state.message}</p> : null}
    </form>
  );
}

/** Caption, category, order and visibility for one photo. */
export function GalleryItemForm({ action, values }: { action: Action; values: { caption: string | null; category: string; is_published: boolean; sort_order: number } }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  return (
    <form action={formAction} {...keepValues(formAction)} className="grid gap-2 text-sm">
      <label className="flex flex-col gap-1 text-xs text-smoke">Caption<Input name="caption" maxLength={120} defaultValue={values.caption ?? ""} className="h-8 text-sm" /></label>
      <div className="grid grid-cols-[1fr_72px] gap-2">
        <label className="flex flex-col gap-1 text-xs text-smoke">Category
          <Select name="category" defaultValue={values.category} className="h-8 text-sm">
            {GALLERY_CATEGORIES.map((c) => <option key={c} value={c}>{GALLERY_CATEGORY_LABEL[c]}</option>)}
          </Select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-smoke">Order<Input name="sort_order" type="number" min={0} max={999} defaultValue={values.sort_order} className="h-8 px-2 text-sm" /></label>
      </div>
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-ash"><input type="checkbox" name="is_published" defaultChecked={values.is_published} className="size-4 accent-red" />Shown</label>
        <Button type="submit" size="sm" variant="outline" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
      </div>
      {!state.ok ? <p role="alert" className="text-xs text-red-bright">{state.error}</p> : state.message ? <p role="status" className="text-xs text-paid">{state.message}</p> : null}
    </form>
  );
}
