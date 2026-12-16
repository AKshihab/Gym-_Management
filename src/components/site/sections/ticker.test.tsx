import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { Ticker } from "./ticker";

it("draws its separators as icons, so no phone shows them as emoji", () => {
  const { container } = render(<Ticker />);
  expect(container.textContent).not.toContain("\u2733");
  expect(container.querySelectorAll("svg")).toHaveLength(3);
});
