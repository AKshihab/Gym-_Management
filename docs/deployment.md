# Deployment

The production setup is a hosted Supabase project plus the Next.js app on Hostinger's Node.js hosting. Vercel works too; see the end of this page.

## 1. Supabase project

1. Create a project at https://supabase.com. Pick the region nearest your users. The live project uses Sydney (`ap-southeast-2`); Singapore is the closest to Dhaka.
2. Link it and push the migrations:

   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```

   This applies every migration in `supabase/migrations`: schema, functions, RLS, storage, defaults and the review fixes. Run it again after pulling new migrations. `seed.sql` never runs on `db push`, so production has no demo accounts or demo data. Never run `npx supabase db reset --linked`; it wipes the production database.

3. Authentication settings (Dashboard → Authentication):
   - **Site URL:** the public address, for example `https://gym.example.com`
   - **Redirect URLs:** `https://gym.example.com/**`
   - **Allow new users to sign up:** off. Logins are created by the admin.
   - **Minimum password length:** 8

## 2. Hostinger (Node.js app)

1. In hPanel, add the website or subdomain and choose a Node.js app (Node 20 or later).
2. Deploy from the Git repository or upload the project. The build command is `npm run build` and the start command is `npm run start`.
3. Set the environment variables in hPanel, never in a committed file:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → API → URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon / publishable key |
   | `SUPABASE_SERVICE_ROLE_KEY` | the service_role / secret key (server only) |
   | `NEXT_PUBLIC_SITE_URL` | `https://gym.example.com` (no trailing slash) |
   | `CRON_SECRET` | a long random string (`openssl rand -hex 32`) |

   The `NEXT_PUBLIC_` values are built into the app, so redeploy after changing them.

4. Deploy, then create the first admin as described in [setup.md](setup.md#admin-login).

### Daily expiry notifications

The route `/api/cron/expiry-notifications` creates "membership expiring" alerts. It needs the secret in a header. In hPanel → Advanced → Cron Jobs, add a daily job (for example at 06:00 Dhaka time):

```bash
curl -fsS -H "Authorization: Bearer <CRON_SECRET>" https://gym.example.com/api/cron/expiry-notifications
```

The admin dashboard also refreshes these alerts whenever an admin opens it, so a missed run is not lost.

## 3. Launch checklist

Check each item with the gym owner before going live:

- [ ] Real membership prices and the joining fee (Settings), each confirmed
- [ ] Real address, phone, WhatsApp, email, opening hours and map (Settings → Contact)
- [ ] Real testimonials; delete the sample ones
- [ ] Real gallery photos
- [ ] Real trainers with their photos
- [ ] A test payment and receipt, then void it
- [ ] Backups set up ([backup.md](backup.md))

## 4. Custom domain

Point the domain or subdomain at the hosting (an A record, or a CNAME for a subdomain), wait for SSL to be issued, then update the Supabase Site URL and Redirect URLs and `NEXT_PUBLIC_SITE_URL` to match, and redeploy.

## Alternative: Vercel

Import the repository into Vercel, set the same five environment variables, and deploy. `vercel.json` already schedules the expiry cron daily; Vercel sends `CRON_SECRET` as the Bearer token automatically.
