import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { Accent, UnderLink } from "./accents";
import { SectionTitle } from "./sections/section";

it("a two-tone title reads as one heading", () => {
  render(
    <SectionTitle>
      Room to <Accent>get stronger.</Accent>
    </SectionTitle>,
  );
  expect(screen.getByRole("heading", { level: 2, name: "Room to get stronger." })).toBeInTheDocument();
});

it("an under link is named by its text alone", () => {
  render(<UnderLink href="/about">Read our story</UnderLink>);
  expect(screen.getByRole("link", { name: "Read our story" })).toHaveAttribute("href", "/about");
});
