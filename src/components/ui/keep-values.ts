"use client";

import { startTransition, type FormEvent } from "react";

/**
 * React resets a form after its `action` runs, even when the server answered
 * with a validation error, so the person loses what they typed. Spread this on
 * a `<form action={formAction}>`: with JavaScript the submit is sent through a
 * transition without the reset; without it the plain `action` still works.
 */
export function keepValues(formAction: (form: FormData) => void) {
  return {
    onSubmit(e: FormEvent<HTMLFormElement>) {
      e.preventDefault();
      const submitter = (e.nativeEvent as SubmitEvent).submitter;
      const data = new FormData(e.currentTarget, submitter instanceof HTMLButtonElement || submitter instanceof HTMLInputElement ? submitter : null);
      startTransition(() => formAction(data));
    },
  };
}
