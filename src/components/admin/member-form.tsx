"use client";

import Link from "next/link";
import { useActionState } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { Notice } from "@/components/ui/states";
import { formatBDT } from "@/lib/format";
import { keepValues } from "@/components/ui/keep-values";
import { BLOOD_GROUPS } from "@/lib/validation/schemas";

export type MemberFormValues = {
  full_name: string;
  phone: string;
  email: string | null;
  gender: string;
  age: number | null;
  blood_group: string | null;
  address: string | null;
  joining_date: string;
  monthly_fee: number;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  status: string;
  notes: string | null;
  trainer_id: string | null;
};

type Plan = { id: string; name: string; duration_months: number; price: number; is_active: boolean };

export function MemberForm({
  action,
  values,
  plans,
  trainers,
  cancelHref,
  submitLabel,
  withLogin = false,
}: {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  values: MemberFormValues;
  /** Given only when creating: lets staff start the first membership in the same step. */
  plans?: Plan[];
  trainers: Array<{ id: string; full_name: string }>;
  cancelHref: string;
  submitLabel: string;
  /** Add member only: a portal password field that creates the login and emails it. */
  withLogin?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const a11y = (k: string) => ({ "aria-invalid": err(k) ? true : undefined, "aria-describedby": err(k) ? `${k}-error` : undefined });

  return (
    <form action={formAction} {...keepValues(formAction)} className="flex flex-col gap-6" noValidate>
      {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}

      <Panel>
        <PanelHeader title="Personal details" />
        <PanelBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="full_name" error={err("full_name")} required className="sm:col-span-2">
            <Input id="full_name" name="full_name" defaultValue={values.full_name} autoComplete="off" required {...a11y("full_name")} />
          </Field>
          <Field label="Mobile number" htmlFor="phone" error={err("phone")} hint="11 digits, like 01711223344" required>
            <Input id="phone" name="phone" inputMode="tel" defaultValue={values.phone} required {...a11y("phone")} />
          </Field>
          <Field label="Email" htmlFor="email" error={err("email")}>
            <Input id="email" name="email" type="email" defaultValue={values.email ?? ""} {...a11y("email")} />
          </Field>
          {withLogin ? (
            <Field
              label="Portal password"
              htmlFor="portal_password"
              error={err("portal_password")}
              hint="Fill it to create a portal login and email it to the member. Leave empty to skip."
            >
              <Input id="portal_password" name="portal_password" type="text" spellCheck={false} autoComplete="new-password" minLength={8} maxLength={72} {...a11y("portal_password")} />
            </Field>
          ) : null}
          <Field label="Gender" htmlFor="gender" error={err("gender")} required>
            <Select id="gender" name="gender" defaultValue={values.gender} required {...a11y("gender")}>
              <option value="" disabled>
                Choose
              </option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Age" htmlFor="age" error={err("age")}>
            <Input id="age" name="age" type="number" min={10} max={100} defaultValue={values.age ?? ""} {...a11y("age")} />
          </Field>
          <Field label="Blood group" htmlFor="blood_group" error={err("blood_group")}>
            <Select id="blood_group" name="blood_group" defaultValue={values.blood_group ?? ""} {...a11y("blood_group")}>
              <option value="">Not known</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Address" htmlFor="address" error={err("address")} className="sm:col-span-2">
            <Textarea id="address" name="address" rows={2} className="min-h-16" defaultValue={values.address ?? ""} {...a11y("address")} />
          </Field>
          <Field label="Emergency contact name" htmlFor="emergency_contact_name" error={err("emergency_contact_name")}>
            <Input id="emergency_contact_name" name="emergency_contact_name" defaultValue={values.emergency_contact_name ?? ""} {...a11y("emergency_contact_name")} />
          </Field>
          <Field label="Emergency contact number" htmlFor="emergency_contact_phone" error={err("emergency_contact_phone")}>
            <Input id="emergency_contact_phone" name="emergency_contact_phone" inputMode="tel" defaultValue={values.emergency_contact_phone ?? ""} {...a11y("emergency_contact_phone")} />
          </Field>
        </PanelBody>
      </Panel>

      <Panel>
        <PanelHeader title="Gym details" />
        <PanelBody className="grid gap-4 sm:grid-cols-2">
          <Field label="Joining date" htmlFor="joining_date" error={err("joining_date")} required>
            <Input id="joining_date" name="joining_date" type="date" defaultValue={values.joining_date} required {...a11y("joining_date")} />
          </Field>
          <Field label="Monthly fee (৳)" htmlFor="monthly_fee" error={err("monthly_fee")} hint="For reference; plans set what is charged.">
            <Input id="monthly_fee" name="monthly_fee" type="number" min={0} step="1" defaultValue={values.monthly_fee} {...a11y("monthly_fee")} />
          </Field>
          <Field label="Trainer" htmlFor="trainer_id">
            <Select id="trainer_id" name="trainer_id" defaultValue={values.trainer_id ?? ""}>
              <option value="">No trainer</option>
              {trainers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Account status" htmlFor="status" error={err("status")}>
            <Select id="status" name="status" defaultValue={values.status} {...a11y("status")}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
            </Select>
          </Field>
          {plans ? (
            <>
              <Field label="First membership" htmlFor="plan_id" error={err("plan_id")} hint="Starts on the joining date. You can add it later instead.">
                <Select id="plan_id" name="plan_id" defaultValue="" {...a11y("plan_id")}>
                  <option value="">Add later</option>
                  {plans
                    .filter((p) => p.is_active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}, {formatBDT(p.price)}
                      </option>
                    ))}
                </Select>
              </Field>
              <label className="flex items-center gap-2 self-end pb-2 text-sm text-ash">
                <input type="checkbox" name="charge_joining_fee" className="size-4 accent-red" />
                Charge the joining fee too
              </label>
            </>
          ) : null}
          <Field label="Notes" htmlFor="notes" error={err("notes")} className="sm:col-span-2" hint="Only staff see this.">
            <Textarea id="notes" name="notes" defaultValue={values.notes ?? ""} {...a11y("notes")} />
          </Field>
        </PanelBody>
      </Panel>

      <div className="flex flex-wrap justify-end gap-2">
        <Link href={cancelHref} className={buttonVariants({ variant: "ghost" })}>
          Cancel
        </Link>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
