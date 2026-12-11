import { GENDERS } from "@/lib/validation/schemas";

export type SearchParams = Record<string, string | string[] | undefined>;
export type Gender = (typeof GENDERS)[number];

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** Reads search, sort and page from the URL. Unknown values fall back to safe defaults. */
export function parseListParams<S extends string>(
  sp: SearchParams,
  opts: { sorts: readonly S[]; defaultSort: S; pageSize?: number },
): { q: string; sort: S; page: number; pageSize: number; get(key: string): string | undefined } {
  const q = (first(sp.q) ?? "").trim().slice(0, 80);
  const rawSort = first(sp.sort);
  const sort = rawSort && (opts.sorts as readonly string[]).includes(rawSort) ? (rawSort as S) : opts.defaultSort;
  const n = Number.parseInt(first(sp.page) ?? "", 10);
  const page = Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : 1;
  return { q, sort, page, pageSize: opts.pageSize ?? 20, get: (key) => first(sp[key]) };
}

export const MEMBER_STATUS_FILTERS = ["all", "active", "expiring", "expired", "none", "archived"] as const;
export type MemberFilter = {
  status: (typeof MEMBER_STATUS_FILTERS)[number];
  gender?: Gender;
  planId?: string;
  trainerId?: string;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseMemberFilter(sp: SearchParams): MemberFilter {
  const status = first(sp.status);
  const gender = first(sp.gender);
  const planId = first(sp.plan);
  const trainerId = first(sp.trainer);
  return {
    status: status && (MEMBER_STATUS_FILTERS as readonly string[]).includes(status) ? (status as MemberFilter["status"]) : "all",
    gender: gender && (GENDERS as readonly string[]).includes(gender) ? (gender as Gender) : undefined,
    planId: planId && UUID.test(planId) ? planId : undefined,
    trainerId: trainerId && UUID.test(trainerId) ? trainerId : undefined,
  };
}
