import "server-only";
import { looksLikeMemberCode } from "@/lib/domain/member-code";
import { memberSearchTerm } from "@/lib/domain/member-search";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type { MemberFilter, parseListParams } from "./list-params";

export const MEMBER_SORTS = ["newest", "name", "code", "expiry", "due"] as const;
export type MemberSort = (typeof MEMBER_SORTS)[number];
export const MEMBER_SORT_LABEL: Record<MemberSort, string> = {
  newest: "Newest first",
  name: "Name",
  code: "Member ID",
  expiry: "Expiry date",
  due: "Most due",
};

type Views = Database["public"]["Views"];
type Tables = Database["public"]["Tables"];
/** search_key is computed on request (for filtering), never part of select("*"). */
export type MemberOverviewRow = Omit<Views["member_overview"]["Row"], "search_key">;
export type MemberRow = Pick<
  MemberOverviewRow,
  "id" | "member_code" | "full_name" | "phone" | "photo_path" | "current_plan_name" | "membership_end" | "membership_state" | "total_due" | "status" | "archived_at"
>;

type ListParams = ReturnType<typeof parseListParams<MemberSort>>;

function check<T>(what: string, result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Could not load ${what}: ${result.error.message}`);
  return result.data as T;
}

export async function listMembers(params: ListParams, filter: MemberFilter): Promise<{ rows: MemberRow[]; total: number }> {
  const supabase = await createClient();
  let query = supabase
    .from("member_overview")
    .select("id, member_code, full_name, phone, photo_path, current_plan_name, membership_end, membership_state, total_due, status, archived_at", { count: "exact" });

  query = filter.status === "archived" ? query.not("archived_at", "is", null) : query.is("archived_at", null);
  if (filter.status !== "all" && filter.status !== "archived") query = query.eq("membership_state", filter.status);
  if (filter.gender) query = query.eq("gender", filter.gender);
  if (filter.trainerId) query = query.eq("trainer_id", filter.trainerId);
  if (filter.planId) {
    const { data: plan } = await supabase.from("membership_plans").select("name").eq("id", filter.planId).maybeSingle();
    query = query.eq("current_plan_name", plan?.name ?? "\u0000");
  }

  // Partial match on name, email, phone and member ID, ignoring spaces and punctuation.
  // "nfg42" or "42" also finds NFG-0042 exactly, as the front desk types it.
  // term has no , . : ( ) or quotes left, so it is safe inside or().
  const term = params.q ? memberSearchTerm(params.q) : "";
  const code = params.q ? looksLikeMemberCode(params.q) : null;
  if (term && code) query = query.or(`search_key.ilike.%${term}%,member_code.eq.${code}`);
  else if (term) query = query.ilike("search_key", `%${term}%`);

  switch (params.sort) {
    case "name":
      query = query.order("full_name");
      break;
    case "code":
      query = query.order("member_code");
      break;
    case "expiry":
      query = query.order("membership_end", { ascending: true, nullsFirst: false });
      break;
    case "due":
      query = query.order("total_due", { ascending: false }).order("full_name");
      break;
    default:
      query = query.order("joining_date", { ascending: false }).order("created_at", { ascending: false });
  }

  const from = (params.page - 1) * params.pageSize;
  const result = await query.range(from, from + params.pageSize - 1);
  // Asking for a page past the end is a 416 from PostgREST; show an empty page instead of an error.
  if (result.error && result.error.code === "PGRST103") return { rows: [], total: 0 };
  const rows = check("members", result);
  return { rows: rows ?? [], total: result.count ?? 0 };
}

export type MemberDetail = {
  member: MemberOverviewRow;
  memberships: Array<Pick<Tables["memberships"]["Row"], "id" | "plan_name" | "duration_months" | "start_date" | "end_date" | "price" | "created_at">>;
  charges: Array<Pick<Views["charge_balances"]["Row"], "id" | "kind" | "description" | "period_month" | "amount" | "paid" | "balance" | "status" | "due_date">>;
  payments: Array<Pick<Tables["payments"]["Row"], "id" | "transaction_code" | "charge_id" | "amount" | "method" | "paid_on" | "voided_at" | "void_reason" | "reference">>;
  visits: Array<Pick<Tables["attendance"]["Row"], "id" | "visit_date" | "check_in_at" | "check_out_at" | "auto_closed">>;
  workout: { id: string; plan_id: string; plan_name: string; trainer_name: string | null; start_date: string; end_date: string | null; notes: string | null } | null;
  hasLogin: boolean;
};

export async function getMember(id: string): Promise<MemberDetail | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const found = await supabase.from("member_overview").select("*").eq("id", id).maybeSingle();
  if (found.error) throw new Error(`Could not load member: ${found.error.message}`);
  const member: MemberOverviewRow | null = found.data;
  if (!member || !member.id) return null;

  const [memberships, charges, payments, visits, workout] = await Promise.all([
    supabase.from("memberships").select("id, plan_name, duration_months, start_date, end_date, price, created_at").eq("member_id", id).order("end_date", { ascending: false }),
    supabase.from("charge_balances").select("id, kind, description, period_month, amount, paid, balance, status, due_date").eq("member_id", id).order("period_month", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("payments").select("id, transaction_code, charge_id, amount, method, paid_on, voided_at, void_reason, reference").eq("member_id", id).order("paid_on", { ascending: false }).order("created_at", { ascending: false }).limit(20),
    supabase.from("attendance").select("id, visit_date, check_in_at, check_out_at, auto_closed").eq("member_id", id).order("check_in_at", { ascending: false }).limit(30),
    supabase.from("workout_assignments").select("id, plan_id, start_date, end_date, notes, workout_plans(name), trainers(full_name)").eq("member_id", id).eq("is_active", true).maybeSingle(),
  ]);

  const w = check("workout", workout);
  return {
    member,
    memberships: check("memberships", memberships) ?? [],
    charges: check("charges", charges) ?? [],
    payments: check("payments", payments) ?? [],
    visits: check("visits", visits) ?? [],
    workout: w
      ? {
          id: w.id,
          plan_id: w.plan_id,
          plan_name: w.workout_plans?.name ?? "Workout plan",
          trainer_name: w.trainers?.full_name ?? null,
          start_date: w.start_date,
          end_date: w.end_date,
          notes: w.notes,
        }
      : null,
    hasLogin: Boolean(member.user_id),
  };
}

export type PlanOption = { id: string; name: string; duration_months: number; price: number; is_active: boolean };
export type TrainerOption = { id: string; full_name: string };

export async function getMemberFormOptions(): Promise<{ plans: PlanOption[]; trainers: TrainerOption[] }> {
  const supabase = await createClient();
  const [plans, trainers] = await Promise.all([
    supabase.from("membership_plans").select("id, name, duration_months, price, is_active").order("sort_order").order("duration_months"),
    supabase.from("trainers").select("id, full_name").neq("status", "inactive").order("full_name"),
  ]);
  return { plans: check("plans", plans) ?? [], trainers: check("trainers", trainers) ?? [] };
}
