import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { MobileNav } from "./mobile-nav";
import { isActivePath } from "./nav-links";

let pathname = "/";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

it("gives every menu link an icon and keeps its label as the name", () => {
  pathname = "/";
  const { container } = render(<MobileNav />);
  const links = container.querySelectorAll('dialog[aria-label="Site menu"] ul a');
  expect(links).toHaveLength(8);
  links.forEach((a) => {
    expect(a.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    expect(a.classList.contains("display")).toBe(false);
  });
  expect(screen.getByRole("link", { name: "Membership", hidden: true })).toHaveAttribute("href", "/membership");
});

it("marks the current page with the red bar and only that one", () => {
  pathname = "/trainers/sara";
  const { container } = render(<MobileNav />);
  const current = container.querySelectorAll('dialog ul a[aria-current="page"]');
  expect(current).toHaveLength(1);
  expect(current[0]).toHaveAttribute("href", "/trainers");
  expect(current[0].querySelector("span.bg-red")).not.toBeNull();
  expect(container.querySelectorAll("dialog ul span.bg-red")).toHaveLength(1);
});

it("isActivePath treats home exactly and other pages by prefix", () => {
  expect(isActivePath("/", "/")).toBe(true);
  expect(isActivePath("/about", "/")).toBe(false);
  expect(isActivePath("/trainers/sara", "/trainers")).toBe(true);
  expect(isActivePath("/trainersx", "/trainers")).toBe(false);
});
