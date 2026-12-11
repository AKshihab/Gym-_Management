"use server";

import { revalidatePath } from "next/cache";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { passwordChangeSchema, profileSchema } from "@/lib/validation/schemas";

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

/** Checks the current password on a throwaway client (no cookies), then changes it on the signed-in one. */
export async function changePassword(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin", "trainer"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = passwordChangeSchema.safeParse({
    current_password: form.get("current_password") ?? "",
    new_password: form.get("new_password") ?? "",
    confirm_password: form.get("confirm_password") ?? "",
  });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { data: user } = await supabase.auth.getUser();
  const email = user.user?.email;
  if (!email) return { ok: false, error: FORBIDDEN };

  const verifier = createPublicClient();
  const check = await verifier.auth.signInWithPassword({ email, password: parsed.data.current_password });
  if (check.error) return { ok: false, error: CHECK, fieldErrors: { current_password: "Your current password is incorrect." } };
  await verifier.auth.signOut({ scope: "local" });

  if (parsed.data.new_password === parsed.data.current_password) {
    return { ok: false, error: CHECK, fieldErrors: { new_password: "Choose a password you haven't used here." } };
  }
  const { error } = await supabase.auth.updateUser({ password: parsed.data.new_password });
  if (error) return { ok: false, error: error.code === "weak_password" ? "Choose a stronger password." : "The password didn't change. Try again." };
  await logActivity("profile.password_changed", { type: "profile", id: session.userId });
  return { ok: true, message: "Password changed." };
}
