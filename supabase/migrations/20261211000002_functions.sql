-- Natural Fitness Gym: role helpers, business functions, guard triggers and views.
-- Every function that changes money, memberships or attendance checks the caller's role itself,
-- so RLS can stay read-only for those tables.

-- ---------------------------------------------------------------- role helpers

create function public.auth_role() returns public.app_role
language sql stable security definer set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.auth_role() = 'admin', false) $$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce(public.auth_role() in ('admin', 'trainer'), false) $$;

create function public.current_member_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select id from public.members where user_id = auth.uid() $$;

create function public.current_trainer_id() returns uuid
language sql stable security definer set search_path = ''
as $$ select id from public.trainers where user_id = auth.uid() $$;

-- Same output as formatBDT in src/lib/format.ts: '৳1,500' or '৳1,500.50'.
create function public.format_bdt(v numeric) returns text
language sql immutable security definer set search_path = ''
as $$
  select case when v < 0 then '-' else '' end || '৳' ||
    case when round(abs(v) * 100) % 100 <> 0
      then to_char(abs(v), 'FM999,999,999,990.00')
      else to_char(round(abs(v)), 'FM999,999,999,990')
    end
$$;

-- ---------------------------------------------------------------- views

create view public.charge_balances with (security_invoker = true) as
select
  c.*,
  coalesce(p.paid, 0)::numeric(12, 2) as paid,
  (c.amount - coalesce(p.paid, 0))::numeric(12, 2) as balance,
  case
    when coalesce(p.paid, 0) >= c.amount then 'paid'
    when coalesce(p.paid, 0) > 0 then 'partial'
    else 'due'
  end as status
from public.charges c
left join lateral (
  select sum(amount) as paid from public.payments where charge_id = c.id and voided_at is null
) p on true;

create view public.member_balances with (security_invoker = true) as
select
  m.id as member_id,
  coalesce(sum(cb.amount), 0)::numeric(12, 2) as total_charged,
  coalesce(sum(cb.paid), 0)::numeric(12, 2) as total_paid,
  coalesce(sum(cb.balance), 0)::numeric(12, 2) as total_due,
  min(cb.period_month) filter (where cb.balance > 0) as oldest_due_month,
  (select max(p.paid_on) from public.payments p where p.member_id = m.id and p.voided_at is null) as last_paid_on
from public.members m
left join public.charge_balances cb on cb.member_id = m.id
group by m.id;

create view public.member_overview with (security_invoker = true) as
select
  m.*,
  t.full_name as trainer_name,
  cur.plan_name as current_plan_name,
  cur.start_date as membership_start,
  cur.end_date as membership_end,
  case
    when cur.end_date is null then 'none'
    when cur.end_date < public.dhaka_today() then 'expired'
    when cur.end_date - public.dhaka_today() <= 7 then 'expiring'
    else 'active'
  end as membership_state,
  coalesce(b.total_due, 0)::numeric(12, 2) as total_due
from public.members m
left join public.trainers t on t.id = m.trainer_id
left join lateral (
  select ms.plan_name, ms.start_date, ms.end_date
  from public.memberships ms
  where ms.member_id = m.id
  order by ms.end_date desc
  limit 1
) cur on true
left join public.member_balances b on b.member_id = m.id;

-- ---------------------------------------------------------------- payments

create function public.record_payment(
  p_charge_id uuid,
  p_amount numeric,
  p_method public.payment_method,
  p_paid_on date default public.dhaka_today(),
  p_reference text default null,
  p_note text default null
) returns public.payments
language plpgsql security definer set search_path = ''
as $$
declare
  c public.charges;
  v_paid numeric(12, 2);
  v_balance numeric(12, 2);
  p public.payments;
  v_user uuid;
begin
  if not public.is_admin() then
    raise exception 'Only admins can record payments.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Enter an amount above zero.';
  end if;
  if p_paid_on is null or p_paid_on > public.dhaka_today() then
    raise exception 'The payment date cannot be in the future.';
  end if;

  -- The lock makes concurrent payments on one charge run one after the other.
  select * into c from public.charges where id = p_charge_id for update;
  if not found then
    raise exception 'That charge was not found.';
  end if;

  select coalesce(sum(amount), 0) into v_paid
  from public.payments where charge_id = c.id and voided_at is null;
  v_balance := c.amount - v_paid;

  if v_balance <= 0 then
    raise exception 'This charge is already paid in full.';
  end if;
  if p_amount > v_balance then
    raise exception 'That is more than the % due.', public.format_bdt(v_balance);
  end if;

  insert into public.payments (
    transaction_code, charge_id, member_id, amount, method, paid_on, reference, note,
    charge_amount, paid_before, balance_after, received_by
  ) values (
    'NFG-TXN-' || to_char(p_paid_on, 'YYYYMMDD') || '-' || public.pad_number(nextval('public.payment_txn_seq'), 5),
    c.id, c.member_id, p_amount, p_method, p_paid_on,
    nullif(btrim(p_reference), ''), nullif(btrim(p_note), ''),
    c.amount, v_paid, v_balance - p_amount, auth.uid()
  ) returning * into p;

  select user_id into v_user from public.members where id = c.member_id;
  if v_user is not null then
    insert into public.notifications (user_id, member_id, kind, title, body, link)
    values (
      v_user, c.member_id, 'payment_received', 'Payment received',
      public.format_bdt(p.amount) || ' received for ' || c.description || '. Balance ' || public.format_bdt(p.balance_after) || '.',
      '/portal/payments'
    );
  end if;

  return p;
end $$;

create function public.void_payment(p_payment_id uuid, p_reason text) returns public.payments
language plpgsql security definer set search_path = ''
as $$
declare p public.payments;
begin
  if not public.is_admin() then
    raise exception 'Only admins can void payments.';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 5 then
    raise exception 'Say why this payment is being voided.';
  end if;

  select * into p from public.payments where id = p_payment_id for update;
  if not found then
    raise exception 'That payment was not found.';
  end if;
  if p.voided_at is not null then
    raise exception 'This payment is already voided.';
  end if;

  update public.payments
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where id = p.id
  returning * into p;
  return p;
end $$;

-- ---------------------------------------------------------------- memberships

create function public.assign_membership(
  p_member_id uuid,
  p_plan_id uuid,
  p_start_date date,
  p_price numeric default null,
  p_charge_joining_fee boolean default false
) returns public.memberships
language plpgsql security definer set search_path = ''
as $$
declare
  pl public.membership_plans;
  v_end date;
  v_until date;
  v_price numeric(12, 2);
  v_fee numeric(12, 2);
  v_month date;
  ms public.memberships;
begin
  if not public.is_admin() then
    raise exception 'Only admins can assign memberships.';
  end if;
  if p_start_date is null then
    raise exception 'Choose a start date.';
  end if;

  -- Lock the member so two assignments cannot overlap each other.
  perform 1 from public.members where id = p_member_id for update;
  if not found then
    raise exception 'That member was not found.';
  end if;

  select * into pl from public.membership_plans where id = p_plan_id;
  if not found then
    raise exception 'That plan was not found.';
  end if;

  v_price := coalesce(p_price, pl.price);
  if v_price < 0 then
    raise exception 'Enter a price of zero or more.';
  end if;

  v_end := (p_start_date + make_interval(months => pl.duration_months))::date - 1;

  select max(end_date) into v_until
  from public.memberships
  where member_id = p_member_id and start_date <= v_end and end_date >= p_start_date;
  if v_until is not null then
    raise exception 'This member already has a membership until %. Start the new one on % or later.',
      to_char(v_until, 'FMDD Mon YYYY'), to_char(v_until + 1, 'FMDD Mon YYYY');
  end if;

  insert into public.memberships (member_id, plan_id, plan_name, duration_months, start_date, end_date, price, created_by)
  values (p_member_id, pl.id, pl.name, pl.duration_months, p_start_date, v_end, v_price, auth.uid())
  returning * into ms;

  v_month := date_trunc('month', p_start_date)::date;

  insert into public.charges (member_id, membership_id, kind, description, period_month, amount, due_date, created_by)
  values (p_member_id, ms.id, 'membership', pl.name || ' membership', v_month, v_price, p_start_date, auth.uid());

  if p_charge_joining_fee then
    select joining_fee into v_fee from public.site_settings where id = 1;
    if coalesce(v_fee, 0) > 0 then
      insert into public.charges (member_id, membership_id, kind, description, period_month, amount, due_date, created_by)
      values (p_member_id, ms.id, 'joining', 'Joining fee', v_month, v_fee, p_start_date, auth.uid());
    end if;
  end if;

  return ms;
end $$;

-- ---------------------------------------------------------------- workouts

create function public.assign_workout(
  p_member_id uuid,
  p_plan_id uuid,
  p_trainer_id uuid default null,
  p_start_date date default public.dhaka_today(),
  p_end_date date default null,
  p_notes text default null
) returns public.workout_assignments
language plpgsql security definer set search_path = ''
as $$
declare wa public.workout_assignments;
begin
  if not public.is_staff() then
    raise exception 'Only staff can assign workouts.';
  end if;
  if p_end_date is not null and p_end_date < p_start_date then
    raise exception 'The end date cannot be before the start date.';
  end if;

  update public.workout_assignments set is_active = false where member_id = p_member_id and is_active;

  insert into public.workout_assignments (member_id, plan_id, trainer_id, start_date, end_date, notes, assigned_by)
  values (p_member_id, p_plan_id, p_trainer_id, coalesce(p_start_date, public.dhaka_today()), p_end_date,
          nullif(btrim(p_notes), ''), auth.uid())
  returning * into wa;
  return wa;
end $$;

-- ---------------------------------------------------------------- attendance

create function public.check_in(p_member_id uuid, p_method text default 'manual') returns public.attendance
language plpgsql security definer set search_path = ''
as $$
declare
  m public.members;
  a public.attendance;
begin
  if not public.is_staff() then
    raise exception 'Only staff can check members in.';
  end if;

  select * into m from public.members where id = p_member_id for update;
  if not found then
    raise exception 'That member was not found.';
  end if;
  if m.archived_at is not null then
    raise exception 'This member is archived.';
  end if;
  if m.status <> 'active' then
    raise exception 'This member''s account is %.', m.status;
  end if;

  -- A visit left open on an earlier day is closed with no duration.
  update public.attendance
  set check_out_at = check_in_at, auto_closed = true
  where member_id = p_member_id and check_out_at is null and visit_date < public.dhaka_today();

  select * into a from public.attendance where member_id = p_member_id and check_out_at is null;
  if found then
    raise exception 'Already checked in at %.', to_char(a.check_in_at at time zone 'Asia/Dhaka', 'FMHH12:MI AM');
  end if;

  insert into public.attendance (member_id, method, recorded_by)
  values (p_member_id, coalesce(p_method, 'manual'), auth.uid())
  returning * into a;
  return a;
end $$;

create function public.check_out(p_member_id uuid) returns public.attendance
language plpgsql security definer set search_path = ''
as $$
declare a public.attendance;
begin
  if not public.is_staff() then
    raise exception 'Only staff can check members out.';
  end if;

  update public.attendance
  set check_out_at = greatest(now(), check_in_at)
  where member_id = p_member_id and check_out_at is null
  returning * into a;
  if not found then
    raise exception 'This member is not checked in.';
  end if;
  return a;
end $$;

-- ---------------------------------------------------------------- dashboard

create function public.dashboard_stats() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_today date := public.dhaka_today();
  v_month date := date_trunc('month', public.dhaka_today())::date;
  v_next date := (date_trunc('month', public.dhaka_today()) + interval '1 month')::date;
  v_admin boolean := public.is_admin();
begin
  if not public.is_staff() then
    raise exception 'Only staff can see dashboard figures.';
  end if;

  return jsonb_build_object(
    'total_members', (select count(*) from public.members where archived_at is null),
    'active_members', (
      select count(*) from public.members m
      where m.archived_at is null
        and exists (select 1 from public.memberships ms
                    where ms.member_id = m.id and v_today between ms.start_date and ms.end_date)),
    'expired_members', (
      select count(*) from public.members m
      where m.archived_at is null
        and exists (select 1 from public.memberships ms where ms.member_id = m.id)
        and not exists (select 1 from public.memberships ms where ms.member_id = m.id and ms.end_date >= v_today)),
    'new_members_month', (
      select count(*) from public.members
      where archived_at is null and joining_date >= v_month and joining_date < v_next),
    'today_attendance', (select count(distinct member_id) from public.attendance where visit_date = v_today),
    'inside_now', (select count(*) from public.attendance where visit_date = v_today and check_out_at is null),
    'monthly_revenue', case when v_admin then (
      coalesce((select sum(amount) from public.payments
                where voided_at is null and paid_on >= v_month and paid_on < v_next), 0)
      + coalesce((select sum(amount) from public.income
                  where received_on >= v_month and received_on < v_next), 0)) end,
    'total_due', case when v_admin then (
      select coalesce(sum(greatest(balance, 0)), 0) from public.charge_balances) end,
    'monthly_expenses', case when v_admin then (
      select coalesce(sum(amount), 0) from public.expenses where spent_on >= v_month and spent_on < v_next) end
  );
end $$;

-- ---------------------------------------------------------------- expiry notifications

create function public.refresh_expiry_notifications() returns int
language plpgsql security definer set search_path = ''
as $$
declare
  v_today date := public.dhaka_today();
  v_rows int;
  v_total int := 0;
begin
  -- Signed-in callers must be admins; the service role and scheduled jobs have no user.
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can refresh notifications.';
  end if;

  create temporary table pg_temp.expiry_due on commit drop as
  select ms.id as membership_id, ms.member_id, ms.end_date, m.full_name, m.user_id,
         'expiring'::text as state
  from public.memberships ms
  join public.members m on m.id = ms.member_id
  where m.archived_at is null and ms.end_date between v_today and v_today + 7
  union all
  select ms.id, ms.member_id, ms.end_date, m.full_name, m.user_id, 'expired'
  from public.memberships ms
  join public.members m on m.id = ms.member_id
  where m.archived_at is null
    and ms.end_date between v_today - 30 and v_today - 1
    and not exists (select 1 from public.memberships later
                    where later.member_id = ms.member_id and later.end_date > ms.end_date);

  insert into public.notifications (recipient_role, member_id, kind, title, body, link, dedupe_key)
  select 'admin', d.member_id,
         case d.state when 'expiring' then 'membership_expiring' else 'membership_expired' end::public.notification_kind,
         case d.state when 'expiring' then 'Membership expiring' else 'Membership expired' end,
         d.full_name || case d.state when 'expiring' then '''s membership ends on ' else '''s membership ended on ' end
           || to_char(d.end_date, 'FMDD Mon YYYY') || '.',
         '/admin/members/' || d.member_id,
         d.state || ':' || d.membership_id || ':admin'
  from pg_temp.expiry_due d
  on conflict (dedupe_key) do nothing;
  get diagnostics v_rows = row_count;
  v_total := v_total + v_rows;

  insert into public.notifications (user_id, member_id, kind, title, body, link, dedupe_key)
  select d.user_id, d.member_id,
         case d.state when 'expiring' then 'membership_expiring' else 'membership_expired' end::public.notification_kind,
         case d.state when 'expiring' then 'Your membership ends soon' else 'Your membership has ended' end,
         case d.state when 'expiring' then 'Your membership ends on ' else 'Your membership ended on ' end
           || to_char(d.end_date, 'FMDD Mon YYYY') || '. Renew at the front desk to keep training.',
         '/portal',
         d.state || ':' || d.membership_id || ':member'
  from pg_temp.expiry_due d
  where d.user_id is not null
  on conflict (dedupe_key) do nothing;
  get diagnostics v_rows = row_count;
  v_total := v_total + v_rows;

  drop table pg_temp.expiry_due;
  return v_total;
end $$;

-- ---------------------------------------------------------------- auth and guard triggers

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, role, full_name)
  values (
    new.id,
    coalesce(nullif(new.raw_app_meta_data ->> 'role', '')::public.app_role, 'member'),
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Members may edit only their contact details. Staff, the service role and the seed are not limited.
create function public.members_self_update_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_free text[] := array['phone', 'email', 'address', 'emergency_contact_name', 'emergency_contact_phone',
                               'photo_path', 'updated_at'];
begin
  if auth.uid() is not null and not public.is_staff()
     and (to_jsonb(new) - v_free) is distinct from (to_jsonb(old) - v_free) then
    raise exception 'You can only change your contact details.';
  end if;
  return new;
end $$;

create trigger members_self_update_guard before update on public.members
for each row execute function public.members_self_update_guard();

create function public.profiles_role_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only an admin can change roles.';
  end if;
  return new;
end $$;

create trigger profiles_role_guard before update on public.profiles
for each row execute function public.profiles_role_guard();

-- ---------------------------------------------------------------- grants

revoke execute on function public.auth_role() from public, anon;
revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.is_staff() from public, anon;
revoke execute on function public.current_member_id() from public, anon;
revoke execute on function public.current_trainer_id() from public, anon;
revoke execute on function public.format_bdt(numeric) from public, anon;
revoke execute on function public.record_payment(uuid, numeric, public.payment_method, date, text, text) from public, anon;
revoke execute on function public.void_payment(uuid, text) from public, anon;
revoke execute on function public.assign_membership(uuid, uuid, date, numeric, boolean) from public, anon;
revoke execute on function public.assign_workout(uuid, uuid, uuid, date, date, text) from public, anon;
revoke execute on function public.check_in(uuid, text) from public, anon;
revoke execute on function public.check_out(uuid) from public, anon;
revoke execute on function public.dashboard_stats() from public, anon;
revoke execute on function public.refresh_expiry_notifications() from public, anon;

grant execute on function public.auth_role() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.current_member_id() to authenticated;
grant execute on function public.current_trainer_id() to authenticated;
grant execute on function public.format_bdt(numeric) to authenticated;
grant execute on function public.record_payment(uuid, numeric, public.payment_method, date, text, text) to authenticated;
grant execute on function public.void_payment(uuid, text) to authenticated;
grant execute on function public.assign_membership(uuid, uuid, date, numeric, boolean) to authenticated;
grant execute on function public.assign_workout(uuid, uuid, uuid, date, date, text) to authenticated;
grant execute on function public.check_in(uuid, text) to authenticated;
grant execute on function public.check_out(uuid) to authenticated;
grant execute on function public.dashboard_stats() to authenticated;
grant execute on function public.refresh_expiry_notifications() to authenticated, service_role;
grant execute on function public.dhaka_today() to authenticated;

-- Trigger functions are never called directly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.members_self_update_guard() from public, anon, authenticated;
revoke execute on function public.profiles_role_guard() from public, anon, authenticated;
