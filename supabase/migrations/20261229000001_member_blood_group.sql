-- A member's blood group, set by staff on Add member and Edit member.
--
-- Optional: older members have none, and the front desk may not know it.
-- Members cannot change it themselves: members_self_update_guard already
-- refuses any column outside its contact-details list.
--
-- member_overview lists the member columns by name because
-- "create or replace view" may only add columns at the end; m.* would put
-- blood_group in the middle and the replace would fail.

alter table public.members
  add column blood_group text check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'));

create or replace view public.member_overview with (security_invoker = true) as
select
  m.id,
  m.member_code,
  m.user_id,
  m.full_name,
  m.phone,
  m.email,
  m.gender,
  m.age,
  m.address,
  m.photo_path,
  m.joining_date,
  m.monthly_fee,
  m.emergency_contact_name,
  m.emergency_contact_phone,
  m.status,
  m.trainer_id,
  m.notes,
  m.archived_at,
  m.created_by,
  m.created_at,
  m.updated_at,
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
  coalesce(b.total_due, 0)::numeric(12, 2) as total_due,
  m.blood_group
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

notify pgrst, 'reload schema';
