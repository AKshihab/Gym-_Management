import { describe, expect, it } from "vitest";
import { chargeStatus, outstanding, sumPaid, validatePaymentAmount } from "./billing";

describe("chargeStatus", () => {
  it("is due when nothing has been paid", () => {
    expect(chargeStatus(1500, 0)).toBe("due");
  });

  it("is partial when some but not all is paid", () => {
    expect(chargeStatus(1500, 1000)).toBe("partial");
  });

  it("is paid when the full amount is covered", () => {
    expect(chargeStatus(1500, 1500)).toBe("paid");
  });

  it("treats a zero-amount charge as paid", () => {
    expect(chargeStatus(0, 0)).toBe("paid");
  });

  it("accepts numeric strings from Postgres", () => {
    expect(chargeStatus("1500.00", "1499.99")).toBe("partial");
  });
});

describe("outstanding", () => {
  it("subtracts payments from the fee (the spec's 1500 / 1000 / 500 example)", () => {
    expect(outstanding(1500, [1000])).toBe(500);
  });

  it("adds up several payments in one month", () => {
    expect(outstanding(1500, [500, 400, 100])).toBe(500);
  });

  it("never goes below zero", () => {
    expect(outstanding(1500, [2000])).toBe(0);
  });

  it("avoids floating point drift on paisa", () => {
    expect(outstanding(100.3, [0.1, 0.2])).toBe(100);
  });

  it("ignores voided payments", () => {
    expect(
      outstanding(1500, [
        { amount: 1000, voided_at: null },
        { amount: 500, voided_at: "2026-03-02T10:00:00Z" },
      ]),
    ).toBe(500);
  });
});

describe("sumPaid", () => {
  it("adds only payments that were not voided", () => {
    expect(
      sumPaid([
        { amount: "700.00", voided_at: null },
        { amount: 300, voided_at: "2026-03-02T10:00:00Z" },
        { amount: 200 },
      ]),
    ).toBe(900);
  });
});

describe("validatePaymentAmount", () => {
  it("accepts an amount up to the amount due", () => {
    expect(validatePaymentAmount(500, 500)).toEqual({ ok: true });
  });

  it("rejects paying more than is due", () => {
    expect(validatePaymentAmount(500, 600)).toEqual({
      ok: false,
      error: "That is more than the ৳500 due.",
    });
  });

  it("rejects zero", () => {
    expect(validatePaymentAmount(500, 0)).toEqual({ ok: false, error: "Enter an amount above zero." });
  });

  it("rejects payments on a settled charge", () => {
    expect(validatePaymentAmount(0, 100)).toEqual({ ok: false, error: "This charge is already paid in full." });
  });
});
