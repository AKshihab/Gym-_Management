"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { TAGS } from "@/lib/data/tags";
import { removePublicImage, uploadPublicImage } from "@/lib/storage/public-media";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TRAINER_STATUSES, trainerSchema } from "@/lib/validation/schemas";

const uuid = z.uuid();
const GONE = "That trainer no longer exists.";

function touch(id?: string) {
  updateTag(TAGS.trainers);
  revalidatePath("/admin/trainers");
  if (id) revalidatePath(`/admin/trainers/${id}`);
}

export async function saveTrainer(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: GONE };
  const parsed = trainerSchema.safeParse({
    full_name: form.get("full_name"),
    specialization: form.get("specialization"),
    experience_years: form.get("experience_years") || 0,
    phone: form.get("phone"),
    email: form.get("email"),
    bio: form.get("bio"),
    status: form.get("status"),
    show_on_website: form.get("show_on_website"),
    sort_order: form.get("sort_order") || 0,
  });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const result = id
    ? await supabase.from("trainers").update(parsed.data).eq("id", id).select("id").single()
    : await supabase.from("trainers").insert(parsed.data).select("id").single();
  if (result.error) return { ok: false, error: dbErrorMessage(result.error) };
  await logActivity(id ? "trainer.updated" : "trainer.created", { type: "trainer", id: result.data.id }, { name: parsed.data.full_name });
  touch(result.data.id);
  redirect(`/admin/trainers/${result.data.id}`);
}

export async function setTrainerStatus(id: string, status: (typeof TRAINER_STATUSES)[number]): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success || !TRAINER_STATUSES.includes(status)) return { ok: false, error: GONE };
  const supabase = await createClient();
  const { error } = await supabase.from("trainers").update({ status }).eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("trainer.status", { type: "trainer", id }, { status });
  touch(id);
  return { ok: true, message: "Status saved." };
}

export async function deleteTrainer(id: string): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: GONE };
  const supabase = await createClient();
  const { data: t } = await supabase.from("trainers").select("full_name, user_id, photo_url").eq("id", id).maybeSingle();
  if (!t) return { ok: false, error: GONE };
  const { error } = await supabase.from("trainers").delete().eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await removePublicImage(t.photo_url, "trainers");
  if (t.user_id) await createAdminClient().auth.admin.deleteUser(t.user_id);
  await logActivity("trainer.deleted", { type: "trainer", id }, { name: t.full_name });
  touch();
  redirect("/admin/trainers");
}

export async function uploadTrainerPhoto(id: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: GONE };
  const supabase = await createClient();
  const { data: t } = await supabase.from("trainers").select("photo_url").eq("id", id).maybeSingle();
  if (!t) return { ok: false, error: GONE };
  const up = await uploadPublicImage("trainers", id, form.get("photo"));
  if (!up.ok) return up;
  const { error } = await supabase.from("trainers").update({ photo_url: up.url }).eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await removePublicImage(t.photo_url, "trainers");
  await logActivity("trainer.photo_updated", { type: "trainer", id });
  touch(id);
  return { ok: true, message: "Photo updated." };
}

export async function assignMemberTrainer(memberId: string, trainerId: string | null): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(memberId).success || (trainerId !== null && !uuid.safeParse(trainerId).success)) return { ok: false, error: "Choose a member." };
  const supabase = await createClient();
  const { data: before } = await supabase.from("members").select("trainer_id").eq("id", memberId).maybeSingle();
  const { error } = await supabase.from("members").update({ trainer_id: trainerId }).eq("id", memberId);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("member.trainer_changed", { type: "member", id: memberId }, { trainer_id: trainerId });
  touch(trainerId ?? before?.trainer_id ?? undefined);
  if (before?.trainer_id) revalidatePath(`/admin/trainers/${before.trainer_id}`);
  revalidatePath(`/admin/members/${memberId}`);
  return { ok: true, message: trainerId ? "Member assigned." : "Member removed from this trainer." };
}

/** For the "add member" form on a trainer's page. */
export async function addMemberToTrainer(trainerId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const memberId = String(form.get("member_id") ?? "");
  if (!memberId) return { ok: false, error: "Choose a member." };
  return assignMemberTrainer(memberId, trainerId);
}

const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).transform((v) => v.toLowerCase()),
  password: z.string().min(8, { error: "Use at least 8 characters." }).max(72),
});

export async function createTrainerLogin(trainerId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await requireActionRole(["admin"]))) return { ok: false, error: FORBIDDEN };
  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { data: t } = await supabase.from("trainers").select("full_name, user_id").eq("id", trainerId).maybeSingle();
  if (!t) return { ok: false, error: GONE };
  if (t.user_id) return { ok: false, error: "This trainer already has a login." };

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    app_metadata: { role: "trainer" },
    user_metadata: { full_name: t.full_name },
  });
  if (error || !created.user) {
    const taken = error?.code === "email_exists" || /already/i.test(error?.message ?? "");
    return taken ? { ok: false, error: "Check the highlighted fields.", fieldErrors: { email: "That email already has a login." } } : { ok: false, error: "The login wasn't created. Try again." };
  }
  const { error: linkError } = await admin.from("trainers").update({ user_id: created.user.id }).eq("id", trainerId).is("user_id", null);
  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: dbErrorMessage(linkError) };
  }
  await logActivity("trainer.login_created", { type: "trainer", id: trainerId }, { email: parsed.data.email });
  touch(trainerId);
  return { ok: true, message: `Login created. They sign in at /login with ${parsed.data.email}.` };
}
