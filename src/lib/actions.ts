export type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

export const INITIAL_RESULT: ActionResult = { ok: true };

export const FORBIDDEN = "You don't have permission to do that.";

/** Turns a Postgres or PostgREST error into words a person can act on. */
export function dbErrorMessage(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "P0001":
      return error.message;
    case "23505":
      return "That already exists.";
    case "23503":
      return "This record is still linked to other records.";
    case "42501":
      return FORBIDDEN;
    default:
      return "Something went wrong. Try again.";
  }
}

/** Collects the first zod issue per field, keyed by the field name. */
export function fieldErrors(issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey>; message: string }>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
