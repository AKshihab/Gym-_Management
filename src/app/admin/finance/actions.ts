"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { expenseSchema, incomeSchema } from "@/lib/validation/schemas";

const CHECK = "Check the highlighted fields.";
const uuid = z.uuid();
const touch = () => {
  revalidatePath("/admin/finance");
  revalidatePath("/admin");
};

/** Creates (id null) or edits an expense. Admins only. */
export async function saveExpense(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "That expense no longer exists." };
  const parsed = expenseSchema.safeParse({ amount: form.get("amount"), category: form.get("category"), spent_on: form.get("spent_on"), description: form.get("description") });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const result = id
    ? await supabase.from("expenses").update(parsed.data).eq("id", id).select("id").single()
    : await supabase.from("expenses").insert({ ...parsed.data, created_by: session.userId }).select("id").single();
  if (result.error) return { ok: false, error: dbErrorMessage(result.error) };
  await logActivity(id ? "expense.updated" : "expense.created", { type: "expense", id: result.data.id }, { amount: parsed.data.amount, category: parsed.data.category });
  touch();
  return { ok: true, message: id ? "Expense saved." : "Expense added." };
}

export async function deleteExpense(id: string): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That expense no longer exists." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("expenses").delete().eq("id", id).select("amount, category").maybeSingle();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("expense.deleted", { type: "expense", id }, data ?? {});
  touch();
  return { ok: true, message: "Expense deleted." };
}

/** Other income only; membership and joining fees come from payments. */
export async function saveIncome(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "That income no longer exists." };
  const parsed = incomeSchema.safeParse({ amount: form.get("amount"), category: form.get("category"), received_on: form.get("received_on"), description: form.get("description") });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const result = id
    ? await supabase.from("income").update(parsed.data).eq("id", id).select("id").single()
    : await supabase.from("income").insert({ ...parsed.data, created_by: session.userId }).select("id").single();
  if (result.error) return { ok: false, error: dbErrorMessage(result.error) };
  await logActivity(id ? "income.updated" : "income.created", { type: "income", id: result.data.id }, { amount: parsed.data.amount, category: parsed.data.category });
  touch();
  return { ok: true, message: id ? "Income saved." : "Income added." };
}

export async function deleteIncome(id: string): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That income no longer exists." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("income").delete().eq("id", id).select("amount, category").maybeSingle();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("income.deleted", { type: "income", id }, data ?? {});
  touch();
  return { ok: true, message: "Income deleted." };
}
