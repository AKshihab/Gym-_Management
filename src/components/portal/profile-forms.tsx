"use client";

import { useActionState, useRef } from "react";
import { Camera } from "lucide-react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { usePhotoPicker } from "@/components/ui/use-photo-picker";
import { Notice } from "@/components/ui/states";

type Action = (p: ActionResult, f: FormData) => Promise<ActionResult>;

export function ContactForm({ action, values }: { action: Action; values: { phone: string; address: string | null; emergency_contact_name: string | null; emergency_contact_phone: string | null } }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form action={formAction} {...keepValues(formAction)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {!state.ok && !state.fieldErrors ? <div className="sm:col-span-2"><Notice tone="error">{state.error}</Notice></div> : null}
      <Field label="Phone" htmlFor="me-phone" error={err("phone")} required><Input id="me-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={values.phone} /></Field>
      <Field label="Address" htmlFor="me-address" error={err("address")} className="sm:col-span-2"><Textarea id="me-address" name="address" rows={2} className="min-h-16" maxLength={300} defaultValue={values.address ?? ""} /></Field>
      <Field label="Emergency contact" htmlFor="me-ec-name" error={err("emergency_contact_name")}><Input id="me-ec-name" name="emergency_contact_name" maxLength={120} defaultValue={values.emergency_contact_name ?? ""} /></Field>
      <Field label="Emergency contact phone" htmlFor="me-ec-phone" error={err("emergency_contact_phone")}><Input id="me-ec-phone" name="emergency_contact_phone" type="tel" inputMode="tel" defaultValue={values.emergency_contact_phone ?? ""} /></Field>
      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        {state.ok && state.message ? <span role="status" className="text-sm text-paid">{state.message}</span> : null}
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save contact details"}</Button>
      </div>
    </form>
  );
}

/** Picking a file uploads it straight away. */
export function PhotoForm({ action, hasPhoto }: { action: Action; hasPhoto: boolean }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const ref = useRef<HTMLFormElement>(null);
  const picker = usePhotoPicker(() => ref.current?.requestSubmit());
  return (
    <form ref={ref} action={formAction} className="flex flex-col gap-1.5">
      <label className={buttonVariants({ variant: "outline", size: "sm", className: "cursor-pointer" })}>
        <Camera aria-hidden />
        {pending ? "Uploading…" : hasPhoto ? "Change photo" : "Add a photo"}
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={pending} onChange={picker.onChange} />
      </label>
      {picker.error ? <p role="alert" className="text-sm text-red-bright">{picker.error}</p> : !state.ok ? <p role="alert" className="text-sm text-red-bright">{state.error}</p> : state.message ? <p role="status" className="text-sm text-paid">{state.message}</p> : null}
    </form>
  );
}
