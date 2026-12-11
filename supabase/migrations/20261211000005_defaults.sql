-- Natural Fitness Gym: starting content. This runs in production too.
-- Contact details and prices are samples until an admin saves real ones
-- (contact_is_sample and price_confirmed stay true/false until then).

insert into public.site_settings (
  id, hero_subtext, about_body, mission, vision, philosophy,
  phone, email, address, map_query, opening_hours,
  facebook_url, instagram_url, youtube_url, whatsapp_number,
  joining_fee, contact_is_sample
) values (
  1,
  'Strength, muscle and fitness built the natural way: hard training, real food and coaches who stay with you.',
  'Natural Fitness Gym is a training floor for people who want results they earned. We coach strength, muscle building and conditioning without shortcuts: no steroids, no fat burners, no quick fixes. Every member gets a plan, a coach who checks in, and a place to train hard among people who do the same.',
  'Help every member get stronger, healthier and more confident through drug-free training, honest coaching and steady habits.',
  'Be the gym people in our city trust for natural transformation, where progress is real and lasts.',
  'Train hard, recover well, eat real food and stay natural. Progress comes from showing up, not from a syringe or a pill.',
  '01700000000',
  'info@naturalfitness.example',
  'Sample address, Dhaka, Bangladesh',
  'Dhaka, Bangladesh',
  'Saturday to Thursday 6:00 AM to 10:00 PM, Friday 3:00 PM to 10:00 PM',
  null, null, null, null,
  1000,
  true
)
on conflict (id) do nothing;

insert into public.membership_plans (name, duration_months, price, price_confirmed, benefits, description, is_featured, sort_order)
values
  ('1 Month', 1, 1500, false,
   array['Full gym floor access', 'Locker during visits', 'Starter workout plan'],
   'Try the gym for a month.', false, 1),
  ('3 Months', 3, 4000, false,
   array['Full gym floor access', 'Locker during visits', 'Personal workout plan', 'Monthly progress check'],
   'Long enough to see the first real changes.', false, 2),
  ('6 Months', 6, 7500, false,
   array['Full gym floor access', 'Locker during visits', 'Personal workout plan', 'Monthly progress check', 'Diet guidance'],
   'Our most chosen plan for a full transformation.', true, 3),
  ('12 Months', 12, 13500, false,
   array['Full gym floor access', 'Locker during visits', 'Personal workout plan', 'Monthly progress check', 'Diet guidance', 'Two personal training sessions'],
   'A full year of training at the best monthly rate.', false, 4);

insert into public.exercises (name, category, instructions, image_url, default_sets, default_reps)
values
  ('Barbell bench press', 'chest', 'Lie flat, grip just wider than shoulders, lower the bar to mid-chest and press up.', '/images/exercises/chest.webp', 4, '8-10'),
  ('Incline dumbbell press', 'chest', 'On a 30 degree bench, press the dumbbells up and together, lower with control.', '/images/exercises/chest.webp', 3, '10-12'),
  ('Push-up', 'chest', 'Hands under shoulders, body straight, lower until the chest nearly touches the floor.', '/images/exercises/chest.webp', 3, '15'),
  ('Deadlift', 'back', 'Bar over mid-foot, hinge at the hips, keep the back flat and stand up tall.', '/images/exercises/back.webp', 4, '5'),
  ('Lat pulldown', 'back', 'Pull the bar to the upper chest, squeeze the shoulder blades, return slowly.', '/images/exercises/back.webp', 3, '10-12'),
  ('Seated cable row', 'back', 'Sit tall, pull the handle to the stomach, keep the elbows close.', '/images/exercises/back.webp', 3, '10-12'),
  ('Overhead press', 'shoulder', 'Press the bar from the collarbone to overhead, keep the core tight.', '/images/exercises/shoulder.webp', 4, '6-8'),
  ('Dumbbell lateral raise', 'shoulder', 'Raise the dumbbells out to the side to shoulder height, lower slowly.', '/images/exercises/shoulder.webp', 3, '12-15'),
  ('Face pull', 'shoulder', 'Pull the rope to eye level, elbows high, squeeze the rear shoulders.', '/images/exercises/shoulder.webp', 3, '15'),
  ('Barbell curl', 'biceps', 'Elbows at your sides, curl the bar up, lower it all the way.', '/images/exercises/biceps.webp', 3, '10'),
  ('Hammer curl', 'biceps', 'Palms facing in, curl the dumbbells without swinging.', '/images/exercises/biceps.webp', 3, '12'),
  ('Preacher curl', 'biceps', 'Upper arms on the pad, curl up and lower until the arms are nearly straight.', '/images/exercises/biceps.webp', 3, '10-12'),
  ('Close-grip bench press', 'triceps', 'Hands shoulder-width apart, elbows tucked, press up.', '/images/exercises/triceps.webp', 3, '8-10'),
  ('Rope pushdown', 'triceps', 'Elbows fixed at the sides, push the rope down and spread it at the bottom.', '/images/exercises/triceps.webp', 3, '12-15'),
  ('Bench dip', 'triceps', 'Hands on a bench behind you, lower until the elbows reach 90 degrees, push up.', '/images/exercises/triceps.webp', 3, '12'),
  ('Back squat', 'legs', 'Bar on the upper back, sit down between the heels, drive up through the whole foot.', '/images/exercises/legs.webp', 4, '6-8'),
  ('Romanian deadlift', 'legs', 'Soft knees, push the hips back until the hamstrings stretch, stand up.', '/images/exercises/legs.webp', 3, '8-10'),
  ('Walking lunge', 'legs', 'Step forward, lower the back knee near the floor, step through.', '/images/exercises/legs.webp', 3, '12 each leg'),
  ('Plank', 'abs', 'Forearms down, body in a straight line, hold without letting the hips sag.', '/images/exercises/abs.webp', 3, '45 sec'),
  ('Hanging knee raise', 'abs', 'Hang from the bar, raise the knees to the chest without swinging.', '/images/exercises/abs.webp', 3, '12'),
  ('Cable crunch', 'abs', 'Kneel at the cable, crunch the ribs toward the hips.', '/images/exercises/abs.webp', 3, '15'),
  ('Treadmill intervals', 'cardio', 'Alternate one minute fast with one minute easy.', '/images/exercises/cardio.webp', 1, '20 min'),
  ('Rowing machine', 'cardio', 'Drive with the legs, then lean back and pull, keep a steady pace.', '/images/exercises/cardio.webp', 1, '15 min'),
  ('Jump rope', 'cardio', 'Small jumps on the balls of the feet, turn the rope with the wrists.', '/images/exercises/cardio.webp', 5, '1 min');

insert into public.gallery_images (image_url, caption, category, sort_order)
values
  ('/images/gallery/g01.webp', 'The main training floor', 'interior', 1),
  ('/images/gallery/g02.webp', 'Free weights area', 'equipment', 2),
  ('/images/gallery/g03.webp', 'Heavy deadlift day', 'training', 3),
  ('/images/gallery/g04.webp', 'Squat racks', 'equipment', 4),
  ('/images/gallery/g05.webp', 'Coaching a member through the bench press', 'trainers', 5),
  ('/images/gallery/g06.webp', 'Cardio corner', 'interior', 6),
  ('/images/gallery/g07.webp', 'Morning group session', 'members', 7),
  ('/images/gallery/g08.webp', 'Dumbbell rack', 'equipment', 8),
  ('/images/gallery/g09.webp', 'Pull-up practice', 'training', 9),
  ('/images/gallery/g10.webp', 'Our coaching team', 'trainers', 10),
  ('/images/gallery/g11.webp', 'Members after a hard session', 'members', 11),
  ('/images/gallery/g12.webp', 'Stretching area', 'interior', 12);
