import "server-only";
import { looksLikeMemberCode } from "@/lib/domain/member-code";
import { addMonths, daysBetween, type MembershipState } from "@/lib/domain/membership";
import { createClient } from "@/lib/supabase/server";
import { fetchAll } from "./finance";
import type { parseListParams } from "./list-params";

export type CheckInCandidate = {
  id: string;
  member_code: string;
  full_name: string;
  phone: string;
  status: string;
  membership_state: MembershipState;
  membership_end: string | null;
  current_plan_name: string | null;
  inside: boolean;
  checked_in_at: string | null;
};

const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Up to 8 members matching a name, phone or member ID, each marked if they are inside right now. */
export async function findMembersForCheckIn(q: string): Promise<CheckInCandidate[]> {
  const term = q.trim().slice(0, 80);
  if (term.length < 2 && !looksLikeMemberCode(term)) return [];
  const supabase = await createClient();
  let query = supabase
    .from("member_overview")
    .select("id, member_code, full_name, phone, status, membership_state, membership_end, current_plan_name")
    .is("archived_at", null);
  const code = looksLikeMemberCode(term);
  if (/^\d+$/.test(term)) query = code ? query.or(`member_code.eq.${code},phone.ilike.%${term}%`) : query.ilike("phone", `%${term}%`);
  else if (code) query = query.eq("member_code", code);
  else query = query.ilike("full_name", `%${likeEscape(term)}%`);
  const { data, error } = await query.order("full_name").limit(8);
  if (error) throw new Error(`Could not search members: ${error.message}`);
  const members = data ?? [];
  if (members.length === 0) return [];

  const { data: open } = await supabase
    .from("attendance")
    .select("member_id, check_in_at")
    .in("member_id", members.map((m) => m.id as string))
    .is("check_out_at", null);
  const inside = new Map((open ?? []).map((a) => [a.member_id, a.check_in_at]));

  return members.map((m) => ({
    id: m.id as string,
    member_code: m.member_code as string,
    full_name: m.full_name as string,
    phone: m.phone as string,
    status: m.status as string,
    membership_state: (m.membership_state ?? "none") as MembershipState,
    membership_end: m.membership_end,
    current_plan_name: m.current_plan_name,
    inside: inside.has(m.id as string),
    checked_in_at: inside.get(m.id as string) ?? null,
  }));
}

export type VisitRow = {
  id: string;
  member_id: string;
  member_code: string;
  full_name: string;
  visit_date: string;
  check_in_at: string;
  check_out_at: string | null;
  auto_closed: boolean;
  method: string;
};

const VISIT_COLUMNS = "id, member_id, visit_date, check_in_at, check_out_at, auto_closed, method, members!inner(full_name, member_code)";

type RawVisit = {
  id: string;
  member_id: string;
  visit_date: string;
  check_in_at: string;
  check_out_at: string | null;
  auto_closed: boolean;
  method: string;
  members: { full_name: string; member_code: string };
};

const toVisit = (v: RawVisit): VisitRow => ({
  id: v.id,
  member_id: v.member_id,
  member_code: v.members.member_code,
  full_name: v.members.full_name,
  visit_date: v.visit_date,
  check_in_at: v.check_in_at,
  check_out_at: v.check_out_at,
  auto_closed: v.auto_closed,
  method: v.method,
});

export async function todayVisits(today: string): Promise<VisitRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("attendance").select(VISIT_COLUMNS).eq("visit_date", today).order("check_in_at", { ascending: false });
  if (error) throw new Error(`Could not load today's visits: ${error.message}`);
  return (data ?? []).map(toVisit);
}

/** Today's distinct visitors, who is inside now, and this month's average visitors per day so far. */
export async function attendanceStats(today: string): Promise<{ today: number; insideNow: number; monthlyAverage: number }> {
  const supabase = await createClient();
  const month = `${today.slice(0, 7)}-01`;
  const [todayRows, inside, monthRows] = await Promise.all([
    supabase.from("attendance").select("member_id").eq("visit_date", today),
    supabase.from("attendance").select("id", { count: "exact", head: true }).is("check_out_at", null).eq("visit_date", today),
    fetchAll("visits", (a, b) => supabase.from("attendance").select("member_id, visit_date").gte("visit_date", month).lte("visit_date", today).order("id").range(a, b)),
  ]);
  if (todayRows.error || inside.error) throw new Error("Could not load attendance figures.");
  const perDay = new Map<string, Set<string>>();
  for (const r of monthRows) {
    if (!perDay.has(r.visit_date)) perDay.set(r.visit_date, new Set());
    perDay.get(r.visit_date)!.add(r.member_id);
  }
  const days = daysBetween(month, today) + 1;
  const total = [...perDay.values()].reduce((s, set) => s + set.size, 0);
  return {
    today: new Set((todayRows.data ?? []).map((r) => r.member_id)).size,
    insideNow: inside.count ?? 0,
    monthlyAverage: Math.round((total / days) * 10) / 10,
  };
}

export const HISTORY_SORTS = ["newest", "oldest"] as const;
export type HistoryFilter = { from?: string; to?: string; memberId?: string };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const UUID = /^[0-9a-f-]{36}$/i;

export function parseHistoryFilter(get: (k: string) => string | undefined): HistoryFilter {
  let from = get("from");
  let to = get("to");
  from = from && DATE.test(from) ? from : undefined;
  to = to && DATE.test(to) ? to : undefined;
  if (from && to && from > to) [from, to] = [to, from];
  const member = get("member");
  return { from, to, memberId: member && UUID.test(member) ? member : undefined };
}

export async function listAttendance(
  params: ReturnType<typeof parseListParams<(typeof HISTORY_SORTS)[number]>>,
  filter: HistoryFilter,
): Promise<{ rows: VisitRow[]; total: number }> {
  const supabase = await createClient();
  let query = supabase.from("attendance").select(VISIT_COLUMNS, { count: "exact" });
  if (filter.from) query = query.gte("visit_date", filter.from);
  if (filter.to) query = query.lte("visit_date", filter.to);
  if (filter.memberId) query = query.eq("member_id", filter.memberId);
  if (params.q) {
    const code = looksLikeMemberCode(params.q);
    query = code ? query.eq("members.member_code", code) : query.ilike("members.full_name", `%${likeEscape(params.q)}%`);
  }
  query = params.sort === "oldest" ? query.order("check_in_at") : query.order("check_in_at", { ascending: false });
  const from = (params.page - 1) * params.pageSize;
  const result = await query.range(from, from + params.pageSize - 1);
  if (result.error?.code === "PGRST103") return { rows: [], total: result.count ?? 0 };
  if (result.error) throw new Error(`Could not load visits: ${result.error.message}`);
  return { rows: (result.data ?? []).map(toVisit), total: result.count ?? 0 };
}

/** Every visit in a month (YYYY-MM-01) with member names, for the monthly report. */
export async function monthVisits(month: string): Promise<{ rows: Array<{ member_id: string; visit_date: string }>; names: Record<string, { full_name: string; member_code: string }> }> {
  const supabase = await createClient();
  const data = await fetchAll("the month's visits", (a, b) =>
    supabase
      .from("attendance")
      .select("member_id, visit_date, members!inner(full_name, member_code)")
      .gte("visit_date", month)
      .lt("visit_date", addMonths(month, 1))
      .order("id")
      .range(a, b),
  );
  const names: Record<string, { full_name: string; member_code: string }> = {};
  for (const r of data) names[r.member_id] = r.members;
  return { rows: data.map((r) => ({ member_id: r.member_id, visit_date: r.visit_date })), names };
}
