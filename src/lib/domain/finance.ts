import { fromPaisa, toPaisa, type Money } from "./money";

/**
 * Income comes from two places and is never stored twice:
 * - payments (membership fees and joining fees), recorded against charges;
 * - the `income` table, which only holds other income (supplements, locker rent, ...).
 * Voided payments stay in the database for the audit trail but are left out of every total.
 */

export type PaymentKind = "membership" | "joining" | "other";

export type FinancePayment = { amount: Money; date: string; kind: PaymentKind; voided_at?: string | null };
export type FinanceIncome = { amount: Money; date: string; category: string };
export type FinanceExpense = { amount: Money; date: string; category: string };

export type FinanceInput = {
  payments: FinancePayment[];
  income: FinanceIncome[];
  expenses: FinanceExpense[];
};

export type FinanceSummary = {
  membershipIncome: number;
  joiningIncome: number;
  otherIncome: number;
  totalIncome: number;
  totalExpenses: number;
  net: number;
  expensesByCategory: Record<string, number>;
};

const counted = (p: FinancePayment) => !p.voided_at;

export function summarize({ payments, income, expenses }: FinanceInput): FinanceSummary {
  let membership = 0;
  let joining = 0;
  let other = 0;
  for (const p of payments.filter(counted)) {
    if (p.kind === "joining") joining += toPaisa(p.amount);
    else if (p.kind === "membership") membership += toPaisa(p.amount);
    else other += toPaisa(p.amount);
  }
  for (const i of income) other += toPaisa(i.amount);

  const byCategory: Record<string, number> = {};
  let spent = 0;
  for (const e of expenses) {
    const paisa = toPaisa(e.amount);
    spent += paisa;
    byCategory[e.category] = (byCategory[e.category] ?? 0) + paisa;
  }

  const earned = membership + joining + other;
  return {
    membershipIncome: fromPaisa(membership),
    joiningIncome: fromPaisa(joining),
    otherIncome: fromPaisa(other),
    totalIncome: fromPaisa(earned),
    totalExpenses: fromPaisa(spent),
    net: fromPaisa(earned - spent),
    expensesByCategory: Object.fromEntries(Object.entries(byCategory).map(([k, v]) => [k, fromPaisa(v)])),
  };
}

export type Period = "day" | "month" | "year";

export function periodKey(date: string, period: Period): string {
  if (period === "year") return date.slice(0, 4);
  if (period === "month") return date.slice(0, 7);
  return date.slice(0, 10);
}

export type PeriodRow = { period: string; income: number; expenses: number; net: number };

export function groupByPeriod({ payments, income, expenses }: FinanceInput, period: Period): PeriodRow[] {
  const rows = new Map<string, { income: number; expenses: number }>();
  const bucket = (date: string) => {
    const key = periodKey(date, period);
    let row = rows.get(key);
    if (!row) {
      row = { income: 0, expenses: 0 };
      rows.set(key, row);
    }
    return row;
  };
  for (const p of payments.filter(counted)) bucket(p.date).income += toPaisa(p.amount);
  for (const i of income) bucket(i.date).income += toPaisa(i.amount);
  for (const e of expenses) bucket(e.date).expenses += toPaisa(e.amount);

  return [...rows.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, r]) => ({
      period: key,
      income: fromPaisa(r.income),
      expenses: fromPaisa(r.expenses),
      net: fromPaisa(r.income - r.expenses),
    }));
}
