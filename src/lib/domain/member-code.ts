/** Member codes look like NFG-0042. The database generates them from a sequence; this mirrors it. */
export const MEMBER_CODE_PREFIX = "NFG-";

export function formatMemberCode(n: number): string {
  return `${MEMBER_CODE_PREFIX}${String(n).padStart(4, "0")}`;
}

/** Turns what staff type at the front desk ("nfg-42", "42") into a member code, or null. */
export function looksLikeMemberCode(input: string): string | null {
  const value = input.trim().toUpperCase();
  const full = /^NFG-?(\d{1,6})$/.exec(value);
  if (full) return formatMemberCode(Number(full[1]));
  const bare = /^\d{1,6}$/.exec(value);
  if (bare) return formatMemberCode(Number(value));
  return null;
}
