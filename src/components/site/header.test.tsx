import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { SiteHeader } from "./header";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

it("shows five links in the bar and all eight in the menu", () => {
  const { container } = render(<SiteHeader />);
  expect(container.querySelectorAll('nav[aria-label="Main"] a')).toHaveLength(5);
  expect(container.querySelectorAll('dialog[aria-label="Site menu"] ul a')).toHaveLength(8);
});

it("the logo links home with the gym's name", () => {
  const { container } = render(<SiteHeader />);
  expect(screen.getAllByRole("link", { name: "Natural Fitness Gym" })[0]).toHaveAttribute("href", "/");
  expect(container.querySelector('a[href="/"] img')).not.toBeNull();
});
