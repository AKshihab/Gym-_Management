# Member Login On Add Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On the Add member form, an admin can type a portal password next to the email; saving creates the member and their portal login together and emails the login details to the member.

**Architecture:** One shared server helper creates the Supabase auth user (role `member`) and another sends the login email over SMTP with nodemailer. `createMember` creates the auth user **before** inserting the member (so "email already has a login" is a field error and no half-made member exists), inserts the member with `user_id`, and deletes the auth user if the insert fails. The email is sent last; if it fails or SMTP isn't set up, the member and login still exist and the member page shows a notice telling the admin to share the password in person. The existing Create login dialog uses the same two helpers, so it emails too.

**Tech Stack:** Next.js 16 server actions, zod, @supabase/supabase-js admin client, nodemailer 7+/11 (new dependency), Vitest, local Mailpit (comes with `supabase start`).

**Spec:** The user's request (2026-12-25, Banglish): "when I add a member, give email and password right there, the login gets created there, and the email and password go automatically to that member's mail." No separate spec document; rulings below stand in for one.

## Global Constraints

- Work on branch `member-login-on-add` cut from `member-search`. Local only: no push, no deploy, no production migration.
- Never read, print or edit `.env.local`. New env vars go in `.env.example` only; the dev server gets local values as exported variables when it is started.
- Do not run `npm run test:e2e` or `supabase db reset`: both wipe the local database the user is using. Verify in the browser with a scratchpad Playwright script against the running dev server instead.
- Env var names (server only, never `NEXT_PUBLIC_`): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. `SMTP_USER`/`SMTP_PASS` are optional (Mailpit needs none). Port 465 means TLS (`secure: true`), anything else STARTTLS/plain.
- Password rule stays as today: 8–72 characters (`loginSchema` in `src/app/admin/members/actions.ts`).
- Emails are plain-language English, matching the dashboard's tone. Copy below is exact.
- Stage files by explicit path. Commit messages are plain sentences ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

### Rulings (made for the user; each can be reversed)

1. **Password filled = create a login.** Password empty → member is saved with no login, as today. Password filled but email empty → field error on email: "Add an email to create a login." Reason: one optional field, no extra checkbox. Cost if wrong: an admin who wants an email on file without a login just leaves password empty, which already works.
2. **The admin types the password** (no auto-generate). Reason: the user said "email passward dia". Cost if wrong: a "Generate" button can be added later.
3. **Plain password goes in the email**, with a line asking the member to change it from their profile. Reason: explicitly requested; the portal already has a change-password form. Cost if wrong: switch to a Supabase invite link later.
4. **The Create login dialog also emails.** Reset password does **not** email (not asked). Cost if wrong: one call added to `resetMemberPassword`.
5. **Mail failure never undoes the login.** Reason: the admin can still share the password in person; undoing would lose the member's work.

## Review Focus

- Email already belongs to another login (member or staff) → field error on email, **no member row created**. Pinned by the browser check in Task 3 step 6.
- SMTP not configured (production today) → member + login saved, notice says the email wasn't sent and to share the password in person. Pinned by `sendLoginEmail` returning `{ sent: false, reason: "not-configured" }` test in Task 2 and the notice in Task 3.
- A member name containing `<script>` or `&` must not inject HTML into the email. Pinned by the `loginEmail` escaping test in Task 2.
- The password must never be written to the activity log or server logs. Pinned in Task 3: `logActivity` details carry `email` and `emailed` only (reviewer checks; there is no log-reading test).
- Member insert fails after the auth user was created (e.g. duplicate phone) → the auth user is deleted, so the email can be used again. Pinned by the browser check in Task 3 step 6 (duplicate phone, then retry with the same email succeeds).

---

### Task 1: Form input rule for the new login fields

**Files:**
- Modify: `src/lib/validation/schemas.ts`
- Test: `src/lib/validation/schemas.test.ts` (create if missing, else add a `describe`)

**Interfaces:**
- Produces: `parseNewMemberLogin(input: { email: string | null; password: string | null }): { ok: true; login: { email: string; password: string } | null } | { ok: false; fieldErrors: Record<string, string> }`. Email is lower-cased and trimmed. Exported from `src/lib/validation/schemas.ts`.

- [ ] **Step 1: Write the failing tests**

```ts
describe("parseNewMemberLogin", () => {
  it("returns no login when the password is empty", () => {
    expect(parseNewMemberLogin({ email: "a@b.com", password: "" })).toEqual({ ok: true, login: null });
    expect(parseNewMemberLogin({ email: null, password: null })).toEqual({ ok: true, login: null });
  });
  it("needs an email when a password is given", () => {
    expect(parseNewMemberLogin({ email: "", password: "Secret#123" })).toEqual({ ok: false, fieldErrors: { email: "Add an email to create a login." } });
  });
  it("keeps the password rule of 8 to 72 characters", () => {
    expect(parseNewMemberLogin({ email: "a@b.com", password: "short" })).toEqual({ ok: false, fieldErrors: { password: "Use at least 8 characters." } });
  });
  it("lower-cases the email", () => {
    expect(parseNewMemberLogin({ email: " Rahim@Mail.COM ", password: "Secret#123" })).toEqual({ ok: true, login: { email: "rahim@mail.com", password: "Secret#123" } });
  });
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/validation/schemas.test.ts` — Expected: FAIL, `parseNewMemberLogin` is not exported.
- [ ] **Step 3: Implement** `parseNewMemberLogin` in `schemas.ts`, reusing the same email/password messages as `loginSchema` ("Enter a valid email address.", "Use at least 8 characters.", "Keep it under 72 characters."). Move `loginSchema` from `actions.ts` into `schemas.ts` as `memberLoginSchema` and import it back in `actions.ts` so there is one rule.
- [ ] **Step 4: Run** the same command — Expected: PASS. Then `npm test` — Expected: all pass.
- [ ] **Step 5: Commit** `schemas.ts`, `schemas.test.ts`, `actions.ts`: "Add the rule for an optional portal login on the Add member form."

### Task 2: Login email (message + sender)

**Files:**
- Create: `src/lib/mail/login-email.ts` (pure message builder)
- Create: `src/lib/mail/send.ts` (`import "server-only"`; SMTP config + send)
- Test: `src/lib/mail/login-email.test.ts`, `src/lib/mail/send.test.ts`
- Modify: `package.json` (add `nodemailer`, dev `@types/nodemailer`), `.env.example`, `supabase/config.jsonc` (uncomment `"smtp_port": 54325` under `local_smtp`)

**Interfaces:**
- Produces: `loginEmail(d: { fullName: string; memberCode: string; email: string; password: string; loginUrl: string }): { subject: string; text: string; html: string }`
- Produces: `smtpConfig(env: Record<string, string | undefined>): { host: string; port: number; secure: boolean; auth?: { user: string; pass: string }; from: string } | null` — null when `SMTP_HOST` or `MAIL_FROM` is missing; port defaults to 587.
- Produces: `sendLoginEmail(d: Parameters<typeof loginEmail>[0], transport?: Transporter): Promise<{ sent: true } | { sent: false; reason: "not-configured" | "failed" }>` — builds the transport from `smtpConfig(process.env)` when none is passed; catches send errors (logs `error.message` only, never the password) and returns `failed`.

Exact copy:
- subject: `Your Natural Fitness member login`
- text body lines: `Hi {fullName},` / `` / `Your member portal login is ready (member ID {memberCode}).` / `` / `Sign in: {loginUrl}` / `Email: {email}` / `Password: {password}` / `` / `Please change your password from Profile after you sign in.` / `` / `Natural Fitness`
- html: the same lines, values HTML-escaped, the sign-in URL as a link.

- [ ] **Step 1: Write the failing tests**

```ts
// login-email.test.ts
const d = { fullName: "Rahim <b>&</b>", memberCode: "NFG-0042", email: "rahim@mail.com", password: "Secret#123", loginUrl: "http://localhost:3000/portal/login" };
it("puts the login details in the text", () => {
  const m = loginEmail(d);
  expect(m.subject).toBe("Your Natural Fitness member login");
  for (const s of ["NFG-0042", "rahim@mail.com", "Secret#123", "http://localhost:3000/portal/login"]) expect(m.text).toContain(s);
});
it("escapes the name in the html", () => {
  expect(loginEmail(d).html).toContain("Rahim &lt;b&gt;&amp;&lt;/b&gt;");
  expect(loginEmail(d).html).not.toContain("<b>&</b>");
});

// send.test.ts (vi.mock("server-only", () => ({})))
it("is not configured without SMTP_HOST or MAIL_FROM", () => {
  expect(smtpConfig({ MAIL_FROM: "gym@x.com" })).toBeNull();
  expect(smtpConfig({ SMTP_HOST: "smtp.x.com" })).toBeNull();
});
it("uses TLS on port 465 and auth only when both user and pass are set", () => {
  expect(smtpConfig({ SMTP_HOST: "h", SMTP_PORT: "465", SMTP_USER: "u", SMTP_PASS: "p", MAIL_FROM: "f" })).toEqual({ host: "h", port: 465, secure: true, auth: { user: "u", pass: "p" }, from: "f" });
  expect(smtpConfig({ SMTP_HOST: "h", MAIL_FROM: "f" })).toEqual({ host: "h", port: 587, secure: false, from: "f" });
});
it("reports not-configured when SMTP is missing", async () => {
  vi.stubEnv("SMTP_HOST", ""); 
  expect(await sendLoginEmail(d)).toEqual({ sent: false, reason: "not-configured" });
});
it("sends to the member through the given transport", async () => {
  vi.stubEnv("SMTP_HOST", "h"); vi.stubEnv("MAIL_FROM", "Natural Fitness <gym@x.com>");
  const transport = nodemailer.createTransport({ jsonTransport: true });
  const spy = vi.spyOn(transport, "sendMail");
  expect(await sendLoginEmail(d, transport)).toEqual({ sent: true });
  expect(spy.mock.calls[0][0]).toMatchObject({ to: "rahim@mail.com", from: "Natural Fitness <gym@x.com>", subject: "Your Natural Fitness member login" });
});
it("reports failed when sending throws", async () => {
  vi.stubEnv("SMTP_HOST", "h"); vi.stubEnv("MAIL_FROM", "f");
  const transport = { sendMail: vi.fn().mockRejectedValue(new Error("down")) } as unknown as Transporter;
  expect(await sendLoginEmail(d, transport)).toEqual({ sent: false, reason: "failed" });
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/mail` — Expected: FAIL, modules missing.
- [ ] **Step 3: Install** `npm i nodemailer && npm i -D @types/nodemailer`. Implement both files. Add the five env vars to `.env.example` with a comment: local Mailpit is `SMTP_HOST=127.0.0.1`, `SMTP_PORT=54325`, `MAIL_FROM="Natural Fitness <no-reply@naturalfitness.test>"`, no user/pass; production uses the Hostinger mailbox (`smtp.hostinger.com`, 465). Uncomment `smtp_port` 54325 in `supabase/config.jsonc`.
- [ ] **Step 4: Run** `npx vitest run src/lib/mail` — Expected: PASS. `npm test`, `npx tsc --noEmit` — Expected: clean.
- [ ] **Step 5: Commit** the files above plus `package-lock.json`: "Add the member login email and an SMTP sender."

### Task 3: Create the login from Add member, and email it

**Files:**
- Create: `src/lib/auth/member-login.ts` (`import "server-only"`)
- Modify: `src/app/admin/members/actions.ts` (`createMember`, `createMemberLogin`)
- Modify: `src/components/admin/member-form.tsx` (password field, only when a new prop `withLogin` is true)
- Modify: `src/app/admin/members/new/page.tsx` (pass `withLogin`), `src/app/admin/members/[id]/page.tsx` (notices)
- Test: `src/components/admin/member-form.test.tsx` (create if missing)

**Interfaces:**
- Consumes: `parseNewMemberLogin` (Task 1), `sendLoginEmail` (Task 2), `siteUrl()` from `src/lib/site.ts`.
- Produces: `createPortalUser(email: string, password: string, fullName: string): Promise<{ ok: true; userId: string } | { ok: false; taken: boolean }>` — wraps `admin.auth.admin.createUser` with `email_confirm: true`, `app_metadata: { role: "member" }`, `user_metadata: { full_name }`; `taken` when `error.code === "email_exists"` or the message says "already".
- Produces: `deletePortalUser(userId: string): Promise<void>`.
- Member page notices (query `?notice=`), exact strings:
  - `login-mailed` (ok): "Login created. The sign-in details were emailed to the member."
  - `login-not-mailed` (warn): "Login created, but the email wasn't sent (email isn't set up). Share the password with the member in person."
  - `login-mail-failed` (warn): "Login created, but the email couldn't be sent. Share the password with the member in person."

- [ ] **Step 1: Write the failing form test**

```tsx
it("shows a portal password field on the Add member form only", () => {
  render(<MemberForm withLogin action={noop} plans={[]} trainers={[]} cancelHref="/admin/members" submitLabel="Add member" values={blank} />);
  expect(screen.getByLabelText("Portal password")).toHaveAttribute("type", "password");
  expect(screen.getByText("Fill it to create a portal login and email it to the member. Leave empty to skip.")).toBeInTheDocument();
});
it("has no password field when editing", () => {
  render(<MemberForm action={noop} plans={[]} trainers={[]} cancelHref="/x" submitLabel="Save" values={blank} />);
  expect(screen.queryByLabelText("Portal password")).toBeNull();
});
```

- [ ] **Step 2: Run** `npx vitest run src/components/admin/member-form.test.tsx` — Expected: FAIL, no "Portal password" field.
- [ ] **Step 3: Add the field** to `MemberForm` right after Email: label `Portal password`, `name="portal_password"`, `type="password"`, `autoComplete="new-password"`, `minLength={8}`, hint exactly as in the test, error from `err("portal_password")`. Map Task 1's `password` field error to `portal_password` in the action.
- [ ] **Step 4: Run** the test — Expected: PASS.
- [ ] **Step 5: Wire the actions.** In `createMember`, after member validation: `parseNewMemberLogin({ email: parsed.data.email, password: form.get("portal_password") })`; on `login` → `createPortalUser` first (taken → field error `email: "That email already has a login."`, other failure → `"The login wasn't created. Try again."`, no member inserted); insert the member with `user_id`; if the insert fails → `deletePortalUser`, return the insert error. After the plan step, call `sendLoginEmail({ fullName, memberCode, email, password, loginUrl: siteUrl() + "/portal/login" })` and redirect to `/admin/members/{id}?notice=` `login-mailed` / `login-not-mailed` / `login-mail-failed`. Keep the existing `plan-failed` redirect taking priority (plan failure is the bigger problem; the login notice is then dropped — acceptable). `logActivity("member.created", …, { code, plan_id, login: email ?? null, emailed: boolean })` — never the password. Refactor `createMemberLogin` to use `createPortalUser`/`deletePortalUser` and `sendLoginEmail`; its success message becomes "Login created. The sign-in details were emailed to {email}." or, when not sent, "Login created, but the email wasn't sent. Share the password with the member in person." Add the three notices to the member page next to `plan-failed`.
- [ ] **Step 6: Browser check** (scratchpad script, dev server restarted with `SMTP_HOST=127.0.0.1 SMTP_PORT=54325 MAIL_FROM="Natural Fitness <no-reply@naturalfitness.test>"` exported, after `npx supabase stop && npx supabase start` so Mailpit's SMTP port is open — stop/start keeps data). Script, signed in as admin:
  1. Add member with email `zq{rand}@example.com`, password `Secret#1234` → lands on member page, notice "Login created. The sign-in details were emailed to the member.", Member portal box says the member can sign in.
  2. `GET http://127.0.0.1:54324/api/v1/messages` → newest message to that address, subject "Your Natural Fitness member login", body contains the password.
  3. New browser context: `/portal/login` with that email + password → URL `/portal`.
  4. Add member again with the same email → stays on the form, email error "That email already has a login."; members count unchanged.
  5. Add member with a fresh email but an existing member's phone → error shown; then the same email with a new phone succeeds (proves the auth user was deleted).
  6. Stop the dev server, restart **without** SMTP vars, add a member with a login → notice "Login created, but the email wasn't sent (email isn't set up)…".
  Expected: all six as described. Clean up the test members afterwards via the member page Delete button (they have no charges).
- [ ] **Step 7: Run** `npm test`, `npm run test:db`, `npx tsc --noEmit`, `npx eslint` on changed files — Expected: all clean.
- [ ] **Step 8: Commit** the files above: "Add member can create the portal login and email it to the member."

## After the last task

- Restart the dev server for the user with the Mailpit SMTP vars, so locally sent mail shows at http://127.0.0.1:54324.
- Tell the user what production needs: a Hostinger mailbox (e.g. `no-reply@goodlyshop.shop`) and its password, set as `SMTP_HOST=smtp.hostinger.com`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` in Hostinger's environment variables. Until then live adds still work and show the "share in person" notice.
