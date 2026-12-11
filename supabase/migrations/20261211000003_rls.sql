-- Natural Fitness Gym: row level security.
-- "Own" means the row belongs to the signed-in member (member_id = current_member_id()).
-- Policies that call the role helpers are limited to `authenticated`, because anon cannot execute them.
-- Money, memberships and attendance are written only through the functions in migration 2.

alter table public.profiles enable row level security;
alter table public.trainers enable row level security;
alter table public.members enable row level security;
alter table public.membership_plans enable row level security;
alter table public.memberships enable row level security;
alter table public.charges enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.income enable row level security;
alter table public.attendance enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_plans enable row level security;
alter table public.workout_plan_items enable row level security;
alter table public.workout_assignments enable row level security;
alter table public.workout_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.site_settings enable row level security;
alter table public.testimonials enable row level security;
alter table public.gallery_images enable row level security;
alter table public.contact_messages enable row level security;

-- ---------------------------------------------------------------- people

create policy "profiles: read own" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles: update own" on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy "profiles: admin insert" on public.profiles for insert to authenticated
  with check (public.is_admin());
create policy "profiles: admin delete" on public.profiles for delete to authenticated
  using (public.is_admin());

-- Visitors see only the public columns of trainers shown on the website.
revoke select on public.trainers from anon;
grant select (id, full_name, specialization, experience_years, bio, photo_url, sort_order) on public.trainers to anon;
create policy "trainers: public" on public.trainers for select to anon
  using (show_on_website and status = 'active');
create policy "trainers: signed in read" on public.trainers for select to authenticated using (true);
create policy "trainers: admin write" on public.trainers for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Members change their own contact details; members_self_update_guard limits the columns.
create policy "members: read" on public.members for select to authenticated
  using (public.is_staff() or user_id = auth.uid());
create policy "members: update" on public.members for update to authenticated
  using (public.is_admin() or user_id = auth.uid()) with check (public.is_admin() or user_id = auth.uid());
create policy "members: admin insert" on public.members for insert to authenticated
  with check (public.is_admin());
create policy "members: admin delete" on public.members for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------- plans and memberships

create policy "plans: public" on public.membership_plans for select to anon using (is_active);
create policy "plans: signed in read" on public.membership_plans for select to authenticated using (true);
create policy "plans: admin write" on public.membership_plans for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "memberships: read" on public.memberships for select to authenticated
  using (public.is_staff() or member_id = public.current_member_id());
create policy "memberships: admin write" on public.memberships for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- money

create policy "charges: read" on public.charges for select to authenticated
  using (public.is_admin() or member_id = public.current_member_id());
create policy "charges: admin write" on public.charges for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Read only: record_payment and void_payment are the only writers.
create policy "payments: read" on public.payments for select to authenticated
  using (public.is_admin() or member_id = public.current_member_id());

create policy "expenses: admin" on public.expenses for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "income: admin" on public.income for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- attendance

create policy "attendance: read" on public.attendance for select to authenticated
  using (public.is_staff() or member_id = public.current_member_id());
create policy "attendance: admin write" on public.attendance for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------- workouts

create policy "exercises: signed in read" on public.exercises for select to authenticated using (true);
create policy "exercises: staff write" on public.exercises for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "workout plans: public" on public.workout_plans for select to anon using (is_public);
create policy "workout plans: signed in read" on public.workout_plans for select to authenticated using (true);
create policy "workout plans: staff write" on public.workout_plans for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "workout items: public" on public.workout_plan_items for select to anon
  using (exists (select 1 from public.workout_plans p where p.id = plan_id and p.is_public));
create policy "workout items: signed in read" on public.workout_plan_items for select to authenticated using (true);
create policy "workout items: staff write" on public.workout_plan_items for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "assignments: read" on public.workout_assignments for select to authenticated
  using (public.is_staff() or member_id = public.current_member_id());
create policy "assignments: staff write" on public.workout_assignments for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

create policy "workout logs: read" on public.workout_logs for select to authenticated
  using (public.is_staff() or member_id = public.current_member_id());
create policy "workout logs: insert" on public.workout_logs for insert to authenticated
  with check (public.is_staff() or member_id = public.current_member_id());
create policy "workout logs: staff update" on public.workout_logs for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
create policy "workout logs: staff delete" on public.workout_logs for delete to authenticated
  using (public.is_staff());

-- ---------------------------------------------------------------- notifications and audit

create policy "notifications: read" on public.notifications for select to authenticated
  using (
    user_id = auth.uid()
    or (recipient_role = 'trainer' and public.auth_role() = 'trainer')
    or (recipient_role = 'admin' and public.is_admin())
  );
create policy "notifications: mark read" on public.notifications for update to authenticated
  using (
    user_id = auth.uid()
    or (recipient_role = 'trainer' and public.auth_role() = 'trainer')
    or (recipient_role = 'admin' and public.is_admin())
  )
  with check (
    user_id = auth.uid()
    or (recipient_role = 'trainer' and public.auth_role() = 'trainer')
    or (recipient_role = 'admin' and public.is_admin())
  );

create policy "activity log: staff insert own" on public.admin_activity_logs for insert to authenticated
  with check (public.is_staff() and actor_id = auth.uid());
create policy "activity log: admin read" on public.admin_activity_logs for select to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------- website content

create policy "settings: public" on public.site_settings for select to anon, authenticated using (true);
create policy "settings: admin update" on public.site_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "testimonials: public" on public.testimonials for select to anon using (is_published);
create policy "testimonials: signed in read" on public.testimonials for select to authenticated
  using (is_published or public.is_admin());
create policy "testimonials: admin write" on public.testimonials for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "gallery: public" on public.gallery_images for select to anon using (is_published);
create policy "gallery: signed in read" on public.gallery_images for select to authenticated
  using (is_published or public.is_admin());
create policy "gallery: admin write" on public.gallery_images for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "contact: anyone sends" on public.contact_messages for insert to anon, authenticated with check (true);
create policy "contact: admin read" on public.contact_messages for select to authenticated using (public.is_admin());
create policy "contact: admin update" on public.contact_messages for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "contact: admin delete" on public.contact_messages for delete to authenticated
  using (public.is_admin());
