import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { WebsiteLink } from "./website-link";

it("links to the website without signing out", () => {
  const { container } = render(<WebsiteLink />);
  expect(screen.getByRole("link", { name: "Website" })).toHaveAttribute("href", "/");
  expect(container.querySelector("form")).toBeNull();
});
