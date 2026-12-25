// @vitest-environment node
import { describe, expect, it } from "vitest";
import { images } from "./images";
import { isSlotKey, resolveSiteImages, SITE_SLOTS } from "./site-slots";

describe("resolveSiteImages", () => {
  it("uses the bundled photos when nothing was replaced", () => {
    const s = resolveSiteImages([]);
    expect(s.hero).toEqual(images.hero);
    expect(s.facilities["free-weights"]).toEqual(images.facilities["free-weights"]);
    expect(s.heroVideo).toBeNull();
  });

  it("puts a replaced photo in its spot with the admin's description", () => {
    const s = resolveSiteImages([{ slot: "facility_free_weights", image_url: "https://x/a.jpg", alt: "Our dumbbell rack", video_url: null }]);
    expect(s.facilities["free-weights"]).toMatchObject({ src: "https://x/a.jpg", alt: "Our dumbbell rack" });
    expect(s.facilities["free-weights"].position).toBeUndefined();
  });

  it("falls back to a plain description when the admin left it empty", () => {
    expect(resolveSiteImages([{ slot: "trainers_band", image_url: "https://x/b.jpg", alt: "  ", video_url: null }]).trainersBand.alt).toBe(
      "Inside Natural Fitness Gym",
    );
  });

  it("keeps the bundled hero photo when only a video was added", () => {
    const s = resolveSiteImages([{ slot: "hero", image_url: null, alt: null, video_url: "https://x/v.mp4" }]);
    expect(s.hero).toEqual(images.hero);
    expect(s.heroVideo).toBe("https://x/v.mp4");
  });

  it("ignores rows for spots that do not exist", () => {
    expect(resolveSiteImages([{ slot: "nope", image_url: "https://x/c.jpg", alt: null, video_url: null }])).toEqual(resolveSiteImages([]));
  });

  it("maps every spot to its own place", () => {
    const rows = SITE_SLOTS.map((s) => ({ slot: s.key, image_url: `https://x/${s.key}.jpg`, alt: s.key, video_url: null }));
    const r = resolveSiteImages(rows);
    const placed = [
      r.hero, ...r.about, r.whyUs, ...Object.values(r.facilities), r.plans, r.trainersBand, r.programsHeader, r.testimonials, r.contact,
    ].map((i) => i.alt);
    expect(new Set(placed)).toEqual(new Set(SITE_SLOTS.map((s) => s.key)));
  });
});

describe("SITE_SLOTS", () => {
  it("knows the 15 spots and nothing else", () => {
    expect(SITE_SLOTS).toHaveLength(15);
    expect(isSlotKey("hero")).toBe(true);
    expect(isSlotKey("Hero")).toBe(false);
    expect(isSlotKey("__proto__")).toBe(false);
  });
});
