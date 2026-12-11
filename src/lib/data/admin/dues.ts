import "server-only";
import { createClient } from "@/lib/supabase/server";
import { looksLikeMemberCode } from "@/lib/domain/member-code";
import { fetchAll } from "./finance";
import type { parseListParams, SearchParams } from "./list-params";

export const DUE_SORTS = ["amount", "oldest"] as const;
export type DueSort = (typeof DUE_SORTS)[number];
export const DUE_STATES = ["active", "expiring", "expired"] as const;
export type DueFilter = { min?: number; max?: number; state?: (typeof DUE_STATES)[number] };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const amount = (v: string | undefined) => {
  if (v === undefined || v.trim() === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

export function parseDueFilter(sp: SearchParams): DueFilter {
  let min = amount(first(sp.min));
  let max = amount(first(sp.max));
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  const state = first(sp.state);
  return {
    min,
    max,
    state: state && (DUE_STATES as readonly string[]).includes(state) ? (state as DueFilter["state"]) : undefined,
  };
}

export type DueRow = {
  id: string;
  member_code: string;
  full_name: string;
  phone: string;
  current_plan_name: string | null;
  membership_end: string | null;
  membership_state: string;
  total_due: number;
  oldest_due_month: string | null;
  last_paid_on: string | null;
};

type ListParams = ReturnType<typeof parseListParams<DueSort>>;
const likeEscape = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

/** Members who owe money, with the oldest unpaid month and last payment from member_balances. */
export async function listDues(params: ListParams, filter: DueFilter): Promise<{ rows: DueRow[]; total: number; sum: number }> {
  const supabase = await createClient();
  const build = () => {
    let query = supabase
      .from("member_overview")
      .select("id, member_code, full_name, phone, current_plan_name, membership_end, membership_state, total_due")
      .is("archived_at", null)
      .gt("total_due", 0);
    if (filter.min !== undefined) query = query.gte("total_due", filter.min);
    if (filter.max !== undefined) query = query.lte("total_due", filter.max);
    if (filter.state) query = query.eq("membership_state", filter.state);
    if (params.q) {
      const code = looksLikeMemberCode(params.q);
      if (/^\d+$/.test(params.q)) query = code ? query.or(`member_code.eq.${code},phone.ilike.%${params.q}%`) : query.ilike("phone", `%${params.q}%`);
      else if (code) query = query.eq("member_code", code);
      else query = query.ilike("full_name", `%${likeEscape(params.q)}%`);
    }
    return query;
  };

  // Paged and batched: past 1000 debtors one request is cut short, and a long id list overflows the URL.
  const members = await fetchAll("dues", (from, to) => build().order("id").range(from, to));
  if (members.length === 0) return { rows: [], total: 0, sum: 0 };

  const ids = members.map((m) => m.id as string);
  const balances = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await supabase.from("member_balances").select("member_id, oldest_due_month, last_paid_on").in("member_id", ids.slice(i, i + 200));
    if (error) throw new Error(`Could not load dues: ${error.message}`);
    balances.push(...(data ?? []));
  }
  const byId = new Map(balances.map((b) => [b.member_id, b]));

  const all: DueRow[] = members.map((m) => ({
    id: m.id as string,
    member_code: m.member_code as string,
    full_name: m.full_name as string,
    phone: m.phone as string,
    current_plan_name: m.current_plan_name,
    membership_end: m.membership_end,
    membership_state: (m.membership_state as string) ?? "none",
    total_due: Number(m.total_due ?? 0),
    oldest_due_month: byId.get(m.id as string)?.oldest_due_month ?? null,
    last_paid_on: byId.get(m.id as string)?.last_paid_on ?? null,
  }));

  all.sort((a, b) =>
    params.sort === "oldest"
      ? (a.oldest_due_month ?? "9999").localeCompare(b.oldest_due_month ?? "9999") || b.total_due - a.total_due
      : b.total_due - a.total_due || a.full_name.localeCompare(b.full_name),
  );
  const sum = Math.round(all.reduce((s, r) => s + r.total_due * 100, 0)) / 100;
  const from = (params.page - 1) * params.pageSize;
  return { rows: all.slice(from, from + params.pageSize), total: all.length, sum };
}

export type ExpiryAlert = { id: string; full_name: string; member_code: string; current_plan_name: string | null; membership_end: string; total_due: number };

/** Memberships ending in the next 7 days, and ones that ended in the last 30. */
export async function expiryAlerts(today: string, soon: string, recent: string): Promise<{ ending: ExpiryAlert[]; lapsed: ExpiryAlert[] }> {
  const supabase = await createClient();
  const cols = "id, full_name, member_code, current_plan_name, membership_end, total_due";
  const [ending, lapsed] = await Promise.all([
    supabase.from("member_overview").select(cols).is("archived_at", null).gte("membership_end", today).lte("membership_end", soon).order("membership_end"),
    supabase.from("member_overview").select(cols).is("archived_at", null).lt("membership_end", today).gte("membership_end", recent).order("membership_end", { ascending: false }),
  ]);
  if (ending.error || lapsed.error) throw new Error(`Could not load expiry alerts: ${(ending.error ?? lapsed.error)?.message}`);
  const map = (rows: typeof ending.data) =>
    (rows ?? []).map((r) => ({
      id: r.id as string,
      full_name: r.full_name as string,
      member_code: r.member_code as string,
      current_plan_name: r.current_plan_name,
      membership_end: r.membership_end as string,
      total_due: Number(r.total_due ?? 0),
    }));
  return { ending: map(ending.data), lapsed: map(lapsed.data) };
}
