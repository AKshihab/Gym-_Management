// @vitest-environment node
import { describe, expect, it } from "vitest";
import { fitWithin } from "./image-shrink";

describe("fitWithin", () => {
  it("fits the long edge inside the limit and keeps the shape", () => {
    expect(fitWithin(4000, 3000, 2400)).toEqual({ width: 2400, height: 1800 });
    expect(fitWithin(3000, 4000, 2400)).toEqual({ width: 1800, height: 2400 });
  });

  it("never makes a photo bigger or zero-sized", () => {
    expect(fitWithin(1200, 800, 2400)).toEqual({ width: 1200, height: 800 });
    expect(fitWithin(9000, 1, 2400)).toEqual({ width: 2400, height: 1 });
  });
});
