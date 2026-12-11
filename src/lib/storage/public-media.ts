import "server-only";
import { createClient } from "@/lib/supabase/server";
import { validateImageUpload } from "@/lib/uploads";

export const PUBLIC_MEDIA = "public-media";

/** Uploads a checked image to the public bucket as `<folder>/<id>-<uuid>.<ext>` and returns its public URL. */
export async function uploadPublicImage(folder: string, id: string, file: unknown): Promise<{ ok: true; url: string; path: string } | { ok: false; error: string }> {
  if (!(file instanceof File)) return { ok: false, error: "Choose a photo to upload." };
  const checked = await validateImageUpload(file);
  if (!checked.ok) return checked;
  const supabase = await createClient();
  const path = `${folder}/${id}-${crypto.randomUUID()}.${checked.ext}`;
  const { error } = await supabase.storage.from(PUBLIC_MEDIA).upload(path, file, { contentType: checked.contentType, upsert: false });
  if (error) return { ok: false, error: "The photo didn't upload. Try again." };
  return { ok: true, path, url: supabase.storage.from(PUBLIC_MEDIA).getPublicUrl(path).data.publicUrl };
}

/** Removes an earlier upload of ours; URLs that point elsewhere (the bundled site photos) are left alone. */
export async function removePublicImage(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const marker = `/storage/v1/object/public/${PUBLIC_MEDIA}/`;
  const at = url.indexOf(marker);
  if (at < 0) return;
  const supabase = await createClient();
  await supabase.storage.from(PUBLIC_MEDIA).remove([decodeURIComponent(url.slice(at + marker.length))]);
}
