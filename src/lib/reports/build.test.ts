import { describe, expect, it } from "vitest";
import { buildAttendanceReport, buildDuesReport, buildFinanceReport, buildPaymentsReport, parseReportQuery } from "./build";
import { FINANCE_FIXTURE, FIXTURE_RANGE } from "./fixture";

describe("buildFinanceReport", () => {
  const r = buildFinanceReport(FINANCE_FIXTURE, "month", FIXTURE_RANGE);

  it("has the finance columns", () => {
    expect(r.columns.map((c) => c.label)).toEqual(["Period", "Membership income", "Joining fees", "Other income", "Total income", "Expenses", "Net"]);
  });

  it("has one row per month with data, voided payments left out", () => {
    expect(r.rows.map((x) => x.period)).toEqual(["2026-01", "2026-02", "2026-03"]);
    expect(r.rows[0]).toMatchObject({ membership: 1500, joining: 1000, other: 0, income: 2500, expenses: 2000, net: 500 });
    expect(r.rows[1]).toMatchObject({ membership: 0, other: 300, income: 300, net: 300 });
    expect(r.rows[2]).toMatchObject({ membership: 500 });
  });

  it("totals the range", () => {
    expect(r.totals).toMatchObject({ income: 3300, expenses: 2000, net: 1300 });
  });

  it("leaves out data outside the range", () => {
    const feb = buildFinanceReport(FINANCE_FIXTURE, "month", { from: "2026-02-01", to: "2026-02-28" });
    expect(feb.rows.map((x) => x.period)).toEqual(["2026-02"]);
  });
});

describe("parseReportQuery", () => {
  const q = (o: Record<string, string>) => new URLSearchParams(o);

  it("rejects a reversed range", () => {
    expect(parseReportQuery("finance", q({ from: "2026-03-01", to: "2026-01-01" }))).toEqual({ error: "The start date must be before the end date." });
  });

  it("rejects an unknown report", () => {
    expect(parseReportQuery("bogus", q({}))).toEqual({ error: "Unknown report." });
  });

  it("limits daily reports to 366 days", () => {
    expect(parseReportQuery("finance", q({ period: "day", from: "2025-01-01", to: "2026-03-01" }))).toEqual({ error: "Daily reports cover at most 366 days." });
  });

  it("reads a valid query", () => {
    expect(parseReportQuery("payments", q({ format: "xlsx", period: "year", from: "2026-01-01", to: "2026-12-31" }))).toEqual({ type: "payments", format: "xlsx", period: "year", from: "2026-01-01", to: "2026-12-31" });
  });
});

describe("other reports", () => {
  it("totals payments without voided ones", () => {
    const r = buildPaymentsReport(
      [
        { transaction_code: "TXN-1", member_code: "NFG-0001", member_name: "A", paid_on: "2026-01-02", period_month: "2026-01-01", charge_amount: 1500, amount: 1000, balance_after: 500, method: "cash", voided_at: null },
        { transaction_code: "TXN-2", member_code: "NFG-0002", member_name: "B", paid_on: "2026-01-03", period_month: "2026-01-01", charge_amount: 1500, amount: 1500, balance_after: 0, method: "bkash", voided_at: "2026-01-04T00:00:00Z" },
      ],
      FIXTURE_RANGE,
    );
    expect(r.rows.map((x) => x.status)).toEqual(["Partly paid", "Voided"]);
    expect(r.totals).toEqual({ amount: 1000 });
  });

  it("sums dues", () => {
    const r = buildDuesReport([
      { member_code: "NFG-0001", full_name: "A", phone: "01700000000", current_plan_name: "1 Month", membership_end: "2026-01-31", total_due: 500, oldest_due_month: "2026-01-01" },
      { member_code: "NFG-0002", full_name: "B", phone: "01700000001", current_plan_name: null, membership_end: null, total_due: 250.5, oldest_due_month: null },
    ]);
    expect(r.totals).toEqual({ total_due: 750.5 });
  });

  it("counts visits per member", () => {
    const r = buildAttendanceReport(
      [
        { member_id: "a", visit_date: "2026-01-02" },
        { member_id: "a", visit_date: "2026-01-05" },
        { member_id: "b", visit_date: "2026-01-05" },
      ],
      { a: { full_name: "Ann", member_code: "NFG-0001" }, b: { full_name: "Bob", member_code: "NFG-0002" } },
      FIXTURE_RANGE,
    );
    expect(r.rows[0]).toMatchObject({ member_code: "NFG-0001", visits: 2, last_visit: "2026-01-05" });
    expect(r.totals).toEqual({ visits: 3 });
  });
});
