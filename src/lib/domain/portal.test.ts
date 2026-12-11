import { describe, expect, it } from "vitest";
import { currentMembership } from "./portal";

const TODAY = "2026-12-11";
const m = (id: string, start_date: string, end_date: string) => ({ id, start_date, end_date });

describe("currentMembership", () => {
  it("prefers the membership that covers today", () => {
    const list = [m("old", "2026-10-01", "2026-10-31"), m("now", "2026-12-01", "2026-12-31"), m("next", "2027-01-01", "2027-01-31")];
    expect(currentMembership(list, TODAY)?.id).toBe("now");
  });

  it("falls back to the next one that hasn't started", () => {
    const list = [m("later", "2027-03-01", "2027-03-31"), m("soon", "2027-01-01", "2027-01-31"), m("old", "2026-10-01", "2026-10-31")];
    expect(currentMembership(list, TODAY)?.id).toBe("soon");
  });

  it("then to the one that ended most recently", () => {
    const list = [m("older", "2026-08-01", "2026-08-31"), m("recent", "2026-11-01", "2026-11-30")];
    expect(currentMembership(list, TODAY)?.id).toBe("recent");
  });

  it("is null with no memberships", () => {
    expect(currentMembership([], TODAY)).toBeNull();
  });
});
