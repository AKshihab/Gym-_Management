import { describe, expect, it } from "vitest";
import { bestLiftSeries, groupByDay, WEEKDAY_LABEL, weekdayOf } from "./workouts";

describe("groupByDay", () => {
  it("always returns the 7 days of the Bangladesh week", () => {
    const days = groupByDay([]);
    expect(days.map((d) => d.label)).toEqual(["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
    expect(days.every((d) => d.items.length === 0)).toBe(true);
    expect(WEEKDAY_LABEL[7]).toBe("Friday");
  });

  it("sorts each day's items by position", () => {
    const days = groupByDay([
      { id: "b", day_of_week: 3, position: 2 },
      { id: "a", day_of_week: 3, position: 1 },
    ]);
    expect(days[2].items.map((i) => i.id)).toEqual(["a", "b"]);
  });
});

describe("bestLiftSeries", () => {
  it("keeps the heaviest lift per date, in date order, for one exercise", () => {
    const series = bestLiftSeries(
      [
        { logged_on: "2026-03-10", exercise_id: "bench", weight_kg: 60 },
        { logged_on: "2026-03-10", exercise_id: "bench", weight_kg: "70.00" },
        { logged_on: "2026-03-03", exercise_id: "bench", weight_kg: 55 },
        { logged_on: "2026-03-05", exercise_id: "squat", weight_kg: 100 },
        { logged_on: "2026-03-07", exercise_id: "bench", weight_kg: null },
      ],
      "bench",
    );
    expect(series).toEqual([
      { date: "2026-03-03", weightKg: 55 },
      { date: "2026-03-10", weightKg: 70 },
    ]);
  });
});

describe("weekdayOf", () => {
  it("numbers the week from Saturday, like the plan editor", () => {
    expect(weekdayOf("2026-12-12")).toBe(1); // Saturday
    expect(weekdayOf("2026-12-13")).toBe(2); // Sunday
    expect(weekdayOf("2026-12-14")).toBe(3); // Monday
    expect(weekdayOf("2026-12-11")).toBe(7); // Friday
  });
});
