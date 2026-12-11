import { groupByPeriod, type FinanceInput } from "@/lib/domain/finance";

const SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type RevenuePoint = { month: string; label: string; income: number; expenses: number; net: number };

/** One row per month for the `months` months ending at endMonth ("YYYY-MM-.."), empty months as zeros. */
export function buildRevenueSeries(input: FinanceInput, endMonth: string, months: number): RevenuePoint[] {
  const byMonth = new Map(groupByPeriod(input, "month").map((r) => [r.period, r]));
  const endY = Number(endMonth.slice(0, 4));
  const endM = Number(endMonth.slice(5, 7)) - 1;
  const out: RevenuePoint[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const index = endY * 12 + endM - i;
    const y = Math.floor(index / 12);
    const m = index % 12;
    const month = `${y}-${String(m + 1).padStart(2, "0")}`;
    const row = byMonth.get(month);
    out.push({ month, label: SHORT[m], income: row?.income ?? 0, expenses: row?.expenses ?? 0, net: row?.net ?? 0 });
  }
  return out;
}
