import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";

type T = Database["public"]["Tables"];
export type Exercise = T["exercises"]["Row"];
export type ExerciseCategory = Database["public"]["Enums"]["exercise_category"];
export type WorkoutPlan = T["workout_plans"]["Row"];

function check<D>(what: string, r: { data: D | null; error: { message: string } | null }): D {
  if (r.error) throw new Error(`Could not load ${what}: ${r.error.message}`);
  return r.data as D;
}

export async function listExercises(category?: ExerciseCategory): Promise<Exercise[]> {
  const supabase = await createClient();
  let q = supabase.from("exercises").select("*").order("category").order("name");
  if (category) q = q.eq("category", category);
  return check("exercises", await q) ?? [];
}

export async function listPlans(): Promise<Array<WorkoutPlan & { item_count: number; active_members: number }>> {
  const supabase = await createClient();
  const [plans, items, assigned] = await Promise.all([
    supabase.from("workout_plans").select("*").order("name"),
    supabase.from("workout_plan_items").select("plan_id"),
    supabase.from("workout_assignments").select("plan_id").eq("is_active", true),
  ]);
  const count = (rows: Array<{ plan_id: string }> | null) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(r.plan_id, (m.get(r.plan_id) ?? 0) + 1);
    return m;
  };
  const ic = count(items.data);
  const ac = count(assigned.data);
  return (check("plans", plans) ?? []).map((p) => ({ ...p, item_count: ic.get(p.id) ?? 0, active_members: ac.get(p.id) ?? 0 }));
}

export type PlanItem = T["workout_plan_items"]["Row"] & { exercise: { name: string; category: ExerciseCategory } };

export async function getPlan(id: string): Promise<{ plan: WorkoutPlan; items: PlanItem[] } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createClient();
  const plan = check("plan", await supabase.from("workout_plans").select("*").eq("id", id).maybeSingle());
  if (!plan) return null;
  const items = check("plan items", await supabase.from("workout_plan_items").select("*, exercises(name, category)").eq("plan_id", id).order("day_of_week").order("position"));
  return { plan, items: (items ?? []).map(({ exercises, ...i }) => ({ ...i, exercise: exercises })) };
}

export type AssignmentRow = {
  id: string;
  member_id: string;
  member_name: string;
  member_code: string;
  plan_id: string;
  plan_name: string;
  trainer_name: string | null;
  start_date: string;
  end_date: string | null;
  is_active: boolean;
  notes: string | null;
};

export async function listAssignments(activeOnly: boolean): Promise<AssignmentRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("workout_assignments")
    .select("id, member_id, plan_id, start_date, end_date, is_active, notes, members(full_name, member_code), workout_plans(name), trainers(full_name)")
    .order("is_active", { ascending: false })
    .order("start_date", { ascending: false })
    .limit(200);
  if (activeOnly) q = q.eq("is_active", true);
  return (check("assignments", await q) ?? []).map((a) => ({
    id: a.id,
    member_id: a.member_id,
    member_name: a.members?.full_name ?? "Member",
    member_code: a.members?.member_code ?? "",
    plan_id: a.plan_id,
    plan_name: a.workout_plans?.name ?? "Plan",
    trainer_name: a.trainers?.full_name ?? null,
    start_date: a.start_date,
    end_date: a.end_date,
    is_active: a.is_active,
    notes: a.notes,
  }));
}

export async function memberOptions(): Promise<Array<{ id: string; full_name: string; member_code: string }>> {
  const supabase = await createClient();
  return check("members", await supabase.from("members").select("id, full_name, member_code").is("archived_at", null).order("full_name").limit(1000)) ?? [];
}

export async function trainerOptions(): Promise<Array<{ id: string; full_name: string }>> {
  const supabase = await createClient();
  return check("trainers", await supabase.from("trainers").select("id, full_name").neq("status", "inactive").order("full_name")) ?? [];
}

export type ProgressLog = { id: string; logged_on: string; exercise_id: string | null; exercise_name: string | null; sets: number | null; reps: string | null; weight_kg: number | null; notes: string | null };

export async function memberProgress(memberId: string): Promise<ProgressLog[]> {
  if (!/^[0-9a-f-]{36}$/i.test(memberId)) return [];
  const supabase = await createClient();
  const rows = check(
    "progress",
    await supabase.from("workout_logs").select("id, logged_on, exercise_id, sets, reps, weight_kg, notes, exercises(name)").eq("member_id", memberId).order("logged_on", { ascending: false }).order("created_at", { ascending: false }).limit(200),
  );
  return (rows ?? []).map(({ exercises, ...r }) => ({ ...r, weight_kg: r.weight_kg === null ? null : Number(r.weight_kg), exercise_name: exercises?.name ?? null }));
}
