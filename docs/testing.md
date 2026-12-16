# Testing

There are three suites. Run them from the project root.

## Unit tests: `npm run test`

Vitest with jsdom. No database needed. Covers:

- business rules in `src/lib/domain` (billing and partial payments, dues, membership dates, attendance, workouts, report periods)
- Zod schemas in `src/lib/validation`
- formatting (money in BDT, dates), SEO helpers, upload checks
- report builders and the PDF and Excel writers
- React components such as forms keeping their values after an error, the footer credit and the gallery lightbox

## Database tests: `npm run test:db`

Run against **local** Supabase, so `npx supabase start` must be running first. They sign in as the demo admin, trainer and member and check what each role can read and change:

- row-level security on members, payments, attendance and workouts
- payment and charge functions, voiding, and dues
- check-in rules
- expiry notifications
- the member-photos storage bucket

## End-to-end tests: `npm run test:e2e`

Playwright drives a real browser against `npm run dev` and local Supabase.

> **The run resets the local database first** (`npx supabase db reset`), so any local data you added is lost. The setup refuses to run against anything that is not a local Supabase URL. Set `E2E_SKIP_RESET=1` to skip the reset when re-running.

Install the browser once with `npx playwright install chromium`. The specs:

- `public.spec.ts`: every public page returns 200 with one `h1`, no console errors and no broken images; the footer credit; the gallery lightbox; the mobile menu (Pixel 7 project)
- `admin-payments.spec.ts`: add a member, pay part of the fee, have an overpayment refused, pay the rest, then check the payments list and the "Partly paid" receipt
- `access.spec.ts`: a trainer cannot reach payments; an inactive trainer cannot sign in; a member sees only their own portal and gets a 404 for another member's receipt
- `contact.spec.ts`: a contact message reaches the admin's Messages tab
- `uploads.spec.ts`: a 3 MB phone photo uploads; a 6 MB one gets "Photos must be 5 MB or smaller."
- `volume.spec.ts`: the overview chart and the monthly attendance report count every row past PostgREST's 1000-row limit

### When another project is using port 3000

Playwright reuses whatever answers on port 3000, so it would test the wrong site without saying so. Run this project on another port and point the tests at it:

```bash
npm run dev -- -p 3001
E2E_BASE_URL=http://localhost:3001 npm run test:e2e
```

`npm run test:e2e` resets the local database first. Set `E2E_SKIP_RESET=1` to keep its data.

## Before a commit

```bash
npm run lint && npm run typecheck && npm run test && npm run test:db && npm run test:e2e && npm run build
```
