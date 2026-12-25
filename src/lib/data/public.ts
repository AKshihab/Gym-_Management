import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { resolveSiteImages, type SiteImages } from "@/content/site-slots";
import { createPublicClient } from "@/lib/supabase/public";
import type { Database } from "@/lib/supabase/database.types";
import { TAGS } from "./tags";

type Tables = Database["public"]["Tables"];
export type SiteSettings = Tables["site_settings"]["Row"];
export type GalleryCategory = Database["public"]["Enums"]["gallery_category"];
export type PublicPlan = Pick<
  Tables["membership_plans"]["Row"],
  "id" | "name" | "duration_months" | "price" | "price_confirmed" | "benefits" | "description" | "is_featured"
>;
export type PublicTrainer = Pick<
  Tables["trainers"]["Row"],
  "id" | "full_name" | "specialization" | "experience_years" | "bio" | "photo_url" | "sort_order"
>;
export type PublicTestimonial = Pick<Tables["testimonials"]["Row"], "id" | "author_name" | "author_detail" | "quote" | "is_sample">;
export type PublicGalleryImage = Pick<Tables["gallery_images"]["Row"], "id" | "image_url" | "caption" | "category" | "youtube_id">;
export type PublicProgram = Pick<Tables["workout_plans"]["Row"], "id" | "name" | "goal" | "level" | "summary" | "image_url"> & {
  daysPerWeek: number;
};

function fail(what: string, error: { message: string }): never {
  throw new Error(`Could not load ${what}: ${error.message}`);
}

/** The website photos, with the admin's replacements merged over the bundled ones. */
export async function getSiteImages(): Promise<SiteImages> {
  "use cache";
  cacheTag(TAGS.media);
  const { data, error } = await createPublicClient().from("site_media").select("slot, image_url, alt, video_url");
  if (error) {
    // A broken photo table must not take the public pages down: show the bundled photos,
    // and try again soon so a short outage doesn't hide the admin's photos for an hour.
    cacheLife("minutes");
    console.error(`Could not load site photos: ${error.message}`);
    return resolveSiteImages([]);
  }
  cacheLife("hours");
  return resolveSiteImages(data);
}

export async function getSiteSettings(): Promise<SiteSettings> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("hours");
  const { data, error } = await createPublicClient().from("site_settings").select("*").eq("id", 1).single();
  if (error) fail("site settings", error);
  return data;
}

export async function getActivePlans(): Promise<PublicPlan[]> {
  "use cache";
  cacheTag(TAGS.plans);
  cacheLife("hours");
  const { data, error } = await createPublicClient()
    .from("membership_plans")
    .select("id, name, duration_months, price, price_confirmed, benefits, description, is_featured")
    .eq("is_active", true)
    .order("sort_order")
    .order("duration_months");
  if (error) fail("membership plans", error);
  return data;
}

export async function getPublicTrainers(): Promise<PublicTrainer[]> {
  "use cache";
  cacheTag(TAGS.trainers);
  cacheLife("hours");
  const { data, error } = await createPublicClient()
    .from("trainers")
    .select("id, full_name, specialization, experience_years, bio, photo_url, sort_order")
    .order("sort_order")
    .order("full_name");
  if (error) fail("trainers", error);
  return data;
}

export async function getTestimonials(): Promise<PublicTestimonial[]> {
  "use cache";
  cacheTag(TAGS.testimonials);
  cacheLife("hours");
  const { data, error } = await createPublicClient()
    .from("testimonials")
    .select("id, author_name, author_detail, quote, is_sample")
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  if (error) fail("testimonials", error);
  return data;
}

export async function getGallery(category?: GalleryCategory): Promise<PublicGalleryImage[]> {
  "use cache";
  cacheTag(TAGS.gallery);
  cacheLife("hours");
  let query = createPublicClient()
    .from("gallery_images")
    .select("id, image_url, caption, category, youtube_id")
    .eq("is_published", true)
    .order("sort_order")
    .order("created_at");
  if (category) query = query.eq("category", category);
  const { data, error } = await query;
  if (error) fail("gallery", error);
  return data;
}

export async function getPublicPrograms(): Promise<PublicProgram[]> {
  "use cache";
  cacheTag(TAGS.programs);
  cacheLife("hours");
  const { data, error } = await createPublicClient()
    .from("workout_plans")
    .select("id, name, goal, level, summary, image_url, workout_plan_items(day_of_week)")
    .eq("is_public", true)
    .order("level")
    .order("name");
  if (error) fail("programs", error);
  return data.map(({ workout_plan_items, ...plan }) => ({
    ...plan,
    daysPerWeek: new Set(workout_plan_items.map((i) => i.day_of_week)).size,
  }));
}
