-- Institute Management System (IMS) — initial schema
-- Implements docs/BRD.md: 5 components, 4 roles, RLS-enforced access.

create schema if not exists private;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('admin', 'faculty', 'student', 'staff');
create type public.member_status as enum ('active', 'offboarded');
create type public.course_status as enum ('active', 'archived');
create type public.attendance_status as enum ('present', 'absent', 'late');
create type public.fee_plan as enum ('one_time', 'partial', 'installment');
create type public.payment_status as enum ('paid', 'unpaid', 'partially_paid', 'overdue');

-- ---------------------------------------------------------------------------
-- People: faculty, students, staff and administrators
-- ---------------------------------------------------------------------------
create table public.members (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users (id) on delete set null,
  role public.member_role not null,
  full_name text not null,
  email text not null,
  phone text,
  code text,                       -- employee no. / roll no.
  designation text,                -- faculty / staff title
  monthly_salary numeric(12, 2),   -- faculty / staff
  status public.member_status not null default 'active',
  joined_on date not null default current_date,
  offboarded_on date,
  notes text,
  created_at timestamptz not null default now()
);
create unique index members_email_key on public.members (lower(email));
create index members_role_status_idx on public.members (role, status);

-- ---------------------------------------------------------------------------
-- Courses
-- ---------------------------------------------------------------------------
create table public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  start_date date,
  end_date date,
  fee numeric(12, 2) not null default 0,
  status public.course_status not null default 'active',
  archived_on date,
  created_at timestamptz not null default now(),
  constraint courses_dates_chk check (end_date is null or start_date is null or end_date >= start_date)
);

create table public.course_schedules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  day_of_week smallint not null check (day_of_week between 0 and 6), -- 0 = Sunday
  start_time time not null,
  end_time time not null,
  constraint course_schedules_time_chk check (end_time > start_time)
);
create index course_schedules_course_idx on public.course_schedules (course_id);

create table public.course_faculty (
  course_id uuid not null references public.courses (id) on delete cascade,
  faculty_id uuid not null references public.members (id) on delete cascade,
  assigned_on date not null default current_date,
  primary key (course_id, faculty_id)
);
create index course_faculty_faculty_idx on public.course_faculty (faculty_id);

create table public.enrollments (
  course_id uuid not null references public.courses (id) on delete cascade,
  student_id uuid not null references public.members (id) on delete cascade,
  enrolled_on date not null default current_date,
  primary key (course_id, student_id)
);
create index enrollments_student_idx on public.enrollments (student_id);

-- Individual class sessions of a course (attendance is taken per class)
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  class_date date not null,
  start_time time,
  end_time time,
  topic text,
  created_at timestamptz not null default now()
);
create index classes_course_date_idx on public.classes (course_id, class_date);

create table public.student_attendance (
  class_id uuid not null references public.classes (id) on delete cascade,
  student_id uuid not null references public.members (id) on delete cascade,
  status public.attendance_status not null,
  marked_by uuid references public.members (id) on delete set null,
  marked_at timestamptz not null default now(),
  primary key (class_id, student_id)
);
create index student_attendance_student_idx on public.student_attendance (student_id);

-- Faculty and staff daily attendance
create table public.member_attendance (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  attendance_date date not null,
  status public.attendance_status not null,
  created_at timestamptz not null default now(),
  unique (member_id, attendance_date)
);

-- ---------------------------------------------------------------------------
-- Finance
-- ---------------------------------------------------------------------------
create table public.student_fees (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.members (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  plan public.fee_plan not null default 'one_time',
  total_amount numeric(12, 2) not null check (total_amount >= 0),
  due_date date,                   -- one-time / partial plans
  created_at timestamptz not null default now(),
  unique (student_id, course_id)
);
create index student_fees_course_idx on public.student_fees (course_id);

create table public.fee_installments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.student_fees (id) on delete cascade,
  due_date date not null,
  amount numeric(12, 2) not null check (amount > 0)
);
create index fee_installments_fee_idx on public.fee_installments (fee_id);

create table public.fee_payments (
  id uuid primary key default gen_random_uuid(),
  fee_id uuid not null references public.student_fees (id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  paid_on date not null default current_date,
  note text,
  created_at timestamptz not null default now()
);
create index fee_payments_fee_idx on public.fee_payments (fee_id);

-- Monthly salary for faculty and staff
create table public.salary_payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  period date not null check (extract(day from period) = 1), -- first day of the month
  amount_due numeric(12, 2) not null check (amount_due >= 0),
  amount_paid numeric(12, 2) not null default 0 check (amount_paid >= 0),
  due_date date not null,
  paid_on date,
  created_at timestamptz not null default now(),
  unique (member_id, period)
);

-- ---------------------------------------------------------------------------
-- Status views (security_invoker so RLS of the caller applies)
-- ---------------------------------------------------------------------------
create view public.student_fee_status with (security_invoker = true) as
select
  f.*,
  coalesce(p.paid, 0)::numeric(12, 2) as amount_paid,
  (f.total_amount - coalesce(p.paid, 0))::numeric(12, 2) as balance,
  case
    when coalesce(p.paid, 0) >= f.total_amount then 'paid'
    when (case when f.plan = 'installment' then coalesce(i.due_to_date, 0)
               when f.due_date < current_date then f.total_amount
               else 0 end) > coalesce(p.paid, 0) then 'overdue'
    when coalesce(p.paid, 0) > 0 then 'partially_paid'
    else 'unpaid'
  end::public.payment_status as payment_status
from public.student_fees f
left join lateral (select sum(amount) as paid from public.fee_payments where fee_id = f.id) p on true
left join lateral (
  select sum(amount) as due_to_date from public.fee_installments
  where fee_id = f.id and due_date < current_date
) i on true;

create view public.salary_status with (security_invoker = true) as
select
  s.*,
  (s.amount_due - s.amount_paid)::numeric(12, 2) as balance,
  case
    when s.amount_paid >= s.amount_due then 'paid'
    when s.due_date < current_date then 'overdue'
    when s.amount_paid > 0 then 'partially_paid'
    else 'unpaid'
  end::public.payment_status as payment_status
from public.salary_payments s;

-- ---------------------------------------------------------------------------
-- Auth helpers (private schema is not exposed through the API)
-- ---------------------------------------------------------------------------
create function private.my_member_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.members
  where user_id = (select auth.uid()) and status = 'active'
$$;

create function private.my_role() returns public.member_role
language sql stable security definer set search_path = '' as $$
  select role from public.members
  where user_id = (select auth.uid()) and status = 'active'
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select private.my_role()) = 'admin', false)
$$;

create function private.teaches(p_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.course_faculty
    where course_id = p_course and faculty_id = (select private.my_member_id())
  )
$$;

create function private.enrolled_in(p_course uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.enrollments
    where course_id = p_course and student_id = (select private.my_member_id())
  )
$$;

create function private.teaches_student(p_student uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.enrollments e
    join public.course_faculty cf on cf.course_id = e.course_id
    where e.student_id = p_student and cf.faculty_id = (select private.my_member_id())
  )
$$;

create function private.class_course(p_class uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select course_id from public.classes where id = p_class
$$;

grant usage on schema private to authenticated;
grant execute on all functions in schema private to authenticated;

-- Link a new auth user to the member record with the same email.
-- If no administrator exists yet, the first account to sign up becomes admin.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.members set user_id = new.id
  where lower(email) = lower(new.email) and user_id is null;

  if not found and not exists (select 1 from public.members where role = 'admin') then
    insert into public.members (user_id, role, full_name, email)
    values (new.id, 'admin', coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)), new.email);
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- The reverse case: a member is onboarded after their account already exists.
create function private.link_existing_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.user_id is null then
    select id into new.user_id from auth.users where lower(email) = lower(new.email)
      and not exists (select 1 from public.members m where m.user_id = auth.users.id);
  end if;
  return new;
end;
$$;

create trigger members_link_user before insert or update of email on public.members
  for each row execute function private.link_existing_user();

-- Off-boarding stamps the date; archiving stamps the date.
create function private.stamp_dates() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'members' then
    if new.status = 'offboarded' and old.status <> 'offboarded' then
      new.offboarded_on := coalesce(new.offboarded_on, current_date);
    elsif new.status = 'active' then
      new.offboarded_on := null;
    end if;
  elsif tg_table_name = 'courses' then
    if new.status = 'archived' and old.status <> 'archived' then
      new.archived_on := current_date;
    elsif new.status = 'active' then
      new.archived_on := null;
    end if;
  end if;
  return new;
end;
$$;

create trigger members_stamp before update on public.members
  for each row execute function private.stamp_dates();
create trigger courses_stamp before update on public.courses
  for each row execute function private.stamp_dates();

-- Only students may be enrolled; only faculty may be assigned to courses.
create function private.check_member_role() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r public.member_role;
begin
  if tg_table_name = 'enrollments' then
    select role into r from public.members where id = new.student_id;
    if r is distinct from 'student' then raise exception 'Only students can be enrolled'; end if;
  elsif tg_table_name = 'course_faculty' then
    select role into r from public.members where id = new.faculty_id;
    if r is distinct from 'faculty' then raise exception 'Only faculty can be assigned to courses'; end if;
  elsif tg_table_name = 'member_attendance' or tg_table_name = 'salary_payments' then
    select role into r from public.members where id = new.member_id;
    if r not in ('faculty', 'staff') then raise exception 'Only faculty and staff have attendance/salary records here'; end if;
  end if;
  return new;
end;
$$;

create trigger enrollments_role before insert or update on public.enrollments
  for each row execute function private.check_member_role();
create trigger course_faculty_role before insert or update on public.course_faculty
  for each row execute function private.check_member_role();
create trigger member_attendance_role before insert or update on public.member_attendance
  for each row execute function private.check_member_role();
create trigger salary_payments_role before insert or update on public.salary_payments
  for each row execute function private.check_member_role();

-- Student attendance must be for a student enrolled in that class's course.
create function private.check_attendance_enrollment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.enrollments e join public.classes c on c.course_id = e.course_id
    where c.id = new.class_id and e.student_id = new.student_id
  ) then
    raise exception 'Student is not enrolled in this course';
  end if;
  return new;
end;
$$;

create trigger student_attendance_enrolled before insert or update on public.student_attendance
  for each row execute function private.check_attendance_enrollment();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.members enable row level security;
alter table public.courses enable row level security;
alter table public.course_schedules enable row level security;
alter table public.course_faculty enable row level security;
alter table public.enrollments enable row level security;
alter table public.classes enable row level security;
alter table public.student_attendance enable row level security;
alter table public.member_attendance enable row level security;
alter table public.student_fees enable row level security;
alter table public.fee_installments enable row level security;
alter table public.fee_payments enable row level security;
alter table public.salary_payments enable row level security;

-- Administrator: full access (deletes restricted below)
create policy admin_select on public.members for select to authenticated using ((select private.is_admin()));
create policy admin_insert on public.members for insert to authenticated with check ((select private.is_admin()));
create policy admin_update on public.members for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
-- Only historical (off-boarded) records can be deleted, and only by the admin.
create policy admin_delete on public.members for delete to authenticated using ((select private.is_admin()) and status = 'offboarded');

create policy admin_select on public.courses for select to authenticated using ((select private.is_admin()));
create policy admin_insert on public.courses for insert to authenticated with check ((select private.is_admin()));
create policy admin_update on public.courses for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
-- Only archived courses can be deleted, and only by the admin.
create policy admin_delete on public.courses for delete to authenticated using ((select private.is_admin()) and status = 'archived');

do $$
declare t text;
begin
  foreach t in array array['course_schedules','course_faculty','enrollments','classes','student_attendance',
                           'member_attendance','student_fees','fee_installments','fee_payments','salary_payments']
  loop
    execute format('create policy admin_all on public.%I for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()))', t);
  end loop;
end $$;

-- Own member record (all roles)
create policy own_select on public.members for select to authenticated
  using (id = (select private.my_member_id()));
-- Faculty: students enrolled in their courses (names for attendance)
create policy faculty_students on public.members for select to authenticated
  using (role = 'student' and (select private.my_role()) = 'faculty' and private.teaches_student(id));

-- Courses: faculty see assigned, students see enrolled
create policy member_courses on public.courses for select to authenticated
  using (private.teaches(id) or private.enrolled_in(id));
create policy member_schedules on public.course_schedules for select to authenticated
  using (private.teaches(course_id) or private.enrolled_in(course_id));
create policy member_course_faculty on public.course_faculty for select to authenticated
  using (private.teaches(course_id) or private.enrolled_in(course_id));
create policy member_enrollments on public.enrollments for select to authenticated
  using (student_id = (select private.my_member_id()) or private.teaches(course_id));

-- Classes: faculty view and create classes of their courses; students view
create policy member_classes on public.classes for select to authenticated
  using (private.teaches(course_id) or private.enrolled_in(course_id));
create policy faculty_classes_insert on public.classes for insert to authenticated
  with check (private.teaches(course_id));
create policy faculty_classes_update on public.classes for update to authenticated
  using (private.teaches(course_id)) with check (private.teaches(course_id));

-- Student attendance: faculty view/enter for their courses; students view own
create policy member_student_attendance on public.student_attendance for select to authenticated
  using (student_id = (select private.my_member_id()) or private.teaches(private.class_course(class_id)));
create policy faculty_attendance_insert on public.student_attendance for insert to authenticated
  with check (private.teaches(private.class_course(class_id)));
create policy faculty_attendance_update on public.student_attendance for update to authenticated
  using (private.teaches(private.class_course(class_id)))
  with check (private.teaches(private.class_course(class_id)));

-- Own faculty/staff attendance
create policy own_member_attendance on public.member_attendance for select to authenticated
  using (member_id = (select private.my_member_id()));

-- Own fees (students)
create policy own_fees on public.student_fees for select to authenticated
  using (student_id = (select private.my_member_id()));
create policy own_installments on public.fee_installments for select to authenticated
  using (exists (select 1 from public.student_fees f where f.id = fee_id and f.student_id = (select private.my_member_id())));
create policy own_fee_payments on public.fee_payments for select to authenticated
  using (exists (select 1 from public.student_fees f where f.id = fee_id and f.student_id = (select private.my_member_id())));

-- Own salary (faculty, staff)
create policy own_salary on public.salary_payments for select to authenticated
  using (member_id = (select private.my_member_id()));

-- Grants: no anonymous access to institute data
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
