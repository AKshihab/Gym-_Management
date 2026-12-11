import type { FinanceInput } from "@/lib/domain/finance";

/** The finance data from the plan's report test, reused by the xlsx and pdf tests. */
export const FINANCE_FIXTURE: FinanceInput = {
  payments: [
    { amount: 1500, date: "2026-01-05", kind: "membership" },
    { amount: 1000, date: "2026-01-05", kind: "joining" },
    { amount: 800, date: "2026-02-10", kind: "membership", voided_at: "2026-02-11T00:00:00Z" },
    { amount: 500, date: "2026-03-31", kind: "membership" },
  ],
  income: [{ amount: 300, date: "2026-02-14", category: "day_pass" }],
  expenses: [{ amount: 2000, date: "2026-01-31", category: "rent" }],
};

export const FIXTURE_RANGE = { from: "2026-01-01", to: "2026-03-31" };
