# Local setup

## Prerequisites

- Node.js 20.9 or later
- Docker Desktop, running, with at least 10 GB free on its disk (local Supabase runs in containers)
- Git

## Steps

1. Install packages:

   ```bash
   npm install
   ```

2. Start local Supabase:

   ```bash
   npx supabase start
   ```

3. Create `.env.local` from `.env.example`. Run `npx supabase status` and copy:
   - the API URL into `NEXT_PUBLIC_SUPABASE_URL`
   - the anon (publishable) key into `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - the service_role (secret) key into `SUPABASE_SERVICE_ROLE_KEY`

   Set `CRON_SECRET` to a long random string (`openssl rand -hex 32`). `.env.local` is git-ignored; never commit it.

4. Create the schema and the demo data:

   ```bash
   npx supabase db reset
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

## Local email

Password reset and other auth emails go to the local inbox at http://127.0.0.1:54324. Nothing is sent to real addresses.

## Admin login

- **Locally:** use the demo admin from the README (`admin@naturalfitness.test`).
- **In production** there are no demo accounts. Create the first admin by hand:
  1. Supabase Dashboard → Authentication → Users → Add user. Enter the email and a strong password, and tick "Auto confirm user".
  2. In the SQL editor, run:

     ```sql
     update public.profiles
     set role = 'admin'
     where id = (select id from auth.users where email = '<email>');
     ```

  3. Sign in at `/login`. Further trainer and member logins are created from the dashboard.
