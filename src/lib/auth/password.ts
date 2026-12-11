import "server-only";
import { fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { passwordChangeSchema } from "@/lib/validation/schemas";

const CHECK = "Check the highlighted fields.";

/**
 * Changes the signed-in user's password after re-checking the current one. The check runs on a
 * throwaway cookie-less client whose session is signed out at once, so the user's own cookies are untouched.
 */
export async function changeOwnPassword(form: FormData): Promise<ActionResult> {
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
  return { ok: true, message: "Password changed." };
}
