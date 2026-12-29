import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { PortalBrand } from "./portal-brand";

it("takes the member to the website when they click the gym name", () => {
  render(<PortalBrand />);
  expect(screen.getByRole("link", { name: "Natural Fitness" })).toHaveAttribute("href", "/");
});
