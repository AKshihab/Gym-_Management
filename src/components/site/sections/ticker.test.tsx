import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { Ticker } from "./ticker";

it("draws its separators as icons, so no phone shows them as emoji", () => {
  const { container } = render(<Ticker />);
  expect(container.textContent).not.toContain("\u2733");
  expect(container.querySelectorAll("svg").length).toBeGreaterThan(0);
});

it("repeats the phrases for the loop but reads them out once", () => {
  const { container } = render(<Ticker />);
  expect(container.querySelectorAll("ul")).toHaveLength(2);
  const list = screen.getByRole("list");
  const phrases = within(list).getAllByRole("listitem").map((li) => li.textContent);
  expect(phrases).toEqual(["Move with purpose", "Train with confidence", "Stay natural", "Grow together"]);
});
