import "server-only";
import { looksLikeMemberCode } from "@/lib/domain/member-code";
import { addMonths, monthStart } from "@/lib/domain/membership";
import { getSiteSettings } from "@/lib/data/public";
import { buildReceipt, type PaymentStatus, type ReceiptRow, type ReceiptView } from "@/lib/receipts/receipt";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { PAYMENT_METHODS } from "@/lib/validation/schemas";
import { fetchAll } from "./finance";
import type { parseListParams } from "./list-params";

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_SORTS = ["newest", "oldest", "amount"] as const;
export type PaymentSort = (typeof PAYMENT_SORTS)[number];
export type PaymentFilter = { method?: PaymentMethod; status?: PaymentStatus; month?: string; from?: string; to?: string };

export type PaymentRow = {
  id: string;
  transaction_code: string;
  member_id: string;
  member_code: string;
  member_name: string;
  paid_on: string;
  period_month: string;
  charge_amount: number;
  amount: number;
  balance_after: number;
  method: PaymentMethod;
  reference: string | null;
  voided_at: string | null;
  void_reason: string | null;
};

const MONTH = /^\d{4}-\d{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function parsePaymentFilter(get: (k: string) => string | undefined): PaymentFilter {
  const method = get("method");
  const status = get("status");
  const month = get("month");
  const from = get("from");
  const to = get("to");
  return {
    method: method && (PAYMENT_METHODS as readonly string[]).includes(method) ? (method as PaymentMethod) : undefined,
    status: status === "paid" || status === "partial" || status === "voided" ? status : undefined,
    month: month && MONTH.test(month) ? month : undefined,
    from: from && DATE.test(from) ? from : undefined,
    to: to && DATE.test(to) ? to : undefined,
  };
}

type ListParams = ReturnType<typeof parseListParams<PaymentSort>>;
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

export async function listPayments(params: ListParams, filter: PaymentFilter): Promise<{ rows: PaymentRow[]; total: number }> {
  const supabase = await createClient();
  let query = supabase
    .from("payments")
    .select(
      "id, transaction_code, member_id, paid_on, charge_amount, amount, balance_after, method, reference, voided_at, void_reason, members!inner(full_name, member_code), charges!inner(period_month)",
      { count: "exact" },
    );

  if (filter.method) query = query.eq("method", filter.method);
  if (filter.status === "voided") query = query.not("voided_at", "is", null);
  if (filter.status === "paid") query = query.is("voided_at", null).eq("balance_after", 0);
  if (filter.status === "partial") query = query.is("voided_at", null).gt("balance_after", 0);
  if (filter.month) {
    const start = `${filter.month}-01`;
    query = query.gte("paid_on", start).lt("paid_on", addMonths(start, 1));
  }
  if (filter.from) query = query.gte("paid_on", filter.from);
  if (filter.to) query = query.lte("paid_on", filter.to);

  const q = params.q;
  if (q) {
    const code = looksLikeMemberCode(q);
    if (/^TXN/i.test(q)) query = query.ilike("transaction_code", `%${likeEscape(q.toUpperCase())}%`);
    else if (code) query = query.eq("members.member_code", code);
    else query = query.ilike("members.full_name", `%${likeEscape(q)}%`);
  }

  if (params.sort === "oldest") query = query.order("paid_on").order("created_at");
  else if (params.sort === "amount") query = query.order("amount", { ascending: false });
  else query = query.order("paid_on", { ascending: false }).order("created_at", { ascending: false });

  const from = (params.page - 1) * params.pageSize;
  const result = await query.range(from, from + params.pageSize - 1);
  if (result.error?.code === "PGRST103") return { rows: [], total: result.count ?? 0 };
  if (result.error) throw new Error(`Could not load payments: ${result.error.message}`);

  return {
    total: result.count ?? 0,
    rows: (result.data ?? []).map((p) => ({
      id: p.id,
      transaction_code: p.transaction_code,
      member_id: p.member_id,
      member_code: p.members.member_code,
      member_name: p.members.full_name,
      paid_on: p.paid_on,
      period_month: p.charges.period_month,
      charge_amount: Number(p.charge_amount),
      amount: Number(p.amount),
      balance_after: Number(p.balance_after),
      method: p.method,
      reference: p.reference,
      voided_at: p.voided_at,
      void_reason: p.void_reason,
    })),
  };
}

/** Money collected in a month (YYYY-MM), voided payments excluded. */
export async function monthlyCollection(month: string): Promise<{ total: number; count: number; byMethod: Record<PaymentMethod, number> }> {
  const supabase = await createClient();
  const start = monthStart(`${month}-01`);
  const data = await fetchAll("the month's collection", (a, b) =>
    supabase.from("payments").select("amount, method").is("voided_at", null).gte("paid_on", start).lt("paid_on", addMonths(start, 1)).order("id").range(a, b),
  );
  const byMethod = Object.fromEntries(PAYMENT_METHODS.map((m) => [m, 0])) as Record<PaymentMethod, number>;
  let paisa = 0;
  for (const p of data) {
    const v = Math.round(Number(p.amount) * 100);
    paisa += v;
    byMethod[p.method] = Math.round(byMethod[p.method] * 100 + v) / 100;
  }
  return { total: paisa / 100, count: data.length, byMethod };
}

export type OpenCharge = { id: string; description: string; period_month: string; amount: number; balance: number };

/** Charges with money still owed, oldest first. */
export async function openCharges(memberId: string): Promise<OpenCharge[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("charge_balances")
    .select("id, description, period_month, amount, balance")
    .eq("member_id", memberId)
    .gt("balance", 0)
    .order("period_month")
    .order("created_at");
  if (error) throw new Error(`Could not load charges: ${error.message}`);
  return (data ?? []).map((c) => ({
    id: c.id as string,
    description: c.description as string,
    period_month: c.period_month as string,
    amount: Number(c.amount),
    balance: Number(c.balance),
  }));
}

/**
 * A receipt, if the signed-in user may see it. RLS lets admins read every payment and members only
 * their own, so a null here is "not found" for everyone else.
 */
export async function getReceipt(id: string): Promise<ReceiptView | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("payments")
    .select(
      "id, transaction_code, amount, method, paid_on, reference, note, charge_amount, paid_before, balance_after, voided_at, void_reason, received_by, members(member_code, full_name, phone), charges(description, period_month, kind)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load the receipt: ${error.message}`);
  if (!data || !data.members || !data.charges) return null;

  // Members can't read staff profiles; the name is looked up only after RLS has allowed the payment.
  let receivedBy: string | null = null;
  if (data.received_by) {
    const { data: profile } = await createAdminClient().from("profiles").select("full_name").eq("id", data.received_by).maybeSingle();
    receivedBy = profile?.full_name || null;
  }

  const row: ReceiptRow = { ...data, member: data.members, charge: data.charges, received_by_name: receivedBy };
  const settings = await getSiteSettings();
  return buildReceipt(row, settings);
}

export type BillingCharge = {
  id: string;
  kind: string;
  description: string;
  period_month: string;
  amount: number;
  paid: number;
  balance: number;
  status: string;
  due_date: string | null;
  payments: Array<{ id: string; transaction_code: string; amount: number; method: PaymentMethod; paid_on: string; reference: string | null; voided_at: string | null; void_reason: string | null }>;
};

/** Every charge for a member, newest month first, each with all of its payments. */
export async function getMemberBilling(memberId: string): Promise<BillingCharge[]> {
  const supabase = await createClient();
  const [charges, payments] = await Promise.all([
    supabase.from("charge_balances").select("id, kind, description, period_month, amount, paid, balance, status, due_date").eq("member_id", memberId).order("period_month", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("payments").select("id, charge_id, transaction_code, amount, method, paid_on, reference, voided_at, void_reason").eq("member_id", memberId).order("paid_on").order("created_at"),
  ]);
  if (charges.error || payments.error) throw new Error(`Could not load billing: ${(charges.error ?? payments.error)?.message}`);
  const byCharge = new Map<string, BillingCharge["payments"]>();
  for (const p of payments.data ?? []) {
    const list = byCharge.get(p.charge_id) ?? [];
    list.push({ ...p, amount: Number(p.amount) });
    byCharge.set(p.charge_id, list);
  }
  return (charges.data ?? []).map((c) => ({
    id: c.id as string,
    kind: c.kind as string,
    description: c.description as string,
    period_month: c.period_month as string,
    amount: Number(c.amount),
    paid: Number(c.paid),
    balance: Number(c.balance),
    status: c.status as string,
    due_date: c.due_date,
    payments: byCharge.get(c.id as string) ?? [],
  }));
}
