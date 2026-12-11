import { describe, expect, it } from "vitest";
import { formatBDT, formatBDTPlain, formatDate, formatMonth } from "./format";

describe("formatBDT", () => {
  it("formats whole taka without decimals", () => {
    expect(formatBDT(1500)).toBe("৳1,500");
  });

  it("keeps paisa when present", () => {
    expect(formatBDT(1500.5)).toBe("৳1,500.50");
  });

  it("formats zero", () => {
    expect(formatBDT(0)).toBe("৳0");
  });

  it("accepts numeric strings from Postgres numeric columns", () => {
    expect(formatBDT("2500.00")).toBe("৳2,500");
  });

  it("puts the minus sign before the symbol", () => {
    expect(formatBDT(-300)).toBe("-৳300");
  });
});

describe("formatMonth", () => {
  it("names the month and year of a date string", () => {
    expect(formatMonth("2026-03-01")).toBe("March 2026");
  });
});

describe("formatDate", () => {
  it("formats a date-only string without shifting the day", () => {
    expect(formatDate("2026-01-31")).toBe("31 Jan 2026");
  });

  it("returns a dash for empty values", () => {
    expect(formatDate(null)).toBe("—");
  });
});


describe("formatBDTPlain", () => {
  it("writes taka with a BDT prefix for PDFs, where the ৳ glyph is missing", () => {
    expect(formatBDTPlain(1500)).toBe("BDT 1,500");
    expect(formatBDTPlain(1500.5)).toBe("BDT 1,500.50");
  });
});
