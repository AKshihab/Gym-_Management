# NATURAL FITNESS GYM — Project brief (binding spec)

Source documents: `natural-fitness-gym-spec.pdf` (12 pages) plus the client's prompt, merged here.
Where they differ, the prompt adds to the PDF; nothing in the PDF is dropped.

Client design note: "don't make it AI type" — the site must not read as a generated template.

## Brand
- Name: NATURAL FITNESS GYM. Tagline: TRAIN HARD. STAY NATURAL.
- Colours: primary background #0B0B0B, secondary #171717, accent #E50914, text white / light gray.
- Typography bold, modern, athletic. Premium, minimal, professional. Smooth animations, hover effects.
- Fully responsive: desktop, laptop, tablet, Android, iPhone. Consistent design system everywhere.

## Images
- Image-led, not text-heavy. Every major section and feature has a relevant photo.
- Gym interiors, athletes, weightlifting, cardio equipment, personal trainers, workouts, lifestyle.
- High-res from Unsplash/Pexels, right aspect ratios, dark overlays, subtle hover, optimized,
  never unrelated, no broken URLs, fallback images.

## Public website pages
Home, About Us, Facilities, Membership Plans, Trainers, Workout Programs, Gallery, Contact Us.

- Home hero: full-width gym photo, brand, headline "BUILD YOUR BODY. TRANSFORM YOUR LIFE.",
  short motivational line, Join Now + Explore Membership buttons.
  Sections: About, Why Choose Us, Facilities, Membership Plans, Trainers, Workout Programs,
  Gallery, Testimonials, Contact info, Footer — each with visuals.
- About: introduction, mission and vision, fitness philosophy, photos.
- Facilities: image cards for Strength Training, Weightlifting, Cardio Zone, Free Weights,
  Personal Training, Locker Facilities (photo, title, description each).
- Membership: 1, 3, 6, 12 months; price in BDT, duration, benefits, Join Now.
  Prices managed from admin. Do not invent final prices: clearly marked editable sample values.
- Trainers: photo, name, specialization, experience, short bio.
- Gallery: interior, training sessions, equipment, trainers, member activities; lightbox viewer.
- Contact: form, phone, address, email, Google Maps, social links.
- Footer, at the absolute bottom below everything: "Developed by SafeTechiT", centered, small,
  elegant; "SafeTechiT" links to https://www.facebook.com/SafeTechiTbd in a new tab, subtle hover,
  gray/white, visible on all screen sizes. Nowhere else.

## Admin dashboard (separate, secure; black/dark-gray with red accents)
Sidebar: Overview, Members, Membership Plans, Payments, Due Management, Attendance, Trainers,
Workout Management, Income & Expenses, Reports, Website Settings, Admin Profile, Logout.

- Overview cards: Total, Active, Expired, New members; Today's attendance; Monthly revenue;
  Total due; Monthly expenses. Revenue charts, membership stats, recent payments, recent
  registrations, upcoming expirations. All from real database records.
- Members: full CRUD, archive, search/sort/filter/pagination, auto Member ID, profile.
  Fields: Member ID, full name, photo, phone, gender, age, address, joining date, plan,
  monthly fee, membership start, expiry, emergency contact, account status.
- Payments: collect, partial, multiple per month, history, printable receipt, transaction ID,
  status, auto due calculation, monthly collection report, search.
  Fields: transaction ID, member ID, member name, payment date, payment month, total fee,
  paid amount, due amount, method, status. Methods: Cash, bKash, Nagad, Bank Transfer.
  Example: fee 1500, paid 1000 → due 500. NEVER overwrite previous transactions.
- Due management: members with balances, search, filter by amount, previous due history,
  record additional payments, auto calculation, expiry alerts; Paid / Partial / Due shown clearly.
- Attendance: daily, check-in/out, member ID search, QR (optional), history, monthly report, stats.
- Trainers: add, edit, profile, photo, specialization, experience, contact, assigned members, status.
- Workouts: plans, assign to members, weekly schedule, exercise library, sets/reps, instructions,
  progress; categories Chest, Back, Shoulder, Biceps, Triceps, Legs, Abs, Cardio; exercise images.
- Income & expenses: income = membership payments, joining fees, other; expenses = equipment,
  electricity, rent, staff salary, maintenance, other. Total income, total expenses, net profit;
  daily, monthly, yearly reports; PDF and Excel downloads. No double-counting of payments.

## Member portal (separate login)
Own profile, membership status and expiry, payment history, outstanding dues, receipt downloads,
attendance history, assigned workout, update allowed profile fields. A member sees only their own data.

## Stack
Next.js, React, TypeScript, Tailwind CSS, Lucide icons; Next.js route handlers / server actions;
Supabase Postgres, Auth, Storage; Recharts; Vercel hosting.

## Database
Tables (recommended): users, members, trainers, membership_plans, memberships, payments,
attendance, workout_plans, exercises, workout_assignments, expenses, income, notifications,
admin_activity_logs. Proper PKs, FKs, indexes, constraints, relationships, RLS.
Payment history and financial records must stay consistent.

## Security
Secure auth, role-based access (admin, trainer, member permissions), RLS, protected routes,
input validation, secure uploads, activity logs. Never expose service-role keys or secrets in
frontend code.

## Additional
Expiry notifications, payment confirmation, printable receipts, advanced search/filters,
data export, backup strategy, website content management, SEO, loading/error/empty states.

## Development rules
Real full-stack app, not a prototype. Every button and form works, every CRUD works, stats from
real data, reusable components, professional structure, validation, sample data for testing,
SQL migrations + setup guide + env var docs, no hardcoded secrets, test before claiming a
feature works, never silently replace backend with mock data.

## Deliverables at the end
Project structure, schema + migrations, env example, setup, admin login setup, testing,
deployment instructions.
