import { addDays, addMonths } from "./membership";

export type AttendanceSummary = {
  daily: Array<{ date: string; count: number }>;
  daysByMember: Record<string, number>;
  totalVisits: number;
  uniqueMembers: number;
  busiestDay: { date: string; count: number } | null;
};

/** One month of visits: distinct members per day, days attended per member. `month` is YYYY-MM-01. */
export function monthlyAttendanceSummary(rows: Array<{ member_id: string; visit_date: string }>, month: string): AttendanceSummary {
  const end = addMonths(month, 1);
  const perDay = new Map<string, Set<string>>();
  const perMember = new Map<string, Set<string>>();
  let totalVisits = 0;

  for (const r of rows) {
    const day = r.visit_date.slice(0, 10);
    if (day < month || day >= end) continue;
    totalVisits += 1;
    if (!perDay.has(day)) perDay.set(day, new Set());
    perDay.get(day)!.add(r.member_id);
    if (!perMember.has(r.member_id)) perMember.set(r.member_id, new Set());
    perMember.get(r.member_id)!.add(day);
  }

  const daily: AttendanceSummary["daily"] = [];
  for (let d = month; d < end; d = addDays(d, 1)) daily.push({ date: d, count: perDay.get(d)?.size ?? 0 });

  let busiestDay: AttendanceSummary["busiestDay"] = null;
  for (const d of daily) if (d.count > 0 && (!busiestDay || d.count > busiestDay.count)) busiestDay = d;

  return {
    daily,
    daysByMember: Object.fromEntries([...perMember].map(([id, days]) => [id, days.size])),
    totalVisits,
    uniqueMembers: perMember.size,
    busiestDay,
  };
}

/** How long a visit lasted, in words. */
export function visitDuration(checkIn: string, checkOut: string | null, autoClosed: boolean): string {
  if (autoClosed) return "No check-out";
  if (!checkOut) return "Inside now";
  const minutes = Math.max(0, Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
