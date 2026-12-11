import "server-only";
import type { FinanceInput, FinancePayment } from "@/lib/domain/finance";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

type T = Database["public"]["Tables"];
export type ExpenseRow = T["expenses"]["Row"];
export type IncomeRow = T["income"]["Row"];
export type Range = { from: string; to: string };

const PAGE = 1000;

/** PostgREST returns at most 1000 rows a request; reports page through everything in the range. */
export async function fetchAll<R>(what: string, page: (from: number, to: number) => PromiseLike<{ data: R[] | null; error: { message: string } | null }>): Promise<R[]> {
  const out: R[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(`Could not load ${what}: ${error.message}`);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) return out;
  }
}

/** Payments (by charge kind), other income and expenses in the range: the input to every finance total. */
export async function financeInput(range: Range): Promise<FinanceInput> {
  const supabase = await createClient();
  const [payments, income, expenses] = await Promise.all([
    fetchAll("payments", (a, b) => supabase.from("payments").select("amount, paid_on, voided_at, charges(kind)").gte("paid_on", range.from).lte("paid_on", range.to).order("paid_on").order("id").range(a, b)),
    fetchAll("income", (a, b) => supabase.from("income").select("amount, received_on, category").gte("received_on", range.from).lte("received_on", range.to).order("received_on").order("id").range(a, b)),
    fetchAll("expenses", (a, b) => supabase.from("expenses").select("amount, spent_on, category").gte("spent_on", range.from).lte("spent_on", range.to).order("spent_on").order("id").range(a, b)),
  ]);
  return {
    payments: payments.map((p) => ({ amount: Number(p.amount), date: p.paid_on, voided_at: p.voided_at, kind: (p.charges?.kind ?? "other") as FinancePayment["kind"] })),
    income: income.map((i) => ({ amount: Number(i.amount), date: i.received_on, category: i.category })),
    expenses: expenses.map((e) => ({ amount: Number(e.amount), date: e.spent_on, category: e.category })),
  };
}

export async function listExpenses(range: Range): Promise<ExpenseRow[]> {
  const supabase = await createClient();
  return fetchAll("expenses", (a, b) => supabase.from("expenses").select("*").gte("spent_on", range.from).lte("spent_on", range.to).order("spent_on", { ascending: false }).order("created_at", { ascending: false }).range(a, b));
}

export async function listIncome(range: Range): Promise<IncomeRow[]> {
  const supabase = await createClient();
  return fetchAll("income", (a, b) => supabase.from("income").select("*").gte("received_on", range.from).lte("received_on", range.to).order("received_on", { ascending: false }).order("created_at", { ascending: false }).range(a, b));
}
