-- Natural Fitness Gym: core schema.
-- Money is numeric(12,2) BDT. Dates the gym thinks in (joining, visits, payments) are Dhaka dates.

-- ---------------------------------------------------------------- enums

create type public.app_role as enum ('admin', 'trainer', 'member');
create type public.gender as enum ('male', 'female', 'other');
create type public.member_status as enum ('active', 'inactive', 'suspended');
create type public.payment_method as enum ('cash', 'bkash', 'nagad', 'bank_transfer');
create type public.charge_kind as enum ('membership', 'joining', 'other');
create type public.trainer_status as enum ('active', 'on_leave', 'inactive');
create type public.exercise_category as enum ('chest', 'back', 'shoulder', 'biceps', 'triceps', 'legs', 'abs', 'cardio');
create type public.workout_level as enum ('beginner', 'intermediate', 'advanced');
create type public.expense_category as enum ('equipment', 'electricity', 'rent', 'staff_salary', 'maintenance', 'other');
-- Other income only. Membership and joining fees are payments against charges.
create type public.income_category as enum ('personal_training', 'supplements', 'locker_rent', 'day_pass', 'other');
create type public.notification_kind as enum ('membership_expiring', 'membership_expired', 'payment_received', 'general');
create type public.gallery_category as enum ('interior', 'training', 'equipment', 'trainers', 'members');

-- ---------------------------------------------------------------- helpers

create function public.dhaka_today() returns date
language sql stable set search_path = ''
as $$ select (now() at time zone 'Asia/Dhaka')::date $$;

-- lpad() truncates longer strings; this only pads.
create function public.pad_number(n bigint, width int) returns text
language sql immutable set search_path = ''
as $$ select case when length(n::text) >= width then n::text else lpad(n::text, width, '0') end $$;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$ begin new.updated_at := now(); return new; end $$;

-- ---------------------------------------------------------------- people

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'member',
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trainers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  specialization text not null check (char_length(specialization) <= 120),
  experience_years int not null default 0 check (experience_years between 0 and 60),
  phone text check (phone is null or phone ~ '^01[3-9][0-9]{8}$'),
  email text,
  bio text check (char_length(bio) <= 600),
  photo_url text,
  status public.trainer_status not null default 'active',
  show_on_website boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create sequence public.member_code_seq;

create function public.next_member_code() returns text
language sql volatile set search_path = ''
as $$ select 'NFG-' || public.pad_number(nextval('public.member_code_seq'), 4) $$;

create table public.members (
  id uuid primary key default gen_random_uuid(),
  member_code text not null unique default public.next_member_code(),
  user_id uuid unique references auth.users (id) on delete set null,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  phone text not null check (phone ~ '^01[3-9][0-9]{8}$'),
  email text,
  gender public.gender not null,
  age int check (age between 10 and 100),
  address text check (char_length(address) <= 300),
  photo_path text,
  joining_date date not null default public.dhaka_today(),
  monthly_fee numeric(12, 2) not null default 0 check (monthly_fee >= 0),
  emergency_contact_name text,
  emergency_contact_phone text check (emergency_contact_phone is null or emergency_contact_phone ~ '^01[3-9][0-9]{8}$'),
  status public.member_status not null default 'active',
  trainer_id uuid references public.trainers (id) on delete set null,
  notes text check (char_length(notes) <= 1000),
  archived_at timestamptz,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index members_phone_idx on public.members (phone);
create index members_status_idx on public.members (status) where archived_at is null;
create index members_trainer_idx on public.members (trainer_id);
create index members_joining_idx on public.members (joining_date desc);
create index members_name_idx on public.members (lower(full_name) text_pattern_ops);

-- ---------------------------------------------------------------- plans and memberships

create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  duration_months int not null check (duration_months in (1, 3, 6, 12)),
  price numeric(12, 2) not null check (price >= 0),
  -- False until an admin saves a real price; seed prices are samples.
  price_confirmed boolean not null default false,
  benefits text[] not null default '{}',
  description text check (char_length(description) <= 300),
  is_featured boolean not null default false,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  plan_id uuid references public.membership_plans (id) on delete set null,
  plan_name text not null,
  duration_months int not null check (duration_months in (1, 3, 6, 12)),
  start_date date not null,
  end_date date not null,
  price numeric(12, 2) not null check (price >= 0),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

create index memberships_member_end_idx on public.memberships (member_id, end_date desc);
create index memberships_end_idx on public.memberships (end_date);

-- ---------------------------------------------------------------- money

-- What a member owes. Payments are recorded against a charge, so a month with no payment still shows as due.
create table public.charges (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete restrict,
  membership_id uuid references public.memberships (id) on delete restrict,
  kind public.charge_kind not null,
  description text not null check (char_length(description) <= 200),
  period_month date not null check (extract(day from period_month) = 1),
  amount numeric(12, 2) not null check (amount >= 0),
  due_date date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index charges_member_idx on public.charges (member_id, period_month desc);
create index charges_period_idx on public.charges (period_month);
create unique index charges_one_per_membership_kind on public.charges (membership_id, kind) where membership_id is not null;

create sequence public.payment_txn_seq;

-- Append-only. A mistaken payment is voided (reason kept); nothing is ever edited or deleted.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  transaction_code text not null unique,
  charge_id uuid not null references public.charges (id) on delete restrict,
  member_id uuid not null references public.members (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  method public.payment_method not null,
  paid_on date not null default public.dhaka_today(),
  reference text check (char_length(reference) <= 80),
  note text check (char_length(note) <= 300),
  -- Snapshot at the moment of payment, printed on the receipt.
  charge_amount numeric(12, 2) not null,
  paid_before numeric(12, 2) not null,
  balance_after numeric(12, 2) not null check (balance_after >= 0),
  received_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  voided_at timestamptz,
  voided_by uuid references auth.users (id) on delete set null,
  void_reason text,
  check ((voided_at is null) = (void_reason is null))
);

create index payments_member_idx on public.payments (member_id, paid_on desc);
create index payments_charge_idx on public.payments (charge_id);
create index payments_paid_on_idx on public.payments (paid_on desc);

create function public.payments_guard() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Payments cannot be deleted. Void the payment instead.' using errcode = 'P0001';
  end if;
  if old.voided_at is not null then
    raise exception 'This payment is already voided.' using errcode = 'P0001';
  end if;
  if new.voided_at is null
     or row(new.id, new.transaction_code, new.charge_id, new.member_id, new.amount, new.method, new.paid_on,
            new.reference, new.note, new.charge_amount, new.paid_before, new.balance_after, new.received_by,
            new.created_at)
        is distinct from
        row(old.id, old.transaction_code, old.charge_id, old.member_id, old.amount, old.method, old.paid_on,
            old.reference, old.note, old.charge_amount, old.paid_before, old.balance_after, old.received_by,
            old.created_at) then
    raise exception 'Payments cannot be edited. Void the payment and record a new one.' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger payments_guard before update or delete on public.payments
for each row execute function public.payments_guard();

create function public.charges_guard() returns trigger
language plpgsql set search_path = ''
as $$
declare v_paid numeric(12, 2);
begin
  if new.member_id is distinct from old.member_id then
    raise exception 'A charge cannot be moved to another member.' using errcode = 'P0001';
  end if;
  select coalesce(sum(amount), 0) into v_paid from public.payments where charge_id = old.id and voided_at is null;
  if new.amount < v_paid then
    raise exception 'The amount cannot be lower than the % already paid.', v_paid using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger charges_guard before update on public.charges
for each row execute function public.charges_guard();

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  category public.expense_category not null,
  amount numeric(12, 2) not null check (amount > 0),
  spent_on date not null default public.dhaka_today(),
  description text check (char_length(description) <= 300),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index expenses_spent_on_idx on public.expenses (spent_on desc);

create table public.income (
  id uuid primary key default gen_random_uuid(),
  category public.income_category not null,
  amount numeric(12, 2) not null check (amount > 0),
  received_on date not null default public.dhaka_today(),
  description text check (char_length(description) <= 300),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index income_received_on_idx on public.income (received_on desc);

-- ---------------------------------------------------------------- attendance

create table public.attendance (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  visit_date date not null default public.dhaka_today(),
  check_in_at timestamptz not null default now(),
  check_out_at timestamptz,
  auto_closed boolean not null default false,
  method text not null default 'manual' check (method in ('manual', 'qr')),
  recorded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (check_out_at is null or check_out_at >= check_in_at)
);

-- At most one open visit per member: a second check-in while inside is rejected.
create unique index attendance_one_open_visit on public.attendance (member_id) where check_out_at is null;
create index attendance_visit_date_idx on public.attendance (visit_date desc);
create index attendance_member_idx on public.attendance (member_id, check_in_at desc);

-- ---------------------------------------------------------------- workouts

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 80),
  category public.exercise_category not null,
  instructions text check (char_length(instructions) <= 1200),
  image_url text,
  default_sets int not null default 3 check (default_sets between 1 and 20),
  default_reps text not null default '10',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index exercises_category_idx on public.exercises (category);

create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  goal text check (char_length(goal) <= 200),
  level public.workout_level not null default 'beginner',
  description text check (char_length(description) <= 600),
  -- Public plans are listed as programs on the website.
  is_public boolean not null default false,
  summary text check (char_length(summary) <= 300),
  image_url text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workout_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.workout_plans (id) on delete cascade,
  exercise_id uuid not null references public.exercises (id) on delete restrict,
  day_of_week int not null check (day_of_week between 1 and 7),
  position int not null default 0,
  sets int not null check (sets between 1 and 20),
  reps text not null check (char_length(reps) <= 20),
  rest_seconds int check (rest_seconds between 0 and 600),
  notes text check (char_length(notes) <= 200)
);

create index workout_plan_items_plan_idx on public.workout_plan_items (plan_id, day_of_week, position);

create table public.workout_assignments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  plan_id uuid not null references public.workout_plans (id) on delete cascade,
  trainer_id uuid references public.trainers (id) on delete set null,
  start_date date not null default public.dhaka_today(),
  end_date date,
  is_active boolean not null default true,
  notes text check (char_length(notes) <= 300),
  assigned_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index workout_assignments_one_active on public.workout_assignments (member_id) where is_active;
create index workout_assignments_plan_idx on public.workout_assignments (plan_id);

create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  exercise_id uuid references public.exercises (id) on delete set null,
  logged_on date not null default public.dhaka_today(),
  sets int check (sets between 1 and 50),
  reps text check (char_length(reps) <= 20),
  weight_kg numeric(6, 2) check (weight_kg >= 0),
  notes text check (char_length(notes) <= 300),
  recorded_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index workout_logs_member_idx on public.workout_logs (member_id, logged_on desc);

-- ---------------------------------------------------------------- notifications and audit

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  -- Either addressed to one login (a member) or to every user with a role (staff alerts).
  user_id uuid references auth.users (id) on delete cascade,
  recipient_role public.app_role,
  member_id uuid references public.members (id) on delete cascade,
  kind public.notification_kind not null,
  title text not null,
  body text,
  link text,
  dedupe_key text unique,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (user_id is not null or recipient_role is not null)
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_role_idx on public.notifications (recipient_role, created_at desc);

create table public.admin_activity_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_name text,
  action text not null check (char_length(action) <= 80),
  entity_type text,
  entity_id text,
  details jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index admin_activity_logs_created_idx on public.admin_activity_logs (created_at desc);

-- ---------------------------------------------------------------- website content

create table public.site_settings (
  id int primary key default 1 check (id = 1),
  hero_subtext text not null default '',
  about_body text not null default '',
  mission text not null default '',
  vision text not null default '',
  philosophy text not null default '',
  phone text not null default '',
  email text not null default '',
  address text not null default '',
  map_query text not null default '',
  opening_hours text not null default '',
  facebook_url text,
  instagram_url text,
  youtube_url text,
  whatsapp_number text,
  joining_fee numeric(12, 2) not null default 0 check (joining_fee >= 0),
  -- True until an admin saves the real contact details.
  contact_is_sample boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(author_name) <= 80),
  author_detail text check (char_length(author_detail) <= 80),
  quote text not null check (char_length(quote) between 5 and 500),
  is_sample boolean not null default false,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text check (char_length(caption) <= 120),
  category public.gallery_category not null,
  is_published boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  phone text check (char_length(phone) <= 20),
  email text check (char_length(email) <= 200),
  message text not null check (char_length(message) between 5 and 2000),
  handled_at timestamptz,
  handled_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (phone is not null or email is not null)
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);

-- ---------------------------------------------------------------- updated_at triggers

create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger trainers_updated_at before update on public.trainers for each row execute function public.set_updated_at();
create trigger members_updated_at before update on public.members for each row execute function public.set_updated_at();
create trigger plans_updated_at before update on public.membership_plans for each row execute function public.set_updated_at();
create trigger expenses_updated_at before update on public.expenses for each row execute function public.set_updated_at();
create trigger income_updated_at before update on public.income for each row execute function public.set_updated_at();
create trigger exercises_updated_at before update on public.exercises for each row execute function public.set_updated_at();
create trigger workout_plans_updated_at before update on public.workout_plans for each row execute function public.set_updated_at();
create trigger site_settings_updated_at before update on public.site_settings for each row execute function public.set_updated_at();
create trigger testimonials_updated_at before update on public.testimonials for each row execute function public.set_updated_at();
