"use server";

import { revalidatePath } from "next/cache";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { changeOwnPassword } from "@/lib/auth/password";
import { requireActionRole } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { profileSchema } from "@/lib/validation/schemas";

const CHECK = "Check the highlighted fields.";

export async function updateMyProfile(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin", "trainer"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = profileSchema.safeParse({ full_name: form.get("full_name"), phone: form.get("phone") });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(parsed.data).eq("id", session.userId);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("profile.updated", { type: "profile", id: session.userId });
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function changePassword(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin", "trainer"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  const result = await changeOwnPassword(form);
  if (result.ok) await logActivity("profile.password_changed", { type: "profile", id: session.userId });
  return result;
}
