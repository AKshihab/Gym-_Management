import { formatBDT } from "@/lib/format";
import { fromPaisa, toPaisa, type Money } from "./money";

export type ChargeStatus = "paid" | "partial" | "due";

export type PaymentLike = { amount: Money; voided_at?: string | null };

export const CHARGE_STATUS_LABEL: Record<ChargeStatus, string> = {
  paid: "Paid",
  partial: "Partial",
  due: "Due",
};

/** Total of payments that still count: voided payments are kept for the record but excluded. */
export function sumPaid(payments: Array<PaymentLike>): number {
  return fromPaisa(payments.reduce((t, p) => (p.voided_at ? t : t + toPaisa(p.amount)), 0));
}

export function chargeStatus(amount: Money, paid: Money): ChargeStatus {
  const a = toPaisa(amount);
  const p = toPaisa(paid);
  if (p >= a) return "paid";
  if (p > 0) return "partial";
  return "due";
}

/** What is still owed on a charge after the given payments. Never negative. */
export function outstanding(amount: Money, payments: Array<Money | PaymentLike>): number {
  const paid = payments.reduce<number>((t, p) => {
    if (p !== null && typeof p === "object") return p.voided_at ? t : t + toPaisa(p.amount);
    return t + toPaisa(p);
  }, 0);
  return fromPaisa(Math.max(0, toPaisa(amount) - paid));
}

export type AmountCheck = { ok: true } | { ok: false; error: string };

/** Mirrors the database rule in record_payment, so the form can explain before submitting. */
export function validatePaymentAmount(due: Money, amount: Money): AmountCheck {
  const d = toPaisa(due);
  const a = toPaisa(amount);
  if (d <= 0) return { ok: false, error: "This charge is already paid in full." };
  if (a <= 0) return { ok: false, error: "Enter an amount above zero." };
  if (a > d) return { ok: false, error: `That is more than the ${formatBDT(fromPaisa(d))} due.` };
  return { ok: true };
}
