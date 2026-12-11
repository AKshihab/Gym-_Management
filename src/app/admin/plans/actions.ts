"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { TAGS } from "@/lib/data/tags";
import { createClient } from "@/lib/supabase/server";
import { planSchema } from "@/lib/validation/schemas";

const uuid = z.uuid();

function touch() {
  updateTag(TAGS.plans);
  revalidatePath("/admin/plans");
}

/** Creates a plan (id null) or saves an existing one. A price counts as real only when the admin ticks "confirm". */
export async function savePlan(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "That plan no longer exists." };

  const parsed = planSchema.safeParse({
    name: form.get("name"),
    duration_months: form.get("duration_months"),
    price: form.get("price"),
    benefits: form.get("benefits") ?? "",
    description: form.get("description"),
    is_featured: form.get("is_featured"),
    is_active: form.get("is_active"),
    sort_order: form.get("sort_order") || 0,
  });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const confirmTicked = form.get("confirm_price") === "on";
  let priceConfirmed = confirmTicked;
  if (id && !confirmTicked) {
    const { data: current } = await supabase.from("membership_plans").select("price, price_confirmed").eq("id", id).maybeSingle();
    if (!current) return { ok: false, error: "That plan no longer exists." };
    // Unchanged price keeps its confirmation; a new price stays a sample until confirmed.
    priceConfirmed = Number(current.price) === parsed.data.price ? current.price_confirmed : false;
  }

  const row = { ...parsed.data, price_confirmed: priceConfirmed };
  const result = id
    ? await supabase.from("membership_plans").update(row).eq("id", id).select("id").single()
    : await supabase.from("membership_plans").insert(row).select("id").single();
  if (result.error) return { ok: false, error: dbErrorMessage(result.error) };

  await logActivity(id ? "plan.updated" : "plan.created", { type: "plan", id: result.data.id }, { name: row.name, price: row.price, price_confirmed: priceConfirmed });
  touch();
  return { ok: true, message: id ? "Plan saved." : "Plan added." };
}

export async function setPlanActive(id: string, active: boolean): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That plan no longer exists." };

  const supabase = await createClient();
  const { error } = await supabase.from("membership_plans").update({ is_active: active }).eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };

  await logActivity(active ? "plan.shown" : "plan.hidden", { type: "plan", id });
  touch();
  return { ok: true, message: active ? "Plan is on sale again." : "Plan hidden from the website and new sign-ups." };
}

export async function deletePlan(id: string): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That plan no longer exists." };

  const supabase = await createClient();
  const { count, error: countError } = await supabase.from("memberships").select("id", { count: "exact", head: true }).eq("plan_id", id);
  if (countError) return { ok: false, error: dbErrorMessage(countError) };

  if ((count ?? 0) > 0) {
    const { error } = await supabase.from("membership_plans").update({ is_active: false }).eq("id", id);
    if (error) return { ok: false, error: dbErrorMessage(error) };
    await logActivity("plan.hidden", { type: "plan", id }, { reason: "delete requested, plan has members" });
    touch();
    return { ok: true, message: "This plan has members, so it was hidden instead of deleted." };
  }

  const { error } = await supabase.from("membership_plans").delete().eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("plan.deleted", { type: "plan", id });
  touch();
  return { ok: true, message: "Plan deleted." };
}
