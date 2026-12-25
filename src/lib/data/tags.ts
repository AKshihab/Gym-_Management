/** Cache tags for public data. Admin actions call updateTag with these after a write. */
export const TAGS = {
  settings: "settings",
  plans: "plans",
  trainers: "trainers",
  testimonials: "testimonials",
  gallery: "gallery",
  programs: "programs",
  media: "media",
} as const;
