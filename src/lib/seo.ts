import type { SiteSettings } from "@/lib/data/public";

/** "01711223344" → "+8801711223344". Other formats pass through trimmed. */
export function toE164BD(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (/^01\d{9}$/.test(digits)) return `+88${digits}`;
  if (/^8801\d{9}$/.test(digits)) return `+${digits}`;
  return digits;
}

/** schema.org data for the gym. Sample contact details are left out so search engines never index them. */
export function buildGymJsonLd(settings: SiteSettings, url: string): Record<string, unknown> {
  const ld: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: "Natural Fitness Gym",
    slogan: "Train hard. Stay natural.",
    url,
    image: `${url}/images/site/og.jpg`,
    priceRange: "৳৳",
  };
  if (!settings.contact_is_sample) {
    if (settings.phone) ld.telephone = toE164BD(settings.phone);
    if (settings.email) ld.email = settings.email;
    if (settings.address) ld.address = { "@type": "PostalAddress", streetAddress: settings.address, addressCountry: "BD" };
  }
  if (settings.opening_hours) ld.openingHours = settings.opening_hours;
  const sameAs = [settings.facebook_url, settings.instagram_url, settings.youtube_url].filter((u): u is string => Boolean(u));
  if (sameAs.length) ld.sameAs = sameAs;
  return ld;
}
