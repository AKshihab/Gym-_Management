import { periodKey, summarize, type FinanceInput, type Period } from "@/lib/domain/finance";
import { daysBetween, todayInDhaka } from "@/lib/domain/membership";
import { fromPaisa, toPaisa } from "@/lib/domain/money";
import { formatDate, formatMonth } from "@/lib/format";
import { PAYMENT_STATUS_LABEL, paymentStatus } from "@/lib/receipts/receipt";
import { PAYMENT_METHOD_LABEL, type PAYMENT_METHODS } from "@/lib/validation/schemas";

export const REPORT_TYPES = ["finance", "payments", "dues", "members", "attendance"] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
export const REPORT_LABEL: Record<ReportType, string> = {
  finance: "Income and expenses",
  payments: "Payments",
  dues: "Dues",
  members: "Members",
  attendance: "Attendance",
};
export const PERIOD_LABEL: Record<Period, string> = { day: "Daily", month: "Monthly", year: "Yearly" };

export type ReportColumn = { key: string; label: string; format: "text" | "money" | "date" | "number" };
export type ReportCell = string | number | null;
export type Report = {
  title: string;
  subtitle: string;
  columns: ReportColumn[];
  rows: Array<Record<string, ReportCell>>;
  totals: Record<string, number> | null;
};
export type ReportRange = { from: string; to: string };
export type ReportQuery = { type: ReportType; format: "pdf" | "xlsx"; period: Period; from: string; to: string };

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAILY_DAYS = 366;

/** Reads `/api/reports/<type>?format=&period=&from=&to=`. Missing values default to this month, monthly, PDF. */
export function parseReportQuery(type: string, sp: URLSearchParams): ReportQuery | { error: string } {
  if (!(REPORT_TYPES as readonly string[]).includes(type)) return { error: "Unknown report." };
  const today = todayInDhaka();
  const fromRaw = sp.get("from") ?? "";
  const toRaw = sp.get("to") ?? "";
  const from = DATE.test(fromRaw) ? fromRaw : `${today.slice(0, 7)}-01`;
  const to = DATE.test(toRaw) ? toRaw : today;
  const periodRaw = sp.get("period");
  const period: Period = periodRaw === "day" || periodRaw === "year" ? periodRaw : "month";
  const format = sp.get("format") === "xlsx" ? "xlsx" : "pdf";
  if (from > to) return { error: "The start date must be before the end date." };
  if (period === "day" && daysBetween(from, to) + 1 > MAX_DAILY_DAYS) return { error: "Daily reports cover at most 366 days." };
  return { type: type as ReportType, format, period, from, to };
}

const inRange = (date: string, r: ReportRange) => date.slice(0, 10) >= r.from && date.slice(0, 10) <= r.to;
const rangeText = (r: ReportRange) => `${formatDate(r.from)} to ${formatDate(r.to)}`;
const money = (key: string, label: string): ReportColumn => ({ key, label, format: "money" });

const FINANCE_KEYS = ["membership", "joining", "other", "income", "expenses", "net"] as const;

/** Income (payments by kind plus other income) against expenses, one row per period that has data. */
export function buildFinanceReport(data: FinanceInput, period: Period, range: ReportRange): Report {
  const scoped: FinanceInput = {
    payments: data.payments.filter((p) => inRange(p.date, range)),
    income: data.income.filter((i) => inRange(i.date, range)),
    expenses: data.expenses.filter((e) => inRange(e.date, range)),
  };
  const keys = new Set<string>();
  for (const x of [...scoped.payments, ...scoped.income, ...scoped.expenses]) keys.add(periodKey(x.date, period));

  const row = (input: FinanceInput) => {
    const s = summarize(input);
    return { membership: s.membershipIncome, joining: s.joiningIncome, other: s.otherIncome, income: s.totalIncome, expenses: s.totalExpenses, net: s.net };
  };
  const rows = [...keys].sort().map((key) => {
    const only = <T extends { date: string }>(xs: T[]) => xs.filter((x) => periodKey(x.date, period) === key);
    return { period: key, ...row({ payments: only(scoped.payments), income: only(scoped.income), expenses: only(scoped.expenses) }) };
  });
  const totals = row(scoped);

  return {
    title: "Income and expenses",
    subtitle: `${PERIOD_LABEL[period]}, ${rangeText(range)}`,
    columns: [
      { key: "period", label: "Period", format: "text" },
      money("membership", "Membership income"),
      money("joining", "Joining fees"),
      money("other", "Other income"),
      money("income", "Total income"),
      money("expenses", "Expenses"),
      money("net", "Net"),
    ],
    rows,
    totals: Object.fromEntries(FINANCE_KEYS.map((k) => [k, totals[k]])),
  };
}

export type PaymentReportRow = {
  transaction_code: string;
  member_code: string;
  member_name: string;
  paid_on: string;
  period_month: string;
  charge_amount: number;
  amount: number;
  balance_after: number;
  method: (typeof PAYMENT_METHODS)[number];
  voided_at: string | null;
};

/** The spec's payment fields. Voided payments are listed for the audit trail but not totalled. */
export function buildPaymentsReport(payments: PaymentReportRow[], range: ReportRange): Report {
  const paid = payments.filter((p) => !p.voided_at).reduce((s, p) => s + toPaisa(p.amount), 0);
  return {
    title: "Payments",
    subtitle: rangeText(range),
    columns: [
      { key: "transaction_code", label: "Transaction ID", format: "text" },
      { key: "member_code", label: "Member ID", format: "text" },
      { key: "member_name", label: "Member", format: "text" },
      { key: "paid_on", label: "Paid on", format: "date" },
      { key: "month", label: "For month", format: "text" },
      money("charge_amount", "Total fee"),
      money("amount", "Paid"),
      money("balance_after", "Due"),
      { key: "method", label: "Method", format: "text" },
      { key: "status", label: "Status", format: "text" },
    ],
    rows: payments.map((p) => ({
      transaction_code: p.transaction_code,
      member_code: p.member_code,
      member_name: p.member_name,
      paid_on: p.paid_on,
      month: formatMonth(p.period_month),
      charge_amount: p.charge_amount,
      amount: p.amount,
      balance_after: p.balance_after,
      method: PAYMENT_METHOD_LABEL[p.method],
      status: PAYMENT_STATUS_LABEL[paymentStatus(p)],
    })),
    totals: { amount: fromPaisa(paid) },
  };
}

export type DueReportRow = {
  member_code: string;
  full_name: string;
  phone: string;
  current_plan_name: string | null;
  membership_end: string | null;
  total_due: number;
  oldest_due_month: string | null;
};

export function buildDuesReport(dues: DueReportRow[]): Report {
  return {
    title: "Dues",
    subtitle: `Members who owe money on ${formatDate(todayInDhaka())}`,
    columns: [
      { key: "member_code", label: "Member ID", format: "text" },
      { key: "full_name", label: "Member", format: "text" },
      { key: "phone", label: "Phone", format: "text" },
      { key: "plan", label: "Plan", format: "text" },
      { key: "membership_end", label: "Expires", format: "date" },
      { key: "oldest", label: "Owed since", format: "text" },
      money("total_due", "Due"),
    ],
    rows: dues.map((d) => ({
      member_code: d.member_code,
      full_name: d.full_name,
      phone: d.phone,
      plan: d.current_plan_name ?? "",
      membership_end: d.membership_end,
      oldest: d.oldest_due_month ? formatMonth(d.oldest_due_month) : "",
      total_due: d.total_due,
    })),
    totals: { total_due: fromPaisa(dues.reduce((s, d) => s + toPaisa(d.total_due), 0)) },
  };
}

export type MemberReportRow = {
  member_code: string;
  full_name: string;
  phone: string;
  gender: string;
  joined_on: string;
  current_plan_name: string | null;
  membership_end: string | null;
  membership_state: string | null;
  status: string;
  total_due: number;
};

const STATE_LABEL: Record<string, string> = { active: "Active", expiring: "Ending soon", expired: "Expired", none: "No plan" };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Members who joined in the range. */
export function buildMembersReport(members: MemberReportRow[], range: ReportRange): Report {
  return {
    title: "Members",
    subtitle: `Joined ${rangeText(range)}`,
    columns: [
      { key: "member_code", label: "Member ID", format: "text" },
      { key: "full_name", label: "Name", format: "text" },
      { key: "phone", label: "Phone", format: "text" },
      { key: "gender", label: "Gender", format: "text" },
      { key: "joined_on", label: "Joined", format: "date" },
      { key: "plan", label: "Plan", format: "text" },
      { key: "membership_end", label: "Expires", format: "date" },
      { key: "membership", label: "Membership", format: "text" },
      { key: "status", label: "Account", format: "text" },
      money("total_due", "Due"),
    ],
    rows: members.map((m) => ({
      member_code: m.member_code,
      full_name: m.full_name,
      phone: m.phone,
      gender: cap(m.gender),
      joined_on: m.joined_on,
      plan: m.current_plan_name ?? "",
      membership_end: m.membership_end,
      membership: STATE_LABEL[m.membership_state ?? "none"] ?? "",
      status: cap(m.status),
      total_due: m.total_due,
    })),
    totals: { total_due: fromPaisa(members.reduce((s, m) => s + toPaisa(m.total_due), 0)) },
  };
}

/** Visits per member in the range, busiest first. */
export function buildAttendanceReport(
  visits: Array<{ member_id: string; visit_date: string }>,
  names: Record<string, { full_name: string; member_code: string }>,
  range: ReportRange,
): Report {
  const by = new Map<string, { visits: number; last: string }>();
  for (const v of visits.filter((x) => inRange(x.visit_date, range))) {
    const cur = by.get(v.member_id) ?? { visits: 0, last: "" };
    cur.visits += 1;
    if (v.visit_date > cur.last) cur.last = v.visit_date;
    by.set(v.member_id, cur);
  }
  const rows = [...by.entries()]
    .map(([id, s]) => ({ member_code: names[id]?.member_code ?? "", full_name: names[id]?.full_name ?? "Removed member", visits: s.visits, last_visit: s.last }))
    .sort((a, b) => b.visits - a.visits || a.member_code.localeCompare(b.member_code));
  return {
    title: "Attendance",
    subtitle: rangeText(range),
    columns: [
      { key: "member_code", label: "Member ID", format: "text" },
      { key: "full_name", label: "Member", format: "text" },
      { key: "visits", label: "Visits", format: "number" },
      { key: "last_visit", label: "Last visit", format: "date" },
    ],
    rows,
    totals: { visits: rows.reduce((s, r) => s + r.visits, 0) },
  };
}

/** How a cell reads on screen and in the PDF. */
export function displayCell(value: ReportCell | undefined, format: ReportColumn["format"], moneyText: (n: number) => string): string {
  if (value === null || value === undefined || value === "") return "";
  if (format === "money") return moneyText(Number(value));
  if (format === "date") return formatDate(String(value));
  if (format === "number") return new Intl.NumberFormat("en-US").format(Number(value));
  return String(value);
}

export function reportFileName(q: ReportQuery): string {
  return `natural-fitness-${q.type}-${q.from}-to-${q.to}.${q.format}`;
}
