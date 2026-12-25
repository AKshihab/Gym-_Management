/**
 * Turns what staff type into the form stored in member_overview.search_key:
 * lower case, without spaces or common punctuation. "Ak_ Shihab" and
 * "akshihab" both become "akshihab". Also drops "|" (the field separator in
 * search_key) and the LIKE wildcards % and _.
 * Keep the character list in step with supabase/migrations/20261225000001_member_search.sql.
 */
export function memberSearchTerm(input: string): string {
  return input.replace(/[\s_.,@+()'"/|#:;!?%*\\-]/g, "").toLowerCase();
}
