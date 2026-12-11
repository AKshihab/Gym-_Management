import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

export type ActivityRow = Database["public"]["Tables"]["admin_activity_logs"]["Row"];

/** Admins only (RLS). Newest first, optionally one action ("member.created"). */
export async function listActivity(opts: { page: number; pageSize: number; action?: string }): Promise<{ rows: ActivityRow[]; total: number }> {
  const supabase = await createClient();
  let q = supabase.from("admin_activity_logs").select("*", { count: "exact" }).order("created_at", { ascending: false }).order("id", { ascending: false });
  if (opts.action) q = q.eq("action", opts.action);
  const from = (opts.page - 1) * opts.pageSize;
  const { data, error, count } = await q.range(from, from + opts.pageSize - 1);
  if (error?.code === "PGRST103") return { rows: [], total: count ?? 0 };
  if (error) throw new Error(`Could not load activity: ${error.message}`);
  return { rows: data ?? [], total: count ?? 0 };
}

/** The action names seen recently, for the filter. */
export async function activityActions(): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("admin_activity_logs").select("action").order("created_at", { ascending: false }).limit(1000);
  if (error) throw new Error(`Could not load activity: ${error.message}`);
  return [...new Set((data ?? []).map((r) => r.action))].sort();
}

export async function recentActivity(limit: number): Promise<ActivityRow[]> {
  return (await listActivity({ page: 1, pageSize: limit })).rows;
}

/** "member.created" → "Member created". */
export function actionLabel(action: string): string {
  const s = action.replace(/[._]/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
}
