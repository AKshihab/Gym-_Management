# Blood Group and Portal/Website Links Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Members get a blood group that only the admin sets (Add member and Edit member). Members can go from the portal to the public website without logging out, and signed-in visitors on the website get a link back to their account.

**Architecture:** A nullable `blood_group` text column on `members` with a check on the eight groups. It is appended to the `member_overview` view, so the admin member page reads it from there. Members cannot change it: `members_self_update_guard` already blocks every column outside its contact list. The website stays prerendered. A small client component reads the Supabase session cookie in the browser and swaps "Member login" for "My account".

**Tech Stack:** Next.js 16.5 (cacheComponents), React 19, Supabase (Postgres, @supabase/ssr), zod 4, Vitest + Testing Library.

**Spec:** No separate spec file. The user's request (2026-12-29, Banglish) is quoted here as the spec:
- "user er profile a blood group thakbe, tahole oita admin panale theke set korte hobe add member er somoy". The member profile shows a blood group, and the admin sets it when adding a member.
- "user profile theke logout charra user website a jaite parbe, abar website theke chaile profile aste parbe". From the portal, the member can open the website without logging out. From the website, they can come back to the portal.

## Global Constraints

- Blood groups, exactly these strings, in this order: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`.
- Blood group is optional. Existing members have none, and the admin may not know it. The empty choice is labelled `Not known`.
- Only staff can change a blood group. The member sees it read-only, with the same front-desk note the name already uses.
- Work on branch `member-blood-group-and-site-links`. Never commit on main.
- Never run `supabase db reset`, `npm run db:reset` or `npm run test:e2e`. Apply the migration locally with `npx supabase migration up`.
- Production `supabase db push`, merge, push and deploy each need the user's yes. Push the migration to production before the code deploy.
- The public site pages must stay prerendered. Do not read cookies or the session on the server in `(site)` layouts or components.
- Commit messages are plain sentences ending with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Editing a member saved before this change.** Their blood group is null. The edit form must show `Not known`, and saving must keep null, not fail validation. Tested in Task 2 (schema: `""` becomes `null`) and Task 2 (form default).
2. **A member writing their own blood group through the API.** The guard must refuse it with "You can only change your contact details." Tested in Task 1.
3. **A made-up value such as `Z+` or `ab+`.** The form schema and the database check must both reject it. Tested in Task 1 and Task 2.
4. **A signed-out visitor, or a browser where the Supabase client throws.** The site header must keep showing "Member login" and must not crash the page. Tested in Task 4.
5. **Staff signed in who open the website.** "My account" goes to `/portal`, and `requireRole` sends staff on to `/admin`. Tested in Task 4 by asserting the href is `/portal`. The redirect itself already exists in `requireRole`.

---

### Task 1: Database column, view and types

**Files:**
- Create: `supabase/migrations/20261229000001_member_blood_group.sql`
- Modify: `src/lib/supabase/database.types.ts` (regenerated)
- Test: `tests/db/members.test.ts`

**Interfaces:**
- Produces: `members.blood_group text null` and `member_overview.blood_group` (the view's last column). Generated types: `Tables["members"]["Row"]["blood_group"]: string | null`.

- [ ] **Step 1: Write the failing DB tests** in `tests/db/members.test.ts`. Use the existing helpers `newMember`, `serviceClient` and `signedIn`, and the demo member from `DEMO`, the same way `tests/db/access.test.ts` does for the fee test.
  - `it("stores a blood group and shows it in member_overview")`: `newMember({ blood_group: "AB-" })`, then select `blood_group` from `member_overview` by id and expect `"AB-"`.
  - `it("rejects a blood group outside the eight groups")`: insert with `blood_group: "Z+"`. Expect `error.code` to be `"23514"`.
  - `it("a member cannot change their own blood group")`: sign in as the demo member and update their own row with `{ blood_group: "O+" }`. Expect `error.message` to be `"You can only change your contact details."`.

- [ ] **Step 2: Run to verify they fail.** Run `npm run test:db -- tests/db/members.test.ts`. Expected: the three new tests FAIL because the `blood_group` column does not exist. The existing tests pass.

- [ ] **Step 3: Write the migration.**
  - Add the column: `alter table public.members add column blood_group text check (blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-'));`
  - `create or replace view public.member_overview` must keep the current column names and order, and may only add new columns at the end. So copy the body from `supabase/migrations/20261211000002_functions.sql:67`, with two changes:
    - Replace `m.*` with the 21 member columns listed explicitly, in table order: id, member_code, user_id, full_name, phone, email, gender, age, address, photo_path, joining_date, monthly_fee, emergency_contact_name, emergency_contact_phone, status, trainer_id, notes, archived_at, created_by, created_at, updated_at.
    - Append `m.blood_group` as the last column.
  - Keep `with (security_invoker = true)`.
  - End with `notify pgrst, 'reload schema';`.
  - Add a header comment: staff-only field; the self-update guard already blocks members; the view lists columns because `create or replace` cannot move them.
  - Do not touch `members_self_update_guard`.

- [ ] **Step 4: Apply and regenerate types.** Run `npx supabase migration up`, then `npm run db:types`. Expected: the migration applies, and `git diff src/lib/supabase/database.types.ts` shows `blood_group` on the `members` Row, Insert and Update types and on the `member_overview` Row type.

- [ ] **Step 5: Run to verify they pass.** Run `npm run test:db -- tests/db/members.test.ts tests/db/member-search.test.ts tests/db/access.test.ts`. Expected: all pass. The search test proves `search_key(member_overview)` still works on the new view.

- [ ] **Step 6: Commit** the migration, types and test by explicit path.

### Task 2: Admin sets the blood group

**Files:**
- Modify: `src/lib/validation/schemas.ts`, `src/app/admin/members/actions.ts`, `src/components/admin/member-form.tsx`, `src/app/admin/members/new/page.tsx`, `src/app/admin/members/[id]/edit/page.tsx`, `src/app/admin/members/[id]/page.tsx`
- Test: `src/lib/validation/schemas.test.ts`, `src/components/admin/member-form.test.tsx`

**Interfaces:**
- Consumes: the `blood_group` column from Task 1.
- Produces:
  - `export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;` in `schemas.ts`.
  - `memberSchema.blood_group: (typeof BLOOD_GROUPS)[number] | null`.
  - `MemberFormValues.blood_group: string | null`.

- [ ] **Step 1: Write the failing tests.**
  - Schema tests. Use a valid base member object, built the way the existing schema tests build theirs.
    - `memberSchema` parses `blood_group: "O+"` to `"O+"`.
    - It parses `""` to `null`.
    - It parses a missing key to `null`.
    - It rejects `"Z+"` and `"ab+"` with the message `"Choose a blood group."`.
  - Form test `it("lets the admin pick a blood group, Not known by default")`:
    - Render with `blank`, which now has `blood_group: null`.
    - `screen.getByLabelText("Blood group")` has name `blood_group` and value `""`.
    - Its options are `Not known` followed by the eight groups in the constant's order.
    - Rendered with `blood_group: "B+"`, its value is `"B+"`.
  - Add `blood_group: null` to the `blank` fixture.

- [ ] **Step 2: Run to verify they fail.** Run `npx vitest run src/lib/validation src/components/admin/member-form.test.tsx`. Expected: the new tests FAIL (no `blood_group` in the schema, no "Blood group" label).

- [ ] **Step 3: Implement.**
  - `schemas.ts`: add `BLOOD_GROUPS`, plus `blood_group: z.preprocess(emptyToNull, z.enum(BLOOD_GROUPS, { error: "Choose a blood group." }).nullable().default(null))` in `memberSchema`.
  - `actions.ts`: add `blood_group: form.get("blood_group")` to `memberFields`. Insert and update already spread `parsed.data`.
  - `member-form.tsx`: add `blood_group` to `MemberFormValues`. Add a `Field label="Blood group" htmlFor="blood_group"` with a `Select`, placed right after Age in Personal details. It has an empty `Not known` option, then `BLOOD_GROUPS.map`, with `defaultValue={values.blood_group ?? ""}` and the same `err`/`a11y` wiring as Age.
  - `new/page.tsx`: set `blood_group: null`.
  - `edit/page.tsx`: set `blood_group: m.blood_group`.
  - `[id]/page.tsx`: add `<Detail label="Blood group">{m.blood_group}</Detail>` after Age. `Detail` already shows "Not given" when the value is empty.

- [ ] **Step 4: Run to verify they pass.** Run `npx vitest run src/lib/validation src/components/admin`, then `npm run typecheck`. Expected: all pass, exit 0.

- [ ] **Step 5: Commit** these files by explicit path.

### Task 3: Portal shows the blood group and links to the website

**Files:**
- Create: `src/components/portal/website-link.tsx`, `src/components/portal/website-link.test.tsx`
- Modify: `src/lib/data/portal.ts`, `src/app/portal/(member)/profile/page.tsx`, `src/app/portal/(member)/layout.tsx`
- Test: `src/components/portal/website-link.test.tsx`

**Interfaces:**
- Consumes: `members.blood_group` from Task 1.
- Produces: `export function WebsiteLink(): JSX.Element`, a plain `next/link` to `/`, and `PortalMember.blood_group: string | null`.

- [ ] **Step 1: Write the failing test** `website-link.test.tsx`, `it("links to the website without signing out")`:
  - Render `<WebsiteLink />`.
  - `getByRole("link", { name: "Website" })` has `href="/"`.
  - The rendered markup contains no `form` element, so it is a link and not a sign-out form.

- [ ] **Step 2: Run to verify it fails.** Run `npx vitest run src/components/portal/website-link.test.tsx`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement.**
  - `WebsiteLink`: a `Link href="/"` showing lucide `House` (aria-hidden) and the visible text "Website". On phones, hide the text with `sr-only sm:not-sr-only`, so the accessible name stays "Website". Style it like the Log out button: `h-9 rounded-xs border border-steel px-3 text-sm font-semibold text-ash hover:border-smoke hover:text-chalk`, with `inline-flex items-center gap-1.5`.
  - `layout.tsx`: render `<WebsiteLink />` inside `Who`, before the Log out form.
  - `portal.ts`: add `"blood_group"` to the `PortalMember` Pick and to `MEMBER_COLUMNS`.
  - `profile/page.tsx`:
    - Under the member code line, add `<p className="text-sm text-smoke">Blood group: <span className="font-semibold text-chalk">{m.blood_group ?? "Not set"}</span></p>`.
    - Change the note to "To change your name or blood group, ask the front desk."

- [ ] **Step 4: Run to verify it passes.** Run `npx vitest run src/components/portal`, then `npm run typecheck`. Expected: pass, exit 0.

- [ ] **Step 5: Commit** by explicit path.

### Task 4: Website links back to the account when signed in

**Files:**
- Create: `src/components/site/account-link.tsx`, `src/components/site/account-link.test.tsx`
- Modify: `src/components/site/header.tsx`, `src/components/site/mobile-nav.tsx`
- Test: `src/components/site/account-link.test.tsx`, `src/components/site/header.test.tsx` (must stay green)

**Interfaces:**
- Consumes: `createBrowserClient()` from `@/lib/supabase/client`.
- Produces: `export function AccountLink({ className, onClick }: { className?: string; onClick?: () => void })`, a client component.
  - Signed out: renders `Link href="/portal/login"` with the text "Member login".
  - Signed in: renders `Link href="/portal"` with the text "My account".

- [ ] **Step 1: Write the failing tests** in `account-link.test.tsx`. Use `vi.mock("@/lib/supabase/client")` with a `createBrowserClient` whose `auth.getSession` each test controls.
  - `it("shows Member login when nobody is signed in")`: `getSession` resolves `{ data: { session: null } }`. After `await waitFor`, the link "Member login" has href `/portal/login`.
  - `it("shows My account linking to the portal when signed in")`: `getSession` resolves `{ data: { session: { user: { id: "u1" } } } }`. `findByRole("link", { name: "My account" })` has href `/portal`, and "Member login" is gone.
  - `it("stays on Member login if the session check fails")`: `createBrowserClient` throws. The link "Member login" still renders, and nothing throws.

- [ ] **Step 2: Run to verify they fail.** Run `npx vitest run src/components/site/account-link.test.tsx`. Expected: FAIL, module not found.

- [ ] **Step 3: Implement `AccountLink`.**
  - It starts signed out, so the prerendered HTML and the first client render match.
  - In a `useEffect`, wrapped in try/catch, it calls `createBrowserClient().auth.getSession()` and sets signed-in when `data.session` exists.
  - It also subscribes with `auth.onAuthStateChange` and unsubscribes on unmount. The mock returns `{ data: { subscription: { unsubscribe() {} } } }`.
  - Use `getSession`, not `getUser`/`getClaims`. It reads the cookie with no network call, and the label is only a hint: `/portal` still checks the login on the server.

- [ ] **Step 4: Use it in the header and menu.**
  - `header.tsx`: replace the "Member login" `Link` with `<AccountLink className="hidden text-sm font-bold text-ash transition-colors hover:text-chalk lg:inline" />`.
  - `mobile-nav.tsx`: replace the bottom "Member login" `Link` with `<AccountLink onClick={close} className={ctaVariants({ variant: "outline" })} />`.
  - In `header.test.tsx` and `mobile-nav.test.tsx`, add the same `@/lib/supabase/client` mock (signed out) if they now fail on the missing Supabase env.

- [ ] **Step 5: Run to verify they pass.** Run `npx vitest run src/components/site`, then `npm run typecheck` and `npm run lint`. Expected: all pass, exit 0.

- [ ] **Step 6: Commit** by explicit path.

### Final checks (after Task 4)

- [ ] Run `npm test`. Expected: all pass. If the first run shows "failed to find the current suite", rerun once.
- [ ] Run `npm run test:db`. Expected: all pass.
- [ ] Build with the local env overrides used before, then run `npm run build`. Expected: exit 0. `/`, `/gallery` and the other site pages are still listed as prerendered (○ or ◐), not dynamic (ƒ).
- [ ] Manual check on the built app, signed in as `member@naturalfitness.test`:
  - The portal header shows "Website", which opens `/` still signed in.
  - The site header shows "My account", which opens `/portal`.
  - Profile shows "Blood group: Not set".
  - As admin: Add member with a blood group; the member page shows it; Edit keeps it.
