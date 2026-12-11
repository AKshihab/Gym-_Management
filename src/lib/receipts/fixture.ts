import type { ReceiptRow } from "./receipt";

export const receiptRow = (over: Partial<ReceiptRow> = {}): ReceiptRow => ({
  id: "6f1c1a52-1111-4a5b-9c3d-000000000001",
  transaction_code: "TXN-20260305-0007",
  amount: 1000,
  method: "bkash",
  paid_on: "2026-03-05",
  reference: "8N7A6B5C",
  note: null,
  charge_amount: 1500,
  paid_before: 0,
  balance_after: 500,
  voided_at: null,
  void_reason: null,
  member: { member_code: "NFG-0042", full_name: "Rahim Uddin", phone: "01711223344" },
  charge: { description: "1 Month membership", period_month: "2026-03-01", kind: "membership" },
  received_by_name: "Gym Admin",
  ...over,
});

export const receiptSettings = { phone: "01700000000", email: "desk@naturalfitness.test", address: "Road 1, Dhaka" };
