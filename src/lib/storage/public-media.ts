import "server-only";
import { supabaseUrl } from "@/lib/env";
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

/** The bucket path of an upload of ours in `folder`, or null for anything else (bundled photos, other hosts, other folders). */
function ownUploadPath(url: string, folder: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url);
    if (parsed.origin !== new URL(supabaseUrl()).origin) return null;
  } catch {
    return null;
  }
  const prefix = `/storage/v1/object/public/${PUBLIC_MEDIA}/${folder}/`;
  if (!parsed.pathname.startsWith(prefix)) return null;
  let name: string;
  try {
    name = decodeURIComponent(parsed.pathname.slice(prefix.length));
  } catch {
    return null;
  }
  // Our uploads are one file straight inside the folder: `<id>-<uuid>.<ext>`.
  return /^[\w-][\w.-]*$/.test(name) ? `${folder}/${name}` : null;
}

/**
 * Removes an earlier upload of ours from `folder`. Anything else is left alone, so a stored URL that
 * someone pointed at another file (the Home banner, say) can't get that file deleted.
 */
export async function removePublicImage(url: string | null | undefined, folder: string): Promise<void> {
  if (!url) return;
  const path = ownUploadPath(url, folder);
  if (!path) return;
  const supabase = await createClient();
  await supabase.storage.from(PUBLIC_MEDIA).remove([path]);
}
