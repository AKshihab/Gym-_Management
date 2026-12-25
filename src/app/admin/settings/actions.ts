"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { TAGS } from "@/lib/data/tags";
import { removePublicImage, uploadPublicImage } from "@/lib/storage/public-media";
import { createClient } from "@/lib/supabase/server";
import { contactSettingsSchema, galleryImageSchema, galleryVideoSchema, generalSettingsSchema, joiningFeeSchema, testimonialSchema } from "@/lib/validation/schemas";
import { youtubeId, youtubeThumb } from "@/lib/youtube";

const CHECK = "Check the highlighted fields.";
const uuid = z.uuid();
const admin = () => requireActionRole(["admin"]);
const read = (form: FormData, keys: readonly string[]) => Object.fromEntries(keys.map((k) => [k, form.get(k)]));

async function saveSettings(row: Record<string, unknown>, userId: string, what: string, message: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("site_settings").update({ ...row, updated_by: userId }).eq("id", 1);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("settings.updated", { type: "site_settings", id: "1" }, { section: what });
  updateTag(TAGS.settings);
  revalidatePath("/admin/settings");
  return { ok: true, message };
}

export async function saveGeneralSettings(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = generalSettingsSchema.safeParse(read(form, ["hero_subtext", "about_body", "mission", "vision", "philosophy"]));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  return saveSettings(parsed.data, session.userId, "website text", "Website text saved.");
}

/** Saving the real contact details turns off the "sample details" notice on the site. */
export async function saveContactSettings(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = contactSettingsSchema.safeParse(read(form, ["phone", "email", "address", "map_query", "opening_hours", "facebook_url", "instagram_url", "youtube_url", "whatsapp_number"]));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  return saveSettings({ ...parsed.data, contact_is_sample: false }, session.userId, "contact", "Contact details saved.");
}

export async function saveJoiningFee(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  const parsed = joiningFeeSchema.safeParse({ joining_fee: form.get("joining_fee") });
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const result = await saveSettings(parsed.data, session.userId, "joining fee", "Joining fee saved. It applies to members who join from now on.");
  if (result.ok) updateTag(TAGS.plans);
  return result;
}

/* ---------- testimonials ---------- */

function touchTestimonials() {
  updateTag(TAGS.testimonials);
  revalidatePath("/admin/settings");
}

/** Saving a testimonial makes it real: the sample flag is cleared. */
export async function saveTestimonial(id: string | null, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  if (id !== null && !uuid.safeParse(id).success) return { ok: false, error: "That testimonial no longer exists." };
  const parsed = testimonialSchema.safeParse(read(form, ["author_name", "author_detail", "quote", "is_published", "sort_order"]));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const row = { ...parsed.data, is_sample: false };
  const result = id ? await supabase.from("testimonials").update(row).eq("id", id).select("id").single() : await supabase.from("testimonials").insert(row).select("id").single();
  if (result.error) return { ok: false, error: dbErrorMessage(result.error) };
  await logActivity(id ? "testimonial.updated" : "testimonial.created", { type: "testimonial", id: result.data.id }, { author: row.author_name });
  touchTestimonials();
  return { ok: true, message: "Testimonial saved." };
}

export async function deleteTestimonial(id: string): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That testimonial no longer exists." };
  const supabase = await createClient();
  const { error } = await supabase.from("testimonials").delete().eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("testimonial.deleted", { type: "testimonial", id });
  touchTestimonials();
  return { ok: true, message: "Testimonial deleted." };
}

/* ---------- gallery ---------- */

function touchGallery() {
  updateTag(TAGS.gallery);
  revalidatePath("/admin/settings");
}

export async function uploadGalleryImage(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  const parsed = galleryImageSchema.safeParse(read(form, ["caption", "category", "is_published", "sort_order"]));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const id = crypto.randomUUID();
  const up = await uploadPublicImage("gallery", id, form.get("image"));
  if (!up.ok) return { ok: false, error: up.error, fieldErrors: { image: up.error } };
  const supabase = await createClient();
  const { error } = await supabase.from("gallery_images").insert({ id, ...parsed.data, image_url: up.url });
  if (error) {
    await removePublicImage(up.url, "gallery");
    return { ok: false, error: dbErrorMessage(error) };
  }
  await logActivity("gallery.uploaded", { type: "gallery_image", id }, { category: parsed.data.category });
  touchGallery();
  return { ok: true, message: "Photo added to the gallery." };
}

/** A YouTube video in the gallery: its thumbnail stands in for the photo. */
export async function addGalleryVideo(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  const parsed = galleryVideoSchema.safeParse(read(form, ["youtube_url", "caption", "category", "is_published", "sort_order"]));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const { youtube_url, ...fields } = parsed.data;
  const id = youtubeId(youtube_url)!;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("gallery_images")
    .insert({ ...fields, image_url: youtubeThumb(id), youtube_id: id })
    .select("id")
    .single();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("gallery.video_added", { type: "gallery_image", id: data.id }, { category: fields.category });
  touchGallery();
  return { ok: true, message: "Video added to the gallery." };
}

export async function updateGalleryImage(id: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That photo no longer exists." };
  const parsed = galleryImageSchema.safeParse(read(form, ["caption", "category", "is_published", "sort_order"]));
  if (!parsed.success) return { ok: false, error: CHECK, fieldErrors: fieldErrors(parsed.error.issues) };
  const supabase = await createClient();
  const { error } = await supabase.from("gallery_images").update(parsed.data).eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("gallery.updated", { type: "gallery_image", id });
  touchGallery();
  return { ok: true, message: "Photo saved." };
}

/** Uploaded files are removed from storage; the bundled /images/... defaults are left on disk. */
export async function deleteGalleryImage(id: string): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That photo no longer exists." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("gallery_images").delete().eq("id", id).select("image_url").maybeSingle();
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await removePublicImage(data?.image_url, "gallery");
  await logActivity("gallery.deleted", { type: "gallery_image", id });
  touchGallery();
  return { ok: true, message: "Photo deleted." };
}

/* ---------- messages ---------- */

export async function markMessageHandled(id: string): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That message no longer exists." };
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").update({ handled_at: new Date().toISOString(), handled_by: session.userId }).eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  revalidatePath("/admin/settings");
  return { ok: true, message: "Marked as handled." };
}

export async function deleteMessage(id: string): Promise<ActionResult> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  if (!uuid.safeParse(id).success) return { ok: false, error: "That message no longer exists." };
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").delete().eq("id", id);
  if (error) return { ok: false, error: dbErrorMessage(error) };
  await logActivity("message.deleted", { type: "contact_message", id });
  revalidatePath("/admin/settings");
  return { ok: true, message: "Message deleted." };
}
