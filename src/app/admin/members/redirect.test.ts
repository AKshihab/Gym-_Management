import { describe, expect, it } from "vitest";
import { afterCreateUrl } from "./redirect";

const id = "3551c579-1d86-4d7f-b524-b15dd4db084f";

describe("afterCreateUrl", () => {
  it("is the plain member page without a login or a problem", () => {
    expect(afterCreateUrl(id, { planFailed: false, mailed: null })).toBe(`/admin/members/${id}`);
  });

  it("names how the login email went", () => {
    expect(afterCreateUrl(id, { planFailed: false, mailed: { sent: true } })).toBe(`/admin/members/${id}?notice=login-mailed`);
    expect(afterCreateUrl(id, { planFailed: false, mailed: { sent: false, reason: "not-configured" } })).toBe(`/admin/members/${id}?notice=login-not-mailed`);
    expect(afterCreateUrl(id, { planFailed: false, mailed: { sent: false, reason: "failed" } })).toBe(`/admin/members/${id}?notice=login-mail-failed`);
  });

  it("keeps the login notice when the plan also failed", () => {
    expect(afterCreateUrl(id, { planFailed: true, mailed: { sent: false, reason: "not-configured" } })).toBe(`/admin/members/${id}?notice=plan-failed&login=login-not-mailed`);
    expect(afterCreateUrl(id, { planFailed: true, mailed: null })).toBe(`/admin/members/${id}?notice=plan-failed`);
  });
});
