import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Sidebar, SidebarDrawer } from "./sidebar";

vi.mock("next/navigation", () => ({ usePathname: () => "/admin" }));

it("puts a link to the public home page beside the brand in the sidebar", () => {
  render(<Sidebar role="admin" />);
  const home = screen.getByRole("link", { name: "Go to website" });
  expect(home).toHaveAttribute("href", "/");
  expect(home.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
});

it("puts the same home link in the phone drawer", () => {
  render(<SidebarDrawer role="admin" />);
  expect(screen.getByRole("link", { name: "Go to website", hidden: true })).toHaveAttribute("href", "/");
});
