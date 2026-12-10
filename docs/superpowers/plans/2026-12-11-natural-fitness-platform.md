# Natural Fitness Gym Platform Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the Natural Fitness Gym public website, admin dashboard and member portal from the brief as one working Next.js + Supabase app, with demo data, tests, and setup and deployment docs.

**Architecture:** Next.js 16 App Router. Public pages read cached data with a cookie-less Supabase client. The admin dashboard and member portal read per request as the signed-in user, so Postgres row-level security (RLS) is the access boundary. Money rules (partial payments, no over-payment, append-only history, voiding) live in Postgres functions and triggers. TypeScript domain functions mirror those rules for display, and tests hold both to the same values. Every write goes through a server action validated with zod.

**Tech Stack:** Next.js 16.5 (Turbopack, `cacheComponents`), React 19.3, TypeScript strict, Tailwind 4.3, lucide-react, Supabase (Postgres 17, Auth, Storage; CLI 3.6, `@supabase/ssr` 0.12), Recharts 3, zod 4, jsPDF 4 + jspdf-autotable 5, exceljs, qrcode, Vitest 5, Playwright 1.66.

**Spec:** `docs/spec/brief.md` (binding) and `docs/spec/natural-fitness-gym-spec.pdf` (source).

**Status on 2026-12-11:**
- Task 1 is done (commits 8d91756..b0a707d).
- Task 2 is done (commits b0a707d..c24e4f1).
- Task 3 has started: `supabase/config.jsonc` is edited and `supabase/migrations/20261211000001_core_schema.sql` is written, but neither has been applied yet.

## Blocker before Task 3: disk space

C: has 0 bytes free. Docker Desktop's disk went read-only while pulling the Supabase images (about 4 GB), so nothing from Task 3 onward can run. Fixing this touches files outside the repo, so it is the user's decision:
- Either free at least 10 GB on C:, or move Docker Desktop's disk image to E: (Docker Desktop → Settings → Resources → Advanced → Disk image location). Then restart Docker Desktop.
- Check 1: `docker system df` prints a table with no "input/output error".
- Check 2: in PowerShell, `(Get-PSDrive C).Free / 1GB` is at least 5.
- Check 3: `npx supabase start` prints `API URL: http://127.0.0.1:54321`.

## Global Constraints

- **Brand:** name "NATURAL FITNESS GYM"; tagline "TRAIN HARD. STAY NATURAL."; hero headline "BUILD YOUR BODY. TRANSFORM YOUR LIFE."; colours #0B0B0B, #171717, accent #E50914, white and light-gray text.
- **Developer credit:**
  - The last line of the public footer reads "Developed by SafeTechiT", centred.
  - "SafeTechiT" links to exactly `https://www.facebook.com/SafeTechiTbd` with `target="_blank"` and `rel="noopener noreferrer"`.
  - The text is gray and turns white on hover.
  - It appears nowhere else: not in the admin, the portal, receipts or PDFs.
- **Sample prices:** 1 Month ৳1,500, 3 Months ৳4,000, 6 Months ৳7,500, 12 Months ৳13,500, joining fee ৳1,000. All have `price_confirmed = false`. Anywhere a price is shown, it is marked "Sample price" until an admin confirms it.
- **Payment methods:** exactly Cash, bKash, Nagad, Bank Transfer.
- **Payments are append-only.** The only permitted change is voiding, with a reason of at least 5 characters.
- **Income** = non-voided payments + rows in `income` (other income only). The same money is never counted from both.
- **Member privacy:** members see only their own rows. RLS enforces this, not just the queries.
- **Service-role key:** read only in `src/lib/supabase/admin.ts`, which imports `server-only`. Nothing secret is ever prefixed `NEXT_PUBLIC_`.
- **Server actions:** every one checks the role on the server, validates with zod, returns `ActionResult` (Task 4), and logs staff writes to `admin_activity_logs`.
- **Next.js 16:** before using an API (caching and tags, `proxy.ts`, route handlers, `params` as a Promise, error boundaries), read the matching guide in `node_modules/next/dist/docs/`. Keep `cacheComponents` on.
- **Dates:** business dates (`paid_on`, `visit_date`, membership start and end, `spent_on`, `received_on`) are Dhaka calendar dates (`YYYY-MM-DD`). "Today" is `todayInDhaka()` in TypeScript and `dhaka_today()` in SQL.
- **Money:**
  - Compute in TypeScript with `toPaisa`/`fromPaisa`.
  - Show on screen with `formatBDT` ("৳1,500").
  - Show in PDFs with `formatBDTPlain` ("BDT 1,500"), because jsPDF's built-in fonts have no ৳ glyph.
- **States:** every list and panel has a loading state (Suspense + `PanelSkeleton`), an error boundary, and an empty state that says what to do next.
- **Copy:** sentence case in the UI, and actions are named by their result ("Record payment", "Check in", "Void payment"). Errors say what happened and how to fix it. No "unleash", "elevate" or "journey".
- **Sample content is always labelled.** Sample testimonials show a "Sample" tag on the public site, and sample contact details (`contact_is_sample`) are left out of JSON-LD.
- **Demo logins** (local seed only, never in production): `admin@naturalfitness.test` / `NaturalAdmin#2026`, `trainer@naturalfitness.test` / `NaturalTrainer#2026`, `member@naturalfitness.test` / `NaturalMember#2026` (member NFG-0001).

### Design system (unchanged from the approved plan)

- **Colour tokens:** `ink` #0B0B0B, `coal` #171717, `iron` #262626, `steel` #3A3A3A, `chalk` #FFFFFF, `ash` #D4D4D4, `smoke` #8C8C8C, `red` #E50914. Dashboard states: paid #3FB950, partial #E3A008, due = red.
- **Type:** Archivo variable.
  - Display: `wdth` 62, weight 860, uppercase; for the hero and page headlines only.
  - Headings: width 75, weight 800.
  - Body: width 100. Dashboard numbers use `tabular-nums`; no monospace anywhere.
- **Layout:**
  - Left-aligned and photo-led.
  - The hero headline sits bottom-left over a full-bleed photo, and its two lines rise from a mask once on load. This is the only orchestrated motion on the site.
  - Each homepage section has its own shape:
    - About: a split of photo and text.
    - Why Choose Us: a list beside one large photo.
    - Facilities: a mosaic of tiles in mixed sizes.
    - Plans: a four-column comparison, with the featured plan in red.
    - Trainers: tall portraits.
    - Programs: a list with a thumbnail on each row.
    - Gallery: masonry with a lightbox.
    - Testimonials: large quotes on a photo band.
- **Radius:** photos 0, buttons and inputs 2px, panels 6px.
- **Avoid:**
  - Eyebrow labels, and 01/02/03 numbering on things that aren't a sequence.
  - A single red word inside a headline, or "→" on buttons.
  - Middle-dot meta strings and monospace labels.
  - Identical card grids, and fade-ins on every section.

## Review Focus

1. **Two staff record payments on one charge at the same moment.** If together they exceed the balance, exactly one succeeds and the balance never goes below zero. Test: Task 3 `concurrent payments cannot over-pay a charge`.
2. **A member edits a URL to reach another member's receipt, PDF or photo.** They get a 404 or a denial, never the data. Tests: Task 3 access and storage tests; Task 15 `access.spec.ts`.
3. **A payment is voided.** It disappears from every total: charge balance, dues list, dashboard revenue, finance summary and reports. Tests: Task 3 `dashboard_stats excludes voided payments`; Task 13 finance report with a voided row.
4. **Work recorded just after midnight in Dhaka (UTC+6).** It counts on the Dhaka date, so a payment on 31 March lands in the March report. Tests: Task 3 `dhaka_today matches todayInDhaka`; Task 13 boundary row.
5. **Bad uploads.** A non-image file, a 6 MB photo, or a member uploading into another member's folder is rejected with a clear message and nothing is stored. Tests: Task 9 `validateImageUpload`; Task 3 `storage.test.ts`.

## File structure (target)

```
src/
  app/
    (site)/        public: page.tsx, about, facilities, membership, trainers, programs, gallery, contact
    (auth)/login/  staff sign-in
    admin/         overview, members, plans, payments, dues, attendance, trainers, workouts,
                   finance, reports, settings, profile, activity
    portal/        member portal: login, home, payments, attendance, workout, profile
    receipts/[id]/ printable receipt (admin or the owning member)
    api/           receipts/[id]/pdf, reports/[type], cron/expiry-notifications
    sitemap.ts, robots.ts, not-found.tsx, global-error.tsx
  components/      ui/ (done), site/, admin/, portal/, receipt/, auth/
  content/         images.ts (photo manifest), site.ts (nav, facilities, why-us copy)
  lib/domain/      pure business rules: billing, membership, finance, member-code (done),
                   plus attendance, workouts, portal
  lib/data/        server queries: public.ts ('use cache'), admin/*.ts, portal.ts, notifications.ts
  lib/supabase/    server, client, public, admin, proxy, database.types.ts
  lib/auth/        access.ts (pure), session.ts (server-only)
  lib/reports/     build, pdf, xlsx
  lib/receipts/    receipt, pdf
supabase/          migrations 01–05, seed.sql (local demo data only)
tests/db/          DB tests against local Supabase
tests/e2e/         Playwright
scripts/           fetch-images.mjs, image-sources.json, screenshot.mjs
```

---

### Task 3: Database functions, RLS, storage, defaults, seed

**Files:**
- Modify: `supabase/migrations/20261211000001_core_schema.sql` to add three columns to `workout_plans`:
  - `is_public boolean not null default false`
  - `summary text check (char_length(summary) <= 300)`
  - `image_url text`
- Create migrations: `supabase/migrations/20261211000002_functions.sql`, `…000003_rls.sql`, `…000004_storage.sql`, `…000005_defaults.sql`.
- Create the seed: `supabase/seed.sql`.
- Create the DB test setup: `vitest.db.config.ts`, `tests/db/global-setup.ts`, `tests/db/helpers.ts`.
- Create the DB tests in `tests/db/`: `payments.test.ts`, `members.test.ts`, `access.test.ts`, `attendance.test.ts`, `notifications.test.ts`, `storage.test.ts`.
- Generate: `src/lib/supabase/database.types.ts`.
- Commit `.gitattributes`, which is already on disk.

**Interfaces**

- **Consumes:** the core schema (migration 1); `membershipEnd` and `todayInDhaka` from `src/lib/domain/membership.ts` (used by the tests to check the DB matches the app).
- **Produces:** the SQL functions below. All are `security definer set search_path = ''`, with execute revoked from `public` and `anon` and granted to `authenticated`.

**Role helpers**
- `auth_role() → app_role` (null when signed out).
- `is_admin() → bool`.
- `is_staff() → bool` (admin or trainer).
- `current_member_id() → uuid`.
- `current_trainer_id() → uuid`.
- `format_bdt(numeric) → text`: returns `'৳1,500'` or `'৳1,500.50'`, the same as `formatBDT`.

**`record_payment(p_charge_id uuid, p_amount numeric, p_method payment_method, p_paid_on date default dhaka_today(), p_reference text default null, p_note text default null) → payments`**
- Admin only. Locks the charge row `FOR UPDATE`.
- Code: `'NFG-TXN-' || to_char(p_paid_on,'YYYYMMDD') || '-' || pad_number(nextval('payment_txn_seq'),5)`.
- If the member has a login, it inserts a `payment_received` notification:
  - title: 'Payment received'
  - body: `format_bdt(amount) || ' received for ' || description || '. Balance ' || format_bdt(balance_after) || '.'`
  - link: '/portal/payments'
- Exact errors:
  - 'Only admins can record payments.'
  - 'Enter an amount above zero.'
  - 'This charge is already paid in full.'
  - 'That is more than the ৳500 due.' (amount via `format_bdt`)
  - 'The payment date cannot be in the future.'

**`void_payment(p_payment_id uuid, p_reason text) → payments`**
- Admin only.
- Errors:
  - 'Say why this payment is being voided.' (reason under 5 characters after trimming)
  - 'This payment is already voided.'

**`assign_membership(p_member_id uuid, p_plan_id uuid, p_start_date date, p_price numeric default null, p_charge_joining_fee boolean default false) → memberships`**
- Admin only. Price defaults to the plan price. End date = start + months − 1 day.
- Overlap error: 'This member already has a membership until 31 Mar 2026. Start the new one on 1 Apr 2026 or later.' Dates are formatted `to_char(d,'FMDD Mon YYYY')`.
- Creates a `membership` charge:
  - description: `plan_name || ' membership'`
  - `period_month`: the first day of the start month
  - `due_date`: the start date
- When asked, and when `site_settings.joining_fee > 0`, also creates a `joining` charge described 'Joining fee'.

**`assign_workout(p_member_id uuid, p_plan_id uuid, p_trainer_id uuid default null, p_start_date date default dhaka_today(), p_end_date date default null, p_notes text default null) → workout_assignments`**
- Staff only. Deactivates the member's current active assignment in the same transaction.

**`check_in(p_member_id uuid, p_method text default 'manual') → attendance`**
- Staff only.
- First closes this member's open visits from earlier dates, setting `check_out_at = check_in_at` and `auto_closed = true`.
- A member may check in again after checking out on the same day.
- Errors:
  - 'This member is archived.'
  - "This member's account is suspended." / "…is inactive."
  - 'Already checked in at 6:05 PM.' (Dhaka time)

**`check_out(p_member_id uuid) → attendance`**
- Staff only. Error: 'This member is not checked in.'

**`dashboard_stats() → jsonb`**
- Keys: `total_members`, `active_members`, `expired_members`, `new_members_month`, `today_attendance`, `inside_now`, `monthly_revenue`, `total_due`, `monthly_expenses`. The last three are null unless the caller is an admin.
- Definitions:
  - Total: not archived.
  - Active: not archived, with a membership that covers today.
  - Expired: not archived, with memberships, none of which covers today or later.
  - Revenue: non-voided payments whose `paid_on` falls in the current Dhaka month, plus `income` rows in that month.

**`refresh_expiry_notifications() → int`** (returns the number of rows inserted)
- Memberships ending in 0–7 days get a `membership_expiring` notice.
- Memberships that ended 1–30 days ago with no later membership get a `membership_expired` notice.
- Each notice is written once for `recipient_role = 'admin'` and once for the member's login, if they have one.
- `dedupe_key`: `'expiring:'||membership_id||':admin'` and `…':member'`; the same pattern with `expired:`.
- Executable by admins and `service_role`.

**`dhaka_today()`**: also granted to `authenticated` (used by the tests).

**`handle_new_user()`**: an after-insert trigger on `auth.users` that creates the profile.
- Role from `raw_app_meta_data->>'role'` (default 'member').
- `full_name` from `raw_user_meta_data->>'full_name'`.

**Guard triggers**
- `members_self_update_guard`: a non-staff user may change only `phone, email, address, emergency_contact_name, emergency_contact_phone, photo_path` on their own row. Otherwise: 'You can only change your contact details.'
- `profiles_role_guard`: 'Only an admin can change roles.'

**Views** (all `security_invoker = true`)
- `charge_balances`: charge columns + `paid`, `balance`, and `status` ('paid' / 'partial' / 'due').
- `member_balances`: `member_id, total_charged, total_paid, total_due, oldest_due_month, last_paid_on`.
- `member_overview`: member columns + `trainer_name, current_plan_name, membership_start, membership_end, membership_state ('active'|'expiring'|'expired'|'none'), total_due`.

**RLS matrix (migration 3).** "Own" means `member_id = current_member_id()`.

| Table | anon | member | trainer | admin |
|---|---|---|---|---|
| profiles | – | select/update own | select/update own | all |
| members | – | select/update own (guarded) | select | all |
| trainers | public columns where `show_on_website and status='active'` | select | select | all |
| membership_plans | select where `is_active` | select | select | all |
| memberships | – | select own | select | all |
| charges | – | select own | – | all |
| payments | – | select own | – | select only (writes via functions) |
| expenses, income | – | – | – | all |
| attendance | – | select own | select (writes via functions) | all |
| exercises | – | select | all | all |
| workout_plans, workout_plan_items | select where the plan `is_public` | select | all | all |
| workout_assignments | – | select own | all | all |
| workout_logs | – | select/insert own | all | all |
| notifications | – | select/update own (`user_id = auth.uid()`) | own or `recipient_role='trainer'` | own or `recipient_role='admin'` |
| admin_activity_logs | – | – | insert own (`actor_id = auth.uid()`) | select, insert own |
| site_settings | select | select | select | select, update |
| testimonials, gallery_images | select where `is_published` | same | same | all |
| contact_messages | insert | insert | insert | select/update/delete |

Column grant for trainers:
```sql
revoke select on trainers from anon;
grant select (id, full_name, specialization, experience_years, bio, photo_url, sort_order) on trainers to anon;
```
Public queries always name their columns, so they never hit columns anon cannot read.

**Storage (migration 4)**
- Bucket `public-media`:
  - public, 5 MB limit
  - types `image/jpeg, image/png, image/webp`
  - only admins (`is_admin()`) can write
- Bucket `member-photos`:
  - private, same limits
  - object path `<member_id>/<uuid>.<ext>`
  - read: staff (`is_staff()`), or the member when the first folder equals `current_member_id()::text`
  - write: admins, or the member into their own folder

**Defaults (migration 5; this also runs in production)**
- The `site_settings` row with id 1:
  - sample contact details, with `contact_is_sample = true`
  - `joining_fee` 1000
  - starter copy for hero, about, mission, vision and philosophy, written around drug-free training
- The four plans: '1 Month', '3 Months', '6 Months', '12 Months', at the sample prices with `price_confirmed = false`. '6 Months' is `is_featured`.
- 24 exercises, 3 per category, with `image_url = '/images/exercises/<category>.webp'`.
- 12 gallery rows, `/images/gallery/g01.webp` to `g12.webp`.

**Seed (local only; never run in production)**
- **Logins:** the three demo users, inserted into `auth.users` and `auth.identities`:
  - password: `extensions.crypt(pw, extensions.gen_salt('bf'))`
  - token columns: `''`
  - role: in `raw_app_meta_data`
- **Trainers:** four fictional ones (Sajid Rahman, Tahmina Akter, Rezaul Karim, Imtiaz Hossain) with photos at `/images/trainers/<firstname>.webp`. The trainer login is linked to Sajid.
- **Members:** 24 with Bangladeshi names, joined over the last 14 months. `setseed(0.42)` keeps them deterministic.
- **Memberships:** created through `assign_membership`.
- **Payments:** created through `record_payment`, after `set_config('request.jwt.claims', '{"sub":"<admin id>","role":"authenticated"}', true)`. They mix paid, partial and unpaid charges.
- **Activity:** attendance for the last 60 days, monthly expenses (rent, electricity, salaries, maintenance), and some other income.
- **Workouts:** 3 plans (one `is_public`) with items and assignments.
- **Testimonials:** 4 with `is_sample = true`.

**Steps**

- [ ] **Step 1: Build the DB test harness**
  - `tests/db/global-setup.ts` runs `npx supabase status -o json` and sets `SUPABASE_TEST_URL`, `SUPABASE_TEST_ANON_KEY` and `SUPABASE_TEST_SERVICE_KEY` in `process.env`. If Supabase isn't running it throws 'Local Supabase is not running. Run npx supabase start.'
  - `vitest.db.config.ts`: node environment, include `tests/db/**/*.test.ts`, `fileParallelism: false`, `globalSetup`, `@` alias.
  - `tests/db/helpers.ts` exports:
    - `serviceClient()`
    - `signedIn(email, password)`
    - `DEMO` (the three logins)
    - `newMember(overrides?) → { id, member_code }`: uses the service client, with a random phone `017` + 8 digits
    - `newCharge(memberId, amount) → string`: uses the service client, kind 'other', `period_month` = first day of the current month

- [ ] **Step 2: Write the failing tests**

`payments.test.ts` (runs as `DEMO.admin` unless noted):
```ts
it("records a partial payment and keeps the balance")
// 1500 charge, pay 1000 → balance_after 500, paid_before 0, charge_amount 1500; charge_balances status 'partial', balance 500
it("rejects a payment above the balance")
// then 600 → error.message === 'That is more than the ৳500 due.'
it("settles the charge with the remaining 500")
// 500 → balance_after 0, status 'paid'; first row still amount 1000, balance_after 500
it("names transactions NFG-TXN-date-sequence")
// /^NFG-TXN-\d{8}-\d{5,}$/
it("concurrent payments cannot over-pay a charge")
// Promise.all of two 1000 payments on a 1500 charge → exactly one ok; non-voided sum 1000
it("rejects future payment dates")
// paid_on tomorrow → 'The payment date cannot be in the future.'
it("lets nobody edit or delete a payment")
// admin update → 0 rows changed and amount unchanged;
// service-role update → 'Payments cannot be edited. Void the payment and record a new one.';
// service-role delete → 'Payments cannot be deleted. Void the payment instead.'
it("voids a payment, keeps the row and drops it from the balance")
// reason 'Entered twice' → voided_at set, balance back up;
// void again → 'This payment is already voided.'; reason 'oops' → 'Say why this payment is being voided.'
it("only admins record payments")
// DEMO.trainer → 'Only admins can record payments.'
it("tells the member their payment was received")
// pay on a charge of NFG-0001 → notification kind 'payment_received' for the member's login
it("dashboard_stats excludes voided payments")
// monthly_revenue drops by the voided amount; as trainer, monthly_revenue is null
it("dhaka_today matches todayInDhaka")
```

`members.test.ts`:
```ts
it("gives a new member the next NFG code")              // /^NFG-\d{4,}$/; a second member gets a higher number
it("assign_membership creates the membership and its charge")
// '3 Months', start 2026-03-15 → end '2026-06-14'; charge kind 'membership', amount = plan price, period_month '2026-03-01'
it("ends memberships on the same day as the app")       // ('2026-01-31',1) and ('2026-03-01',12): DB end === membershipEnd(start, months)
it("rejects an overlapping membership")
// /^This member already has a membership until .+\. Start the new one on .+ or later\.$/
it("adds the joining fee charge when asked")            // kind 'joining', amount 1000
it("keeps members with payment history from being deleted") // admin delete → error.code '23503'
```

`access.test.ts`:
```ts
it("a member reads only their own rows")
// members → 1 row (own); payments/charges/attendance → every member_id is own; filtering by another member's id → []
it("a member cannot read finance")                      // expenses, income → []
it("a member can change their phone but not their fee") // phone ok; monthly_fee → 'You can only change your contact details.'
it("a member cannot make themselves admin")             // profiles.role → 'Only an admin can change roles.'
it("a trainer reads members but not money")             // members > 0 rows; payments, charges, expenses, income → []
it("a trainer can check a member in")                   // rpc check_in ok
it("visitors see only public data")
// anon: trainers select('*') → error; public columns → only show_on_website + active;
// members, payments → []; contact_messages insert ok, select → []
```

`attendance.test.ts`:
```ts
it("checks a member in and out")
it("rejects a second check-in while inside")      // /^Already checked in at \d{1,2}:\d{2} (AM|PM)\.$/
it("rejects check-out when not inside")           // 'This member is not checked in.'
it("closes a visit left open on an earlier day")  // service inserts an open visit dated yesterday → check_in → old row auto_closed, check_out_at = check_in_at
it("refuses archived members")                    // 'This member is archived.'
```

`notifications.test.ts`:
```ts
it("creates expiry notices once")
// membership ending in 3 days; refresh → rows for the 'admin' role and the member's login; second refresh adds none for it
```

`storage.test.ts`:
```ts
it("a member uploads only into their own folder")  // `${ownId}/a.png` ok; `${otherId}/a.png` → error
it("a member cannot read another member's photo")  // service uploads `${otherId}/x.png`; member download → error
```

- [ ] **Step 3: Run the tests and watch them fail**
  - Run: `npx supabase db reset` (migration 1 only), then `npm run test:db`.
  - Expected: FAIL because functions are missing (e.g. "Could not find the function public.record_payment"), not because of connection errors.

- [ ] **Step 4: Write migrations 2–5 and `seed.sql`** to match the interfaces above.

- [ ] **Step 5: Run everything**
  - `npx supabase db reset` → "Finished supabase db reset".
  - `npm run test:db` → all pass.
  - `npm run db:types` → the generated types include `record_payment`.
  - `npm run typecheck` → 0 errors.
  - `npm run test` → green.

- [ ] **Step 6: Commit**
  - Run: `git add .gitattributes supabase vitest.db.config.ts tests/db src/lib/supabase/database.types.ts`
  - Commit message: "Add database functions, RLS, storage, defaults and seed with DB tests"
  - Record these rulings in the ledger:
    - The assigned trainer is stored as `members.trainer_id`; there is no `trainer_members` table.
    - Voiding is the only correction to a payment.
    - Age is stored as an int.
    - Members with payment history can be archived but not deleted.
    - Public programs come from `workout_plans.is_public`.
    - A member may check in again after checking out on the same day.
    - Auto-closed visits record no duration.

---

### Task 4: Supabase clients, sign-in, route protection, activity log

**Files:**
- Create the Supabase setup: `src/lib/env.ts`, `src/lib/supabase/{server,client,public,admin,proxy}.ts`, `src/proxy.ts`.
- Create access control: `src/lib/auth/access.ts` and `access.test.ts`, `src/lib/auth/session.ts`.
- Create shared action helpers: `src/lib/actions.ts` and `actions.test.ts`, `src/lib/activity.ts`.
- Create the sign-in pages: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/actions.ts`, `src/components/auth/login-form.tsx`, `src/app/portal/login/page.tsx`.

**Interfaces**

- **Consumes:** `Database` from `database.types.ts` (Task 3); `siteUrl()`.

**Produces: types and clients**
- `type AppRole = "admin" | "trainer" | "member"`.
- `createClient(): Promise<SupabaseClient<Database>>`: in server.ts; reads cookies; acts as the signed-in user.
- `createBrowserClient()`: in client.ts.
- `createPublicClient()`: in public.ts. No cookies, anon key. Only for `'use cache'` reads and anonymous inserts.
- `createAdminClient()`: in admin.ts, which imports `server-only`; uses the service key. Only for `auth.admin.*` calls and the cron route.
- `updateSession(request: NextRequest): Promise<{ response: NextResponse; userId: string | null }>`.

**Produces: navigation and access rules**
- `ADMIN_NAV: Array<{ href: string; label: string; icon: LucideIcon; roles: AppRole[] }>`. The spec's sidebar, in order:

  | Label | Route | Trainer can see |
  |---|---|---|
  | Overview | `/admin` | yes |
  | Members | `/admin/members` | yes |
  | Membership Plans | `/admin/plans` | no |
  | Payments | `/admin/payments` | no |
  | Due Management | `/admin/dues` | no |
  | Attendance | `/admin/attendance` | yes |
  | Trainers | `/admin/trainers` | yes |
  | Workout Management | `/admin/workouts` | yes |
  | Income & Expenses | `/admin/finance` | no |
  | Reports | `/admin/reports` | no |
  | Website Settings | `/admin/settings` | no |
  | Admin Profile | `/admin/profile` | yes |

  Logout is a button, not a route. Admins see every item.
- `EXTRA_ADMIN_ROUTES = [{ href: "/admin/activity", roles: ["admin"] }]`. This route is not in the sidebar; it is linked from Admin Profile.
- `canAccess(role: AppRole | null, pathname: string): boolean`. Uses longest-prefix matching on whole path segments, so `/administrator` does not count as `/admin`.
- `homeFor(role: AppRole): "/admin" | "/portal"`.
- `safeNext(next: string | null, role: AppRole): string`. Accepts only relative paths the role can access; anything else falls back to `homeFor(role)`.

**Produces: sessions and actions**
- `type Session = { userId: string; role: AppRole; fullName: string; memberId: string | null; trainerId: string | null }`.
- `getSession(): Promise<Session | null>`, wrapped in React `cache`.
- `requireRole(roles: AppRole[], loginPath?: "/login" | "/portal/login"): Promise<Session>`. With no session it redirects to the login page; with the wrong role it redirects to `homeFor(role)`.
- `requireActionRole(roles: AppRole[]): Promise<Session | null>`.
- `type ActionResult<T = void> = { ok: true; data?: T; message?: string } | { ok: false; error: string; fieldErrors?: Record<string, string> }`.
- `INITIAL_RESULT: ActionResult`.
- `FORBIDDEN = "You don't have permission to do that."`.
- `dbErrorMessage(error: { code?: string; message: string }): string`.
- `logActivity(action: string, entity?: { type: string; id: string }, details?: Record<string, unknown>): Promise<void>`. Never throws.
- `signIn(prev: ActionResult, form: FormData): Promise<ActionResult>`. Fields: `email`, `password`, `next`, `audience` ('staff' or 'member').
- `signOut(): Promise<void>`.

**Steps**

- [ ] **Step 1: Write the failing tests**

`src/lib/auth/access.test.ts`:
```ts
expect(canAccess("admin", "/admin/payments")).toBe(true)
// for every ADMIN_NAV item: canAccess("admin", item.href) === true; canAccess("admin", "/admin/activity") === true
// trainer true:  "/admin", "/admin/members", "/admin/members/abc/edit", "/admin/attendance/scan",
//                "/admin/workouts/plans", "/admin/trainers", "/admin/profile"
// trainer false: "/admin/payments", "/admin/dues", "/admin/finance", "/admin/reports",
//                "/admin/settings", "/admin/activity", "/admin/plans"
// member: "/admin" false, "/portal" true, "/portal/payments" true
// null:   "/admin" false, "/portal" false, "/portal/login" true, "/" true, "/membership" true, "/administrator" true
expect(safeNext("//evil.example", "admin")).toBe("/admin")
expect(safeNext("https://evil.example", "admin")).toBe("/admin")
expect(safeNext("/admin/payments", "trainer")).toBe("/admin")
expect(safeNext("/admin/members?q=1", "admin")).toBe("/admin/members?q=1")
expect(safeNext("/admin", "member")).toBe("/portal")
```

`src/lib/actions.test.ts`:
```ts
expect(dbErrorMessage({ code: "P0001", message: "This charge is already paid in full." })).toBe("This charge is already paid in full.")
expect(dbErrorMessage({ code: "23505", message: "duplicate key" })).toBe("That already exists.")
expect(dbErrorMessage({ code: "23503", message: "fk" })).toBe("This record is still linked to other records.")
expect(dbErrorMessage({ code: "42501", message: "rls" })).toBe(FORBIDDEN)
expect(dbErrorMessage({ code: "XX000", message: "boom" })).toBe("Something went wrong. Try again.")
```

- [ ] **Step 2: Run them and watch them fail**
  - Run: `npx vitest run src/lib/auth src/lib/actions.test.ts`
  - Expected: FAIL, because the modules don't exist yet.

- [ ] **Step 3: Implement `access.ts` and `actions.ts`, then the clients, session, proxy and login pages**
  - **`src/proxy.ts`:**
    - Refreshes the session on every matched request.
    - A signed-out request to `/admin/**` goes to `/login?next=<path>`.
    - A signed-out request to `/portal/**` (except `/portal/login`) goes to `/portal/login?next=<path>`.
    - Role checks happen in the layouts via `requireRole`; the proxy is only the first, optimistic check.
    - The matcher skips `_next/static`, `_next/image`, `images/`, `favicon.ico`, `robots.txt` and `sitemap.xml`.
  - **Staff login page:**
    - Layout: photo on the left half (`images.login` from Task 5; until Task 5 lands, a plain `coal` panel), form on the right.
    - A member who signs in here is sent to `/portal`.
    - Wrong credentials show: "Email or password is incorrect."

- [ ] **Step 4: Verify**
  - `npm run test` and `npm run typecheck` → green.
  - With Supabase running, start `npm run dev` and sign in as each demo user:
    - admin → `/admin` (a placeholder page is fine)
    - member → `/portal`
    - signed-out visit to `/admin` → `/login?next=%2Fadmin`

- [ ] **Step 5: Commit** "Add Supabase clients, sign-in, route protection and activity log".

---

### Task 5: Curated photography

**Files:**
- Create the image pipeline: `scripts/image-sources.json`, `scripts/fetch-images.mjs`, `public/images/**`.
- Create the manifest: `src/content/images.ts` and `images.test.ts`.
- Create the fallback component: `src/components/site/smart-image.tsx` and `smart-image.test.tsx`.
- Create the credits page: `docs/image-credits.md`.

**Interfaces**

- **Produces:**
  - `type SiteImage = { src: string; alt: string; width: number; height: number; credit: { name: string; url: string }; position?: string }`.
  - `type FacilityKey = "strength" | "weightlifting" | "cardio" | "free-weights" | "personal-training" | "lockers"`.
  - `images`, with these slots:
    - `hero`
    - `about: [SiteImage, SiteImage]`
    - `whyUs`
    - `facilities: Record<FacilityKey, SiteImage>`
    - `plans`, `trainersBand`
    - `programs: SiteImage[]` (fallbacks for programs that have no image)
    - `testimonials`, `contact`, `login`
    - `og` (1200×630 JPEG)
    - `fallback`
  - `allImages(): SiteImage[]`.
  - The files Task 3's data points to:
    - `/images/trainers/{sajid,tahmina,rezaul,imtiaz}.webp`
    - `/images/exercises/{chest,back,shoulder,biceps,triceps,legs,abs,cardio}.webp`
    - `/images/gallery/g01.webp` … `g12.webp`
  - `SmartImage(props: ImageProps & { fallbackSrc?: string })`: a client component that, on a load error, switches once to `fallbackSrc ?? images.fallback.src`.

**Steps**

- [ ] **Step 1: Write the failing tests**
  - `images.test.ts` checks every entry in `allImages()` plus the Task 3 data paths:
    - the file exists under `public/`
    - its header is `RIFF....WEBP` (JPEG `FF D8` for og)
    - size is between 10 KB and 450 KB
    - alt text is at least 8 characters and doesn't start with "image of" or "photo of"
    - credit name and URL are filled in
    - no `src` is used twice, except `images.fallback`
  - `smart-image.test.tsx`:
    - render `<SmartImage src="/missing.webp" alt="x" width={10} height={10} />`
    - fire `error` on the img → `src` contains `fallback`
    - fire `error` again → still the fallback, no loop

- [ ] **Step 2: Run them and watch them fail**
  - Run: `npx vitest run src/content src/components/site/smart-image.test.tsx`
  - Expected: FAIL.

- [ ] **Step 3: Choose the photos and fetch them**
  - **Search:** for each subject, query Unsplash with `https://unsplash.com/napi/search/photos?query=<q>&per_page=20`, look at the thumbnails, and record the chosen id, alt text, photographer and focal position in `scripts/image-sources.json`.
  - **Subjects:**
    - a dark gym interior for the hero (landscape, with empty space bottom-left)
    - deadlift, squat rack, cardio row, dumbbell rack, coach with client, locker room, chalked hands
    - four trainer portraits (2 women, 2 men, vertical, in a gym)
    - 8 exercise-category shots
    - 12 gallery shots: interior, training, equipment, trainers, members
  - **Reject:** grinning stock poses, neon, bodybuilding-stage shots (the brand is drug-free training), and visible brand logos.
  - **`fetch-images.mjs`:**
    - Downloads `https://images.unsplash.com/photo-<id>?w=<w>&q=70&fm=webp&fit=crop&crop=entropy`, adding `&h=` when a slot has a fixed ratio.
    - Saves into a fresh temporary directory, checks the file header and size, then copies to `public/images/<group>/<name>.webp`.
    - Writes `docs/image-credits.md`.
  - **Widths:**
    - hero: 2400
    - section photos: 1600
    - portraits: 900×1200
    - gallery: 1200
    - exercises: 800×600
    - og: 1200×630 (JPEG)
  - **Manifest:** fill `src/content/images.ts` with the real width and height of each file.

- [ ] **Step 4: Verify**
  - Tests PASS.
  - Open every picture once and replace any that is off-subject.

- [ ] **Step 5: Commit** "Add curated, credited site photography with a fallback image".

---

### Task 6: Public shell and homepage

**Files:**
- Create routes: `src/app/(site)/layout.tsx`, `src/app/(site)/page.tsx`, `src/app/(site)/error.tsx`, `src/app/not-found.tsx`, `src/app/global-error.tsx`.
- Delete the placeholder: `src/app/page.tsx`.
- Create the shell: `src/components/site/{header,mobile-nav,footer}.tsx`.
- Create the homepage sections in `src/components/site/sections/`: `hero`, `about-split`, `why-us`, `facilities-mosaic`, `plans-table`, `trainers-row`, `programs-list`, `gallery-strip`, `testimonials-band`, `contact-strip` (all `.tsx`).
- Create data and content: `src/lib/data/public.ts`, `src/lib/data/tags.ts`, `src/content/site.ts`.
- Create the screenshot script: `scripts/screenshot.mjs`.
- Tests: `src/components/site/footer.test.tsx`, `src/components/site/sections/plans-table.test.tsx`, `src/components/site/credit-placement.test.ts`.

**Interfaces**

- **Consumes:** `images`, `SmartImage` (Task 5); `createPublicClient` (Task 4); `formatBDT`, `DEVELOPER_CREDIT`, `siteUrl`.

**Produces: data readers**
- `TAGS = { settings: "settings", plans: "plans", trainers: "trainers", testimonials: "testimonials", gallery: "gallery", programs: "programs" } as const`.
- Readers in `src/lib/data/public.ts`. Each is `'use cache'` with `cacheTag(TAGS.x)` and `cacheLife("hours")`. They throw on a Supabase error and never fall back to hardcoded data.

  | Reader | Returns |
  |---|---|
  | `getSiteSettings()` | `Promise<SiteSettings>`, where `SiteSettings = Database["public"]["Tables"]["site_settings"]["Row"]` |
  | `getActivePlans()` | `Promise<PublicPlan[]>`: `id, name, duration_months, price, price_confirmed, benefits, description, is_featured`, ordered by `sort_order, duration_months` |
  | `getPublicTrainers()` | `Promise<PublicTrainer[]>`: the anon-granted columns |
  | `getTestimonials()` | `Promise<PublicTestimonial[]>`: `id, author_name, author_detail, quote, is_sample` |
  | `getGallery(category?: GalleryCategory)` | `Promise<PublicGalleryImage[]>` |
  | `getPublicPrograms()` | `Promise<PublicProgram[]>`: public workout plans with `summary, level, image_url, daysPerWeek` |

**Produces: components and content**
- `PlansTable({ plans }: { plans: PublicPlan[] })`, reused on `/membership`.
- `SiteFooter({ settings }: { settings: SiteSettings })`: presentational, renders the credit from `DEVELOPER_CREDIT`.
- `src/content/site.ts`:
  - `NAV`: Home, About, Facilities, Membership, Trainers, Programs, Gallery, Contact.
  - `FACILITIES: Array<{ key: FacilityKey; title: string; body: string }>`, using the spec's exact titles: Strength Training, Weightlifting, Cardio Zone, Free Weights, Personal Training, Locker Facilities.
  - `WHY_US: Array<{ title: string; body: string }>`: 4 points written around drug-free coaching.
- `scripts/screenshot.mjs <path> <name> [--as admin|trainer|member]`:
  - Signs in through the login form when `--as` is given.
  - Saves full-page shots at 1440 and 390 wide to `.superpowers/shots/<name>-<width>.png`.
  - Needs `npx playwright install chromium` (about 150 MB on C:).

**Steps**

- [ ] **Step 1: Write the failing tests**

`footer.test.tsx`:
```ts
const footer = render(<SiteFooter settings={fixtureSettings} />).container.querySelector("footer")!
expect(footer.lastElementChild!.textContent!.trim()).toBe("Developed by SafeTechiT")
const link = within(footer).getByRole("link", { name: "SafeTechiT" })
expect(link).toHaveAttribute("href", "https://www.facebook.com/SafeTechiTbd")
expect(link).toHaveAttribute("target", "_blank")
expect(link.getAttribute("rel")).toContain("noopener")
expect(footer.lastElementChild!.contains(link)).toBe(true)
expect(footer.textContent!.match(/SafeTechiT/g)).toHaveLength(1)
```

`plans-table.test.tsx`:
```ts
// unconfirmed plan priced 1500 → text "৳1,500" and "Sample price"
// confirmed plan → no "Sample price"
// featured plan → text "Recommended"
// Join Now link → href "/contact?plan=<id>"
// [] → "Membership plans will be listed here soon."
```

`credit-placement.test.ts`:
- Read every `src/**/*.{ts,tsx}` file except tests.
- The files that contain "SafeTechiT" must equal exactly `["src/lib/site.ts"]`. The footer imports the constant, so the string never appears in other files.

- [ ] **Step 2: Run them and watch them fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Header:** `ink/90` with backdrop blur, sits over the hero on `/`.
  - **Mobile nav:** a full-screen native `<dialog>` with large condensed links. It closes on navigation and on Escape.
  - **Homepage order:**
    1. Hero
    2. About
    3. Why Choose Us
    4. Facilities
    5. Plans
    6. Trainers
    7. Programs
    8. Gallery strip (8 images, linking to `/gallery`)
    9. Testimonials (hidden when there are none; sample ones show a "Sample" tag)
    10. Contact strip
    11. Footer
  - **Hero:**
    - brand line "NATURAL FITNESS GYM"
    - h1 lines "BUILD YOUR BODY." / "TRANSFORM YOUR LIFE." with `.rise-line`
    - `settings.hero_subtext`
    - buttons "Join Now" (`/contact`) and "Explore Membership" (`/membership`)
  - **Data:** the page loads all readers in parallel with `Promise.all`.

- [ ] **Step 4: Verify**
  - Tests PASS.
  - With Supabase running, `npm run build` exits 0.
  - Take screenshots of `/` at 1440 and 390 wide and look at both. Fix anything on the design system's Avoid list.

- [ ] **Step 5: Commit** "Add public site shell, footer credit and homepage".

---

### Task 7: Other public pages, contact form, SEO

**Files:**
- Create the pages: `src/app/(site)/{about,facilities,membership,trainers,programs,gallery,contact}/page.tsx`.
- Create the contact action: `src/app/(site)/contact/actions.ts`.
- Create components: `src/components/site/{page-header,gallery-grid,lightbox,contact-form,json-ld}.tsx`.
- Create helpers with tests: `src/lib/lightbox.ts` and test, `src/lib/seo.ts` and test.
- Create SEO routes: `src/app/sitemap.ts`, `src/app/robots.ts`.

**Interfaces**

- **Consumes:** the Task 6 readers and `PlansTable`; `contactSchema`; `ActionResult`.
- **Produces:**
  - `stepIndex(current: number, delta: number, length: number): number`. Wraps around; returns 0 when length is 0.
  - `toE164BD(phone: string): string`. `"01711223344"` → `"+8801711223344"`.
  - `buildGymJsonLd(settings: SiteSettings, url: string): Record<string, unknown>`.
  - `sendContactMessage(prev: ActionResult, form: FormData): Promise<ActionResult>`:
    - validates with `contactSchema`
    - if the hidden honeypot field `website` is filled, returns `{ ok: true }` without inserting
    - otherwise inserts through `createPublicClient()`
    - success message: "Message sent. The front desk will reply soon."
  - `PageHeader({ title, intro, image }: { title: string; intro?: string; image: SiteImage })`.
  - The contact page reads `?plan=<id>` and pre-fills the message with "I'd like to join on the 3 Months plan."

**Steps**

- [ ] **Step 1: Write the failing tests**
  - `lightbox.test.ts`:
    - `stepIndex(0,-1,5)` → 4
    - `stepIndex(4,1,5)` → 0
    - `stepIndex(2,1,5)` → 3
    - `stepIndex(0,1,0)` → 0
  - `seo.test.ts`:
    - `@type` is "ExerciseGym" and `name` is "Natural Fitness Gym"
    - `contact_is_sample: true` → no `telephone`, `email` or `address` keys
    - otherwise `telephone` is "+8801711223344"
    - `sameAs` lists only social URLs that are filled in
    - `toE164BD("01711223344")` → "+8801711223344"

- [ ] **Step 2: Run them and watch them fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Metadata:** every page exports `metadata` with its own title and description.
  - **Gallery:**
    - category filter as server-rendered `?category=` links
    - lightbox: arrow keys, Escape, swipe, and focus returns to the thumbnail on close
  - **Contact form:** uses `useActionState` and shows errors inline under each field.
  - **Map:** an iframe of `https://www.google.com/maps?q=<encoded map_query>&output=embed`, titled "Map to Natural Fitness Gym".
  - **JSON-LD:** rendered in the `(site)` layout.
  - **`sitemap.ts`:** the 8 routes, built with `siteUrl()`.
  - **`robots.ts`:** disallows `/admin`, `/portal`, `/api`, `/receipts` and `/login`.

- [ ] **Step 4: Verify**
  - Tests PASS and the build passes.
  - Screenshot all seven pages at both widths and review them.
  - Submit the contact form in dev, then confirm the row exists in `contact_messages`.

- [ ] **Step 5: Commit** "Add public pages, contact form, gallery lightbox and SEO".

---

### Task 8: Admin shell and overview

**Files:**
- Create routes: `src/app/admin/{layout,loading,error,page}.tsx`.
- Create components: `src/components/admin/{sidebar,topbar,admin-page,stat-card}.tsx` and `src/components/admin/charts/{revenue-chart,plan-mix-chart}.tsx`.
- Create data and helpers: `src/lib/data/admin/overview.ts`, `src/lib/charts/revenue.ts` and `revenue.test.ts`.

**Interfaces**

- **Consumes:** `requireRole`, `ADMIN_NAV`, `signOut` (Task 4); `groupByPeriod`, `FinanceInput` (Task 2).
- **Produces:**
  - `AdminPage({ title, description?, actions?, children })`: the page wrapper every admin page uses.
  - `StatCard({ label, value, hint?, tone? })`.
  - `buildRevenueSeries(input: FinanceInput, endMonth: string, months: number): Array<{ month: string; label: string; income: number; expenses: number; net: number }>`, where `month` is "YYYY-MM" and `label` is "Mar".
  - `getOverview(session: Session): Promise<Overview>`. The overview contains:
    - `stats`
    - `revenue` (null for trainers)
    - `planMix: { plan: string; members: number }[]`
    - `recentPayments` (null for trainers)
    - `recentMembers`
    - `expiring`
  - If `next build` flags the cookie-reading layout as blocking, apply the fix the Cache Components guide gives. Do not turn off `cacheComponents`.

**Steps**

- [ ] **Step 1: Write the failing test** (`revenue.test.ts`)
```ts
const s = buildRevenueSeries({
  payments: [{ amount: 1500, date: "2026-03-05", kind: "membership" },
             { amount: 900, date: "2026-03-06", kind: "membership", voided_at: "2026-03-07T00:00:00Z" }],
  income: [{ amount: 300, date: "2026-01-10", category: "day_pass" }],
  expenses: [{ amount: 500, date: "2026-02-01", category: "rent" }],
}, "2026-03-01", 12)
expect(s).toHaveLength(12)
expect(s[0].month).toBe("2025-04"); expect(s[11].month).toBe("2026-03")
expect(s[11]).toMatchObject({ income: 1500, expenses: 0, net: 1500, label: "Mar" })
expect(s[10]).toMatchObject({ income: 0, expenses: 500, net: -500 })
expect(s[9].income).toBe(300)
expect(s[3]).toMatchObject({ income: 0, expenses: 0, net: 0 })
```

- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.

- [ ] **Step 3: Implement.** Load the `dataviz` skill before writing any chart code.
  - **Sidebar:**
    - shows `ADMIN_NAV` filtered by role
    - the active item has a red bar
    - becomes a drawer below 1024px
  - **Topbar:** page title, a slot for the notifications bell (filled in Task 13), and a user menu with Logout.
  - **Stat cards:**
    - Total members, Active, Expired, New this month, Today's attendance
    - Monthly revenue, Total due, Monthly expenses (these three are admin only)
  - **Charts:**
    - revenue: 12 months of income vs expense bars, with a net line
    - plan mix: horizontal bars
  - **Lists:** recent payments (8), new registrations (8), and memberships expiring within 14 days.
  - **Loading:** each block has its own `<Suspense fallback={<PanelSkeleton />}>`.
  - **Empty state example:** "No payments yet. Record one from a member's page."

- [ ] **Step 4: Verify**
  - Tests PASS and the build passes.
  - Screenshot `/admin` as admin and as trainer, at both widths. Confirm the trainer sees no money cards.

- [ ] **Step 5: Commit** "Add admin shell and overview dashboard".

---

### Task 9: Members, plans, memberships, member logins

**Files:**
- Create member routes: `src/app/admin/members/{page,new/page,[id]/page,[id]/edit/page}.tsx` and `src/app/admin/members/actions.ts`.
- Create member components in `src/components/admin/`: `member-form`, `member-filters`, `pagination`, `assign-membership-dialog`, `member-login-dialog`, `confirm-button` (all `.tsx`).
- Create plan routes: `src/app/admin/plans/page.tsx`, `src/app/admin/plans/actions.ts`, `src/components/admin/plan-form.tsx`.
- Create data and helpers:
  - `src/lib/data/admin/members.ts`
  - `src/lib/data/admin/list-params.ts` and test
  - `src/lib/uploads.ts` and test
  - `src/lib/data/member-photo.ts`

**Interfaces**

- **Consumes:** `requireActionRole`, `ActionResult`, `dbErrorMessage`, `logActivity`, `createAdminClient` (Task 4); `memberSchema`, `planSchema`, `assignMembershipSchema`, `looksLikeMemberCode`, `nextStartDate` (Task 2); `assign_membership` and `member_overview` (Task 3); `TAGS`.

**Produces: list helpers**
- `type SearchParams = Record<string, string | string[] | undefined>`.
- `parseListParams<S extends string>(sp: SearchParams, opts: { sorts: readonly S[]; defaultSort: S; pageSize?: number }): { q: string; sort: S; page: number; pageSize: number; get(key: string): string | undefined }`. Shared by the members, payments, dues, attendance history and activity lists.
- `type MemberFilter = { status: "all" | "active" | "expiring" | "expired" | "none" | "archived"; gender?: Gender; planId?: string; trainerId?: string }`.
- `parseMemberFilter(sp: SearchParams): MemberFilter`.
- `listMembers(params, filter): Promise<{ rows: MemberRow[]; total: number }>`:
  - reads `member_overview` with `count: "exact"` and `.range()`
  - search: if `looksLikeMemberCode(q)` matches, look up by `member_code`; if `q` is all digits, `phone ilike`; otherwise `full_name ilike`
  - sorts: `newest`, `name`, `code`, `expiry` (nulls last), `due` (descending)

**Produces: member data and uploads**
- `getMember(id: string): Promise<MemberDetail | null>`: the member, their memberships, `charge_balances`, the last 20 payments, the last 30 visits, and the active workout.
- `validateImageUpload(file: File): Promise<{ ok: true; ext: "jpg" | "png" | "webp"; contentType: string } | { ok: false; error: string }>`. Checks the file's actual bytes and a 5 MB limit.
- `memberPhotoUrl(path: string | null): Promise<string | null>`: a signed URL valid for 1 hour.

**Produces: member actions** (admin only; each logs activity and calls `revalidatePath`)

| Action | What it does |
|---|---|
| `createMember(prev, form)` | When `plan_id` is set, also calls `assign_membership`. Redirects to `/admin/members/<id>`. |
| `updateMember(id, prev, form)` | Saves the edit form. |
| `archiveMember(id)` / `restoreMember(id)` | Hides or restores the member; history is kept. |
| `deleteMember(id)` | Error code 23503 becomes "This member has payment history. Archive them instead." |
| `uploadMemberPhoto(id, prev, form)` | Saves to `<id>/<uuid>.<ext>` and removes the previous photo. |
| `assignMembership(memberId, prev, form)` | Calls `assign_membership`. |
| `createMemberLogin(memberId, prev, form)` | Email + password (at least 8 characters). See below. |
| `resetMemberPassword(memberId, prev, form)` | Sets a new password. |

`createMemberLogin` details:
- Calls `auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { role: "member" }, user_metadata: { full_name } })`.
- Then sets `members.user_id`.
- If linking fails, it deletes the auth user it just created.

**Produces: plan actions** (each calls `updateTag(TAGS.plans)`)
- `savePlan(id: string | null, prev, form)`. Ticking `confirm_price` sets `price_confirmed = true`. Changing the price without ticking it leaves the flag false.
- `setPlanActive(id, active)`.
- `deletePlan(id)`. If the plan has memberships, it is hidden instead, with the message "This plan has members, so it was hidden instead of deleted."

**Steps**

- [ ] **Step 1: Write the failing tests**

`list-params.test.ts`:
```ts
const o = { sorts: ["newest", "name"] as const, defaultSort: "newest" as const }
// page: "0" → 1, "abc" → 1, "3" → 3, ["2","5"] → 2
// sort: "drop table" → "newest", "name" → "name"
// q: "  rahim  " → "rahim"; a 200-character q is cut to 80
// pageSize defaults to 20
// parseMemberFilter: {status:"bogus"} → "all"; {status:"expired"} → "expired"; {gender:"x"} → gender undefined
```

`uploads.test.ts` (builds `File`s from bytes):
```ts
// PNG header 89 50 4E 47 0D 0A 1A 0A → { ok: true, ext: "png" }
// JPEG FF D8 FF → "jpg"; "RIFF" + 4 bytes + "WEBP" → "webp"
// text bytes named photo.jpg with type image/jpeg → { ok: false, error: "Upload a JPG, PNG or WebP image." }
// a 6 MB PNG → { ok: false, error: "Photos must be 5 MB or smaller." }
// an empty file → { ok: false, error: "Choose a photo to upload." }
```

- [ ] **Step 2: Run them and watch them fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Members list:**
    - search by code, name or phone
    - filters: status chips, gender, plan, trainer
    - a sort select and pagination
    - columns: photo, code, name, phone, plan, expiry with a state badge, due (red when above 0), status
    - archived members are hidden unless the archived filter is chosen
  - **Member detail:**
    - tabs via `?tab=overview|billing|attendance|workout`
    - this task builds overview, memberships and charges; Tasks 10–12 fill the other tabs
    - "Assign membership" defaults the start date to `nextStartDate(currentEnd, today)`
  - **Destructive buttons:** `ConfirmButton` (native dialog), e.g. "Archive Rahim Uddin? They won't appear in lists; their history is kept."
  - **Plans page:**
    - four columns, each with price and a sample flag
    - benefits editor, one benefit per line
    - featured and active toggles

- [ ] **Step 4: Verify**
  - Tests PASS, `npm run test:db` PASS, and the build passes.
  - In dev, run through:
    1. Create a member on the 1 Month plan. The page shows an NFG code, the end date, and a ৳1,500 charge marked Due.
    2. Upload a PNG photo and see it shown.
    3. Upload a .txt renamed to .jpg and see the error.
    4. Create a login, then sign in with it in a private window. You land on `/portal`.

- [ ] **Step 5: Commit** "Add member management, membership plans and member logins".

---

### Task 10: Payments, receipts, voiding, dues

**Files:**
- Create payment and due routes: `src/app/admin/payments/{page.tsx,actions.ts}`, `src/app/admin/dues/page.tsx`.
- Create receipt routes: `src/app/receipts/[id]/page.tsx`, `src/app/api/receipts/[id]/pdf/route.ts`.
- Create admin components in `src/components/admin/`: `record-payment-dialog`, `void-payment-dialog`, `add-charge-dialog`, `charges-table`, `payments-table` (all `.tsx`).
- Create receipt components: `src/components/receipt/{receipt-view,print-button}.tsx`.
- Create data and helpers:
  - `src/lib/data/admin/payments.ts`
  - `src/lib/data/admin/dues.ts` and test
  - `src/lib/receipts/receipt.ts` and test
  - `src/lib/receipts/pdf.ts` and test
- Modify: `src/lib/format.ts` and `format.test.ts`.

**Interfaces**

- **Consumes:** `validatePaymentAmount`, `chargeStatus`, `CHARGE_STATUS_LABEL` (Task 2); `record_payment`, `void_payment`, `charge_balances`, `member_balances` (Task 3); `parseListParams` (Task 9).

**Produces: formatting and receipts**
- `formatBDTPlain(value: Money): string`: "BDT 1,500" or "BDT 1,500.50".
- `type PaymentStatus = "paid" | "partial" | "voided"`.
- `paymentStatus(p: { balance_after: Money; voided_at: string | null }): PaymentStatus`.
- `buildReceipt(row: ReceiptRow, settings: Pick<SiteSettings, "phone" | "email" | "address">): ReceiptView`.
  - `ReceiptRow` is the payment joined with the member (`member_code, full_name, phone`), the charge (`description, period_month, kind`) and the receiver's name.
  - `ReceiptView` has these fields:
    - transaction: `transactionCode, issuedOn, method, reference`
    - member: `memberCode, memberName, memberPhone`
    - charge: `description, periodLabel`
    - amounts (all numbers): `chargeAmount, paidBefore, amountPaid, balanceAfter`
    - status: `statusLabel` ("Paid in full" | "Partly paid" | "Voided"), `voidReason: string | null`
    - `receivedBy: string | null`
    - `gym: { phone, email, address }`
- `renderReceiptPdf(view: ReceiptView): Uint8Array`.

**Produces: lists**
- `listPayments(params, filter: { method?: PaymentMethod; status?: PaymentStatus; month?: string; from?: string; to?: string }): Promise<{ rows; total }>`.
- `monthlyCollection(month: string): Promise<{ total: number; count: number; byMethod: Record<PaymentMethod, number> }>`.
- `parseDueFilter(sp: SearchParams): { min?: number; max?: number; state?: "active" | "expiring" | "expired" }`. Swaps min and max if they're reversed, and drops negative values.
- `listDues(params, filter): Promise<{ rows: DueRow[]; total: number; sum: number }>`. Joins `member_balances` with `member_overview`, keeping rows where `total_due > 0`.

**Produces: actions** (admin only)
- `recordPayment(prev, form) → ActionResult<{ paymentId: string; transactionCode: string; balanceAfter: number }>`. Reads the charge's current balance, checks it with `validatePaymentAmount`, then calls the `record_payment` RPC.
- `voidPayment(prev, form)`.
- `addCharge(memberId, prev, form)`: kind 'other', with description, period month, amount and due date.

**Produces: receipt access**
- Receipts are readable by admins and the owning member. RLS hides everyone else's, which shows as `notFound()`.
- Receipts have no site footer and no developer credit.

**Steps**

- [ ] **Step 1: Write the failing tests**
  - `format.test.ts`:
    - `formatBDTPlain(1500)` → "BDT 1,500"
    - `formatBDTPlain(1500.5)` → "BDT 1,500.50"
  - `receipt.test.ts`:
    - charge 1500, paid_before 0, amount 1000, balance_after 500 → `amountPaid` 1000, `balanceAfter` 500, "Partly paid", `periodLabel` "March 2026"
    - paid_before 1000, amount 500, balance_after 0 → "Paid in full"
    - a voided row with reason "Entered twice" → "Voided", `voidReason` "Entered twice"
    - `paymentStatus({ balance_after: 0, voided_at: null })` → "paid"
    - `paymentStatus({ balance_after: 500, voided_at: null })` → "partial"
  - `receipts/pdf.test.ts`:
    - the first 5 bytes decode to "%PDF-"
    - the decoded text contains the transaction code and "BDT 500"
    - it does not contain "SafeTechiT"
  - `dues.test.ts`:
    - `parseDueFilter({ min: "900", max: "100" })` → `{ min: 100, max: 900 }`
    - `{ min: "-5" }` → min is undefined

- [ ] **Step 2: Run them and watch them fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Payments page:**
    - a summary strip for the month: total collected, split by method
    - filters: search (code, name, transaction), method, status, month
    - columns, in the spec's order: Transaction ID, Member ID, Member name, Payment date, Payment month, Total fee, Paid amount, Due amount, Method, Status
    - row actions: Receipt, Void
  - **Record payment dialog:**
    - choose the member, then one of their open charges (description and balance)
    - amount, pre-filled with the balance
    - method, date (no later than today), reference ("bKash/Nagad transaction ID" for those methods), note
    - on success: "Payment recorded. Balance ৳500." with a Print receipt link
  - **Member billing tab:**
    - charges with Paid / Partial / Due badges, and each charge's payments below it
    - voided payments are struck through with their reason
    - buttons: Add charge, Record payment
  - **Dues page:**
    - total outstanding at the top
    - filters: search, min/max amount, membership state
    - sort by amount due or oldest unpaid month
    - row actions: Record payment, and a link to the billing history
    - an "Expiry alerts" panel: memberships ending within 7 days, and ones that expired within the last 30
  - **Receipt page:**
    - a white paper layout on screen and in print
    - shows the gym's contact details, the member, the charge, the balance before and after, status, method, reference, and who received it
    - Print and Download PDF buttons, hidden when printing

- [ ] **Step 4: Verify**
  - Tests PASS, `test:db` PASS, and the build passes.
  - In dev, run the spec's example:
    1. A ৳1,500 charge. Pay ৳1,000 → Partial, ৳500 due.
    2. Pay ৳600 → "That is more than the ৳500 due."
    3. Pay ৳500 → Paid.
    4. Open both receipts and the PDF.
    5. Sign in as a different member and open the first receipt's URL → 404.

- [ ] **Step 5: Commit** "Add payments, receipts, voiding and due management".

---

### Task 11: Attendance

**Files:**
- Create routes: `src/app/admin/attendance/{page.tsx,actions.ts}`, `src/app/admin/attendance/scan/page.tsx`.
- Create components: `src/components/admin/{check-in-search,attendance-table,qr-scanner,member-qr}.tsx`.
- Create data and logic: `src/lib/data/admin/attendance.ts`, `src/lib/domain/attendance.ts` and test.

**Interfaces**

- **Consumes:** the `check_in` and `check_out` RPCs (Task 3); `looksLikeMemberCode`, `MembershipState`.
- **Produces:**
  - `monthlyAttendanceSummary(rows: Array<{ member_id: string; visit_date: string }>, month: string): { daily: Array<{ date: string; count: number }>; daysByMember: Record<string, number>; totalVisits: number; uniqueMembers: number; busiestDay: { date: string; count: number } | null }`.
    - `month` is "YYYY-MM-01".
    - Each day's count is the number of distinct members.
    - Rows outside the month are ignored.
  - `visitDuration(checkIn: string, checkOut: string | null, autoClosed: boolean): string` → "1 h 25 min", "40 min", "Inside now" or "No check-out".
  - `findMembersForCheckIn(q: string): Promise<CheckInCandidate[]>`: at most 8 results, each with `inside: boolean` and the membership state.
  - Actions (admin and trainer):
    - `checkIn(memberId: string, method: "manual" | "qr"): Promise<ActionResult<{ memberName: string; time: string; membershipState: MembershipState }>>`
    - `checkOut(memberId: string): Promise<ActionResult>`
    - `checkInByCode(code: string)`: same result as `checkIn`
  - `MemberQr({ code }: { code: string })`: a server component that renders `QRCode.toString(code, { type: "svg", margin: 1 })`. The QR code holds only the member code.

**Steps**

- [ ] **Step 1: Write the failing tests** (`attendance.test.ts`)
  - `monthlyAttendanceSummary([], "2026-02-01").daily` has 28 entries.
  - The same member twice on one day → that day's count is 1, `daysByMember` is 1, `totalVisits` is 2.
  - A row dated 2026-03-01 is ignored in February.
  - `busiestDay` is the highest count, the earliest date on a tie, and null when there are no rows.
  - `visitDuration` cases:
    - 10:00 to 11:25 → "1 h 25 min"
    - 40 minutes → "40 min"
    - no check-out → "Inside now"
    - auto-closed → "No check-out"

- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Tabs:** `?tab=today|history|report`.
  - **Today:**
    - search as you type (250 ms debounce), with Check in / Check out on each result
    - an expired membership shows "Membership expired on 3 Mar 2026" but still allows check-in
    - today's visits with times and duration
    - stats: today, inside now, this month's daily average
  - **History:** date range, member filter, pagination.
  - **Report:**
    - a month picker, a per-member days table and a daily bar chart
    - "Download Excel" goes to `/api/reports/attendance` (built in Task 13)
  - **Scan page:**
    - camera via `getUserMedia` and `BarcodeDetector({ formats: ["qr_code"] })`
    - the same code is ignored for 5 s after a scan
    - if the browser can't scan, it shows a text field with "This browser can't read QR codes. Type the member ID instead."
  - **Member page:** a QR card with a Print button.

- [ ] **Step 4: Verify**
  - Tests PASS and the build passes.
  - In dev:
    1. Check in NFG-0002 → appears in today's list.
    2. Check in again → "Already checked in at …".
    3. Check out → the duration shows.
    4. On desktop, the scan page shows the text field, and typing NFG-0002 checks them in.

- [ ] **Step 5: Commit** "Add attendance check-in, history, monthly report and QR scanning".

---

### Task 12: Trainers and workouts

**Files:**
- Create trainer routes: `src/app/admin/trainers/{page,new/page,[id]/page,[id]/edit/page}.tsx` and `actions.ts`.
- Create workout routes: `src/app/admin/workouts/{page,exercises/page,plans/page,plans/[id]/page,assignments/page,progress/page}.tsx` and `actions.ts`.
- Create components in `src/components/admin/`: `trainer-form`, `exercise-form`, `schedule-editor`, `assign-workout-dialog`, `progress-log-form`, `progress-chart` (all `.tsx`).
- Create data and logic: `src/lib/data/admin/{trainers,workouts}.ts`, `src/lib/domain/workouts.ts` and test.

**Interfaces**

- **Consumes:** `trainerSchema`, `exerciseSchema`, `workoutPlanSchema`, `workoutItemSchema`, `WEEKDAYS`, `EXERCISE_CATEGORY_LABEL` (Task 2); the `assign_workout` RPC (Task 3); `validateImageUpload` (Task 9); `TAGS`.

**Produces: logic**
- `WEEKDAY_LABEL: Record<1|2|3|4|5|6|7, string>`: 1 Saturday, 2 Sunday, 3 Monday, 4 Tuesday, 5 Wednesday, 6 Thursday, 7 Friday. This follows the Bangladesh week, where Friday is the usual rest day.
- `groupByDay<T extends { day_of_week: number; position: number }>(items: T[]): Array<{ day: number; label: string; items: T[] }>`. Always returns 7 days, with items sorted by position.
- `bestLiftSeries(logs: Array<{ logged_on: string; exercise_id: string | null; weight_kg: Money }>, exerciseId: string): Array<{ date: string; weightKg: number }>`. The heaviest weight per date, in date order.

**Produces: trainer actions** (admin; each calls `updateTag(TAGS.trainers)`)
- `saveTrainer(id | null, prev, form)`.
- `setTrainerStatus(id, status)`.
- `deleteTrainer(id)`.
- `uploadTrainerPhoto(id, prev, form)`: stores in public-media as `trainers/<id>-<uuid>.<ext>` and sets `photo_url` to the public URL.
- `assignMemberTrainer(memberId, trainerId | null)`.
- `createTrainerLogin(trainerId, prev, form)`: creates a login with role trainer and sets `trainers.user_id`.

**Produces: workout actions** (admin and trainer)
- `saveExercise`.
- `deleteExercise`: if the exercise is in a plan, "This exercise is in a plan. Remove it from the plan first."
- `saveWorkoutPlan`: includes `is_public`, `summary` and the image, and calls `updateTag(TAGS.programs)`.
- `addPlanItem`, `updatePlanItem`, `movePlanItem(id, direction: "up" | "down")`, `removePlanItem`.
- `assignWorkout(prev, form)`: calls the RPC.
- `endAssignment(id)`.
- `addProgressLog(prev, form)`.

**Steps**

- [ ] **Step 1: Write the failing tests** (`workouts.test.ts`)
  - `groupByDay([])` → 7 days labelled Saturday to Friday, each with no items.
  - Items `{ day 3, pos 2 }` and `{ day 3, pos 1 }` → day 3 lists pos 1, then pos 2.
  - `bestLiftSeries`:
    - 60 kg and 70 kg on the same date → one point at 70
    - other exercises are ignored
    - logs with no weight are skipped
    - points are in date order

- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Trainers:**
    - list: photo, specialization, experience, phone, status, member count
    - detail: bio, contact, assigned members (add and remove), and a "Create login" button
    - trainers themselves get a read-only view
  - **Exercise library:** chips for the spec's 8 categories, plus image, instructions and default sets/reps.
  - **Plan editor:**
    - 7 day columns, stacked on mobile
    - each row: exercise, sets, reps, rest, notes, with up/down buttons
    - a "Show on website" toggle, with summary and image
  - **Assignments:** member, plan, trainer, start/end date, active flag.
  - **Progress:** choose a member; a log form, a table, and a best-lift chart.

- [ ] **Step 4: Verify**
  - Tests PASS, `test:db` PASS, and the build passes.
  - In dev:
    1. Create a plan and add Monday bench press 4×8.
    2. Assign it to NFG-0003 → their workout tab shows it.
    3. Mark the plan as public → it appears on `/programs`.

- [ ] **Step 5: Commit** "Add trainer management, exercise library, workout plans and progress".

---

### Task 13: Finance, reports, settings, profile, notifications, activity

**Files:**
- Create admin routes:
  - `src/app/admin/finance/{page.tsx,actions.ts}`
  - `src/app/admin/reports/page.tsx`
  - `src/app/admin/settings/{page.tsx,actions.ts}`
  - `src/app/admin/profile/{page.tsx,actions.ts}`
  - `src/app/admin/activity/page.tsx`
- Create API routes and cron config: `src/app/api/reports/[type]/route.ts`, `src/app/api/cron/expiry-notifications/route.ts`, `vercel.json`.
- Create components in `src/components/admin/`: `expense-form`, `income-form`, `period-picker`, `notifications-bell`, `settings-forms`, `gallery-manager`, `testimonial-form`, `messages-inbox` (all `.tsx`).
- Create data: `src/lib/data/admin/{finance,settings,activity}.ts`, `src/lib/data/notifications.ts`.
- Create report builders with tests: `src/lib/reports/{build,pdf,xlsx}.ts`.
- Modify: `.env.example` (add `CRON_SECRET`).

**Interfaces**

- **Consumes:** `summarize`, `groupByPeriod`, `Period`, `FinanceInput` (Task 2); `monthlyAttendanceSummary` (Task 11); `formatBDTPlain` (Task 10); `refresh_expiry_notifications` (Task 3); `createAdminClient` (Task 4).

**Produces: report types and builders**
- `type ReportType = "finance" | "payments" | "dues" | "members" | "attendance"`.
- `type ReportColumn = { key: string; label: string; format: "text" | "money" | "date" | "number" }`.
- `type Report = { title: string; subtitle: string; columns: ReportColumn[]; rows: Array<Record<string, string | number | null>>; totals: Record<string, number> | null }`.
- `parseReportQuery(type: string, sp: URLSearchParams): { type: ReportType; format: "pdf" | "xlsx"; period: Period; from: string; to: string } | { error: string }`.
  - Errors: "Unknown report." and "The start date must be before the end date."
  - Daily reports cover at most 366 days.
- `buildFinanceReport(data: FinanceInput, period: Period, range: { from: string; to: string }): Report`. Columns: Period, Membership income, Joining fees, Other income, Total income, Expenses, Net. One row per period that has data, plus totals.
- `buildPaymentsReport`, `buildDuesReport`, `buildMembersReport`, `buildAttendanceReport`, each with the spec's columns for that area.
- `reportToXlsx(report: Report): Promise<Buffer>`:
  - money cells are numbers with format `"৳"#,##0.00`
  - the header row is bold and frozen; the totals row is bold
- `reportToPdf(report: Report): Uint8Array`: A4 landscape, money shown with `formatBDTPlain`.

**Produces: routes and notifications**
- `GET /api/reports/[type]?format=&period=&from=&to=`:
  - admins only; anyone else gets 403 JSON
  - responds with `Content-Disposition: attachment; filename="natural-fitness-<type>-<from>-to-<to>.<ext>"`
- `getNotifications(session: Session): Promise<{ items: NotificationItem[]; unread: number }>`. For admins it first runs `refresh_expiry_notifications()`.
- `markNotificationsRead(ids: string[]): Promise<ActionResult>`.
- `GET /api/cron/expiry-notifications`:
  - requires `Authorization: Bearer ${CRON_SECRET}`; 401 without it
  - runs the function through the admin client
  - `vercel.json` schedules it at `0 0 * * *` (06:00 Dhaka)

**Produces: actions**
- **Settings** (admin; each calls `updateTag` for its tag):
  - `saveGeneralSettings`
  - `saveContactSettings`: also sets `contact_is_sample = false`
  - `saveJoiningFee`
  - `saveTestimonial` (clears `is_sample`), `deleteTestimonial`
  - `uploadGalleryImage` (public-media `gallery/<uuid>.<ext>`), `updateGalleryImage`
  - `deleteGalleryImage`: also removes the stored file for uploaded images, but not for `/images/...` defaults
  - `markMessageHandled(id)`, `deleteMessage(id)`
- **Finance** (admin): `saveExpense`, `deleteExpense`, `saveIncome`, `deleteIncome`.
- **Profile** (admin and trainer):
  - `updateMyProfile(prev, form)`: full name and phone
  - `changePassword(prev, form)`:
    - fields: current password, new password (at least 8 characters), confirmation
    - re-checks the current password with `signInWithPassword`
    - errors: "Your current password is incorrect." and "The new passwords don't match."

**Steps**

- [ ] **Step 1: Write the failing tests**

`build.test.ts`:
```ts
const data = {
  payments: [
    { amount: 1500, date: "2026-01-05", kind: "membership" },
    { amount: 1000, date: "2026-01-05", kind: "joining" },
    { amount: 800, date: "2026-02-10", kind: "membership", voided_at: "2026-02-11T00:00:00Z" },
    { amount: 500, date: "2026-03-31", kind: "membership" },
  ],
  income: [{ amount: 300, date: "2026-02-14", category: "day_pass" }],
  expenses: [{ amount: 2000, date: "2026-01-31", category: "rent" }],
}
const r = buildFinanceReport(data, "month", { from: "2026-01-01", to: "2026-03-31" })
// periods ["2026-01","2026-02","2026-03"]
// Jan: membership 1500, joining 1000, other 0, total 2500, expenses 2000, net 500
// Feb: membership 0 (voided), other 300, total 300, net 300
// Mar: membership 500 (31 March stays in March)
// totals: total income 3300, expenses 2000, net 1300
// parseReportQuery("finance", from 2026-03-01 to 2026-01-01) → { error: "The start date must be before the end date." }
// parseReportQuery("bogus", …) → { error: "Unknown report." }
```

`xlsx.test.ts`: load the buffer back with exceljs.
- Row 1 holds the column labels.
- The first money cell's value is the number 1500, and its format contains "৳".

`pdf.test.ts`:
- Starts with "%PDF-".
- Contains "BDT 3,300".
- Contains no "৳".

- [ ] **Step 2: Run them and watch them fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Finance page:**
    - a period picker (this month by default; also month, year or custom range)
    - cards: Membership income, Joining fees, Other income, Total income, Expenses, Net profit (red when negative)
    - an expenses-by-category bar chart
    - expense and other-income tables with add, edit and delete
    - a note under the totals: "Membership and joining fees come from recorded payments. Add only other income here."
  - **Reports page:**
    - choose type, granularity (daily, monthly or yearly) and date range
    - preview of the first 50 rows
    - Download PDF and Download Excel buttons
  - **Settings tabs:**
    - Website text
    - Contact & social
    - Fees
    - Testimonials
    - Gallery
    - Messages (with a badge for unhandled ones)
  - **Profile page:**
    - a name and phone form, and a password form
    - a "Recent activity" panel with a link to `/admin/activity` (admins only)
  - **Notifications bell:** unread count, a list with links, and "Mark all read".
  - **Activity page:** time, who, action, record and details, with a filter by action and pagination.

- [ ] **Step 4: Verify**
  - Tests PASS and the build passes.
  - In dev:
    1. Add a ৳2,000 rent expense → net drops by ৳2,000.
    2. Download this month's finance PDF and Excel and open both.
    3. Change the contact phone → `/contact` shows the new number.
    4. Call the cron route without the header → 401.

- [ ] **Step 5: Commit** "Add income and expenses, reports, website settings, profile, notifications and activity log".

---

### Task 14: Member portal

**Files:**
- Create routes: `src/app/portal/{layout,page,loading,error}.tsx`, `src/app/portal/{payments,attendance,workout,profile}/page.tsx`, `src/app/portal/actions.ts`.
- Create components: `src/components/portal/{portal-nav,membership-card,dues-card}.tsx`.
- Create data and logic: `src/lib/data/portal.ts`, `src/lib/domain/portal.ts` and test.

**Interfaces**

- **Consumes:** `requireRole` (Task 4); `membershipState`, `daysLeft`, `memberSelfUpdateSchema` (Task 2); `groupByDay`, `bestLiftSeries` (Task 12); `monthlyAttendanceSummary` (Task 11); `MemberQr` (Task 11); `validateImageUpload` (Task 9).
- **Produces:**
  - `currentMembership<T extends { start_date: string; end_date: string }>(memberships: T[], today: string): T | null`. Returns, in order of preference:
    1. the membership covering today
    2. the next future one
    3. the most recent ended one
    4. null if there are none
  - `getPortalData(session: Session): Promise<PortalData>`: the member, their memberships, open charges, payments, this month's visits, the active workout with items, and notifications. RLS filters everything, and each query also adds `eq("member_id", session.memberId)` so the intent is explicit.
  - Member actions:
    - `updateMyContact(prev, form)`
    - `uploadMyPhoto(prev, form)`: into the member's own folder
    - `changeMyPassword(prev, form)`
    - `addMyProgressLog(prev, form)`
    - `markMyNotificationsRead()`
  - The layout uses `requireRole(["member"], "/portal/login")`. A session with no `memberId` shows: "Your login isn't linked to a member profile yet. Ask the front desk to link it."

**Steps**

- [ ] **Step 1: Write the failing test** (`portal.test.ts`): one case for each of the four outcomes of `currentMembership`.

- [ ] **Step 2: Run it and watch it fail.** Expected: FAIL.

- [ ] **Step 3: Implement**
  - **Home:**
    - membership card: plan, start, expiry, days left, state badge
    - dues card: total, plus the open charges
    - this month's visits, and today's workout
    - the member's QR code
    - notifications
  - **Payments:** history with status, and Receipt and PDF links.
  - **Attendance:** month picker, a list, and the monthly summary.
  - **Workout:** the weekly schedule, with rest days shown, plus a progress log form and best-lift chart.
  - **Profile:** contact fields, photo upload, password change.
  - **Styling:** the same tokens as the admin. No developer credit.

- [ ] **Step 4: Verify**
  - Tests PASS, `test:db` PASS, and the build passes.
  - In dev, signed in as `member@naturalfitness.test`:
    1. Only NFG-0001's data is shown.
    2. Change the phone number → saved.
    3. Open `/admin` → redirected to `/portal`.

- [ ] **Step 5: Commit** "Add member portal".

---

### Task 15: End-to-end tests, polish, docs

**Files:**
- Create the Playwright setup: `playwright.config.ts`, `tests/e2e/{helpers,public.spec,admin-payments.spec,access.spec,contact.spec}.ts`.
- Replace `README.md`.
- Create docs: `docs/setup.md`, `docs/deployment.md`, `docs/backup.md`, `docs/testing.md`.

**Steps**

- [ ] **Step 1: Write the specs.** They run against real local Supabase after `npx supabase db reset`; the web server is `npm run dev`.

`public.spec.ts`:
- For each of `/`, `/about`, `/facilities`, `/membership`, `/trainers`, `/programs`, `/gallery`, `/contact`:
  - status 200 and exactly one `h1`
  - no console errors
  - every `img` has `naturalWidth > 0`
- The footer's last line is "Developed by SafeTechiT", with the exact `href` and `target`.
- Mobile project: the menu opens, Membership navigates, and the menu closes.
- Gallery: the lightbox opens, ArrowRight changes the image, and Escape closes it.

`admin-payments.spec.ts` (as admin):
1. Add member "E2E Tester <timestamp>" with a random phone on the '1 Month' plan (sample ৳1,500).
2. Record ৳1,000 cash → billing shows "Partial" and "৳500" due.
3. Record ৳600 → "That is more than the ৳500 due."
4. Record ৳500 → "Paid".
5. The payments list has two rows for this member, and the first still shows ৳500 due.
6. The first receipt says "Partly paid".

`access.spec.ts`:
- Trainer:
  - opening `/admin/payments` lands on `/admin`
  - the sidebar has no "Payments"
- Member:
  - `/portal` shows "NFG-0001"
  - `/admin` lands on `/portal`
  - another member's receipt URL shows the 404 page (the receipt id comes from the service client in `helpers.ts`)

`contact.spec.ts`:
1. Submit the contact form → "Message sent."
2. As admin, Settings → Messages shows it.

- [ ] **Step 2: Run the specs**
  - Run `npx playwright install chromium`, then `npm run test:e2e`.
  - When something fails, fix the code. Change an expectation only if it contradicts the spec.

- [ ] **Step 3: Polish**
  - `npm run lint` and `npm run typecheck` → 0 errors.
  - No horizontal overflow on any page at 390 px.
  - A keyboard-only pass through the header nav, login, and the record payment dialog.
  - `prefers-reduced-motion` turns off the hero rise.

- [ ] **Step 4: Write the docs**
  - **README.md:** what it is, the stack, the project structure tree, scripts, demo logins (local only), and links to the docs.
  - **docs/setup.md:**
    - prerequisites: Node 20.9 or later, Docker Desktop with at least 10 GB free on its disk, Git
    - steps:
      1. `npm install`
      2. `npx supabase start`
      3. copy the API URL, anon key and service_role key from `npx supabase status` into `.env.local`, using the names in `.env.example`
      4. `npx supabase db reset`
      5. `npm run dev`
    - the local email inbox is at http://127.0.0.1:54324
    - admin login setup:
      - locally, use the demo admin
      - in production: Supabase Dashboard → Authentication → Add user (auto-confirm), then run `update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<email>');`
  - **docs/testing.md:**
    - `npm run test`: unit tests
    - `npm run test:db`: needs local Supabase running
    - `npm run test:e2e`: resets the database first
    - what each suite covers
  - **docs/deployment.md:**
    1. Create a Supabase project in the Singapore region (closest to Dhaka).
    2. `npx supabase link --project-ref <ref>`, then `npx supabase db push` (migrations 1–5; `seed.sql` never runs in production).
    3. Auth settings: site URL, redirect URLs, signups off, minimum password length 8.
    4. Import the repo into Vercel.
    5. Set the env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`.
    6. Deploy, then create the first admin.
    7. Launch checklist: real prices (confirm each), real contact details, real testimonials and gallery photos, real trainers.
    8. Custom domain.
  - **docs/backup.md:**
    - Supabase daily backups, or PITR on Pro
    - weekly `npx supabase db dump -f backups/<date>-schema.sql` plus `--data-only`
    - a storage copy with `npx supabase storage cp -r ss:///member-photos backups/<date>/member-photos`
    - keep 3 copies, one of them off-site
    - a restore drill into a scratch project every quarter

- [ ] **Step 5: Run everything**
  - Run: `npm run lint && npm run typecheck && npm run test && npm run test:db && npm run test:e2e && npm run build`
  - Expected: every command exits 0.

- [ ] **Step 6: Commit** "Add end-to-end tests and setup, testing, deployment and backup docs".

---

## After Task 15

- Final review of the whole branch:
  - Build the package with `review-package <plan> $(git merge-base main HEAD) HEAD`.
  - Dispatch a fresh reviewer on the most capable model. Give it this plan, the spec, the Review Focus above, and the ledger's `Ruling:` lines.
- Fix Critical and Important findings in one pass, each RED → GREEN, then run the full suite.
- Record Minor findings in the ledger.
- Delete the workspace, then use superpowers:finishing-a-development-branch. Nothing is pushed or merged without asking.
