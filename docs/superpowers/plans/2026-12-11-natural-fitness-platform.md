# Natural Fitness Gym platform — implementation plan

Spec: `docs/spec/brief.md` (binding) and `docs/spec/natural-fitness-gym-spec.pdf`.
Branch: `feat/natural-fitness-platform`. Executor: inline (superpowers:executing-plans).

## Global constraints

- Stack is fixed by the spec: Next.js 16 (App Router) + React + TypeScript (strict) + Tailwind v4 +
  lucide-react, Supabase (Postgres, Auth, Storage) via `@supabase/ssr`, Recharts, Vercel.
- Local Supabase (`npx supabase start`, Docker) is the test database. Migrations live in
  `supabase/migrations`, demo data in `supabase/seed.sql`. `npx supabase db reset` rebuilds it.
- The service-role key is read only in `src/lib/supabase/admin.ts`, which imports `server-only`.
  No secret is ever prefixed `NEXT_PUBLIC_`.
- Every write goes through a server action or route handler that validates with zod and runs as
  the signed-in user, so RLS applies. Money writes go through Postgres functions that lock rows.
- Payments are append-only. A wrong payment is voided (reason kept), never edited or deleted.
- Income totals = non-voided payments + rows in `income` (other income only). `income` never holds
  membership or joining-fee money, so nothing is counted twice.
- Prices in seed data are sample values: `membership_plans.price_confirmed = false` until an admin
  saves a price, and both admin and public views say so while false.
- Money is stored as `numeric(12,2)` BDT; shown with `formatBDT`.

## Design system (decided before code; see "Design review" for what was changed and why)

Colour (pinned by the brief, extended only for states):
- `ink` #0B0B0B page background; `coal` #171717 secondary surfaces; `iron` #262626 borders and
  raised surfaces; `chalk` #FFFFFF headings; `ash` #D4D4D4 body; `smoke` #8C8C8C muted text.
- `red` #E50914 accent: primary actions, active nav, the plan an admin marks as featured, Due status.
- States in the dashboard only: paid #3FB950, partial #E3A008, due = red.

Type: one family, Archivo (variable, `wght` + `wdth` axes, via next/font).
- Display: Archivo at width 62–68, weight 800–900, uppercase, leading 0.88, tracking -0.01em.
  Used for page headlines and the hero only.
- Section headings: Archivo width 75, weight 800, sentence case or uppercase per context.
- Body and UI: Archivo width 100, weight 400/500, 16px base, 1.6 leading, measure under 70ch.
- Dashboard numbers use `tabular-nums`; no monospace anywhere.
- Scale (px): 13, 15, 16, 18, 22, 28, 40, 56, 80, clamp(64px, 11vw, 168px) for the hero.

Layout: left-aligned, photography-led, asymmetric.
- Hero: full-bleed photo, gradient from the bottom; the headline sits bottom-left at viewport scale,
  two lines; brand line and the two buttons under it. The headline lines rise from a mask once on
  load: the site's single orchestrated motion moment.
- Sections differ in shape instead of repeating one card grid: About is a split (tall photo + text),
  Why Choose Us is a list beside one large photo, Facilities is a mosaic of mixed tile sizes,
  Plans is a four-column comparison with the featured plan in red, Trainers are tall portraits,
  Programs is a list whose rows carry thumbnails, Gallery is a masonry grid with a lightbox,
  Testimonials are large quotes on a photo band.
- Radius hierarchy: photos 0, buttons and inputs 2px, dashboard panels 6px.
- Hover: images scale 1.04 with a darkened overlay lifting (the brief asks for it); buttons shift
  colour. No scroll-triggered fade-ins on every section.

Avoid on purpose: eyebrow labels over headings, 01/02/03 markers on content that is not a
sequence, one red word inside a white headline, "→" glued to button text, middle-dot meta strings,
monospace labels, identical rounded card grids, gradient washes as decoration, stock marketing copy
("unleash", "elevate", "journey").

Copy voice: plain, specific, from a member's side. The brand's angle is in its name: drug-free,
natural strength training. Admin copy names actions by what happens ("Record payment", "Check in").

Design review: the first draft used a red underline accent on one headline word and a numbered
"01 Strength / 02 Cardio" facilities grid. Both are template tells (single-word accent, numbering
on a non-sequence); replaced by plain headlines and a mixed-size mosaic. The first draft also used
Oswald, the default gym face; replaced by condensed Archivo, which keeps the athletic width without
a second family.

## Task 1: Scaffold and design-system foundation

Goal: runnable Next.js app with tokens, fonts, base UI primitives, Vitest.
Files: `package.json`, `src/app/layout.tsx`, `src/app/globals.css` (Tailwind v4 `@theme` tokens),
`src/lib/utils.ts` (`cn`), `src/lib/format.ts` (`formatBDT`, `formatDate`, `formatMonth`),
`src/components/ui/*` (button, input, textarea, select, label, badge, card, dialog, table,
empty-state, spinner), `vitest.config.ts`, `.env.example`, `.gitignore`.
Tests (`src/lib/format.test.ts`): `formatBDT(1500)` → `"৳1,500"`; `formatBDT(1500.5)` →
`"৳1,500.50"`; `formatBDT(0)` → `"৳0"`; `formatMonth("2026-03-01")` → `"March 2026"`.
Expected: `npm run test` passes; `npm run build` exits 0.

## Task 2: Domain logic (pure TypeScript, TDD)

Files: `src/lib/domain/billing.ts`, `membership.ts`, `finance.ts`, `member-code.ts`,
`src/lib/validation/*.ts` (zod schemas) with tests next to each.
Tests:
- billing: `chargeStatus(1500, 0)` → `due`; `(1500, 1000)` → `partial`; `(1500, 1500)` → `paid`;
  `outstanding(1500, [1000])` → 500; `validatePaymentAmount(500, 600)` → error "more than the
  500 due"; `validatePaymentAmount(500, 0)` → error; voided payments are excluded from totals.
- membership: `addMonths("2026-01-31", 1)` → end `2026-02-28`; `membershipEnd(start, 3)` is the day
  before start + 3 months; `membershipState(end, today)` → `active` / `expiring` (≤7 days) /
  `expired`; `daysLeft`.
- finance: `summarize({payments, income, expenses})` → totals and net; voided payments excluded;
  `income` rows of category `membership` are rejected by the schema (no double count);
  `groupByPeriod(rows, "day"|"month"|"year")`.
- member-code: `formatMemberCode(7)` → `"NFG-0007"`; `(12345)` → `"NFG-12345"`.
- validation: member requires full name and a BD phone (`01XXXXXXXXX`, optional +88); payment
  method must be one of cash/bkash/nagad/bank_transfer; plan price ≥ 0, duration in {1,3,6,12}.
Expected: `npm run test` all green.

## Task 3: Database schema, RLS, functions, seed

Files: `supabase/config.toml`, `supabase/migrations/*.sql`, `supabase/seed.sql`,
`tests/db/*.test.ts`, `vitest.db.config.ts`.
Schema: profiles (role admin|trainer|member), members, trainers, trainer_members,
membership_plans, memberships, charges, payments, attendance, exercises, workout_plans,
workout_plan_items, workout_assignments, workout_logs, expenses, income, notifications,
admin_activity_logs, site_settings, testimonials, gallery_images, contact_messages.
Functions: member code default from a sequence; `record_payment` (locks the charge, rejects
over-payment, writes `balance_after`, generates `NFG-TXN-YYYYMMDD-####`); `void_payment`;
`assign_membership` (creates membership + charge, optional joining-fee charge);
`check_in` / `check_out`; `dashboard_stats`; `refresh_expiry_notifications`.
Triggers: payments reject UPDATE except a single void, reject DELETE; `updated_at`.
RLS: admin all; trainer reads members/attendance/exercises and writes attendance and workouts;
member reads only own rows; anon reads only public content (active plans, active trainers'
public fields, gallery, testimonials, public settings) and inserts contact messages.
Storage: buckets `public-media` (public read, staff write) and `member-photos` (private).
Tests (DB, against local Supabase):
- partial payment 1000 of 1500 → `balance_after` 500, charge status partial; a second payment of
  600 is rejected; 500 more → paid.
- UPDATE of a payment amount fails; DELETE fails; void keeps the row and drops it from totals.
- member A signed in reads 0 rows of member B's payments, attendance, profile.
- trainer cannot select payments or expenses; can insert attendance.
- new member gets code `NFG-` + 4 digits.
Expected: `npm run test:db` all green after `npx supabase db reset`.

## Task 4: Supabase clients, auth, route protection, activity log

Files: `src/lib/supabase/{server,client,admin}.ts`, `src/proxy.ts`, `src/lib/auth/*.ts`,
`src/app/(auth)/login/page.tsx` (staff), `src/app/portal/login/page.tsx` (members),
`src/lib/activity.ts`.
Tests: `canAccess(role, path)` unit tests — admin all `/admin/*`; trainer allowed overview,
members, attendance, workouts, trainers(view); trainer denied payments, dues, finance, reports,
settings; member denied `/admin/*` and allowed `/portal/*`; anon redirected to login.
Expected: unit tests green; build passes.

## Task 5: Curated image set

Files: `scripts/fetch-images.mjs`, `public/images/**`, `src/content/images.ts` (manifest: path,
alt, credit, focal position), `src/components/site/smart-image.tsx` (next/image + fallback).
Test (`src/content/images.test.ts`): every manifest entry's file exists and is non-empty; no two
entries share a file unless marked shared; every entry has alt text.
Expected: test green; images under 400 KB each.

## Task 6: Public shell and homepage

Files: `src/app/(site)/layout.tsx`, header with mobile menu, footer with SafeTechiT credit last,
`src/app/(site)/page.tsx` and `src/components/site/sections/*`, `src/lib/data/public.ts`.
Content (plans, trainers, testimonials, gallery, settings) is read from Supabase; empty states
when a table is empty.
Tests: `src/components/site/footer.test.tsx` — credit text is exactly "Developed by SafeTechiT",
the link has the exact URL, `target="_blank"`, `rel` includes `noopener`, and it is the last
element in the footer.
Expected: tests green; `npm run build` passes; homepage screenshot reviewed at 1440 and 390 wide.

## Task 7: Remaining public pages, contact, SEO

Pages: about, facilities, membership, trainers, programs, gallery (lightbox with keyboard
navigation), contact (form → `contact_messages` via server action, Google Maps embed, socials).
SEO: per-page metadata, `sitemap.ts`, `robots.ts`, OpenGraph image, JSON-LD `ExerciseGym`.
Tests: contact schema validation unit tests; lightbox index wrap-around unit test.
Expected: tests green; build passes; screenshots reviewed.

## Task 8: Admin shell and overview

Files: `src/app/admin/layout.tsx` (sidebar by role, mobile drawer), `src/app/admin/page.tsx`,
`src/components/admin/charts/*`.
Overview cards and lists come from `dashboard_stats` and queries; revenue chart = last 12 months
of payments + other income vs expenses.
Tests: `buildRevenueSeries` unit test fills missing months with zero.
Expected: tests green; build passes.

## Task 9: Members, plans, memberships

Pages: `/admin/members` (search, status/plan/gender filters, sort, pagination via search params),
`/admin/members/new`, `/admin/members/[id]` (details, memberships, charges, payments, attendance,
workout), `/admin/members/[id]/edit`, archive/restore/delete, photo upload (type + size checked on
the server), create portal login. `/admin/plans` CRUD with price confirmation.
Tests: list query param parser unit tests (page bounds, sort whitelist).
Expected: tests green; DB tests still green; build passes.

## Task 10: Payments and dues

Pages: `/admin/payments` (search, method/status/month filters, collect dialog), receipt page
`/receipts/[id]` (print CSS) and `/api/receipts/[id]/pdf`, void with reason; `/admin/dues` (members
with balances, amount filter, due history per member, record payment, expiry alerts).
Tests: receipt view-model unit test (totals, status label); DB tests already cover money rules.
Expected: tests green; build passes.

## Task 11: Attendance

Pages: `/admin/attendance` (search by member code/name/phone, check in/out, today's list, history,
monthly report, stats), member QR code on member page, `/admin/attendance/scan` (camera scan using
the browser BarcodeDetector where available, manual code entry otherwise).
Tests: `monthlyAttendanceSummary` unit test; DB test: second check-in while checked in is rejected.
Expected: tests green; build passes.

## Task 12: Trainers and workouts

Pages: `/admin/trainers` CRUD with photo, assigned members; `/admin/workouts` exercise library
(category, image, instructions), plans with weekly schedule (day, exercise, sets, reps, rest),
assign to members, progress logs.
Tests: weekly schedule grouping unit test.
Expected: tests green; build passes.

## Task 13: Finance, reports, settings, profile, notifications, activity

Pages: `/admin/finance` (income + expense CRUD, totals, net), `/admin/reports` (daily / monthly /
yearly, PDF + Excel via `/api/reports/*`), `/admin/settings` (contact, hero text, social links,
joining fee, testimonials, gallery uploads, contact messages inbox), `/admin/profile` (name,
password), notifications bell (expiring memberships), `/admin/activity`.
Tests: report builder unit tests (rows and totals for a fixed dataset).
Expected: tests green; build passes.

## Task 14: Member portal

Pages: `/portal` (status, expiry, dues, recent attendance), `/portal/payments` (history, receipt
download), `/portal/attendance`, `/portal/workout`, `/portal/profile` (phone, address, emergency
contact, photo only).
Tests: DB test — a member can update their own phone but not `monthly_fee` or `status`.
Expected: tests green; build passes.

## Task 15: End-to-end checks, polish, docs

Files: `tests/e2e/*.spec.ts` (Playwright), `README.md`, `docs/setup.md`, `docs/deployment.md`,
`docs/backup.md`.
E2E: public pages load with no console errors and no broken images; admin signs in, adds a member,
records 1000 of 1500, sees 500 due, records 500, sees Paid; member signs in and sees only their
own payment; trainer cannot open `/admin/payments`.
Expected: `npm run test`, `npm run test:db`, `npm run test:e2e`, `npm run build`, `npm run lint`
all pass.

## Review focus

- Money: over-payment, concurrent payments on one charge, voided payments in every total,
  month boundaries in reports (Asia/Dhaka), income double counting.
- Access: every admin page and action re-checks role on the server; RLS holds when the UI is
  bypassed; storage paths cannot be guessed into another member's photo.
- Secrets: service key never reaches a client bundle.
