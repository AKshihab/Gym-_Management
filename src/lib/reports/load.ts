import "server-only";
import { fetchAll, financeInput } from "@/lib/data/admin/finance";
import { createClient } from "@/lib/supabase/server";
import { buildAttendanceReport, buildDuesReport, buildFinanceReport, buildMembersReport, buildPaymentsReport, type Report, type ReportQuery } from "./build";

/** Reads what a report needs under the caller's RLS. Only admins can read payments, so only admins get rows. */
export async function loadReport(q: ReportQuery): Promise<Report> {
  const range = { from: q.from, to: q.to };
  const supabase = await createClient();

  if (q.type === "finance") return buildFinanceReport(await financeInput(range), q.period, range);

  if (q.type === "payments") {
    const rows = await fetchAll("payments", (a, b) =>
      supabase
        .from("payments")
        .select("transaction_code, paid_on, charge_amount, amount, balance_after, method, voided_at, members!inner(full_name, member_code), charges!inner(period_month)")
        .gte("paid_on", range.from)
        .lte("paid_on", range.to)
        .order("paid_on")
        .order("created_at")
        .range(a, b),
    );
    return buildPaymentsReport(
      rows.map((p) => ({
        transaction_code: p.transaction_code,
        member_code: p.members.member_code,
        member_name: p.members.full_name,
        paid_on: p.paid_on,
        period_month: p.charges.period_month,
        charge_amount: Number(p.charge_amount),
        amount: Number(p.amount),
        balance_after: Number(p.balance_after),
        method: p.method,
        voided_at: p.voided_at,
      })),
      range,
    );
  }

  if (q.type === "dues") {
    const members = await fetchAll("dues", (a, b) =>
      supabase.from("member_overview").select("id, member_code, full_name, phone, current_plan_name, membership_end, total_due").is("archived_at", null).gt("total_due", 0).order("total_due", { ascending: false }).order("member_code").range(a, b),
    );
    const ids = members.map((m) => m.id as string);
    const oldest = new Map<string, string | null>();
    for (let i = 0; i < ids.length; i += 200) {
      const { data, error } = await supabase.from("member_balances").select("member_id, oldest_due_month").in("member_id", ids.slice(i, i + 200));
      if (error) throw new Error(`Could not load dues: ${error.message}`);
      for (const b of data ?? []) oldest.set(b.member_id as string, b.oldest_due_month);
    }
    return buildDuesReport(
      members.map((m) => ({
        member_code: m.member_code as string,
        full_name: m.full_name as string,
        phone: m.phone as string,
        current_plan_name: m.current_plan_name,
        membership_end: m.membership_end,
        total_due: Number(m.total_due ?? 0),
        oldest_due_month: oldest.get(m.id as string) ?? null,
      })),
    );
  }

  if (q.type === "members") {
    const members = await fetchAll("members", (a, b) =>
      supabase
        .from("member_overview")
        .select("member_code, full_name, phone, gender, joining_date, current_plan_name, membership_end, membership_state, status, total_due")
        .gte("joining_date", range.from)
        .lte("joining_date", range.to)
        .order("joining_date")
        .order("member_code")
        .range(a, b),
    );
    return buildMembersReport(
      members.map((m) => ({
        member_code: m.member_code as string,
        full_name: m.full_name as string,
        phone: m.phone as string,
        gender: m.gender as string,
        joined_on: m.joining_date as string,
        current_plan_name: m.current_plan_name,
        membership_end: m.membership_end,
        membership_state: m.membership_state,
        status: m.status as string,
        total_due: Number(m.total_due ?? 0),
      })),
      range,
    );
  }

  const visits = await fetchAll("attendance", (a, b) =>
    supabase.from("attendance").select("member_id, visit_date, members(full_name, member_code)").gte("visit_date", range.from).lte("visit_date", range.to).order("visit_date").order("id").range(a, b),
  );
  const names: Record<string, { full_name: string; member_code: string }> = {};
  for (const v of visits) if (v.members) names[v.member_id] = v.members;
  return buildAttendanceReport(visits, names, range);
}
