import { describe, expect, it } from "vitest";
import { buildRevenueSeries } from "./revenue";

describe("buildRevenueSeries", () => {
  it("fills 12 months ending at endMonth, excluding voided payments", () => {
    const s = buildRevenueSeries(
      {
        payments: [
          { amount: 1500, date: "2026-03-05", kind: "membership" },
          { amount: 900, date: "2026-03-06", kind: "membership", voided_at: "2026-03-07T00:00:00Z" },
        ],
        income: [{ amount: 300, date: "2026-01-10", category: "day_pass" }],
        expenses: [{ amount: 500, date: "2026-02-01", category: "rent" }],
      },
      "2026-03-01",
      12,
    );
    expect(s).toHaveLength(12);
    expect(s[0].month).toBe("2025-04");
    expect(s[11].month).toBe("2026-03");
    expect(s[11]).toMatchObject({ income: 1500, expenses: 0, net: 1500, label: "Mar" });
    expect(s[10]).toMatchObject({ income: 0, expenses: 500, net: -500 });
    expect(s[9].income).toBe(300);
    expect(s[3]).toMatchObject({ income: 0, expenses: 0, net: 0 });
  });
});
