import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Creates a confirmed Supabase login with the member role. taken = that email already has a login. */
export async function createPortalUser(
  email: string,
  password: string,
  fullName: string,
): Promise<{ ok: true; userId: string } | { ok: false; taken: boolean }> {
  const { data, error } = await createAdminClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "member" },
    user_metadata: { full_name: fullName },
  });
  if (error || !data.user) return { ok: false, taken: error?.code === "email_exists" || /already/i.test(error?.message ?? "") };
  return { ok: true, userId: data.user.id };
}

/** Undoes createPortalUser when the member row could not be saved or linked. */
export async function deletePortalUser(userId: string): Promise<void> {
  await createAdminClient().auth.admin.deleteUser(userId);
}
