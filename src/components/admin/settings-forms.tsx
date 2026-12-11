"use client";

import { useActionState, type ReactNode } from "react";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { keepValues } from "@/components/ui/keep-values";
import { Notice } from "@/components/ui/states";

type Action = (p: ActionResult, f: FormData) => Promise<ActionResult>;
type FieldSpec = { name: string; label: string; hint?: string; type?: "text" | "email" | "url" | "tel" | "number"; rows?: number; maxLength?: number; required?: boolean; wide?: boolean };

/** One settings section: labelled fields, a save button and the result next to it. */
function SettingsForm({ action, fields, values, submitLabel, intro }: { action: Action; fields: FieldSpec[]; values: Record<string, string | number | null>; submitLabel: string; intro?: ReactNode }) {
  const [state, formAction, pending] = useActionState(action, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  return (
    <form action={formAction} {...keepValues(formAction)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {intro ? <div className="sm:col-span-2">{intro}</div> : null}
      {!state.ok && !state.fieldErrors ? <div className="sm:col-span-2"><Notice tone="error">{state.error}</Notice></div> : null}
      {fields.map((f) => (
        <Field key={f.name} label={f.label} htmlFor={`st-${f.name}`} error={err(f.name)} hint={f.hint} required={f.required} className={f.wide || f.rows ? "sm:col-span-2" : undefined}>
          {f.rows ? (
            <Textarea id={`st-${f.name}`} name={f.name} rows={f.rows} maxLength={f.maxLength} defaultValue={values[f.name] ?? ""} />
          ) : (
            <Input id={`st-${f.name}`} name={f.name} type={f.type ?? "text"} maxLength={f.maxLength} defaultValue={values[f.name] ?? ""} required={f.required} {...(f.type === "number" ? { min: 0, step: "0.01", inputMode: "decimal" as const } : {})} />
          )}
        </Field>
      ))}
      <div className="flex items-center justify-end gap-3 sm:col-span-2">
        {state.ok && state.message ? <span role="status" className="text-sm text-paid">{state.message}</span> : null}
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : submitLabel}</Button>
      </div>
    </form>
  );
}

const GENERAL_FIELDS: FieldSpec[] = [
  { name: "hero_subtext", label: "Home page line under the headline", rows: 2, maxLength: 300 },
  { name: "about_body", label: "About the gym", rows: 6, maxLength: 3000 },
  { name: "mission", label: "Mission", rows: 3, maxLength: 600 },
  { name: "vision", label: "Vision", rows: 3, maxLength: 600 },
  { name: "philosophy", label: "Training philosophy", rows: 3, maxLength: 600 },
];

const CONTACT_FIELDS: FieldSpec[] = [
  { name: "phone", label: "Phone", type: "tel", required: true, maxLength: 40 },
  { name: "email", label: "Email", type: "email", maxLength: 200 },
  { name: "address", label: "Address", required: true, wide: true, maxLength: 300 },
  { name: "map_query", label: "Map search", hint: "What to search on Google Maps, like the gym's name and area.", wide: true, maxLength: 200 },
  { name: "opening_hours", label: "Opening hours", rows: 3, maxLength: 300 },
  { name: "whatsapp_number", label: "WhatsApp number", type: "tel", hint: "An 11-digit mobile number." },
  { name: "facebook_url", label: "Facebook page", type: "url", hint: "Starts with https://" },
  { name: "instagram_url", label: "Instagram", type: "url", hint: "Starts with https://" },
  { name: "youtube_url", label: "YouTube", type: "url", hint: "Starts with https://" },
];

const FEE_FIELDS: FieldSpec[] = [{ name: "joining_fee", label: "Joining fee (৳)", type: "number", hint: "Charged once when a member joins. Use 0 for no fee." }];

type Values = Record<string, string | number | null>;

export function GeneralSettingsForm({ action, values }: { action: Action; values: Values }) {
  return <SettingsForm action={action} fields={GENERAL_FIELDS} values={values} submitLabel="Save website text" />;
}

export function ContactSettingsForm({ action, values, isSample }: { action: Action; values: Values; isSample: boolean }) {
  return (
    <SettingsForm
      action={action}
      fields={CONTACT_FIELDS}
      values={values}
      submitLabel="Save contact details"
      intro={isSample ? <Notice tone="warn">The website shows sample contact details until you save the real ones here.</Notice> : undefined}
    />
  );
}

export function JoiningFeeForm({ action, values }: { action: Action; values: Values }) {
  return <SettingsForm action={action} fields={FEE_FIELDS} values={values} submitLabel="Save joining fee" />;
}
