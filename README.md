# Natural Fitness Gym

The website and management system for Natural Fitness Gym in Bangladesh. It has three parts:

- **Public website:** home, about, facilities, membership plans, trainers, programs, gallery and a contact form. All of it is editable from the dashboard.
- **Admin dashboard** (`/admin`): members, memberships, payments and receipts, dues, attendance with QR check-in, trainers, the exercise library and workout plans, income and expenses, reports (PDF and Excel), website settings, notifications and an activity log. Trainers get a smaller version without money pages.
- **Member portal** (`/portal`): a member's own membership, payments and receipts, attendance, workout plan and progress, plus their contact details and password.

## Stack

- Next.js 16 (App Router, Cache Components) with React 19 and TypeScript
- Tailwind CSS 4
- Supabase: Postgres 17, Auth, Storage and row-level security on every table
- Zod for validation, Recharts for charts, jsPDF and ExcelJS for reports and receipts
- Vitest for unit and database tests, Playwright for end-to-end tests

## Project structure

```text
src/
  app/
    (site)/          public website pages
    (auth)/          login and password reset
    admin/           admin and trainer dashboard (pages + server actions)
    portal/          member portal
    receipts/        printable receipts
    api/             report downloads, receipt PDFs, daily expiry cron
  components/
    site/ admin/ portal/ receipt/ auth/ ui/
  content/           fallback website copy and image list
  lib/
    domain/          pure business rules (billing, dues, attendance, workouts…)
    data/            server-only reads through Supabase (RLS applies)
    validation/      Zod schemas shared by forms and actions
    reports/         report builders, PDF and Excel writers
    supabase/        clients and generated database types
  proxy.ts           session refresh and role-based routing
supabase/
  migrations/        schema, functions, RLS, storage, defaults
  seed.sql           local demo data only (never runs in production)
tests/
  db/                database tests against local Supabase
  e2e/               Playwright specs
docs/                setup, testing, deployment, backup
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server on http://localhost:3000 |
| `npm run build` / `npm run start` | Production build and server |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks |
| `npm run test` | Unit tests |
| `npm run test:db` | Database tests (local Supabase must be running) |
| `npm run test:e2e` | End-to-end tests (resets the **local** database first) |
| `npm run db:start` / `npm run db:reset` | Start local Supabase / re-run migrations and seed |
| `npm run db:types` | Regenerate `database.types.ts` from the local database |

## Demo logins (local only)

These accounts exist only after `npx supabase db reset` on your own machine. They are never created in production.

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@naturalfitness.test | NaturalAdmin#2026 |
| Trainer | trainer@naturalfitness.test | NaturalTrainer#2026 |
| Member (NFG-0001) | member@naturalfitness.test | NaturalMember#2026 |

## Docs

- [Setup](docs/setup.md): run it on your machine
- [Testing](docs/testing.md): the three test suites
- [Deployment](docs/deployment.md): Supabase plus Hostinger (or Vercel)
- [Backup](docs/backup.md): backups and restore drills
