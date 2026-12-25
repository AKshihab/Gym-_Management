"use server";

import { revalidatePath, updateTag } from "next/cache";
import { dbErrorMessage, fieldErrors, FORBIDDEN, type ActionResult } from "@/lib/actions";
import { logActivity } from "@/lib/activity";
import { requireActionRole } from "@/lib/auth/session";
import { isSlotKey } from "@/content/site-slots";
import { TAGS } from "@/lib/data/tags";
import { heroVideoPath, isHeroVideoPath, videoUploadError } from "@/lib/site-media";
import { PUBLIC_MEDIA, removePublicImage, uploadPublicImage } from "@/lib/storage/public-media";
import { createClient } from "@/lib/supabase/server";
import { sitePhotoSchema } from "@/lib/validation/schemas";

const NO_SPOT = "That photo spot doesn't exist.";
const NO_PHOTO = "Choose a photo to upload.";
const VIDEO_FAILED = "The video didn't upload. Try again.";
const admin = () => requireActionRole(["admin"]);

function touch() {
  updateTag(TAGS.media);
  revalidatePath("/admin/settings");
}

/**
 * Replaces one website photo, or only its description when no file is picked.
 * Order matters: upload the new file, save the row, then delete the old file,
 * so a failure at any step leaves the old photo showing and no stray file behind.
 */
export async function saveSitePhoto(slot: string, _prev: ActionResult, form: FormData): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!isSlotKey(slot)) return { ok: false, error: NO_SPOT };
  const parsed = sitePhotoSchema.safeParse({ alt: form.get("alt") });
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error.issues) };

  const supabase = await createClient();
  const current = await supabase.from("site_media").select("image_url").eq("slot", slot).maybeSingle();
  if (current.error) return { ok: false, error: dbErrorMessage(current.error) };
  const oldUrl = current.data?.image_url ?? null;

  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) {
    if (!oldUrl) return { ok: false, error: NO_PHOTO, fieldErrors: { image: NO_PHOTO } };
    const { error } = await supabase.from("site_media").update({ alt: parsed.data.alt, updated_by: session.userId }).eq("slot", slot);
    if (error) return { ok: false, error: dbErrorMessage(error) };
    await logActivity("site_photo.updated", { type: "site_media", id: slot }, { description_only: true });
    touch();
    return { ok: true, message: "Description saved." };
  }

  const up = await uploadPublicImage("site", slot, file);
  if (!up.ok) return { ok: false, error: up.error, fieldErrors: { image: up.error } };
  const { error } = await supabase.from("site_media").upsert({ slot, image_url: up.url, alt: parsed.data.alt, updated_by: session.userId });
  if (error) {
    await removePublicImage(up.url, "site");
    return { ok: false, error: dbErrorMessage(error) };
  }
  await removePublicImage(oldUrl, "site");
  await logActivity("site_photo.updated", { type: "site_media", id: slot });
  touch();
  return { ok: true, message: "Photo updated. It is live on the website." };
}

/** Puts the bundled photo back and deletes the upload. The banner video, if any, stays. */
export async function resetSitePhoto(slot: string): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  if (!isSlotKey(slot)) return { ok: false, error: NO_SPOT };
  const supabase = await createClient();
  const current = await supabase.from("site_media").select("image_url, video_url").eq("slot", slot).maybeSingle();
  if (current.error) return { ok: false, error: dbErrorMessage(current.error) };
  if (current.data) {
    const { error } = current.data.video_url
      ? await supabase.from("site_media").update({ image_url: null, alt: null, updated_by: session.userId }).eq("slot", slot)
      : await supabase.from("site_media").delete().eq("slot", slot);
    if (error) return { ok: false, error: dbErrorMessage(error) };
    await removePublicImage(current.data.image_url, "site");
  }
  await logActivity("site_photo.reset", { type: "site_media", id: slot });
  touch();
  return { ok: true, message: "Original photo is back." };
}

/** Step 1 of a banner video upload: a one-time address the browser uploads the file to directly. */
export async function startHeroVideoUpload(input: { type: string; size: number }): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  if (!(await admin())) return { ok: false, error: FORBIDDEN };
  const type = typeof input?.type === "string" ? input.type : "";
  const size = typeof input?.size === "number" ? input.size : Number.POSITIVE_INFINITY;
  const problem = videoUploadError(type, size);
  if (problem) return { ok: false, error: problem };
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(PUBLIC_MEDIA).createSignedUploadUrl(heroVideoPath(type, crypto.randomUUID()));
  if (error || !data) return { ok: false, error: VIDEO_FAILED };
  return { ok: true, path: data.path, token: data.token };
}

/** Step 2: once the file is in storage, show it on the banner and delete the previous video. */
export async function saveHeroVideo(path: string): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  if (typeof path !== "string" || !isHeroVideoPath(path)) return { ok: false, error: VIDEO_FAILED };
  const supabase = await createClient();
  const bucket = supabase.storage.from(PUBLIC_MEDIA);
  const found = await bucket.exists(path);
  if (!found.data) return { ok: false, error: VIDEO_FAILED };
  const url = bucket.getPublicUrl(path).data.publicUrl;

  const current = await supabase.from("site_media").select("video_url").eq("slot", "hero").maybeSingle();
  if (current.error) return { ok: false, error: dbErrorMessage(current.error) };
  const { error } = await supabase.from("site_media").upsert({ slot: "hero", video_url: url, updated_by: session.userId });
  if (error) {
    await removePublicImage(url, "site");
    return { ok: false, error: dbErrorMessage(error) };
  }
  await removePublicImage(current.data?.video_url, "site");
  await logActivity("site_video.updated", { type: "site_media", id: "hero" });
  touch();
  return { ok: true, message: "Video added to the banner." };
}

export async function removeHeroVideo(): Promise<ActionResult> {
  const session = await admin();
  if (!session) return { ok: false, error: FORBIDDEN };
  const supabase = await createClient();
  const current = await supabase.from("site_media").select("image_url, video_url").eq("slot", "hero").maybeSingle();
  if (current.error) return { ok: false, error: dbErrorMessage(current.error) };
  if (current.data?.video_url) {
    const { error } = current.data.image_url
      ? await supabase.from("site_media").update({ video_url: null, updated_by: session.userId }).eq("slot", "hero")
      : await supabase.from("site_media").delete().eq("slot", "hero");
    if (error) return { ok: false, error: dbErrorMessage(error) };
    await removePublicImage(current.data.video_url, "site");
  }
  await logActivity("site_video.removed", { type: "site_media", id: "hero" });
  touch();
  return { ok: true, message: "Video removed. The banner shows the photo." };
}
