"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { MEMBER_PHOTO_BUCKET } from "@/lib/data/member-photo";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { validateImageUpload } from "@/lib/uploads";
import { assignMembershipSchema, memberSchema } from "@/lib/validation/schemas";

const CHECK_FIELDS = "Check the highlighted fields.";
const uuid = z.uuid();

function memberFields(form: FormData) {
  return {
    full_name: form.get("full_name"),
    phone: form.get("phone"),
    email: form.get("email"),
    gender: form.get("gender"),
    age: form.get("age"),
    address: form.get("address"),
    joining_date: form.get("joining_date"),
    monthly_fee: form.get("monthly_fee"),
    emergency_contact_name: form.get("emergency_contact_name"),
    emergency_contact_phone: form.get("emergency_contact_phone"),
    status: form.get("status"),
    notes: form.get("notes"),
  };
}

/** An optional trainer picked in the form: a uuid, or null for "no trainer". */
function trainerId(form: FormData): string | null {
  const v = String(form.get("trainer_id") ?? "");
  return uuid.safeParse(v).success ? v : null;
}

function touch(id?: string) {
  revalidatePath("/admin/members");
  revalidatePath("/admin");
  if (id) revalidatePath(`/admin/members/${id}`);
}

export async function createMember(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };

  const parsed = memberSchema.safeParse(memberFields(form));
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };

  const planId = String(form.get("plan_id") ?? "");
  if (planId && !uuid.safeParse(planId).success) return { ok: false, error: CHECK_FIELDS, fieldErrors: { plan_id: "Choose a plan." } };

  const supabase = await createClient();
  const { data: member, error } = await supabase
    .from("members")
    .insert({ ...parsed.data, trainer_id: trainerId(form), created_by: session.userId })
    .select("id, member_code, full_name")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };

  if (planId) {
    const { error: assignError } = await supabase.rpc("assign_membership", {
      p_member_id: member.id,
      p_plan_id: planId,
      p_start_date: parsed.data.joining_date,
      p_charge_joining_fee: form.get("charge_joining_fee") === "on",
    });
    if (assignError) {
      // The member exists; send staff to their page with the reason so they can assign the plan there.
      await logActivity("member.created", { type: "member", id: member.id }, { code: member.member_code });
      touch(member.id);
      redirect(`/admin/members/${member.id}?notice=plan-failed`);
    }
  }

  await logActivity("member.created", { type: "member", id: member.id }, { code: member.member_code, plan_id: planId || null });
  touch(member.id);
  redirect(`/admin/members/${member.id}`);
}

export async function updateMember(id: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That member no longer exists." };

  const parsed = memberSchema.safeParse(memberFields(form));
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { error, count } = await supabase
    .from("members")
    .update({ ...parsed.data, trainer_id: trainerId(form) }, { count: "exact" })
    .eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  if (count === 0) return { ok: false, error: "That member no longer exists." };

  await logActivity("member.updated", { type: "member", id });
  touch(id);
  redirect(`/admin/members/${id}`);
}

async function setArchived(id: string, archived: boolean): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That member no longer exists." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("members")
    .update({ archived_at: archived ? new Date().toISOString() : null })
    .eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };

  await logActivity(archived ? "member.archived" : "member.restored", { type: "member", id });
  touch(id);
  return { ok: true, message: archived ? "Member archived." : "Member restored." };
}

export async function archiveMember(id: string): Promise<ActionResult> {
  return setArchived(id, true);
}

export async function restoreMember(id: string): Promise<ActionResult> {
  return setArchived(id, false);
}

export async function deleteMember(id: string): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That member no longer exists." };

  const supabase = await createClient();
  const { data: member } = await supabase.from("members").select("member_code, full_name, user_id, photo_path").eq("id", id).maybeSingle();
  if (!member) return { ok: false, error: "That member no longer exists." };

  const { error } = await supabase.from("members").delete().eq("id", id);
  if (error) {
    if (error.code === "23503") return { ok: false, error: "This member has payment history. Archive them instead." };
    return { ok: false, error: dbErrorMessage(error) };
  }

  if (member.photo_path) await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([member.photo_path]);
  // A portal login with no member behind it would sign in to an empty portal.
  if (member.user_id) await createAdminClient().auth.admin.deleteUser(member.user_id);

  await logActivity("member.deleted", { type: "member", id }, { code: member.member_code, name: member.full_name });
  revalidatePath("/admin/members");
  revalidatePath("/admin");
  redirect("/admin/members");
}

export async function uploadMemberPhoto(id: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That member no longer exists." };

  const file = form.get("photo");
  if (!(file instanceof File)) return { ok: false, error: "Choose a photo to upload." };
  const checked = await validateImageUpload(file);
  if (!checked.ok) return { ok: false, error: checked.error };

  const supabase = await createClient();
  const { data: member } = await supabase.from("members").select("photo_path").eq("id", id).maybeSingle();
  if (!member) return { ok: false, error: "That member no longer exists." };

  const path = `${id}/${crypto.randomUUID()}.${checked.ext}`;
  const { error: uploadError } = await supabase.storage
    .from(MEMBER_PHOTO_BUCKET)
    .upload(path, file, { contentType: checked.contentType, upsert: false });
  if (uploadError) return { ok: false, error: "The photo didn't upload. Try again." };

  const { error } = await supabase.from("members").update({ photo_path: path }).eq("id", id);
  if (error) {
    await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([path]);
    return { ok: false, error: dbErrorMessage(error) };
  }
  if (member.photo_path) await supabase.storage.from(MEMBER_PHOTO_BUCKET).remove([member.photo_path]);

  await logActivity("member.photo_updated", { type: "member", id });
  touch(id);
  return { ok: true, message: "Photo updated." };
}

export async function assignMembership(memberId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };

  const parsed = assignMembershipSchema.safeParse({
    member_id: memberId,
    plan_id: form.get("plan_id"),
    start_date: form.get("start_date"),
    price: form.get("price"),
    charge_joining_fee: form.get("charge_joining_fee"),
  });
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("assign_membership", {
    p_member_id: parsed.data.member_id,
    p_plan_id: parsed.data.plan_id,
    p_start_date: parsed.data.start_date,
    p_price: parsed.data.price,
    p_charge_joining_fee: parsed.data.charge_joining_fee,
  });
  if (error) return { ok: false, error: dbErrorMessage(error) };

  await logActivity("membership.assigned", { type: "member", id: memberId }, { membership_id: data?.id, plan: data?.plan_name, price: parsed.data.price });
  touch(memberId);
  return { ok: true, message: `${data?.plan_name ?? "Membership"} added until ${data?.end_date ?? "the end date"}.` };
}

const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).transform((v) => v.toLowerCase()),
  password: z.string().min(8, { error: "Use at least 8 characters." }).max(72, { error: "Keep it under 72 characters." }),
});

export async function createMemberLogin(memberId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };

  const parsed = loginSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const { data: member } = await supabase.from("members").select("full_name, user_id").eq("id", memberId).maybeSingle();
  if (!member) return { ok: false, error: "That member no longer exists." };
  if (member.user_id) return { ok: false, error: "This member already has a login. Reset the password instead." };

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    app_metadata: { role: "member" },
    user_metadata: { full_name: member.full_name },
  });
  if (error || !created.user) {
    const taken = error?.code === "email_exists" || /already/i.test(error?.message ?? "");
    return taken
      ? { ok: false, error: CHECK_FIELDS, fieldErrors: { email: "That email already has a login." } }
      : { ok: false, error: "The login wasn't created. Try again." };
  }

  const { error: linkError } = await admin.from("members").update({ user_id: created.user.id }).eq("id", memberId).is("user_id", null);
  if (linkError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: dbErrorMessage(linkError) };
  }

  await logActivity("member.login_created", { type: "member", id: memberId }, { email: parsed.data.email });
  touch(memberId);
  return { ok: true, message: `Login created. They can sign in at /portal/login with ${parsed.data.email}.` };
}

export async function resetMemberPassword(memberId: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await requireActionRole(["admin"]);
  if (!session) return { ok: false, error: FORBIDDEN };

  const parsed = loginSchema.shape.password.safeParse(form.get("password"));
  if (!parsed.success) return { ok: false, error: CHECK_FIELDS, fieldErrors: { password: parsed.error.issues[0]?.message ?? "Use at least 8 characters." } };

  const supabase = await createClient();
  const { data: member } = await supabase.from("members").select("user_id").eq("id", memberId).maybeSingle();
  if (!member?.user_id) return { ok: false, error: "This member has no login yet." };

  const { error } = await createAdminClient().auth.admin.updateUserById(member.user_id, { password: parsed.data });
  if (error) return { ok: false, error: "The password wasn't changed. Try again." };

  await logActivity("member.password_reset", { type: "member", id: memberId });
  return { ok: true, message: "Password changed. Share it with the member in person." };
}
