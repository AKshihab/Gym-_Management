"use client";

import { useActionState, useState } from "react";
import { voidPayment } from "@/app/admin/payments/actions";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/form";
import { Notice } from "@/components/ui/states";
import { INITIAL_RESULT, type ActionResult } from "@/lib/actions";
import { formatBDT } from "@/lib/format";
import { keepValues } from "@/components/ui/keep-values";

/** Voiding keeps the payment on record with its reason and puts the amount back on the charge. */
export function VoidPaymentDialog({ paymentId, transactionCode, amount }: { paymentId: string; transactionCode: string; amount: number }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(async (prev: ActionResult, form: FormData) => {
    const result = await voidPayment(prev, form);
    if (result.ok) setOpen(false);
    return result;
  }, INITIAL_RESULT);
  const err = (k: string) => (!state.ok ? state.fieldErrors?.[k] : undefined);

  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Void ${transactionCode}`}>
        Void
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Void ${transactionCode}?`}
        description={`${formatBDT(amount)} goes back to being owed. The payment stays in the records, marked voided, with your reason.`}
      >
        <form action={formAction} {...keepValues(formAction)} className="grid gap-4" noValidate>
          {!state.ok ? <Notice tone="error">{state.error}</Notice> : null}
          <input type="hidden" name="payment_id" value={paymentId} />
          <Field label="Reason" htmlFor={`void-${paymentId}`} error={err("reason")} hint="For example: entered twice, wrong member." required>
            <Textarea id={`void-${paymentId}`} name="reason" rows={2} className="min-h-16" required minLength={5} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" disabled={pending}>
              {pending ? "Voiding…" : "Void payment"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
