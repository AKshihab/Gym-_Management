"use client";

import Link from "next/link";
import { useActionState } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Panel, PanelBody } from "@/components/ui/panel";
import { Notice } from "@/components/ui/states";
import { keepValues } from "@/components/ui/keep-values";

export type TrainerValues = {
  full_name: string;
  specialization: string;
  experience_years: number;
  phone: string | null;
  email: string | null;
  bio: string | null;
  status: string;
  show_on_website: boolean;
  sort_order: number;
};

export function TrainerForm({ action, values, cancelHref, submitLabel }: { action: (p: ActionResult, f: FormData) => Promise<ActionResult>; values: TrainerValues; cancelHref: string; submitLabel: string }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form action={formAction} {...keepValues(formAction)} className="flex flex-col gap-6" noValidate>
      {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
      <Panel>
        <PanelBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="t-name" error={err("full_name")} required>
            <Input id="t-name" name="full_name" defaultValue={values.full_name} required />
          </Field>
          <Field label="Coaches" htmlFor="t-spec" error={err("specialization")} hint="For example: strength and conditioning" required>
            <Input id="t-spec" name="specialization" defaultValue={values.specialization} required />
          </Field>
          <Field label="Years of experience" htmlFor="t-exp" error={err("experience_years")}>
            <Input id="t-exp" name="experience_years" type="number" min={0} max={60} defaultValue={values.experience_years} />
          </Field>
          <Field label="Status" htmlFor="t-status" error={err("status")}>
            <Select id="t-status" name="status" defaultValue={values.status}>
              <option value="active">Active</option>
              <option value="on_leave">On leave</option>
              <option value="inactive">Inactive</option>
            </Select>
          </Field>
          <Field label="Mobile number" htmlFor="t-phone" error={err("phone")}>
            <Input id="t-phone" name="phone" inputMode="tel" defaultValue={values.phone ?? ""} />
          </Field>
          <Field label="Email" htmlFor="t-email" error={err("email")}>
            <Input id="t-email" name="email" type="email" defaultValue={values.email ?? ""} />
          </Field>
          <Field label="Short bio" htmlFor="t-bio" error={err("bio")} hint="Shown on the website's trainer cards." className="sm:col-span-2">
            <Textarea id="t-bio" name="bio" defaultValue={values.bio ?? ""} />
          </Field>
          <Field label="Order on the website" htmlFor="t-sort" error={err("sort_order")} hint="Lower numbers come first.">
            <Input id="t-sort" name="sort_order" type="number" min={0} max={100} defaultValue={values.sort_order} />
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-ash">
            <input type="checkbox" name="show_on_website" defaultChecked={values.show_on_website} className="size-4 accent-red" />
            Show on the website
          </label>
        </PanelBody>
      </Panel>
      <div className="flex justify-end gap-2">
        <Link href={cancelHref} className={buttonVariants({ variant: "ghost" })}>Cancel</Link>
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
      </div>
    </form>
  );
}
