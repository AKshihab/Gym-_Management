import { render, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fixtureSettings } from "../../../tests/fixtures/settings";
import { SiteFooter } from "./footer";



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
