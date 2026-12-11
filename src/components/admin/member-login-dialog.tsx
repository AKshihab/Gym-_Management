"use client";

import { useActionState, useState } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { keepValues } from "@/components/ui/keep-values";

/** Creates a portal login for a member, or resets the password of the one they have. */
export function MemberLoginDialog({
  mode,
  action,
  defaultEmail,
  memberName,
  description,
}: {
  mode: "create" | "reset";
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  defaultEmail?: string | null;
  memberName: string;
  /** Overrides the default text, which talks about the member portal. */
  description?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, form: FormData) => {
    const result = await action(prev, form);
    if (result.ok) setOpen(false);
    return result;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const create = mode === "create";

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
        {create ? "Create login" : "Reset password"}
      </Button>
      {state.ok && state.message ? (
        <p role="status" className="text-sm text-paid">
          {state.message}
        </p>
      ) : null}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={create ? `Login for ${memberName}` : `New password for ${memberName}`}
        description={description ?? (create ? "They sign in at the member portal with this email and password." : "Their old password stops working straight away.")}
      >
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          {create ? (
            <Field label="Email" htmlFor="ml-email" error={err("email")} required>
              <Input id="ml-email" name="email" type="email" autoComplete="off" defaultValue={defaultEmail ?? ""} required />
            </Field>
          ) : null}
          <Field label={create ? "Password" : "New password"} htmlFor="ml-password" error={err("password")} hint="At least 8 characters. Share it in person." required>
            <Input id="ml-password" name="password" type="text" autoComplete="new-password" minLength={8} required spellCheck={false} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : create ? "Create login" : "Change password"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
