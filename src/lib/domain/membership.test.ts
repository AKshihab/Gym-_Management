import { describe, expect, it } from "vitest";
import { addDays, addMonths, daysBetween, daysLeft, membershipEnd, membershipState, nextStartDate } from "./membership";

describe("addMonths", () => {
  it("clamps to the last day of a shorter month", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
  });

  it("handles leap years", () => {
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
  });

  it("crosses year boundaries", () => {
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
  });
});

describe("addDays", () => {
  it("moves across month ends", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("membershipEnd", () => {
  it("ends the day before the same date one month later", () => {
    expect(membershipEnd("2026-01-15", 1)).toBe("2026-02-14");
  });

  it("matches Postgres for month-end starts (start + interval - 1 day)", () => {
    expect(membershipEnd("2026-01-31", 1)).toBe("2026-02-27");
  });

  it("covers twelve months", () => {
    expect(membershipEnd("2026-03-01", 12)).toBe("2027-02-28");
  });
});

describe("nextStartDate", () => {
  it("starts a renewal the day after the current expiry when still active", () => {
    expect(nextStartDate("2026-03-31", "2026-03-20")).toBe("2026-04-01");
  });

  it("starts today when the old membership has already lapsed", () => {
    expect(nextStartDate("2026-02-10", "2026-03-20")).toBe("2026-03-20");
  });

  it("starts today when there is no previous membership", () => {
    expect(nextStartDate(null, "2026-03-20")).toBe("2026-03-20");
  });
});

describe("daysBetween and daysLeft", () => {
  it("counts whole calendar days", () => {
    expect(daysBetween("2026-03-01", "2026-03-31")).toBe(30);
  });

  it("is negative once the end date has passed", () => {
    expect(daysLeft("2026-03-01", "2026-03-05")).toBe(-4);
  });
});

describe("membershipState", () => {
  const today = "2026-03-10";

  it("is active with more than a week left", () => {
    expect(membershipState("2026-04-10", today)).toBe("active");
  });

  it("is expiring within seven days, including the last day", () => {
    expect(membershipState("2026-03-17", today)).toBe("expiring");
    expect(membershipState("2026-03-10", today)).toBe("expiring");
  });

  it("is expired the day after the end date", () => {
    expect(membershipState("2026-03-09", today)).toBe("expired");
  });

  it("is none without a membership", () => {
    expect(membershipState(null, today)).toBe("none");
  });
});
