"use server";

import { revalidatePath } from "next/cache";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { changeOwnPassword } from "@/lib/auth/password";
import { requireActionRole } from "@/lib/auth/session";
import { MEMBER_PHOTO_BUCKET } from "@/lib/data/member-photo";
import { createClient } from "@/lib/supabase/server";
import { validateImageUpload } from "@/lib/uploads";
import { memberSelfUpdateSchema, progressLogSchema } from "@/lib/validation/schemas";

const CHECK = "Check the highlighted fields.";

/** The signed-in member, or null. Every action works only on this member's own record. */
async function me() {
  const session = await requireActionRole(["member"]);
  return session?.memberId ? { ...session, memberId: session.memberId } : null;
}

/** Phone, address and emergency contact; the database guard rejects any other column. */
export async function updateMyContact(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await me();
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = memberSelfUpdateSchema.safeParse({
    phone: form.get("phone") ?? "",
    address: form.get("address"),
    emergency_contact_name: form.get("emergency_contact_name"),
    emergency_contact_phone: form.get("emergency_contact_phone"),
  });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.from("members").update(parsed.data).eq("id", session.memberId);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  revalidatePath("/portal", "layout");
  return { ok: true, message: "Contact details saved." };
}

/** Into the member's own folder (`<member_id>/<uuid>.<ext>`), which storage RLS enforces. */
export async function uploadMyPhoto(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await me();
  if (!session) return { ok: false, error: FORBIDDEN };
  const file = form.get("photo");
  if (!(file instanceof File)) return { ok: false, error: "Choose a photo to upload." };
  const checked = await validateImageUpload(file);
  if (!checked.ok) return { ok: false, error: checked.error };

  const supabase = await createClient();
  const { data: member } = await supabase.from("members").select("photo_path").eq("id", session.memberId).single();
  const path = `${session.memberId}/${crypto.randomUUID()}.${checked.ext}`;
  const { error: upError } = await supabase.storage.from(MEMBER_PHOTO_BUCKET).upload(path, file, { contentType: checked.contentType, upsert: false });
  if (upError) return { ok: false, error: "The photo didn't upload. Try again." };
  const { error } = await supabase.from("members").update({ photo_path: path }).eq("id", session.memberId);
  if (error) {
    await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([path]);
    return { ok: false, error: dbErrorMessage(error) };
  }
  if (member?.photo_path) await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([member.photo_path]);
  revalidatePath("/portal", "layout");
  return { ok: true, message: "Photo updated." };
}

export async function changeMyPassword(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await me())) return { ok: false, error: FORBIDDEN };
  return changeOwnPassword(form);
}

/** The member logs their own lifts. Any member_id sent in the form is ignored. */
export async function addMyProgressLog(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await me();
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = progressLogSchema.safeParse({
    member_id: session.memberId,
    ...Object.fromEntries(["exercise_id", "logged_on", "sets", "reps", "weight_kg", "notes"].map((k) => [k, form.get(k)])),
  });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  if (!parsed.data.exercise_id && !parsed.data.notes) return { ok: false, error: CHECK, fieldErrors: { exercise_id: "Choose an exercise or write a note." } };
  const supabase = await createClient();
  const { error } = await supabase.from("workout_logs").insert({ ...parsed.data, recorded_by: session.userId });
  if (error) return { ok: false, error: dbErrorMessage(error) };
  revalidatePath("/portal/workout");
  return { ok: true, message: "Progress saved." };
}

/** Marks every unread notification addressed to this login as read. */
export async function markMyNotificationsRead(): Promise<ActionResult> {
  const session = await me();
  if (!session) return { ok: false, error: FORBIDDEN };
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", session.userId).is("read_at", null);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  revalidatePath("/portal", "layout");
  return { ok: true };
}
