"use client";

import { use, useActionState } from "react";
import { signIn } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT } from "@/lib/actions";
import { keepValues } from "@/components/ui/keep-values";

export function LoginForm({
  audience,
  searchParams,
}: {
  audience: "staff" | "member";
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const { next } = use(searchParams);
  const [state, action, pending] = useActionState(signIn, INITIAL_RESULT);
  const errors = state.ok ? undefined : state.fieldErrors;

  return (
    <form action={action} {...keepValues(action)} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="audience" value={audience} />
      <input type="hidden" name="next" value={typeof next === "string" ? next : ""} />
      {!state.ok && !errors ? <Notice tone="error">{state.error}</Notice> : null}
      <Field label="Email" htmlFor="email" error={errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(errors?.email)}
          aria-describedby={errors?.email ? "email-error" : undefined}
        />
      </Field>
      <Field label="Password" htmlFor="password" error={errors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(errors?.password)}
          aria-describedby={errors?.password ? "password-error" : undefined}
        />
      </Field>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
