# Backup and restore

The gym's records (members, payments, receipts, attendance) live in Supabase. Keep your own copies as well as Supabase's.

## What Supabase keeps

- **Free plan:** no downloadable backups. Your own weekly dumps (below) are the only backup.
- **Pro plan:** daily backups kept for 7 days. Point-in-time recovery (PITR) is an add-on that restores to any second.

## Weekly dump

Run from the project folder after `npx supabase link`. It uses the database password you set when you created the project.

```bash
mkdir -p backups/2026-12-11
npx supabase db dump -f backups/2026-12-11/schema.sql
npx supabase db dump --data-only -f backups/2026-12-11/data.sql
npx supabase db dump --role-only -f backups/2026-12-11/roles.sql
```

Use the current date as the folder name. `backups/` must stay out of git; it holds members' personal data.

## Member photos

Photos are in the `member-photos` storage bucket, which the database dump does not include:

```bash
npx supabase storage cp -r ss:///member-photos backups/2026-12-11/member-photos --experimental
```

## Where to keep copies

Keep three copies, one of them off-site: for example the computer that runs the dump, an external drive, and a cloud drive owned by the gym. The files contain phone numbers and payment history, so store them encrypted or in an account only the owner can open.

## Restore drill (every quarter)

1. Create a scratch Supabase project.
2. Restore into it:

   ```bash
   psql "<scratch connection string>" -f roles.sql -f schema.sql -c "set session_replication_role = replica" -f data.sql
   ```

3. Point a local copy of the app at the scratch project and check that members, payments and receipts look right.
4. Delete the scratch project and write down the date and how long it took.
