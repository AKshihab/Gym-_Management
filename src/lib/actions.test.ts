import { describe, expect, it } from "vitest";
import { FORBIDDEN, dbErrorMessage } from "./actions";

describe("dbErrorMessage", () => {
  it("passes raised business errors through", () => {
    expect(dbErrorMessage({ code: "P0001", message: "This charge is already paid in full." })).toBe("This charge is already paid in full.");
  });
  it("maps constraint and permission codes to plain words", () => {
    expect(dbErrorMessage({ code: "23505", message: "duplicate key" })).toBe("That already exists.");
    expect(dbErrorMessage({ code: "23503", message: "fk" })).toBe("This record is still linked to other records.");
    expect(dbErrorMessage({ code: "42501", message: "rls" })).toBe(FORBIDDEN);
  });
  it("hides unknown errors", () => {
    expect(dbErrorMessage({ code: "XX000", message: "boom" })).toBe("Something went wrong. Try again.");
  });
});
