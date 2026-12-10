/**
 * Calendar maths on `YYYY-MM-DD` strings. Dates are treated as plain calendar days (UTC
 * internally) so a membership never shifts by a day because of the viewer's timezone.
 */

const DAY_MS = 86_400_000;

function toUTC(date: string): Date {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function fromUTC(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  return fromUTC(new Date(toUTC(date).getTime() + days * DAY_MS));
}

/** Same rule as Postgres `date + interval 'n months'`: clamp to the last day of the target month. */
export function addMonths(date: string, months: number): string {
  const d = toUTC(date);
  const day = d.getUTCDate();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return fromUTC(target);
}

/** Last day a membership is valid: start + months - 1 day (matches the database function). */
export function membershipEnd(start: string, months: number): string {
  return addDays(addMonths(start, months), -1);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((toUTC(to).getTime() - toUTC(from).getTime()) / DAY_MS);
}

/** Days from today until the end date; 0 on the last day, negative once it has passed. */
export function daysLeft(end: string, today: string): number {
  return daysBetween(today, end);
}

/** A renewal continues from the current expiry if it has not lapsed, otherwise starts today. */
export function nextStartDate(currentEnd: string | null | undefined, today: string): string {
  if (!currentEnd) return today;
  return currentEnd >= today ? addDays(currentEnd, 1) : today;
}

export type MembershipState = "active" | "expiring" | "expired" | "none";

export const EXPIRY_WARNING_DAYS = 7;

export function membershipState(
  end: string | null | undefined,
  today: string,
  warnDays = EXPIRY_WARNING_DAYS,
): MembershipState {
  if (!end) return "none";
  const left = daysLeft(end, today);
  if (left < 0) return "expired";
  if (left <= warnDays) return "expiring";
  return "active";
}

export const MEMBERSHIP_STATE_LABEL: Record<MembershipState, string> = {
  active: "Active",
  expiring: "Expiring soon",
  expired: "Expired",
  none: "No membership",
};

/** Today's date in Dhaka, where the gym is, regardless of the server's timezone. */
export function todayInDhaka(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
}

/** First day of the month containing `date`. */
export function monthStart(date: string): string {
  return `${date.slice(0, 7)}-01`;
}
