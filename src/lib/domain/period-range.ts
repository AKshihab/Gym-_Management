import { formatDate, formatMonth } from "@/lib/format";
import { addDays, addMonths } from "./membership";

export type RangeMode = "month" | "year" | "range";
export type PeriodRange = { mode: RangeMode; month: string; year: string; from: string; to: string; label: string };

const DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const YEAR = /^(19|20)\d{2}$/;

/** The finance and reports pages' period: a month (default: this one), a year, or a custom range. */
export function parsePeriodRange(get: (k: string) => string | undefined, today: string): PeriodRange {
  const mode = get("mode");
  if (mode === "year") {
    const year = get("year") ?? "";
    if (YEAR.test(year)) return { mode, month: today.slice(0, 7), year, from: `${year}-01-01`, to: `${year}-12-31`, label: year };
  }
  if (mode === "range") {
    let from = get("from") ?? "";
    let to = get("to") ?? "";
    if (DATE.test(from) && DATE.test(to)) {
      if (from > to) [from, to] = [to, from];
      return { mode, month: today.slice(0, 7), year: today.slice(0, 4), from, to, label: `${formatDate(from)} to ${formatDate(to)}` };
    }
  }
  const asked = get("month") ?? "";
  const month = mode === "month" && MONTH.test(asked) ? asked : today.slice(0, 7);
  const from = `${month}-01`;
  return { mode: "month", month, year: month.slice(0, 4), from, to: addDays(addMonths(from, 1), -1), label: formatMonth(from) };
}
