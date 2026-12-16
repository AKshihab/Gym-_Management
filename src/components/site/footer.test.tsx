import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fixtureSettings } from "../../../tests/fixtures/settings";
import { SiteFooter } from "./footer";

describe("SiteFooter", () => {
  it("ends with the developer credit, linked once and safely", () => {
    const footer = render(<SiteFooter settings={fixtureSettings} year={2026} />).container.querySelector("footer")!;
    expect(footer.lastElementChild!.textContent!.trim()).toBe("Developed by SafeTechiT");
    const link = within(footer).getByRole("link", { name: "SafeTechiT" });
    expect(link).toHaveAttribute("href", "https://www.facebook.com/SafeTechiTbd");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(footer.lastElementChild!.contains(link)).toBe(true);
    expect(footer.textContent!.match(/SafeTechiT/g)).toHaveLength(1);
  });

  it("leaves out contact rows the gym has not filled in", () => {
    const empty = { ...fixtureSettings, phone: "", address: "", email: "", opening_hours: "", facebook_url: null, contact_is_sample: false };
    const { container } = render(<SiteFooter settings={empty} year={2026} />);
    expect(container.querySelectorAll("address svg")).toHaveLength(0);
    expect(container.textContent).not.toMatch(/Add your|Sample contact/);
  });

  it("says when contact details are samples", () => {
    render(<SiteFooter settings={fixtureSettings} year={2026} />);
    expect(screen.getByText("Sample contact details, to be replaced by the gym.")).toBeInTheDocument();
    expect(screen.getByText("© 2026 Natural Fitness Gym. All rights reserved.")).toBeInTheDocument();
  });

  it("links to both logins", () => {
    render(<SiteFooter settings={fixtureSettings} year={2026} />);
    expect(screen.getByRole("link", { name: "Admin login" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Member login" })).toHaveAttribute("href", "/portal/login");
  });

  it("offers the contact form when no contact details are saved", () => {
    const empty = { ...fixtureSettings, phone: "", address: "", email: "", opening_hours: "", facebook_url: null, contact_is_sample: true };
    render(<SiteFooter settings={empty} year={2026} />);
    expect(screen.getByRole("link", { name: "Send us a message" })).toHaveAttribute("href", "/contact");
    expect(screen.queryByText(/Sample contact details/)).toBeNull();
  });

  it("does not add the message link when details exist", () => {
    render(<SiteFooter settings={fixtureSettings} year={2026} />);
    expect(screen.queryByRole("link", { name: "Send us a message" })).toBeNull();
  });
});
