import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { SiteSettings } from "@/lib/data/public";
import { SiteFooter } from "./footer";

export const fixtureSettings: SiteSettings = {
  id: 1,
  hero_subtext: "Strength coaching for people who train clean.",
  about_body: "About",
  mission: "Mission",
  vision: "Vision",
  philosophy: "Philosophy",
  phone: "01700000000",
  email: "hello@example.com",
  address: "Road 1, Dhaka",
  map_query: "Dhaka",
  opening_hours: "Sat–Thu 6:00–22:00",
  facebook_url: "https://facebook.com/example",
  instagram_url: null,
  youtube_url: null,
  whatsapp_number: null,
  joining_fee: 1000,
  contact_is_sample: true,
  updated_by: null,
  updated_at: "2026-12-11T00:00:00Z",
};

describe("SiteFooter", () => {
  it("ends with the developer credit, linked once and safely", () => {
    const footer = render(<SiteFooter settings={fixtureSettings} />).container.querySelector("footer")!;
    expect(footer.lastElementChild!.textContent!.trim()).toBe("Developed by SafeTechiT");
    const link = within(footer).getByRole("link", { name: "SafeTechiT" });
    expect(link).toHaveAttribute("href", "https://www.facebook.com/SafeTechiTbd");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(footer.lastElementChild!.contains(link)).toBe(true);
    expect(footer.textContent!.match(/SafeTechiT/g)).toHaveLength(1);
  });
});
