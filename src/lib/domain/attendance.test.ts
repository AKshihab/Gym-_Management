import { describe, expect, it } from "vitest";
import { monthlyAttendanceSummary, visitDuration } from "./attendance";

describe("monthlyAttendanceSummary", () => {
  it("has one entry per day of the month", () => {
    const s = monthlyAttendanceSummary([], "2026-02-01");
    expect(s.daily).toHaveLength(28);
    expect(s.daily[0]).toEqual({ date: "2026-02-01", count: 0 });
    expect(s.totalVisits).toBe(0);
    expect(s.uniqueMembers).toBe(0);
    expect(s.busiestDay).toBeNull();
  });

  it("counts a member once per day but every visit in the total", () => {
    const s = monthlyAttendanceSummary(
      [
        { member_id: "a", visit_date: "2026-02-03" },
        { member_id: "a", visit_date: "2026-02-03" },
      ],
      "2026-02-01",
    );
    expect(s.daily.find((d) => d.date === "2026-02-03")?.count).toBe(1);
    expect(s.daysByMember).toEqual({ a: 1 });
    expect(s.totalVisits).toBe(2);
    expect(s.uniqueMembers).toBe(1);
  });

  it("ignores rows from other months", () => {
    const s = monthlyAttendanceSummary([{ member_id: "a", visit_date: "2026-03-01" }], "2026-02-01");
    expect(s.totalVisits).toBe(0);
    expect(s.daysByMember).toEqual({});
  });

  it("picks the busiest day, earliest on a tie", () => {
    const s = monthlyAttendanceSummary(
      [
        { member_id: "a", visit_date: "2026-02-10" },
        { member_id: "b", visit_date: "2026-02-10" },
        { member_id: "a", visit_date: "2026-02-05" },
        { member_id: "b", visit_date: "2026-02-05" },
        { member_id: "c", visit_date: "2026-02-20" },
      ],
      "2026-02-01",
    );
    expect(s.busiestDay).toEqual({ date: "2026-02-05", count: 2 });
  });
});

describe("visitDuration", () => {
  it("formats hours and minutes", () => {
    expect(visitDuration("2026-02-03T10:00:00Z", "2026-02-03T11:25:00Z", false)).toBe("1 h 25 min");
    expect(visitDuration("2026-02-03T10:00:00Z", "2026-02-03T10:40:00Z", false)).toBe("40 min");
  });

  it("says who is still inside and who never checked out", () => {
    expect(visitDuration("2026-02-03T10:00:00Z", null, false)).toBe("Inside now");
    expect(visitDuration("2026-02-03T10:00:00Z", "2026-02-03T10:00:00Z", true)).toBe("No check-out");
  });
});
