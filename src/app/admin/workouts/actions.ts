"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { TAGS } from "@/lib/data/tags";
import { removePublicImage, uploadPublicImage } from "@/lib/storage/public-media";
import { createClient } from "@/lib/supabase/server";
import { exerciseSchema, workoutItemSchema, workoutPlanSchema } from "@/lib/validation/schemas";

const STAFF = ["admin", "trainer"] as const;
const CHECK = "Check the highlighted fields.";
const uuid = z.uuid();
const staff = () => requireActionRole([...STAFF]);
const hasFile = (v: FormDataEntryValue | null): v is File => v instanceof File && v.size > 0;

function touchPlan(id?: string) {
  updateTag(TAGS.programs);
  revalidatePath("/admin/workouts");
  revalidatePath("/admin/workouts/plans");
  if (id) revalidatePath(`/admin/workouts/plans/${id}`);
}

/* ---------- exercises ---------- */

export async function saveExercise(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "That exercise no longer exists." };
  const parsed = exerciseSchema.safeParse({
    name: form.get("name"),
    category: form.get("category"),
    instructions: form.get("instructions"),
    default_sets: form.get("default_sets") || 3,
    default_reps: form.get("default_reps") || "10",
  });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const result = id
    ? await supabase.from("exercises").update(parsed.data).eq("id", id).select("id, image_url").single()
    : await supabase.from("exercises").insert(parsed.data).select("id, image_url").single();
  if (result.error) {
    if (result.error.code === "23505") return { ok: false, error: CHECK, fieldErrors: { name: "An exercise with this name already exists." } };
    return { ok: false, error: dbErrorMessage(result.error) };
  }

  const image = form.get("image");
  if (hasFile(image)) {
    const up = await uploadPublicImage("exercises", result.data.id, image);
    if (!up.ok) return { ok: false, error: up.error, fieldErrors: { image: up.error } };
    await supabase.from("exercises").update({ image_url: up.url }).eq("id", result.data.id);
    await removePublicImage(result.data.image_url);
  }
  await logActivity(id ? "exercise.updated" : "exercise.created", { type: "exercise", id: result.data.id }, { name: parsed.data.name });
  revalidatePath("/admin/workouts/exercises");
  touchPlan();
  return { ok: true, message: id ? "Exercise saved." : "Exercise added." };
}

export async function deleteExercise(id: string): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That exercise no longer exists." };
  const supabase = await createClient();
  const { count } = await supabase.from("workout_plan_items").select("id", { count: "exact", head: true }).eq("exercise_id", id);
  if ((count ?? 0) > 0) return { ok: false, error: "This exercise is in a plan. Remove it from the plan first." };
  const { data: ex } = await supabase.from("exercises").select("name, image_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("exercises").delete().eq("id", id);
  if (error) return { ok: false, error: error.code === "23503" ? "This exercise is in a plan. Remove it from the plan first." : dbErrorMessage(error) };
  await removePublicImage(ex?.image_url);
  await logActivity("exercise.deleted", { type: "exercise", id }, { name: ex?.name });
  revalidatePath("/admin/workouts/exercises");
  return { ok: true, message: "Exercise deleted." };
}

/* ---------- plans ---------- */

export async function saveWorkoutPlan(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "That plan no longer exists." };
  const parsed = workoutPlanSchema.safeParse({ name: form.get("name"), goal: form.get("goal"), level: form.get("level"), description: form.get("description") });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const summary = String(form.get("summary") ?? "").trim().slice(0, 300) || null;
  const isPublic = form.get("is_public") === "on";
  if (isPublic && !summary) return { ok: false, error: CHECK, fieldErrors: { summary: "Write a one-line summary for the website." } };

  const supabase = await createClient();
  const row = { ...parsed.data, summary, is_public: isPublic };
  const result = id
    ? await supabase.from("workout_plans").update(row).eq("id", id).select("id, image_url").single()
    : await supabase.from("workout_plans").insert(row).select("id, image_url").single();
  if (result.error) return { ok: false, error: dbErrorMessage(result.error) };

  const image = form.get("image");
  if (hasFile(image)) {
    const up = await uploadPublicImage("programs", result.data.id, image);
    if (!up.ok) return { ok: false, error: up.error, fieldErrors: { image: up.error } };
    await supabase.from("workout_plans").update({ image_url: up.url }).eq("id", result.data.id);
    await removePublicImage(result.data.image_url);
  }
  await logActivity(id ? "workout_plan.updated" : "workout_plan.created", { type: "workout_plan", id: result.data.id }, { name: row.name, is_public: isPublic });
  touchPlan(result.data.id);
  if (!id) redirect(`/admin/workouts/plans/${result.data.id}`);
  return { ok: true, message: "Plan saved." };
}

export async function deleteWorkoutPlan(id: string): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  const supabase = await createClient();
  const { count } = await supabase.from("workout_assignments").select("id", { count: "exact", head: true }).eq("plan_id", id).eq("is_active", true);
  if ((count ?? 0) > 0) return { ok: false, error: "Members are following this plan. End their assignments first." };
  const { data: p } = await supabase.from("workout_plans").select("name, image_url").eq("id", id).maybeSingle();
  const { error } = await supabase.from("workout_plans").delete().eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await removePublicImage(p?.image_url);
  await logActivity("workout_plan.deleted", { type: "workout_plan", id }, { name: p?.name });
  touchPlan();
  redirect("/admin/workouts/plans");
}

function itemFields(form: FormData, planId: string) {
  return {
    plan_id: planId,
    exercise_id: form.get("exercise_id"),
    day_of_week: form.get("day_of_week"),
    sets: form.get("sets"),
    reps: form.get("reps"),
    rest_seconds: form.get("rest_seconds"),
    notes: form.get("notes"),
  };
}

export async function addPlanItem(planId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  const parsed = workoutItemSchema.safeParse(itemFields(form, planId));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { data: last } = await supabase
    .from("workout_plan_items")
    .select("position")
    .eq("plan_id", planId)
    .eq("day_of_week", parsed.data.day_of_week)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { error } = await supabase.from("workout_plan_items").insert({ ...parsed.data, position: (last?.position ?? 0) + 1 });
  if (error) return { ok: false, error: dbErrorMessage(error) };
  touchPlan(planId);
  return { ok: true, message: "Exercise added." };
}

export async function updatePlanItem(itemId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  const supabase = await createClient();
  const { data: item } = await supabase.from("workout_plan_items").select("plan_id, day_of_week, exercise_id").eq("id", itemId).maybeSingle();
  if (!item) return { ok: false, error: "That row no longer exists." };
  const parsed = workoutItemSchema.safeParse({ ...itemFields(form, item.plan_id), exercise_id: form.get("exercise_id") ?? item.exercise_id, day_of_week: form.get("day_of_week") ?? item.day_of_week });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const { error } = await supabase.from("workout_plan_items").update(parsed.data).eq("id", itemId);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  touchPlan(item.plan_id);
  return { ok: true, message: "Saved." };
}

/** Swaps a row with its neighbour on the same day. */
export async function movePlanItem(itemId: string, direction: "up" | "down"): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  const supabase = await createClient();
  const { data: item } = await supabase.from("workout_plan_items").select("id, plan_id, day_of_week, position").eq("id", itemId).maybeSingle();
  if (!item) return { ok: false, error: "That row no longer exists." };
  const { data: siblings } = await supabase.from("workout_plan_items").select("id, position").eq("plan_id", item.plan_id).eq("day_of_week", item.day_of_week).order("position").order("id");
  const list = siblings ?? [];
  const at = list.findIndex((s) => s.id === itemId);
  const other = list[direction === "up" ? at - 1 : at + 1];
  if (!other) return { ok: true };
  // Renumber the whole day so equal positions can't stall a swap.
  [list[at], list[direction === "up" ? at - 1 : at + 1]] = [other, list[at]];
  for (let i = 0; i < list.length; i++) {
    if (list[i].position !== i + 1) await supabase.from("workout_plan_items").update({ position: i + 1 }).eq("id", list[i].id);
  }
  touchPlan(item.plan_id);
  return { ok: true };
}

export async function removePlanItem(itemId: string): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  const supabase = await createClient();
  const { data: item } = await supabase.from("workout_plan_items").select("plan_id").eq("id", itemId).maybeSingle();
  const { error } = await supabase.from("workout_plan_items").delete().eq("id", itemId);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  touchPlan(item?.plan_id);
  return { ok: true, message: "Removed." };
}

/* ---------- assignments ---------- */

const assignSchema = z.object({
  member_id: z.uuid({ error: "Choose a member." }),
  plan_id: z.uuid({ error: "Choose a plan." }),
  trainer_id: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Pick a date." }),
  end_date: z.preprocess((v) => (v === "" ? null : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable()),
  notes: z.preprocess((v) => (typeof v === "string" ? v.trim().slice(0, 300) || null : null), z.string().nullable()),
});

export async function assignWorkout(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  const parsed = assignSchema.safeParse({
    member_id: form.get("member_id"),
    plan_id: form.get("plan_id"),
    trainer_id: form.get("trainer_id") ?? "",
    start_date: form.get("start_date"),
    end_date: form.get("end_date") ?? "",
    notes: form.get("notes"),
  });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const d = parsed.data;
  if (d.end_date && d.end_date < d.start_date) return { ok: false, error: CHECK, fieldErrors: { end_date: "The end date can't be before the start date." } };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("assign_workout", {
    p_member_id: d.member_id,
    p_plan_id: d.plan_id,
    p_trainer_id: d.trainer_id ?? undefined,
    p_start_date: d.start_date,
    p_end_date: d.end_date ?? undefined,
    p_notes: d.notes ?? undefined,
  });
  if (error || !data) return { ok: false, error: error ? dbErrorMessage(error) : "The plan wasn't assigned. Try again." };
  await logActivity("workout.assigned", { type: "member", id: d.member_id }, { plan_id: d.plan_id, assignment_id: data.id });
  revalidatePath("/admin/workouts/assignments");
  revalidatePath(`/admin/members/${d.member_id}`);
  touchPlan(d.plan_id);
  return { ok: true, message: "Workout assigned. It replaces any plan they were on." };
}

export async function endAssignment(id: string): Promise<ActionResult> {
  if (!(await staff())) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That assignment no longer exists." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("workout_assignments").update({ is_active: false }).eq("id", id).select("member_id, plan_id").maybeSingle();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (data) {
    await logActivity("workout.ended", { type: "member", id: data.member_id }, { assignment_id: id });
    revalidatePath(`/admin/members/${data.member_id}`);
  }
  revalidatePath("/admin/workouts/assignments");
  touchPlan(data?.plan_id);
  return { ok: true, message: "Assignment ended." };
}

/* ---------- progress ---------- */

const logSchema = z.object({
  member_id: z.uuid({ error: "Choose a member." }),
  exercise_id: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
  logged_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Pick a date." }),
  sets: z.preprocess((v) => (v === "" || v === null ? null : v), z.coerce.number().int().min(1).max(50).nullable()),
  reps: z.preprocess((v) => (typeof v === "string" ? v.trim() || null : null), z.string().max(20).nullable()),
  weight_kg: z.preprocess((v) => (v === "" || v === null ? null : v), z.coerce.number({ error: "Enter the weight in kg." }).min(0).max(1000).nullable()),
  notes: z.preprocess((v) => (typeof v === "string" ? v.trim() || null : null), z.string().max(300).nullable()),
});

export async function addProgressLog(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await staff();
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = logSchema.safeParse(Object.fromEntries(["member_id", "exercise_id", "logged_on", "sets", "reps", "weight_kg", "notes"].map((k) => [k, form.get(k)])));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  if (!parsed.data.exercise_id && !parsed.data.notes) return { ok: false, error: CHECK, fieldErrors: { exercise_id: "Choose an exercise or write a note." } };
  const supabase = await createClient();
  const { error } = await supabase.from("workout_logs").insert({ ...parsed.data, recorded_by: session.userId });
  if (error) return { ok: false, error: dbErrorMessage(error) };
  revalidatePath("/admin/workouts/progress");
  return { ok: true, message: "Progress saved." };
}
