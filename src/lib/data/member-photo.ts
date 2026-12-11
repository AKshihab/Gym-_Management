import "server-only";
import { createClient } from "@/lib/supabase/server";

export const MEMBER_PHOTO_BUCKET = "member-photos";

/** A short-lived link to a private member photo, or null when there is none or it can't be read. */
export async function memberPhotoUrl(path: string | null): Promise<string | null> {
  if (!path) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(MEMBER_PHOTO_BUCKET).createSignedUrl(path, 60 * 60);
  return error ? null : data.signedUrl;
}

/** Signs many photos in one request, keyed by path. */
export async function memberPhotoUrls(paths: Array<string | null>): Promise<Record<string, string>> {
  const wanted = [...new Set(paths.filter((p): p is string => Boolean(p)))];
  if (wanted.length === 0) return {};
  const supabase = await createClient();
  const { data } = await supabase.storage.from(MEMBER_PHOTO_BUCKET).createSignedUrls(wanted, 60 * 60);
  const out: Record<string, string> = {};
  for (const item of data ?? []) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  return out;
}
