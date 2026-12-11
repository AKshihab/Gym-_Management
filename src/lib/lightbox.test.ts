import { describe, expect, it } from "vitest";
import { stepIndex } from "./lightbox";

describe("stepIndex", () => {
  it("wraps in both directions", () => {
    expect(stepIndex(0, -1, 5)).toBe(4);
    expect(stepIndex(4, 1, 5)).toBe(0);
    expect(stepIndex(2, 1, 5)).toBe(3);
  });
  it("returns 0 for an empty list", () => {
    expect(stepIndex(0, 1, 0)).toBe(0);
  });
});
