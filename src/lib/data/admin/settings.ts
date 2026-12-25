import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import type { SiteMediaRow } from "@/content/site-slots";

type T = Database["public"]["Tables"];
export type SettingsRow = T["site_settings"]["Row"];
export type TestimonialRow = T["testimonials"]["Row"];
export type GalleryRow = T["gallery_images"]["Row"];
export type MessageRow = T["contact_messages"]["Row"];

function check<D>(what: string, r: { data: D | null; error: { message: string } | null }): D {
  if (r.error) throw new Error(`Could not load ${what}: ${r.error.message}`);
  return r.data as D;
}

/** Fresh (uncached) settings for the admin forms. */
export async function getAdminSettings(): Promise<SettingsRow> {
  const supabase = await createClient();
  return check("settings", await supabase.from("site_settings").select("*").eq("id", 1).single());
}

export async function listTestimonialsAdmin(): Promise<TestimonialRow[]> {
  const supabase = await createClient();
  return check("testimonials", await supabase.from("testimonials").select("*").order("sort_order").order("created_at")) ?? [];
}

export async function listGalleryAdmin(): Promise<GalleryRow[]> {
  const supabase = await createClient();
  return check("gallery", await supabase.from("gallery_images").select("*").order("sort_order").order("created_at")) ?? [];
}

export async function listMessages(show: "open" | "all"): Promise<MessageRow[]> {
  const supabase = await createClient();
  let q = supabase.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  if (show === "open") q = q.is("handled_at", null);
  return check("messages", await q) ?? [];
}

export async function unhandledMessageCount(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase.from("contact_messages").select("id", { count: "exact", head: true }).is("handled_at", null);
  if (error) throw new Error(`Could not count messages: ${error.message}`);
  return count ?? 0;
}

/** The photo spots an admin has replaced (fresh, for the Site photos tab). */
export async function listSiteMedia(): Promise<SiteMediaRow[]> {
  const supabase = await createClient();
  return check("site photos", await supabase.from("site_media").select("slot, image_url, alt, video_url")) ?? [];
}
