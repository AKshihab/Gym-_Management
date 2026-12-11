import "server-only";
import type { Session } from "@/lib/auth/session";
import { buildRevenueSeries, type RevenuePoint } from "@/lib/charts/revenue";
import { addDays, todayInDhaka } from "@/lib/domain/membership";
import type { FinancePayment } from "@/lib/domain/finance";
import { createClient } from "@/lib/supabase/server";

export type OverviewStats = {
  total_members: number;
  active_members: number;
  expired_members: number;
  new_members_month: number;
  today_attendance: number;
  inside_now: number;
  monthly_revenue: number | null;
  total_due: number | null;
  monthly_expenses: number | null;
};

export type Overview = {
  stats: OverviewStats;
  revenue: RevenuePoint[] | null;
  planMix: Array<{ plan: string; members: number }>;
  recentPayments: Array<{ id: string; member_id: string; member_name: string; member_code: string; amount: number; method: string; paid_on: string; transaction_code: string }> | null;
  recentMembers: Array<{ id: string; full_name: string; member_code: string; joining_date: string; current_plan_name: string | null }>;
  expiring: Array<{ id: string; full_name: string; member_code: string; current_plan_name: string | null; membership_end: string }>;
};

function check<T>(what: string, result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Could not load ${what}: ${result.error.message}`);
  return result.data as T;
}

/** Everything the overview needs, read as the signed-in user so RLS applies. Money parts are null for trainers. */
export async function getOverview(session: Session): Promise<Overview> {
  const supabase = await createClient();
  const isAdmin = session.role === "admin";
  const today = todayInDhaka();
  const yearStart = `${Number(today.slice(0, 4)) - 1}-${today.slice(5, 7)}-01`;

  const [stats, active, members, expiring, payments, income, expenses, recent] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    supabase.from("memberships").select("member_id, plan_name").lte("start_date", today).gte("end_date", today),
    supabase.from("member_overview").select("id, full_name, member_code, joining_date, current_plan_name").is("archived_at", null).order("joining_date", { ascending: false }).order("created_at", { ascending: false }).limit(8),
    supabase
      .from("member_overview")
      .select("id, full_name, member_code, current_plan_name, membership_end")
      .is("archived_at", null)
      .gte("membership_end", today)
      .lte("membership_end", addDays(today, 14))
      .order("membership_end"),
    isAdmin ? supabase.from("payments").select("amount, paid_on, voided_at, charges(kind)").gte("paid_on", yearStart) : null,
    isAdmin ? supabase.from("income").select("amount, received_on, category").gte("received_on", yearStart) : null,
    isAdmin ? supabase.from("expenses").select("amount, spent_on, category").gte("spent_on", yearStart) : null,
    isAdmin
      ? supabase
          .from("payments")
          .select("id, member_id, amount, method, paid_on, transaction_code, members(full_name, member_code)")
          .is("voided_at", null)
          .order("paid_on", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(8)
      : null,
  ]);

  const mix = new Map<string, Set<string>>();
  for (const m of check("active memberships", active)) {
    if (!mix.has(m.plan_name)) mix.set(m.plan_name, new Set());
    mix.get(m.plan_name)!.add(m.member_id);
  }

  let revenue: RevenuePoint[] | null = null;
  if (isAdmin && payments && income && expenses) {
    revenue = buildRevenueSeries(
      {
        payments: check("payments", payments).map((p) => ({
          amount: Number(p.amount),
          date: p.paid_on,
          kind: (p.charges?.kind ?? "other") as FinancePayment["kind"],
          voided_at: p.voided_at,
        })),
        income: check("income", income).map((i) => ({ amount: Number(i.amount), date: i.received_on, category: i.category })),
        expenses: check("expenses", expenses).map((e) => ({ amount: Number(e.amount), date: e.spent_on, category: e.category })),
      },
      today,
      12,
    );
  }

  return {
    stats: check("dashboard figures", stats) as unknown as OverviewStats,
    revenue,
    planMix: [...mix.entries()].map(([plan, set]) => ({ plan, members: set.size })).sort((a, b) => b.members - a.members),
    recentPayments: recent
      ? check("recent payments", recent).map((p) => ({
          id: p.id,
          member_id: p.member_id,
          member_name: p.members?.full_name ?? "Unknown member",
          member_code: p.members?.member_code ?? "",
          amount: Number(p.amount),
          method: p.method,
          paid_on: p.paid_on,
          transaction_code: p.transaction_code,
        }))
      : null,
    recentMembers: check("new members", members).map((m) => ({
      id: m.id!,
      full_name: m.full_name!,
      member_code: m.member_code!,
      joining_date: m.joining_date!,
      current_plan_name: m.current_plan_name,
    })),
    expiring: check("expiring memberships", expiring).map((m) => ({
      id: m.id!,
      full_name: m.full_name!,
      member_code: m.member_code!,
      current_plan_name: m.current_plan_name,
      membership_end: m.membership_end!,
    })),
  };
}
