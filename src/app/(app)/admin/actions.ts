"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
const s = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};
const n = (f: FormData, k: string) => {
  const v = s(f, k);
  return v === null ? null : Number(v);
};

function backOf(f: FormData, fallback: string) {
  const b = s(f, "back");
  return b && b.startsWith("/") && !b.startsWith("//") ? b : fallback;
}

function finish(path: string, error?: { message: string } | null, ok?: string): never {
  const sep = path.includes("?") ? "&" : "?";
  if (error) redirect(`${path}${sep}error=${encodeURIComponent(friendly(error.message))}`);
  revalidatePath("/", "layout");
  redirect(ok ? `${path}${sep}ok=${encodeURIComponent(ok)}` : path);
}

function friendly(msg: string) {
  if (msg.includes("members_email_key")) return "A person with this email address already exists.";
  if (msg.includes("duplicate key") && msg.includes("student_fees")) return "This student already has a fee record for this course.";
  if (msg.includes("duplicate key")) return "That record already exists.";
  if (msg.includes("courses_dates_chk")) return "End date cannot be before the start date.";
  if (msg.includes("course_schedules_time_chk")) return "End time must be after the start time.";
  return msg;
}

async function admin() {
  return (await requireRole("admin")).supabase;
}

// ---------------------------------------------------------------------------
// People (faculty / students / staff)
// ---------------------------------------------------------------------------
const ROLE_PATH = { faculty: "faculty", student: "students", staff: "staff", admin: "faculty" } as const;

export async function saveMember(f: FormData) {
  const db = await admin();
  const id = s(f, "id");
  const role = s(f, "role") as keyof typeof ROLE_PATH;
  const row = {
    full_name: s(f, "full_name"),
    email: s(f, "email")?.toLowerCase(),
    phone: s(f, "phone"),
    code: s(f, "code"),
    designation: s(f, "designation"),
    monthly_salary: n(f, "monthly_salary"),
    joined_on: s(f, "joined_on") ?? undefined,
    notes: s(f, "notes"),
  };
  if (!row.full_name || !row.email) finish(backOf(f, "/admin"), { message: "Name and email are required." });

  if (id) {
    const { error } = await db.from("members").update(row).eq("id", id);
    finish(backOf(f, `/admin/people/${id}`), error, "Details saved.");
  }
  const { data, error } = await db.from("members").insert({ ...row, role }).select("id").single();
  if (error) finish(backOf(f, `/admin/${ROLE_PATH[role]}`), error);
  finish(`/admin/people/${data!.id}`, null, "Onboarded. They can now create an account with this email to sign in.");
}

export async function setMemberStatus(f: FormData) {
  const db = await admin();
  const id = s(f, "id")!;
  const status = s(f, "status") === "offboarded" ? "offboarded" : "active";
  const { error } = await db.from("members").update({ status, offboarded_on: s(f, "offboarded_on") }).eq("id", id);
  finish(`/admin/people/${id}`, error, status === "offboarded" ? "Off-boarded. Their records are kept as history." : "Re-activated.");
}

export async function deleteMember(f: FormData) {
  const db = await admin();
  const id = s(f, "id")!;
  const { data: m } = await db.from("members").select("role,status").eq("id", id).single();
  if (m?.status !== "offboarded") finish(`/admin/people/${id}`, { message: "Only off-boarded records can be deleted. Off-board this person first." });
  const { error } = await db.from("members").delete().eq("id", id);
  if (error) finish(`/admin/people/${id}`, error);
  finish(`/admin/${ROLE_PATH[m!.role as keyof typeof ROLE_PATH]}`, null, "Historical record deleted.");
}

// ---------------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------------
export async function saveCourse(f: FormData) {
  const db = await admin();
  const id = s(f, "id");
  const row = {
    title: s(f, "title"),
    description: s(f, "description"),
    start_date: s(f, "start_date"),
    end_date: s(f, "end_date"),
    fee: n(f, "fee") ?? 0,
  };
  if (!row.title) finish(backOf(f, "/admin/courses"), { message: "Course title is required." });
  if (id) {
    const { error } = await db.from("courses").update(row).eq("id", id);
    finish(`/admin/courses/${id}`, error, "Course saved.");
  }
  const { data, error } = await db.from("courses").insert(row).select("id").single();
  if (error) finish("/admin/courses", error);
  finish(`/admin/courses/${data!.id}`, null, "Course created. Add class timings, faculty and students below.");
}

export async function setCourseStatus(f: FormData) {
  const db = await admin();
  const id = s(f, "id")!;
  const status = s(f, "status") === "archived" ? "archived" : "active";
  const { error } = await db.from("courses").update({ status }).eq("id", id);
  finish(`/admin/courses/${id}`, error, status === "archived" ? "Course archived." : "Course restored.");
}

export async function deleteCourse(f: FormData) {
  const db = await admin();
  const id = s(f, "id")!;
  const { data: c } = await db.from("courses").select("status").eq("id", id).single();
  if (c?.status !== "archived") finish(`/admin/courses/${id}`, { message: "Only archived courses can be deleted. Archive it first." });
  const { error } = await db.from("courses").delete().eq("id", id);
  if (error) finish(`/admin/courses/${id}`, error);
  finish("/admin/courses", null, "Course deleted.");
}

export async function addSchedule(f: FormData) {
  const db = await admin();
  const course_id = s(f, "course_id")!;
  const days = f.getAll("day_of_week").map(Number);
  if (!days.length) finish(`/admin/courses/${course_id}`, { message: "Pick at least one day." });
  const rows = days.map((d) => ({ course_id, day_of_week: d, start_time: s(f, "start_time"), end_time: s(f, "end_time") }));
  const { error } = await db.from("course_schedules").insert(rows);
  finish(`/admin/courses/${course_id}`, error, "Class timings added.");
}

export async function deleteSchedule(f: FormData) {
  const db = await admin();
  const { error } = await db.from("course_schedules").delete().eq("id", s(f, "id")!);
  finish(`/admin/courses/${s(f, "course_id")}`, error);
}

export async function assignFaculty(f: FormData) {
  const db = await admin();
  const course_id = s(f, "course_id")!;
  const faculty_id = s(f, "faculty_id")!;
  const { error } = await db.from("course_faculty").insert({ course_id, faculty_id });
  finish(backOf(f, `/admin/courses/${course_id}`), error, "Course assigned to faculty.");
}

export async function unassignFaculty(f: FormData) {
  const db = await admin();
  const course_id = s(f, "course_id")!;
  const { error } = await db.from("course_faculty").delete().eq("course_id", course_id).eq("faculty_id", s(f, "faculty_id")!);
  finish(backOf(f, `/admin/courses/${course_id}`), error);
}

export async function enrollStudent(f: FormData) {
  const db = await admin();
  const course_id = s(f, "course_id")!;
  const student_id = s(f, "student_id")!;
  const back = backOf(f, `/admin/courses/${course_id}`);
  const { error } = await db.from("enrollments").insert({ course_id, student_id });
  if (error) finish(back, error);

  // Raise the course fee for the student so it shows up in Finance.
  const { data: course } = await db.from("courses").select("fee,start_date").eq("id", course_id).single();
  if (course && Number(course.fee) > 0) {
    await db.from("student_fees").upsert(
      { student_id, course_id, plan: "one_time", total_amount: course.fee, due_date: course.start_date },
      { onConflict: "student_id,course_id", ignoreDuplicates: true },
    );
  }
  finish(back, null, "Student enrolled.");
}

export async function unenrollStudent(f: FormData) {
  const db = await admin();
  const course_id = s(f, "course_id")!;
  const { error } = await db.from("enrollments").delete().eq("course_id", course_id).eq("student_id", s(f, "student_id")!);
  finish(backOf(f, `/admin/courses/${course_id}`), error, "Student removed from course.");
}

// ---------------------------------------------------------------------------
// Faculty & staff attendance
// ---------------------------------------------------------------------------
export async function saveMemberAttendance(f: FormData) {
  const db = await admin();
  const attendance_date = s(f, "date")!;
  const rows: { member_id: string; attendance_date: string; status: string }[] = [];
  const clear: string[] = [];
  for (const [k, v] of f.entries()) {
    if (!k.startsWith("status:")) continue;
    const member_id = k.slice(7);
    if (v === "") clear.push(member_id);
    else rows.push({ member_id, attendance_date, status: String(v) });
  }
  if (rows.length) {
    const { error } = await db.from("member_attendance").upsert(rows, { onConflict: "member_id,attendance_date" });
    if (error) finish(`/admin/attendance?date=${attendance_date}`, error);
  }
  if (clear.length) {
    await db.from("member_attendance").delete().eq("attendance_date", attendance_date).in("member_id", clear);
  }
  finish(`/admin/attendance?date=${attendance_date}`, null, "Attendance saved.");
}

// ---------------------------------------------------------------------------
// Student fees
// ---------------------------------------------------------------------------
export async function createFee(f: FormData) {
  const db = await admin();
  const plan = s(f, "plan") ?? "one_time";
  const total = n(f, "total_amount") ?? 0;
  const { data, error } = await db
    .from("student_fees")
    .insert({ student_id: s(f, "student_id"), course_id: s(f, "course_id"), plan, total_amount: total, due_date: s(f, "due_date") })
    .select("id")
    .single();
  if (error) finish("/admin/finance/fees", error);

  // Installment plan: split the total into N monthly installments from the first due date.
  const count = n(f, "installments") ?? 0;
  const first = s(f, "due_date");
  if (plan === "installment" && count > 0 && first) {
    const base = Math.floor((total / count) * 100) / 100;
    const rows = Array.from({ length: count }, (_, i) => {
      const d = new Date(first + "T00:00:00");
      d.setMonth(d.getMonth() + i);
      const amount = i === count - 1 ? Math.round((total - base * (count - 1)) * 100) / 100 : base;
      return { fee_id: data!.id, due_date: d.toISOString().slice(0, 10), amount };
    });
    await db.from("fee_installments").insert(rows);
  }
  finish(`/admin/finance/fees/${data!.id}`, null, "Fee record created.");
}

export async function updateFee(f: FormData) {
  const db = await admin();
  const id = s(f, "id")!;
  const { error } = await db
    .from("student_fees")
    .update({ plan: s(f, "plan"), total_amount: n(f, "total_amount"), due_date: s(f, "due_date") })
    .eq("id", id);
  finish(`/admin/finance/fees/${id}`, error, "Fee updated.");
}

export async function deleteFee(f: FormData) {
  const db = await admin();
  const { error } = await db.from("student_fees").delete().eq("id", s(f, "id")!);
  if (error) finish(`/admin/finance/fees/${s(f, "id")}`, error);
  finish("/admin/finance/fees", null, "Fee record deleted.");
}

export async function addInstallment(f: FormData) {
  const db = await admin();
  const fee_id = s(f, "fee_id")!;
  const { error } = await db.from("fee_installments").insert({ fee_id, due_date: s(f, "due_date"), amount: n(f, "amount") });
  finish(`/admin/finance/fees/${fee_id}`, error, "Installment added.");
}

export async function deleteInstallment(f: FormData) {
  const db = await admin();
  const { error } = await db.from("fee_installments").delete().eq("id", s(f, "id")!);
  finish(`/admin/finance/fees/${s(f, "fee_id")}`, error);
}

export async function addFeePayment(f: FormData) {
  const db = await admin();
  const fee_id = s(f, "fee_id")!;
  const { error } = await db.from("fee_payments").insert({ fee_id, amount: n(f, "amount"), paid_on: s(f, "paid_on") ?? undefined, note: s(f, "note") });
  finish(`/admin/finance/fees/${fee_id}`, error, "Payment recorded.");
}

export async function deleteFeePayment(f: FormData) {
  const db = await admin();
  const { error } = await db.from("fee_payments").delete().eq("id", s(f, "id")!);
  finish(`/admin/finance/fees/${s(f, "fee_id")}`, error);
}

// ---------------------------------------------------------------------------
// Salaries (monthly)
// ---------------------------------------------------------------------------
export async function generateSalaries(f: FormData) {
  const db = await admin();
  const monthStr = s(f, "period")!; // yyyy-mm
  const period = `${monthStr}-01`;
  const due = s(f, "due_date") ?? period;
  const back = `/admin/finance/salaries?period=${monthStr}`;
  const { data: people, error } = await db
    .from("members")
    .select("id,monthly_salary")
    .in("role", ["faculty", "staff"])
    .eq("status", "active")
    .not("monthly_salary", "is", null);
  if (error) finish(back, error);
  const rows = (people ?? []).map((p) => ({ member_id: p.id, period, amount_due: p.monthly_salary, due_date: due }));
  if (!rows.length) finish(back, { message: "No active faculty or staff have a monthly salary set." });
  const { error: e2 } = await db.from("salary_payments").upsert(rows, { onConflict: "member_id,period", ignoreDuplicates: true });
  finish(back, e2, "Salary sheet generated for active faculty and staff.");
}

export async function recordSalaryPayment(f: FormData) {
  const db = await admin();
  const id = s(f, "id")!;
  const back = backOf(f, "/admin/finance/salaries");
  const { data: row } = await db.from("salary_payments").select("amount_paid,amount_due").eq("id", id).single();
  const add = n(f, "amount") ?? 0;
  const amount_paid = Math.min(Number(row?.amount_paid ?? 0) + add, Number(row?.amount_due ?? 0));
  const { error } = await db.from("salary_payments").update({ amount_paid, paid_on: s(f, "paid_on") ?? new Date().toISOString().slice(0, 10) }).eq("id", id);
  finish(back, error, "Salary payment recorded.");
}

export async function deleteSalary(f: FormData) {
  const db = await admin();
  const { error } = await db.from("salary_payments").delete().eq("id", s(f, "id")!);
  finish(backOf(f, "/admin/finance/salaries"), error, "Salary record removed.");
}

export async function addSalary(f: FormData) {
  const db = await admin();
  const member_id = s(f, "member_id")!;
  const period = `${s(f, "period")}-01`;
  const { error } = await db.from("salary_payments").insert({ member_id, period, amount_due: n(f, "amount_due"), due_date: s(f, "due_date") ?? period });
  finish(backOf(f, `/admin/people/${member_id}`), error, "Salary record added.");
}
