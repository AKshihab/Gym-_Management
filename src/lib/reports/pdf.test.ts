import { describe, expect, it } from "vitest";
import { buildFinanceReport } from "./build";
import { FINANCE_FIXTURE, FIXTURE_RANGE } from "./fixture";
import { reportToPdf } from "./pdf";

describe("reportToPdf", () => {
  const text = new TextDecoder("latin1").decode(reportToPdf(buildFinanceReport(FINANCE_FIXTURE, "month", FIXTURE_RANGE)));

  it("is a PDF", () => expect(text.startsWith("%PDF-")).toBe(true));
  it("shows money in plain BDT", () => expect(text).toContain("BDT 3,300"));
  it("has no taka sign the built-in fonts can't draw", () => expect(text).not.toContain("৳"));
});
