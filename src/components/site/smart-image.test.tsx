import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SmartImage } from "./smart-image";

describe("SmartImage", () => {
  it("switches to the fallback once on a load error, and does not loop", () => {
    render(<SmartImage src="/missing.webp" alt="x" width={10} height={10} />);
    const img = screen.getByAltText("x");
    fireEvent.error(img);
    const after = screen.getByAltText("x").getAttribute("src") ?? "";
    expect(after).toContain("fallback");
    fireEvent.error(screen.getByAltText("x"));
    expect(screen.getByAltText("x").getAttribute("src")).toBe(after);
  });
});
