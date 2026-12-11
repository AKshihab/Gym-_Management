-- Natural Fitness Gym: LOCAL DEMO DATA ONLY. Never run this against production.
-- Loaded by `supabase db reset`. Names and people here are fictional.
--
-- Demo logins:
--   admin@naturalfitness.test   / NaturalAdmin#2026
--   trainer@naturalfitness.test / NaturalTrainer#2026
--   member@naturalfitness.test  / NaturalMember#2026  (member NFG-0001)

-- ---------------------------------------------------------------- logins

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt(u.pw, extensions.gen_salt('bf')), now(),
  jsonb_build_object('provider', 'email', 'providers', array['email'], 'role', u.role),
  jsonb_build_object('full_name', u.full_name), now(), now(),
  '', '', '', '', '', '', '', ''
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'admin@naturalfitness.test', 'NaturalAdmin#2026', 'admin', 'Gym Admin'),
  ('a0000000-0000-4000-8000-000000000002'::uuid, 'trainer@naturalfitness.test', 'NaturalTrainer#2026', 'trainer', 'Sajid Rahman'),
  ('a0000000-0000-4000-8000-000000000003'::uuid, 'member@naturalfitness.test', 'NaturalMember#2026', 'member', 'Arif Hossain')
) as u (id, email, pw, role, full_name);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u
where u.email like '%@naturalfitness.test';

-- ---------------------------------------------------------------- everything else

do $$
declare
  v_admin uuid := 'a0000000-0000-4000-8000-000000000001';
  v_trainer_user uuid := 'a0000000-0000-4000-8000-000000000002';
  v_member_user uuid := 'a0000000-0000-4000-8000-000000000003';
  v_today date := public.dhaka_today();
  v_trainers uuid[];
  v_plans uuid[];
  v_names text[] := array[
    'Arif Hossain', 'Nusrat Jahan', 'Rakib Hasan', 'Farhana Islam', 'Mahmudul Haque', 'Sumaiya Akter',
    'Tanvir Ahmed', 'Jannatul Ferdous', 'Shakil Mia', 'Rumana Begum', 'Asif Iqbal', 'Sadia Rahman',
    'Kamrul Hasan', 'Tasnim Chowdhury', 'Nayeem Islam', 'Mithila Sarkar', 'Rashedul Alam', 'Lamia Khan',
    'Fahim Mahmud', 'Shirin Sultana', 'Habibur Rahman', 'Anika Tabassum', 'Sohel Rana', 'Moumita Das'];
  v_genders text[] := array[
    'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female',
    'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female', 'male', 'female'];
  v_methods public.payment_method[] := array['cash', 'bkash', 'nagad', 'bank_transfer']::public.payment_method[];
  v_member uuid;
  v_members uuid[] := '{}';
  v_joined date;
  v_start date;
  ms public.memberships;
  ch record;
  v_paid_on date;
  v_roll float;
  v_day date;
  v_in timestamptz;
  v_month date;
  v_plan uuid;
  v_ex uuid[];
  i int;
  d int;
begin
  perform setseed(0.42);
  -- Act as the demo admin so the functions' role checks pass.
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);

  -- Trainers
  insert into public.trainers (user_id, full_name, specialization, experience_years, phone, email, bio, photo_url, sort_order)
  values
    (v_trainer_user, 'Sajid Rahman', 'Strength and powerlifting', 9, '01711000001', 'trainer@naturalfitness.test',
     'National-level natural powerlifter. Coaches the big three lifts with a focus on safe technique.', '/images/trainers/sajid.webp', 1),
    (null, 'Tahmina Akter', 'Women''s strength and fat loss', 6, '01711000002', null,
     'Helps members build strength and lose fat with simple, sustainable training and food habits.', '/images/trainers/tahmina.webp', 2),
    (null, 'Rezaul Karim', 'Muscle building', 11, '01711000003', null,
     'Natural bodybuilding competitor. Writes hypertrophy programs that fit around work and family.', '/images/trainers/rezaul.webp', 3),
    (null, 'Imtiaz Hossain', 'Conditioning and mobility', 4, '01711000004', null,
     'Runs the conditioning sessions and keeps members moving well and injury free.', '/images/trainers/imtiaz.webp', 4);
  select array_agg(id order by sort_order) into v_trainers from public.trainers;
  select array_agg(id order by sort_order) into v_plans from public.membership_plans;

  -- Members, memberships and payments
  for i in 1..24 loop
    v_joined := v_today - (case when i = 1 then 200 else (random() * 420)::int end);
    insert into public.members (user_id, full_name, phone, email, gender, age, address, joining_date, monthly_fee,
                                emergency_contact_name, emergency_contact_phone, trainer_id, created_by)
    values (
      case when i = 1 then v_member_user end,
      v_names[i],
      '0171' || lpad(i::text, 7, '0'),
      case when i = 1 then 'member@naturalfitness.test' end,
      v_genders[i]::public.gender,
      18 + (random() * 32)::int,
      (array['Mirpur', 'Dhanmondi', 'Uttara', 'Mohammadpur', 'Banani', 'Bashundhara'])[1 + (random() * 5)::int] || ', Dhaka',
      v_joined,
      1500,
      'Family contact',
      '0181' || lpad(i::text, 7, '0'),
      v_trainers[1 + (random() * 3)::int],
      v_admin
    ) returning id into v_member;
    v_members := v_members || v_member;

    -- Chain memberships from the joining date. Every sixth member lets theirs lapse.
    v_start := v_joined;
    loop
      ms := public.assign_membership(v_member, v_plans[1 + (random() * 3)::int], v_start, null, v_start = v_joined);
      exit when ms.end_date >= v_today;
      exit when i % 6 = 0 and random() < 0.6;
      v_start := ms.end_date + 1;
    end loop;

    -- Older charges are paid; the latest ones mix paid, partial and unpaid.
    for ch in
      select c.id, c.amount, c.due_date, c.period_month from public.charges c where c.member_id = v_member order by c.due_date
    loop
      v_paid_on := least(ch.due_date + (random() * 5)::int, v_today);
      v_roll := random();
      if ch.period_month < date_trunc('month', v_today - 45)::date or v_roll < 0.55 then
        perform public.record_payment(ch.id, ch.amount, v_methods[1 + (random() * 3)::int], v_paid_on);
      elsif v_roll < 0.8 and ch.amount > 500 then
        perform public.record_payment(ch.id, 500, v_methods[1 + (random() * 3)::int], v_paid_on);
      end if;
    end loop;
  end loop;

  -- Attendance for the last 60 days, for members with a membership covering that day.
  for d in 1..60 loop
    v_day := v_today - d;
    for i in 1..24 loop
      continue when random() > 0.45;
      continue when not exists (select 1 from public.memberships
                                where member_id = v_members[i] and v_day between start_date and end_date);
      v_in := (v_day + time '06:00' + make_interval(mins => (random() * 840)::int)) at time zone 'Asia/Dhaka';
      insert into public.attendance (member_id, visit_date, check_in_at, check_out_at, method, recorded_by)
      values (v_members[i], v_day, v_in, v_in + make_interval(mins => 45 + (random() * 75)::int),
              case when random() < 0.3 then 'qr' else 'manual' end, v_admin);
    end loop;
  end loop;

  -- A few members inside right now (not NFG-0001, so the tests start from a clean state).
  for i in 2..5 loop
    if exists (select 1 from public.memberships where member_id = v_members[i] and v_today between start_date and end_date) then
      insert into public.attendance (member_id, visit_date, check_in_at, method, recorded_by)
      values (v_members[i], v_today, now() - make_interval(mins => 10 * i), 'manual', v_admin);
    end if;
  end loop;

  -- Expenses and other income for the last 14 months.
  for d in 0..13 loop
    v_month := (date_trunc('month', v_today) - make_interval(months => d))::date;
    insert into public.expenses (category, amount, spent_on, description, created_by) values
      ('rent', 35000, v_month, 'Monthly rent', v_admin),
      ('staff_salary', 60000, least(v_month + 4, v_today), 'Trainer and staff salaries', v_admin);
    if v_month + 9 <= v_today then
      insert into public.expenses (category, amount, spent_on, description, created_by)
      values ('electricity', 7000 + (random() * 3000)::int, v_month + 9, 'Electricity bill', v_admin);
    end if;
    if random() < 0.4 and v_month + 14 <= v_today then
      insert into public.expenses (category, amount, spent_on, description, created_by)
      values ('maintenance', 2000 + (random() * 6000)::int, v_month + 14, 'Machine servicing', v_admin);
    end if;
    if v_month + 7 <= v_today then
      insert into public.income (category, amount, received_on, description, created_by) values
        ('supplements', 3000 + (random() * 5000)::int, v_month + 7, 'Protein and supplement sales', v_admin),
        ('day_pass', 200 * (1 + (random() * 10)::int), v_month + 7, 'Day passes', v_admin);
    end if;
    if random() < 0.5 and v_month + 12 <= v_today then
      insert into public.income (category, amount, received_on, description, created_by)
      values ('personal_training', 5000, v_month + 12, 'Personal training package', v_admin);
    end if;
  end loop;

  -- Workout plans, items and assignments.
  insert into public.workout_plans (name, goal, level, description, is_public, summary, image_url, created_by)
  values
    ('Beginner full body', 'Learn the main lifts and build a base', 'beginner',
     'Three full-body sessions a week built on the basic barbell lifts.', true,
     'Three sessions a week that teach the squat, press, row and deadlift.', '/images/programs/full-body.webp', v_admin),
    ('Strength split', 'Get stronger on the big lifts', 'intermediate',
     'Four days a week, upper and lower body, heavy compound lifts first.', false, null, null, v_admin),
    ('Fat loss conditioning', 'Lose fat and keep muscle', 'intermediate',
     'Strength circuits with cardio finishers, four days a week.', false, null, null, v_admin);

  for v_plan in select id from public.workout_plans loop
    select array_agg(id order by random()) into v_ex from public.exercises;
    for i in 1..9 loop
      insert into public.workout_plan_items (plan_id, exercise_id, day_of_week, position, sets, reps, rest_seconds)
      values (v_plan, v_ex[i], 1 + (i - 1) / 3 * 2, (i - 1) % 3, 3, '10', 90);
    end loop;
  end loop;

  for i in 1..6 loop
    perform public.assign_workout(v_members[i], (select id from public.workout_plans order by name offset (i % 3) limit 1),
                                  v_trainers[1 + (i % 4)], v_today - 14);
  end loop;

  -- Sample testimonials, labelled as samples on the site.
  insert into public.testimonials (author_name, author_detail, quote, is_sample, sort_order) values
    ('Sample member', 'Member for 1 year', 'I put on 6 kg of muscle in a year without a single supplement shortcut. The coaches check my form every session.', true, 1),
    ('Sample member', 'Member for 8 months', 'I lost 11 kg and I am stronger than I have ever been. The plan was simple and I could stick to it.', true, 2),
    ('Sample member', 'Member for 2 years', 'Clean, serious and friendly. Nobody here pushes pills, they push you to train properly.', true, 3),
    ('Sample member', 'Member for 6 months', 'My back pain is gone since I learned to deadlift properly with Sajid.', true, 4);

  perform public.refresh_expiry_notifications();
end $$;
