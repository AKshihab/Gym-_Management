import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));

import { parseDueFilter } from "./dues";

describe("parseDueFilter", () => {
  it("swaps a reversed range", () => {
    expect(parseDueFilter({ min: "900", max: "100" })).toMatchObject({ min: 100, max: 900 });
  });

  it("drops negative and junk amounts", () => {
    expect(parseDueFilter({ min: "-5" }).min).toBeUndefined();
    expect(parseDueFilter({ max: "abc" }).max).toBeUndefined();
  });

  it("only accepts known membership states", () => {
    expect(parseDueFilter({ state: "expired" }).state).toBe("expired");
    expect(parseDueFilter({ state: "none" }).state).toBeUndefined();
  });
});
