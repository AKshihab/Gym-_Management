/**
 * The membership to show a member, in order of preference: the one covering today,
 * the next one that hasn't started, the one that ended most recently, or none.
 */
export function currentMembership<T extends { start_date: string; end_date: string }>(memberships: T[], today: string): T | null {
  const covering = memberships.filter((m) => m.start_date <= today && m.end_date >= today).sort((a, b) => b.end_date.localeCompare(a.end_date));
  if (covering[0]) return covering[0];
  const future = memberships.filter((m) => m.start_date > today).sort((a, b) => a.start_date.localeCompare(b.start_date));
  if (future[0]) return future[0];
  const ended = memberships.filter((m) => m.end_date < today).sort((a, b) => b.end_date.localeCompare(a.end_date));
  return ended[0] ?? null;
}
