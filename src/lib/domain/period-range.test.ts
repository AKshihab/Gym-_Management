import { describe, expect, it } from "vitest";
import { parsePeriodRange } from "./period-range";

const get = (o: Record<string, string>) => (k: string) => o[k];
const TODAY = "2026-12-11";

describe("parsePeriodRange", () => {
  it("defaults to this month", () => {
    expect(parsePeriodRange(get({}), TODAY)).toMatchObject({ mode: "month", month: "2026-12", from: "2026-12-01", to: "2026-12-31", label: "December 2026" });
  });

  it("reads a month, ending on its last day", () => {
    expect(parsePeriodRange(get({ mode: "month", month: "2026-02" }), TODAY)).toMatchObject({ from: "2026-02-01", to: "2026-02-28" });
  });

  it("reads a year", () => {
    expect(parsePeriodRange(get({ mode: "year", year: "2025" }), TODAY)).toMatchObject({ mode: "year", from: "2025-01-01", to: "2025-12-31", label: "2025" });
  });

  it("reads a custom range and swaps a reversed one", () => {
    expect(parsePeriodRange(get({ mode: "range", from: "2026-03-10", to: "2026-03-01" }), TODAY)).toMatchObject({ mode: "range", from: "2026-03-01", to: "2026-03-10", label: "1 Mar 2026 to 10 Mar 2026" });
  });

  it("falls back to this month on nonsense", () => {
    expect(parsePeriodRange(get({ mode: "range", from: "x", to: "2026-03-01" }), TODAY)).toMatchObject({ mode: "month", from: "2026-12-01" });
    expect(parsePeriodRange(get({ mode: "month", month: "2026-13" }), TODAY)).toMatchObject({ month: "2026-12" });
  });
});
