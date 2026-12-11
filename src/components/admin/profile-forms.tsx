"use client";

import { useActionState, useRef } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { Notice } from "@/components/ui/states";

type Action = (p: ActionResult, f: FormData) => Promise<ActionResult>;

export function ProfileForm({ action, values, email }: { action: Action; values: { full_name: string; phone: string | null }; email: string }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
      {!state.ok && !state.fieldErrors ? <Notice tone="error">{state.error}</Notice> : null}
      <Field label="Email" htmlFor="pf-email" hint="You sign in with this. Ask the gym owner to change it."><Input id="pf-email" value={email} readOnly disabled /></Field>
      <Field label="Full name" htmlFor="pf-name" error={err("full_name")} required><Input id="pf-name" name="full_name" autoComplete="name" maxLength={120} defaultValue={values.full_name} /></Field>
      <Field label="Phone" htmlFor="pf-phone" error={err("phone")}><Input id="pf-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={values.phone ?? ""} /></Field>
      <div className="flex items-center justify-end gap-3">
        {state.ok && state.message ? <span role="status" className="text-sm text-paid">{state.message}</span> : null}
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save profile"}</Button>
      </div>
    </form>
  );
}

/** Clears itself after a successful change so the passwords don't sit in the page. */
export function PasswordForm({ action }: { action: Action }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(async (p: ActionResult, f: FormData) => {
    const r = await action(p, f);
    if (r.ok) ref.current?.reset();
    return r;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form ref={ref} action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
      {!state.ok && !state.fieldErrors ? <Notice tone="error">{state.error}</Notice> : null}
      <Field label="Current password" htmlFor="pw-current" error={err("current_password")} required><Input id="pw-current" name="current_password" type="password" autoComplete="current-password" /></Field>
      <Field label="New password" htmlFor="pw-new" error={err("new_password")} hint="At least 8 characters." required><Input id="pw-new" name="new_password" type="password" autoComplete="new-password" /></Field>
      <Field label="Type the new password again" htmlFor="pw-confirm" error={err("confirm_password")} required><Input id="pw-confirm" name="confirm_password" type="password" autoComplete="new-password" /></Field>
      <div className="flex items-center justify-end gap-3">
        {state.ok && state.message ? <span role="status" className="text-sm text-paid">{state.message}</span> : null}
        <Button type="submit" disabled={pending}>{pending ? "Changing…" : "Change password"}</Button>
      </div>
    </form>
  );
}
