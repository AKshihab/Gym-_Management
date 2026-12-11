import { describe, expect, it } from "vitest";
import { receiptRow, receiptSettings } from "./fixture";
import { renderReceiptPdf } from "./pdf";
import { buildReceipt } from "./receipt";

const latin1 = (bytes: Uint8Array) => Buffer.from(bytes).toString("latin1");

describe("renderReceiptPdf", () => {
  const bytes = renderReceiptPdf(buildReceipt(receiptRow(), receiptSettings));
  const text = latin1(bytes);

  it("is a PDF", () => {
    expect(latin1(bytes.slice(0, 5))).toBe("%PDF-");
  });

  it("carries the transaction code and the balance", () => {
    expect(text).toContain("TXN-20260305-0007");
    expect(text).toContain("BDT 500");
  });

  it("has no developer credit", () => {
    expect(text).not.toContain("SafeTechiT");
  });
});
