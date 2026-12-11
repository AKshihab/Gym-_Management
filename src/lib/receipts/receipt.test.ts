import { describe, expect, it } from "vitest";
import { receiptRow, receiptSettings } from "./fixture";
import { buildReceipt, paymentStatus } from "./receipt";

describe("buildReceipt", () => {
  it("shows a part payment with what is still due", () => {
    const v = buildReceipt(receiptRow(), receiptSettings);
    expect(v.amountPaid).toBe(1000);
    expect(v.balanceAfter).toBe(500);
    expect(v.chargeAmount).toBe(1500);
    expect(v.paidBefore).toBe(0);
    expect(v.statusLabel).toBe("Partly paid");
    expect(v.periodLabel).toBe("March 2026");
    expect(v.memberCode).toBe("NFG-0042");
    expect(v.method).toBe("bKash");
    expect(v.receivedBy).toBe("Gym Admin");
    expect(v.gym).toEqual(receiptSettings);
  });

  it("marks the payment that clears the charge as paid in full", () => {
    const v = buildReceipt(receiptRow({ paid_before: 1000, amount: 500, balance_after: 0 }), receiptSettings);
    expect(v.statusLabel).toBe("Paid in full");
  });

  it("shows a voided payment with its reason", () => {
    const v = buildReceipt(receiptRow({ voided_at: "2026-03-06T10:00:00Z", void_reason: "Entered twice" }), receiptSettings);
    expect(v.statusLabel).toBe("Voided");
    expect(v.voidReason).toBe("Entered twice");
  });
});

describe("paymentStatus", () => {
  it("is paid when nothing is left, partial otherwise", () => {
    expect(paymentStatus({ balance_after: 0, voided_at: null })).toBe("paid");
    expect(paymentStatus({ balance_after: 500, voided_at: null })).toBe("partial");
    expect(paymentStatus({ balance_after: 0, voided_at: "2026-03-06T10:00:00Z" })).toBe("voided");
  });
});
