const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = MONTHS_LONG.map((m) => m.slice(0, 3));

const grouped = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

/** Taka with thousands separators; paisa only when the amount has them. */
export function formatBDT(value: number | string | null | undefined): string {
  const n = typeof value === "string" ? Number(value) : (value ?? 0);
  const amount = Number.isFinite(n) ? n : 0;
  const abs = Math.abs(amount);
  const hasPaisa = Math.round(abs * 100) % 100 !== 0;
  const body = hasPaisa
    ? new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(abs)
    : grouped.format(Math.round(abs));
  return `${amount < 0 ? "-" : ""}৳${body}`;
}

/** Same amount for PDFs and plain text, where the ৳ glyph may not render: "BDT 1,500". */
export function formatBDTPlain(value: number | string | null | undefined): string {
  return formatBDT(value).replace("৳", "BDT ");
}

/** Splits a `YYYY-MM-DD` (or ISO timestamp) into calendar parts without timezone shifts. */
function parts(value: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) };
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const p = parts(value);
  if (!p) return "—";
  return `${p.d} ${MONTHS_SHORT[p.m - 1]} ${p.y}`;
}

export function formatMonth(value: string | null | undefined): string {
  if (!value) return "—";
  const p = parts(value);
  if (!p) return "—";
  return `${MONTHS_LONG[p.m - 1]} ${p.y}`;
}

/** Time of day in Dhaka for a timestamp, e.g. "6:05 PM". */
export function formatTime(value: string | null | undefined): string {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Dhaka",
  }).format(new Date(value));
}

/** Date and time in Dhaka for a timestamp, e.g. "31 Jan 2026, 6:05 PM". */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(d);
  return `${formatDate(day)}, ${formatTime(value)}`;
}
