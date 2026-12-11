import { toPaisa, fromPaisa, type Money } from "@/lib/domain/money";
import { formatDate, formatMonth } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, type PAYMENT_METHODS } from "@/lib/validation/schemas";

export type PaymentStatus = "paid" | "partial" | "voided";
export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = { paid: "Paid in full", partial: "Partly paid", voided: "Voided" };

export function paymentStatus(p: { balance_after: Money; voided_at: string | null }): PaymentStatus {
  if (p.voided_at) return "voided";
  return toPaisa(p.balance_after) <= 0 ? "paid" : "partial";
}

/** A payment as read for its receipt: the payment row plus who paid, what for, and who took it. */
export type ReceiptRow = {
  id: string;
  transaction_code: string;
  amount: Money;
  method: (typeof PAYMENT_METHODS)[number];
  paid_on: string;
  reference: string | null;
  note: string | null;
  charge_amount: Money;
  paid_before: Money;
  balance_after: Money;
  voided_at: string | null;
  void_reason: string | null;
  member: { member_code: string; full_name: string; phone: string };
  charge: { description: string; period_month: string; kind: string };
  received_by_name: string | null;
};

export type ReceiptView = {
  id: string;
  transactionCode: string;
  issuedOn: string;
  method: string;
  reference: string | null;
  note: string | null;
  memberCode: string;
  memberName: string;
  memberPhone: string;
  description: string;
  periodLabel: string;
  chargeAmount: number;
  paidBefore: number;
  amountPaid: number;
  balanceAfter: number;
  status: PaymentStatus;
  statusLabel: string;
  voidReason: string | null;
  receivedBy: string | null;
  gym: { phone: string | null; email: string | null; address: string | null };
};

const num = (v: Money) => fromPaisa(toPaisa(v));

export function buildReceipt(row: ReceiptRow, settings: { phone: string | null; email: string | null; address: string | null }): ReceiptView {
  const status = paymentStatus(row);
  return {
    id: row.id,
    transactionCode: row.transaction_code,
    issuedOn: formatDate(row.paid_on),
    method: PAYMENT_METHOD_LABEL[row.method] ?? row.method,
    reference: row.reference,
    note: row.note,
    memberCode: row.member.member_code,
    memberName: row.member.full_name,
    memberPhone: row.member.phone,
    description: row.charge.description,
    periodLabel: formatMonth(row.charge.period_month),
    chargeAmount: num(row.charge_amount),
    paidBefore: num(row.paid_before),
    amountPaid: num(row.amount),
    balanceAfter: num(row.balance_after),
    status,
    statusLabel: PAYMENT_STATUS_LABEL[status],
    voidReason: row.void_reason,
    receivedBy: row.received_by_name,
    gym: { phone: settings.phone, email: settings.email, address: settings.address },
  };
}
