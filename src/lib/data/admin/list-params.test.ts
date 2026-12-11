import { describe, expect, it } from "vitest";
import { parseListParams, parseMemberFilter } from "./list-params";

const o = { sorts: ["newest", "name"] as const, defaultSort: "newest" as const };

describe("parseListParams", () => {
  it("reads the page number, falling back to 1", () => {
    expect(parseListParams({ page: "0" }, o).page).toBe(1);
    expect(parseListParams({ page: "abc" }, o).page).toBe(1);
    expect(parseListParams({ page: "3" }, o).page).toBe(3);
    expect(parseListParams({ page: ["2", "5"] }, o).page).toBe(2);
  });

  it("only accepts known sorts", () => {
    expect(parseListParams({ sort: "drop table" }, o).sort).toBe("newest");
    expect(parseListParams({ sort: "name" }, o).sort).toBe("name");
  });

  it("trims the search and caps it at 80 characters", () => {
    expect(parseListParams({ q: "  rahim  " }, o).q).toBe("rahim");
    expect(parseListParams({ q: "x".repeat(200) }, o).q).toHaveLength(80);
  });

  it("defaults the page size to 20 and exposes other params", () => {
    const p = parseListParams({ status: "paid" }, o);
    expect(p.pageSize).toBe(20);
    expect(p.get("status")).toBe("paid");
    expect(p.get("missing")).toBeUndefined();
  });
});

describe("parseMemberFilter", () => {
  it("falls back to all for an unknown status", () => {
    expect(parseMemberFilter({ status: "bogus" }).status).toBe("all");
    expect(parseMemberFilter({ status: "expired" }).status).toBe("expired");
  });

  it("drops an unknown gender", () => {
    expect(parseMemberFilter({ gender: "x" }).gender).toBeUndefined();
    expect(parseMemberFilter({ gender: "female" }).gender).toBe("female");
  });
});
