import type { Money } from "./money";

/** Bangladesh week: Saturday first, Friday (the usual rest day) last. */
export const WEEKDAY_LABEL: Record<1 | 2 | 3 | 4 | 5 | 6 | 7, string> = {
  1: "Saturday",
  2: "Sunday",
  3: "Monday",
  4: "Tuesday",
  5: "Wednesday",
  6: "Thursday",
  7: "Friday",
};

export function groupByDay<T extends { day_of_week: number; position: number }>(items: T[]): Array<{ day: number; label: string; items: T[] }> {
  return ([1, 2, 3, 4, 5, 6, 7] as const).map((day) => ({
    day,
    label: WEEKDAY_LABEL[day],
    items: items.filter((i) => i.day_of_week === day).sort((a, b) => a.position - b.position),
  }));
}

export function bestLiftSeries(
  logs: Array<{ logged_on: string; exercise_id: string | null; weight_kg: Money }>,
  exerciseId: string,
): Array<{ date: string; weightKg: number }> {
  const best = new Map<string, number>();
  for (const l of logs) {
    if (l.exercise_id !== exerciseId || l.weight_kg === null || l.weight_kg === undefined || l.weight_kg === "") continue;
    const w = Number(l.weight_kg);
    if (!Number.isFinite(w)) continue;
    best.set(l.logged_on, Math.max(best.get(l.logged_on) ?? -Infinity, w));
  }
  return [...best].sort(([a], [b]) => a.localeCompare(b)).map(([date, weightKg]) => ({ date, weightKg }));
}

/** The plan editor's day number (1 Saturday … 7 Friday) for a `YYYY-MM-DD` date. */
export function weekdayOf(date: string): 1 | 2 | 3 | 4 | 5 | 6 | 7 {
  const js = new Date(`${date.slice(0, 10)}T00:00:00Z`).getUTCDay(); // 0 Sunday … 6 Saturday
  return (((js + 1) % 7) + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
}
