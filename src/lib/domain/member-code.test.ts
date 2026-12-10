import { describe, expect, it } from "vitest";
import { formatMemberCode, looksLikeMemberCode } from "./member-code";

describe("formatMemberCode", () => {
  it("pads to four digits", () => {
    expect(formatMemberCode(7)).toBe("NFG-0007");
  });

  it("grows past four digits instead of truncating", () => {
    expect(formatMemberCode(12345)).toBe("NFG-12345");
  });
});

describe("looksLikeMemberCode", () => {
  it("recognises codes in any case and with stray spaces", () => {
    expect(looksLikeMemberCode(" nfg-0042 ")).toBe("NFG-0042");
  });

  it("accepts a bare number as shorthand", () => {
    expect(looksLikeMemberCode("42")).toBe("NFG-0042");
  });

  it("returns null for names and phone numbers", () => {
    expect(looksLikeMemberCode("Rahim")).toBeNull();
    expect(looksLikeMemberCode("01711000000")).toBeNull();
  });
});
