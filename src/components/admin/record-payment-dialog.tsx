"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { findPayableMembers, loadOpenCharges, recordPayment, type RecordedPayment } from "@/app/admin/payments/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Notice, Spinner } from "@/components/ui/states";
import type { ActionResult } from "@/lib/actions";
import type { OpenCharge } from "@/lib/data/admin/payments";
import { formatBDT, formatMonth } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_METHODS } from "@/lib/validation/schemas";
import { keepValues } from "@/components/ui/keep-values";

type Member = { id: string; member_code: string; full_name: string };
const START: ActionResult<RecordedPayment> = { ok: true };

/** Record a payment against one open charge. With `member` given, the member step is skipped. */
export function RecordPaymentDialog({
  member: preset,
  charges: presetCharges,
  today,
  label = "Record payment",
  size = "md",
  variant = "primary",
}: {
  member?: Member;
  charges?: OpenCharge[];
  today: string;
  label?: string;
  size?: "sm" | "md";
  variant?: "primary" | "outline";
}) {
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<Member | null>(preset ?? null);
  const [charges, setCharges] = useState<OpenCharge[]>(presetCharges ?? []);
  const [chargeId, setChargeId] = useState(presetCharges?.[0]?.id ?? "");
  const [amount, setAmount] = useState(presetCharges?.[0] ? String(presetCharges[0].balance) : "");
  const [method, setMethod] = useState<string>("cash");
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Array<Member & { total_due: number }>>([]);
  const [searching, startSearch] = useTransition();
  const [loadingCharges, startCharges] = useTransition();
  const [state, formAction, pending] = useActionState(recordPayment, START);
  const [formKey, setFormKey] = useState(0);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);
  const done = state.ok && state.data ? state.data : null;

  useEffect(() => {
    if (preset || member) return;
    const term = q.trim();
    if (term.length < 2) return;
    const t = setTimeout(() => startSearch(async () => setResults(await findPayableMembers(term))), 250);
    return () => clearTimeout(t);
  }, [q, preset, member]);

  const pickMember = (m: Member) => {
    setMember(m);
    startCharges(async () => {
      const list = await loadOpenCharges(m.id);
      setCharges(list);
      setChargeId(list[0]?.id ?? "");
      setAmount(list[0] ? String(list[0].balance) : "");
    });
  };

  const reset = () => {
    setOpen(false);
    if (!preset) {
      setMember(null);
      setCharges([]);
      setQ("");
      setResults([]);
    }
    setFormKey((k) => k + 1);
  };

  const charge = charges.find((c) => c.id === chargeId);
  const needsRef = method === "bkash" || method === "nagad";

  return (
    <>
      <Button size={size} variant={variant} onClick={() => setOpen(true)} disabled={preset && (presetCharges?.length ?? 0) === 0} title={preset && !presetCharges?.length ? "Nothing is due" : undefined}>
        {label}
      </Button>
      <Dialog open={open} onClose={reset} title={member ? `Payment from ${member.full_name}` : "Record payment"} description={member ? member.member_code : "Find the member, then choose what they're paying for."}>
        {done ? (
          <div key={`done-${formKey}`} className="flex flex-col gap-4">
            <Notice tone="success">{state.ok ? state.message : null}</Notice>
            <p className="text-sm text-ash">Transaction {done.transactionCode}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href={`/receipts/${done.paymentId}`} target="_blank" className={buttonVariants({ variant: "outline" })}>
                Print receipt
              </Link>
              <Button onClick={reset}>Done</Button>
            </div>
          </div>
        ) : !member ? (
          <div className="flex flex-col gap-3">
            <Field label="Member" htmlFor="rp-search" hint="Name, phone or member ID. Only members who owe money are listed.">
              <Input id="rp-search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" autoFocus />
            </Field>
            {searching ? <Spinner /> : null}
            {q.trim().length >= 2 && !searching && results.length === 0 ? <p className="text-sm text-smoke">No one with money due matches that.</p> : null}
            <ul className="flex flex-col divide-y divide-iron rounded-xs border border-iron empty:hidden">
              {results.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => pickMember(m)} className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-white/5">
                    <span>
                      <span className="block font-semibold text-chalk">{m.full_name}</span>
                      <span className="text-sm text-smoke">{m.member_code}</span>
                    </span>
                    <span className="text-sm font-semibold text-red-bright">{formatBDT(m.total_due)} due</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : loadingCharges ? (
          <Spinner />
        ) : charges.length === 0 ? (
          <div className="flex flex-col gap-4">
            <p className="text-ash">Nothing is due for this member.</p>
            {!preset ? (
              <Button variant="outline" onClick={() => setMember(null)}>
                Choose someone else
              </Button>
            ) : null}
          </div>
        ) : (
          <form key={formKey} action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
            {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
            <Field label="Paying for" htmlFor="rp-charge" error={err("charge_id")} required>
              <Select
                id="rp-charge"
                name="charge_id"
                value={chargeId}
                onChange={(e) => {
                  setChargeId(e.target.value);
                  const c = charges.find((x) => x.id === e.target.value);
                  if (c) setAmount(String(c.balance));
                }}
              >
                {charges.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.description}, {formatMonth(c.period_month)}: {formatBDT(c.balance)} due
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Amount (৳)" htmlFor="rp-amount" error={err("amount")} hint={charge ? `Up to ${formatBDT(charge.balance)}` : undefined} required>
                <Input id="rp-amount" name="amount" type="number" min={1} step="any" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required aria-invalid={err("amount") ? true : undefined} />
              </Field>
              <Field label="Paid on" htmlFor="rp-date" error={err("paid_on")} required>
                <Input id="rp-date" name="paid_on" type="date" defaultValue={today} max={today} required />
              </Field>
              <Field label="Method" htmlFor="rp-method" error={err("method")} required>
                <Select id="rp-method" name="method" value={method} onChange={(e) => setMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {PAYMENT_METHOD_LABEL[m]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={needsRef ? `${PAYMENT_METHOD_LABEL[method as "bkash"]} transaction ID` : "Reference"} htmlFor="rp-ref" error={err("reference")}>
                <Input id="rp-ref" name="reference" autoComplete="off" spellCheck={false} />
              </Field>
            </div>
            <Field label="Note" htmlFor="rp-note" error={err("note")}>
              <Textarea id="rp-note" name="note" rows={2} className="min-h-16" />
            </Field>
            <div className="flex flex-wrap justify-end gap-2">
              {!preset ? (
                <Button variant="ghost" onClick={() => setMember(null)}>
                  Change member
                </Button>
              ) : null}
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Record payment"}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
