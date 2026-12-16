"use client";

import { useActionState } from "react";
import { sendContactMessage } from "@/app/(site)/contact/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT } from "@/lib/actions";
import { keepValues } from "@/components/ui/keep-values";

export function ContactForm({ defaultMessage = "" }: { defaultMessage?: string }) {
  const [state, action, pending] = useActionState(sendContactMessage, INITIAL_RESULT);
  const errors = state.ok ? undefined : state.fieldErrors;
  const describe = (name: string) => (errors?.[name] ? `${name}-error` : undefined);

  if (state.ok && state.message) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Notice tone="success">{state.message}</Notice>
        <p className="text-ash">Need an answer today? Call the front desk during opening hours.</p>
      </div>
    );
  }

  return (
    <form action={action} {...keepValues(action)} className="flex flex-col gap-5" noValidate>
      {!state.ok && !errors ? <Notice tone="error">{state.error}</Notice> : null}
      {/* Honeypot: hidden from people, filled in by bots. */}
      <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <Field label="Your name" htmlFor="name" error={errors?.name} required>
        <Input id="name" name="name" autoComplete="name" required aria-invalid={Boolean(errors?.name)} aria-describedby={describe("name")} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone" htmlFor="phone" error={errors?.phone} hint="01XXXXXXXXX">
          <Input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" aria-invalid={Boolean(errors?.phone)} aria-describedby={describe("phone")} />
        </Field>
        <Field label="Email" htmlFor="email" error={errors?.email}>
          <Input id="email" name="email" type="email" autoComplete="email" aria-invalid={Boolean(errors?.email)} aria-describedby={describe("email")} />
        </Field>
      </div>
      <Field label="Message" htmlFor="message" error={errors?.message} required>
        <Textarea id="message" name="message" rows={5} defaultValue={defaultMessage} required aria-invalid={Boolean(errors?.message)} aria-describedby={describe("message")} />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="self-start text-white hover:bg-red-deep">
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
