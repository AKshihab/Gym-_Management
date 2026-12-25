import { images, type FacilityKey, type SiteImage } from "./images";

/**
 * The photo spots on the public website that an admin can replace from the dashboard.
 * The bundled photo in images.ts is the default; a site_media row overrides it.
 */
export type SlotKey =
  | "hero"
  | "about_room"
  | "about_coaching"
  | "why_us"
  | "facility_strength"
  | "facility_weightlifting"
  | "facility_cardio"
  | "facility_free_weights"
  | "facility_personal_training"
  | "facility_lockers"
  | "trainers_band"
  | "testimonials"
  | "plans"
  | "programs_header"
  | "contact";

export type SiteSlot = {
  key: SlotKey;
  label: string;
  shownOn: string;
  group: "home" | "pages";
  shape: "wide" | "tall" | "card";
  fallback: SiteImage;
  video?: true;
};

export type SiteMediaRow = { slot: string; image_url: string | null; alt: string | null; video_url: string | null };

export type SiteImages = {
  hero: SiteImage;
  heroVideo: string | null;
  about: [SiteImage, SiteImage];
  whyUs: SiteImage;
  facilities: Record<FacilityKey, SiteImage>;
  plans: SiteImage;
  trainersBand: SiteImage;
  programsHeader: SiteImage;
  testimonials: SiteImage;
  contact: SiteImage;
};

const f = images.facilities;

/** Order here is the order in the dashboard. */
export const SITE_SLOTS: readonly SiteSlot[] = [
  { key: "hero", label: "Top banner", shownOn: "Home page, behind the big headline. It can also play a short video.", group: "home", shape: "wide", fallback: images.hero, video: true },
  { key: "about_room", label: "Who we are", shownOn: "Home page “More than a gym” section, and the top of the About page.", group: "home", shape: "tall", fallback: images.about[0] },
  { key: "facility_strength", label: "Strength Training", shownOn: "Home page card 01, the Facilities page, and the top of the Facilities page.", group: "home", shape: "card", fallback: f.strength },
  { key: "facility_cardio", label: "Cardio Zone", shownOn: "Home page card 02 and the Facilities page.", group: "home", shape: "card", fallback: f.cardio },
  { key: "facility_free_weights", label: "Free Weights", shownOn: "Home page card 03 and the Facilities page.", group: "home", shape: "card", fallback: f["free-weights"] },
  { key: "trainers_band", label: "Coaching banner", shownOn: "Home page “Good coaching” banner, and the top of the Trainers page.", group: "home", shape: "wide", fallback: images.trainersBand },
  { key: "testimonials", label: "Reviews background", shownOn: "Home page, behind the member reviews.", group: "home", shape: "wide", fallback: images.testimonials },
  { key: "about_coaching", label: "Coaching photo", shownOn: "About page, beside the coaching text.", group: "pages", shape: "wide", fallback: images.about[1] },
  { key: "why_us", label: "Why choose us", shownOn: "About page “Why us” section, and the top of the Gallery page.", group: "pages", shape: "tall", fallback: images.whyUs },
  { key: "facility_weightlifting", label: "Weightlifting", shownOn: "Facilities page.", group: "pages", shape: "card", fallback: f.weightlifting },
  { key: "facility_personal_training", label: "Personal Training", shownOn: "Facilities page.", group: "pages", shape: "card", fallback: f["personal-training"] },
  { key: "facility_lockers", label: "Lockers", shownOn: "Facilities page.", group: "pages", shape: "card", fallback: f.lockers },
  { key: "plans", label: "Membership page top", shownOn: "Top of the Membership page.", group: "pages", shape: "wide", fallback: images.plans },
  { key: "programs_header", label: "Programs page top", shownOn: "Top of the Programs page.", group: "pages", shape: "wide", fallback: images.programs[0] },
  { key: "contact", label: "Contact page top", shownOn: "Top of the Contact page.", group: "pages", shape: "wide", fallback: images.contact },
];

const BY_KEY = new Map<string, SiteSlot>(SITE_SLOTS.map((s) => [s.key, s]));

export function isSlotKey(value: unknown): value is SlotKey {
  return typeof value === "string" && BY_KEY.has(value);
}

export const DEFAULT_ALT = "Inside Natural Fitness Gym";

/** Merges the admin's replacements over the bundled photos. Unknown spots are ignored. */
export function resolveSiteImages(rows: SiteMediaRow[]): SiteImages {
  const byKey = new Map(rows.filter((r) => isSlotKey(r.slot)).map((r) => [r.slot as SlotKey, r]));
  const pick = (key: SlotKey): SiteImage => {
    const fallback = BY_KEY.get(key)!.fallback;
    const row = byKey.get(key);
    if (!row?.image_url) return fallback;
    return { src: row.image_url, alt: row.alt?.trim() || DEFAULT_ALT, width: fallback.width, height: fallback.height };
  };
  return {
    hero: pick("hero"),
    heroVideo: byKey.get("hero")?.video_url ?? null,
    about: [pick("about_room"), pick("about_coaching")],
    whyUs: pick("why_us"),
    facilities: {
      strength: pick("facility_strength"),
      weightlifting: pick("facility_weightlifting"),
      cardio: pick("facility_cardio"),
      "free-weights": pick("facility_free_weights"),
      "personal-training": pick("facility_personal_training"),
      lockers: pick("facility_lockers"),
    },
    plans: pick("plans"),
    trainersBand: pick("trainers_band"),
    programsHeader: pick("programs_header"),
    testimonials: pick("testimonials"),
    contact: pick("contact"),
  };
}
