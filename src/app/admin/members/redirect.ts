import type { SendResult } from "@/lib/mail/send";

function loginNotice(result: SendResult): string {
  if (result.sent) return "login-mailed";
  return result.reason === "not-configured" ? "login-not-mailed" : "login-mail-failed";
}

/** Where Add member lands: the member page, with notices for a failed plan and for how the login email went. */
export function afterCreateUrl(id: string, r: { planFailed: boolean; mailed: SendResult | null }): string {
  const base = `/admin/members/${id}`;
  const login = r.mailed ? loginNotice(r.mailed) : null;
  if (r.planFailed) return login ? `${base}?notice=plan-failed&login=${login}` : `${base}?notice=plan-failed`;
  return login ? `${base}?notice=${login}` : base;
}
