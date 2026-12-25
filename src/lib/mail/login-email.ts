export type LoginEmailData = { fullName: string; memberCode: string; email: string; password: string; loginUrl: string };

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** The email a member gets when staff create their portal login. */
export function loginEmail(d: LoginEmailData): { subject: string; text: string; html: string } {
  const text = [
    `Hi ${d.fullName},`,
    "",
    `Your member portal login is ready (member ID ${d.memberCode}).`,
    "",
    `Sign in: ${d.loginUrl}`,
    `Email: ${d.email}`,
    `Password: ${d.password}`,
    "",
    "Please change your password from Profile after you sign in.",
    "",
    "Natural Fitness",
  ].join("\n");

  const e = escapeHtml;
  const html = [
    `<p>Hi ${e(d.fullName)},</p>`,
    `<p>Your member portal login is ready (member ID ${e(d.memberCode)}).</p>`,
    `<p>Sign in: <a href="${e(d.loginUrl)}">${e(d.loginUrl)}</a><br>Email: ${e(d.email)}<br>Password: ${e(d.password)}</p>`,
    "<p>Please change your password from Profile after you sign in.</p>",
    "<p>Natural Fitness</p>",
  ].join("\n");

  return { subject: "Your Natural Fitness member login", text, html };
}
