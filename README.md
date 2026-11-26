# Institute Management System (IMS)

Next.js 16 + Supabase implementation of [docs/BRD.md](docs/BRD.md): Course, Faculty, Student, Staff and Finance management with four roles (Administrator, Faculty, Student, Staff). Access rules are enforced in the database with Row Level Security, not only in the UI.

## Setup

1. **Environment** — `.env.local` (git-ignored):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```
2. **Database** — apply `supabase/migrations/20261126000000_init.sql`, either by pasting it into the Supabase SQL editor or with `npx supabase db push` after `npx supabase link`.
3. **Demo data (optional)** — run `supabase/seed_demo.sql` the same way. It creates sample courses, people, attendance, fees and salaries, plus four confirmed login accounts (password `Demo@12345`):

   | Role | Email |
   |---|---|
   | Administrator | demo-admin@example.com |
   | Faculty | demo-faculty@example.com |
   | Student | demo-student@example.com |
   | Staff | demo-staff@example.com |

   Set `DEMO_LOGIN=true` to show one-click buttons for these accounts on the sign-in page. Remove it (and delete the demo accounts) before real use: anyone with the link can sign in as the demo admin.
4. **Run** — `npm install`, then `npm run dev`.

## Accounts and roles

- The **first account to sign up** on a fresh database becomes the Administrator. (With the demo seed loaded, the demo admin already holds that role.)
- The admin onboards faculty, students and staff with their email address. When that person signs up with the same email, the account is linked to their record and role automatically. Accounts with no matching record get no access.
- Off-boarded people can no longer sign in. Their records stay as history until the admin deletes them.

## What each role sees

| Role | Pages |
|---|---|
| Administrator | Dashboard, Courses (details, timings, faculty, enrolment, classes and attendance, archive/delete), Faculty / Students / Staff directories (onboard, off-board, delete history), faculty and staff attendance, student fees (one-time / partial / installments, payments), monthly salaries |
| Faculty | Assigned courses, classes and student attendance entry, enrolled students' attendance, own attendance, own salary status |
| Student | Enrolled courses and timings, own attendance per class, own fee status |
| Staff | Own attendance, own salary status |

## Rules enforced in the database

- Only **archived** courses and only **off-boarded** people can be deleted, and only by the admin.
- Only students can be enrolled, only faculty can be assigned to courses, and student attendance can only be marked for students enrolled in that course.
- Payment statuses (Paid, Unpaid, Partially Paid, Overdue) are computed by the `student_fee_status` and `salary_status` views, so they never drift from the payments recorded.
