-- Demo accounts and sample data for the Institute Management System.
-- Safe to re-run: does nothing if the demo admin already exists.
--
-- Demo logins (password for all: Demo@12345)
--   demo-admin@example.com    Administrator
--   demo-faculty@example.com  Faculty
--   demo-student@example.com  Student
--   demo-staff@example.com    Staff

do $$
declare
  pw text := extensions.crypt('Demo@12345', extensions.gen_salt('bf'));
  m_admin uuid; f1 uuid; f2 uuid; f3 uuid;
  s1 uuid; s2 uuid; s3 uuid; s4 uuid; s5 uuid; s6 uuid;
  st1 uuid; st2 uuid;
  c_web uuid; c_ds uuid; c_gd uuid; c_old uuid;
  cls uuid; fee uuid;
  d date; i int; acct record;
  this_month date := date_trunc('month', current_date)::date;
  last_month date := (date_trunc('month', current_date) - interval '1 month')::date;
begin
  if exists (select 1 from public.members where email = 'demo-admin@example.com') then
    raise notice 'Demo data already present; skipping.';
    return;
  end if;

  -- People --------------------------------------------------------------
  insert into public.members (role, full_name, email, phone, code, designation, monthly_salary, joined_on)
  values ('admin', 'Demo Administrator', 'demo-admin@example.com', '+92 300 0000001', 'ADM-001', 'Institute Administrator', null, current_date - 400)
  returning id into m_admin;

  insert into public.members (role, full_name, email, phone, code, designation, monthly_salary, joined_on) values
    ('faculty', 'Ayesha Siddiqui', 'demo-faculty@example.com', '+92 300 1000001', 'FAC-001', 'Senior Lecturer, Web Development', 180000, current_date - 380)
    returning id into f1;
  insert into public.members (role, full_name, email, phone, code, designation, monthly_salary, joined_on) values
    ('faculty', 'Bilal Ahmed', 'bilal.ahmed@example.com', '+92 300 1000002', 'FAC-002', 'Lecturer, Data Science', 160000, current_date - 300)
    returning id into f2;
  insert into public.members (role, full_name, email, phone, code, designation, monthly_salary, joined_on) values
    ('faculty', 'Sana Malik', 'sana.malik@example.com', '+92 300 1000003', 'FAC-003', 'Visiting Faculty, Design', 90000, current_date - 120)
    returning id into f3;

  insert into public.members (role, full_name, email, phone, code, joined_on) values
    ('student', 'Hamza Khan', 'demo-student@example.com', '+92 301 2000001', 'STU-2026-001', current_date - 60) returning id into s1;
  insert into public.members (role, full_name, email, phone, code, joined_on) values
    ('student', 'Fatima Noor', 'fatima.noor@example.com', '+92 301 2000002', 'STU-2026-002', current_date - 60) returning id into s2;
  insert into public.members (role, full_name, email, phone, code, joined_on) values
    ('student', 'Usman Tariq', 'usman.tariq@example.com', '+92 301 2000003', 'STU-2026-003', current_date - 58) returning id into s3;
  insert into public.members (role, full_name, email, phone, code, joined_on) values
    ('student', 'Zainab Raza', 'zainab.raza@example.com', '+92 301 2000004', 'STU-2026-004', current_date - 55) returning id into s4;
  insert into public.members (role, full_name, email, phone, code, joined_on) values
    ('student', 'Ali Hassan', 'ali.hassan@example.com', '+92 301 2000005', 'STU-2026-005', current_date - 50) returning id into s5;
  insert into public.members (role, full_name, email, phone, code, joined_on, status, offboarded_on) values
    ('student', 'Maryam Iqbal', 'maryam.iqbal@example.com', '+92 301 2000006', 'STU-2025-019', current_date - 300, 'active', null) returning id into s6;

  insert into public.members (role, full_name, email, phone, code, designation, monthly_salary, joined_on) values
    ('staff', 'Imran Qureshi', 'demo-staff@example.com', '+92 302 3000001', 'STF-001', 'Accounts Officer', 85000, current_date - 350) returning id into st1;
  insert into public.members (role, full_name, email, phone, code, designation, monthly_salary, joined_on) values
    ('staff', 'Nadia Farooq', 'nadia.farooq@example.com', '+92 302 3000002', 'STF-002', 'Front Desk Coordinator', 60000, current_date - 200) returning id into st2;

  -- Courses -------------------------------------------------------------
  insert into public.courses (title, description, start_date, end_date, fee) values
    ('Web Development Fundamentals', 'HTML, CSS, JavaScript and building responsive websites from scratch.', current_date - 42, current_date + 48, 45000)
    returning id into c_web;
  insert into public.courses (title, description, start_date, end_date, fee) values
    ('Data Science with Python', 'Python, pandas, visualisation and an introduction to machine learning.', current_date - 35, current_date + 55, 60000)
    returning id into c_ds;
  insert into public.courses (title, description, start_date, end_date, fee) values
    ('Graphic Design Essentials', 'Typography, colour, layout and working with design tools.', current_date + 10, current_date + 70, 30000)
    returning id into c_gd;
  insert into public.courses (title, description, start_date, end_date, fee, status) values
    ('Office Productivity (2025)', 'Discontinued course kept for historical records.', current_date - 400, current_date - 310, 15000, 'archived')
    returning id into c_old;

  insert into public.course_schedules (course_id, day_of_week, start_time, end_time) values
    (c_web, 1, '10:00', '12:00'), (c_web, 3, '10:00', '12:00'),
    (c_ds, 2, '14:00', '16:00'), (c_ds, 4, '14:00', '16:00'),
    (c_gd, 6, '11:00', '13:00');

  insert into public.course_faculty (course_id, faculty_id) values
    (c_web, f1), (c_ds, f2), (c_ds, f1), (c_gd, f3), (c_old, f2);

  insert into public.enrollments (course_id, student_id, enrolled_on) values
    (c_web, s1, current_date - 45), (c_web, s2, current_date - 45), (c_web, s3, current_date - 44), (c_web, s4, current_date - 43),
    (c_ds, s1, current_date - 38), (c_ds, s4, current_date - 38), (c_ds, s5, current_date - 36),
    (c_gd, s2, current_date - 5), (c_gd, s5, current_date - 4),
    (c_old, s6, current_date - 400);

  -- Past classes with attendance (Mon/Wed for web, Tue/Thu for data science)
  for d in select g::date from generate_series(current_date - 41, current_date, interval '1 day') g loop
    if extract(dow from d) in (1, 3) then
      insert into public.classes (course_id, class_date, start_time, end_time, topic)
      values (c_web, d, '10:00', '12:00', 'Session ' || (select count(*) + 1 from public.classes where course_id = c_web))
      returning id into cls;
      insert into public.student_attendance (class_id, student_id, status, marked_by)
      select cls, e.student_id,
             (case when random() < 0.78 then 'present' when random() < 0.5 then 'late' else 'absent' end)::public.attendance_status,
             f1
      from public.enrollments e where e.course_id = c_web;
    elsif extract(dow from d) in (2, 4) then
      insert into public.classes (course_id, class_date, start_time, end_time, topic)
      values (c_ds, d, '14:00', '16:00', 'Session ' || (select count(*) + 1 from public.classes where course_id = c_ds))
      returning id into cls;
      insert into public.student_attendance (class_id, student_id, status, marked_by)
      select cls, e.student_id,
             (case when random() < 0.8 then 'present' when random() < 0.5 then 'late' else 'absent' end)::public.attendance_status,
             f2
      from public.enrollments e where e.course_id = c_ds;
    end if;
  end loop;

  -- Faculty & staff attendance for the last 20 weekdays
  for d in select g::date from generate_series(current_date - 27, current_date, interval '1 day') g loop
    if extract(dow from d) between 1 and 5 then
      insert into public.member_attendance (member_id, attendance_date, status)
      select x, d, (case when random() < 0.85 then 'present' when random() < 0.6 then 'late' else 'absent' end)::public.attendance_status
      from unnest(array[f1, f2, f3, st1, st2]) x;
    end if;
  end loop;

  -- Student fees: a mix of every payment status
  -- Hamza, web: one-time, fully paid
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s1, c_web, 'one_time', 45000, current_date - 40) returning id into fee;
  insert into public.fee_payments (fee_id, amount, paid_on, note) values (fee, 45000, current_date - 41, 'Receipt #1001');
  -- Hamza, data science: installments, on track
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s1, c_ds, 'installment', 60000, current_date - 35) returning id into fee;
  insert into public.fee_installments (fee_id, due_date, amount) values (fee, current_date - 35, 20000), (fee, current_date - 5, 20000), (fee, current_date + 25, 20000);
  insert into public.fee_payments (fee_id, amount, paid_on, note) values (fee, 20000, current_date - 36, 'Installment 1'), (fee, 20000, current_date - 6, 'Installment 2');
  -- Fatima, web: partial, overdue
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s2, c_web, 'partial', 45000, current_date - 10) returning id into fee;
  insert into public.fee_payments (fee_id, amount, paid_on, note) values (fee, 20000, current_date - 40, 'First part');
  -- Usman, web: one-time, overdue and unpaid
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s3, c_web, 'one_time', 45000, current_date - 15);
  -- Zainab, web: partial, not yet due
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s4, c_web, 'partial', 45000, current_date + 20) returning id into fee;
  insert into public.fee_payments (fee_id, amount, paid_on, note) values (fee, 15000, current_date - 20, 'Advance');
  -- Zainab, data science: installments, second one missed (overdue)
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s4, c_ds, 'installment', 60000, current_date - 35) returning id into fee;
  insert into public.fee_installments (fee_id, due_date, amount) values (fee, current_date - 35, 20000), (fee, current_date - 5, 20000), (fee, current_date + 25, 20000);
  insert into public.fee_payments (fee_id, amount, paid_on, note) values (fee, 20000, current_date - 34, 'Installment 1');
  -- Ali, data science: paid
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s5, c_ds, 'one_time', 60000, current_date - 30) returning id into fee;
  insert into public.fee_payments (fee_id, amount, paid_on) values (fee, 60000, current_date - 32);
  -- Upcoming design course: unpaid, not due yet
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s2, c_gd, 'one_time', 30000, current_date + 10);
  insert into public.student_fees (student_id, course_id, plan, total_amount, due_date) values (s5, c_gd, 'one_time', 30000, current_date + 10);

  -- Salaries: last month paid, this month outstanding (one partially paid)
  insert into public.salary_payments (member_id, period, amount_due, amount_paid, due_date, paid_on)
  select id, last_month, monthly_salary, monthly_salary, last_month + 27, last_month + 27
  from public.members where role in ('faculty', 'staff') and monthly_salary is not null;
  insert into public.salary_payments (member_id, period, amount_due, amount_paid, due_date)
  select id, this_month, monthly_salary, 0, this_month + 27
  from public.members where role in ('faculty', 'staff') and monthly_salary is not null;
  update public.salary_payments set amount_paid = 40000, paid_on = current_date where member_id = f3 and period = this_month;

  -- A historical (off-boarded) student and staff member
  update public.members set status = 'offboarded', offboarded_on = current_date - 300 where id = s6;
  insert into public.members (role, full_name, email, code, designation, monthly_salary, joined_on, status, offboarded_on)
  values ('staff', 'Kamran Javed', 'kamran.javed@example.com', 'STF-000', 'Office Assistant', 50000, current_date - 700, 'offboarded', current_date - 90);

  -- Login accounts for the four demo users ------------------------------
  for acct in select * from (values
      ('demo-admin@example.com', 'Demo Administrator'),
      ('demo-faculty@example.com', 'Ayesha Siddiqui'),
      ('demo-student@example.com', 'Hamza Khan'),
      ('demo-staff@example.com', 'Imran Qureshi')) v(email, name)
  loop
    with u as (
      insert into auth.users (
        instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
        confirmation_token, recovery_token, email_change_token_new, email_change,
        email_change_token_current, phone_change, phone_change_token, reauthentication_token
      ) values (
        '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
        acct.email, pw, now(),
        '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', acct.name), now(), now(),
        '', '', '', '', '', '', '', ''
      ) returning id, email
    )
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true, 'phone_verified', false), 'email', now(), now(), now()
    from u;
  end loop;
end $$;
