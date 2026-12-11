import { describe, expect, it } from "vitest";
import { ADMIN_NAV, canAccess, homeFor, safeNext } from "./access";

describe("canAccess", () => {
  it("lets an admin reach every sidebar item and the activity log", () => {
    expect(canAccess("admin", "/admin/payments")).toBe(true);
    for (const item of ADMIN_NAV) expect(canAccess("admin", item.href)).toBe(true);
    expect(canAccess("admin", "/admin/activity")).toBe(true);
  });

  it.each(["/admin", "/admin/members", "/admin/members/abc/edit", "/admin/attendance/scan", "/admin/workouts/plans", "/admin/trainers", "/admin/profile"])(
    "lets a trainer reach %s",
    (path) => expect(canAccess("trainer", path)).toBe(true),
  );

  it.each(["/admin/payments", "/admin/dues", "/admin/finance", "/admin/reports", "/admin/settings", "/admin/activity", "/admin/plans"])(
    "keeps a trainer out of %s",
    (path) => expect(canAccess("trainer", path)).toBe(false),
  );

  it("keeps members in the portal", () => {
    expect(canAccess("member", "/admin")).toBe(false);
    expect(canAccess("member", "/portal")).toBe(true);
    expect(canAccess("member", "/portal/payments")).toBe(true);
  });

  it("lets signed-out visitors reach only public pages and the portal login", () => {
    expect(canAccess(null, "/admin")).toBe(false);
    expect(canAccess(null, "/portal")).toBe(false);
    expect(canAccess(null, "/portal/login")).toBe(true);
    expect(canAccess(null, "/")).toBe(true);
    expect(canAccess(null, "/membership")).toBe(true);
    expect(canAccess(null, "/administrator")).toBe(true);
  });
});

describe("safeNext", () => {
  it("rejects off-site targets", () => {
    expect(safeNext("//evil.example", "admin")).toBe("/admin");
    expect(safeNext("https://evil.example", "admin")).toBe("/admin");
  });
  it("rejects targets the role cannot reach", () => {
    expect(safeNext("/admin/payments", "trainer")).toBe("/admin");
    expect(safeNext("/admin", "member")).toBe("/portal");
  });
  it("keeps allowed targets with their query", () => {
    expect(safeNext("/admin/members?q=1", "admin")).toBe("/admin/members?q=1");
  });
  it("falls back when empty", () => {
    expect(safeNext(null, "member")).toBe("/portal");
    expect(homeFor("trainer")).toBe("/admin");
  });
});
