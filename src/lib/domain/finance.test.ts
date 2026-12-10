import { describe, expect, it } from "vitest";
import { groupByPeriod, periodKey, summarize } from "./finance";

const payments = [
  { amount: "1500.00", date: "2026-03-01", kind: "membership" as const, voided_at: null },
  { amount: 1000, date: "2026-03-02", kind: "joining" as const, voided_at: null },
  { amount: 800, date: "2026-03-02", kind: "membership" as const, voided_at: "2026-03-03T09:00:00Z" },
  { amount: 700, date: "2026-04-05", kind: "membership" as const },
];
const income = [{ amount: 300, date: "2026-03-04", category: "supplements" }];
const expenses = [
  { amount: 5000, date: "2026-03-01", category: "rent" },
  { amount: "1200.50", date: "2026-03-15", category: "electricity" },
];

describe("summarize", () => {
  it("splits income by source and leaves out voided payments", () => {
    const s = summarize({ payments, income, expenses });
    expect(s.membershipIncome).toBe(2200);
    expect(s.joiningIncome).toBe(1000);
    expect(s.otherIncome).toBe(300);
    expect(s.totalIncome).toBe(3500);
  });

  it("totals expenses by category and computes net profit", () => {
    const s = summarize({ payments, income, expenses });
    expect(s.totalExpenses).toBe(6200.5);
    expect(s.expensesByCategory).toEqual({ rent: 5000, electricity: 1200.5 });
    expect(s.net).toBe(-2700.5);
  });

  it("returns zeros for an empty period", () => {
    const s = summarize({ payments: [], income: [], expenses: [] });
    expect(s).toMatchObject({ totalIncome: 0, totalExpenses: 0, net: 0 });
  });
});

describe("periodKey", () => {
  it("keys by day, month or year", () => {
    expect(periodKey("2026-03-04", "day")).toBe("2026-03-04");
    expect(periodKey("2026-03-04", "month")).toBe("2026-03");
    expect(periodKey("2026-03-04", "year")).toBe("2026");
  });
});

describe("groupByPeriod", () => {
  it("sums income and expenses per month in date order", () => {
    const rows = groupByPeriod({ payments, income, expenses }, "month");
    expect(rows).toEqual([
      { period: "2026-03", income: 2800, expenses: 6200.5, net: -3400.5 },
      { period: "2026-04", income: 700, expenses: 0, net: 700 },
    ]);
  });
});
