import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field, AttendanceSummary } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { LABELS, date, money, month, today } from "@/lib/format";
import {
  saveMember, setMemberStatus, deleteMember, assignFaculty, unassignFaculty,
  enrollStudent, unenrollStudent, addSalary, recordSalaryPayment,
} from "../../actions";
import type { Member } from "@/lib/types";

const LIST = { faculty: "/admin/faculty", student: "/admin/students", staff: "/admin/staff", admin: "/admin" } as const;

export default async function PersonPage({ params, searchParams }: PageProps<"/admin/people/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const here = `/admin/people/${id}`;

  const { data: p } = await db.from("members").select("*").eq("id", id).maybeSingle<Member>();
  if (!p) notFound();
  const off = p.status === "offboarded";
  const employee = p.role === "faculty" || p.role === "staff";

  return (
    <>
      <PageHeader
        title={p.full_name}
        subtitle={`${LABELS[p.role]}${p.code ? ` · ${p.code}` : ""}${p.designation ? ` · ${p.designation}` : ""}`}
        back={{ href: LIST[p.role], label: LABELS[p.role] === "Student" ? "Students" : LABELS[p.role] }}
      >
        <Badge value={p.status} />
        {p.role !== "admin" && (
          <form action={setMemberStatus} className="flex gap-2">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="status" value={off ? "active" : "offboarded"} />
            {!off && <input type="date" name="offboarded_on" defaultValue={today()} className="input py-1 text-xs" aria-label="Off-boarding date" />}
            <button className="btn btn-sm">{off ? "Re-activate" : "Off-board"}</button>
          </form>
        )}
        {off && (
          <form action={deleteMember}>
            <input type="hidden" name="id" value={id} />
            <ConfirmButton message="Permanently delete this historical record, including attendance and payment history?">Delete record</ConfirmButton>
          </form>
        )}
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />
      {off && (
        <div className="mb-4 rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-sm text-slate-700">
          Off-boarded on {date(p.offboarded_on)}. This record is kept as history and they can no longer sign in.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {p.role === "faculty" && <FacultyCourses id={id} here={here} />}
          {p.role === "student" && <StudentCourses id={id} here={here} />}
          {p.role === "student" && <StudentFees id={id} />}
          {employee && <MemberAttendance id={id} />}
          {employee && <Salaries member={p} here={here} />}
        </div>

        <section className="card h-fit">
          <h2 className="card-title">Details</h2>
          <form action={saveMember} className="space-y-3">
            <input type="hidden" name="id" value={id} />
            <input type="hidden" name="back" value={here} />
            <Field label="Full name"><input name="full_name" required defaultValue={p.full_name} className="input" /></Field>
            <Field label="Email (used to sign in)"><input type="email" name="email" required defaultValue={p.email} className="input" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone"><input name="phone" defaultValue={p.phone ?? ""} className="input" /></Field>
              <Field label={p.role === "student" ? "Roll no." : "Employee no."}><input name="code" defaultValue={p.code ?? ""} className="input" /></Field>
            </div>
            {employee && (
              <>
                <Field label="Designation"><input name="designation" defaultValue={p.designation ?? ""} className="input" /></Field>
                <Field label="Monthly salary"><input type="number" name="monthly_salary" min="0" step="0.01" defaultValue={p.monthly_salary ?? ""} className="input" /></Field>
              </>
            )}
            <Field label="Joining date"><input type="date" name="joined_on" defaultValue={p.joined_on} className="input" /></Field>
            <Field label="Notes"><textarea name="notes" rows={3} defaultValue={p.notes ?? ""} className="input" /></Field>
            <p className="text-xs text-slate-500">{p.user_id ? "Login linked." : "No login yet: they can create an account on the sign-in page with this email."}</p>
            <button className="btn btn-primary w-full">Save details</button>
          </form>
        </section>
      </div>
    </>
  );
}

async function FacultyCourses({ id, here }: { id: string; here: string }) {
  const { supabase: db } = await requireRole("admin");
  const [{ data: rows }, { data: all }] = await Promise.all([
    db.from("course_faculty").select("course_id, assigned_on, courses(id,title,status,start_date,end_date)").eq("faculty_id", id),
    db.from("courses").select("id,title").eq("status", "active").order("title"),
  ]);
  type R = { course_id: string; assigned_on: string; courses: { id: string; title: string; status: string; start_date: string | null; end_date: string | null } | null };
  const list = ((rows ?? []) as unknown as R[]).filter((r) => r.courses);
  const have = new Set(list.map((r) => r.course_id));
  return (
    <section className="card">
      <h2 className="card-title">Assigned courses</h2>
      <form action={assignFaculty} className="mb-4 flex gap-2">
        <input type="hidden" name="faculty_id" value={id} />
        <input type="hidden" name="back" value={here} />
        <select name="course_id" required className="input">
          <option value="">Assign a course…</option>
          {(all ?? []).filter((c) => !have.has(c.id)).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <button className="btn btn-primary shrink-0">Assign</button>
      </form>
      {list.length ? (
        <table className="table">
          <thead><tr><th>Course</th><th>Dates</th><th>Assigned</th><th /></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.course_id}>
                <td><Link href={`/admin/courses/${r.course_id}`} className="link">{r.courses!.title}</Link> {r.courses!.status === "archived" && <Badge value="archived" />}</td>
                <td className="text-slate-500">{date(r.courses!.start_date)} – {date(r.courses!.end_date)}</td>
                <td className="text-slate-500">{date(r.assigned_on)}</td>
                <td className="text-right">
                  <form action={unassignFaculty}>
                    <input type="hidden" name="course_id" value={r.course_id} />
                    <input type="hidden" name="faculty_id" value={id} />
                    <input type="hidden" name="back" value={here} />
                    <button className="btn btn-sm btn-danger">Unassign</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>No courses assigned.</Empty>
      )}
    </section>
  );
}

async function StudentCourses({ id, here }: { id: string; here: string }) {
  const { supabase: db } = await requireRole("admin");
  const [{ data: rows }, { data: all }, { data: att }] = await Promise.all([
    db.from("enrollments").select("course_id, enrolled_on, courses(id,title,status)").eq("student_id", id),
    db.from("courses").select("id,title").eq("status", "active").order("title"),
    db.from("student_attendance").select("status, classes(course_id)").eq("student_id", id),
  ]);
  type R = { course_id: string; enrolled_on: string; courses: { id: string; title: string; status: string } | null };
  const list = ((rows ?? []) as unknown as R[]).filter((r) => r.courses);
  const have = new Set(list.map((r) => r.course_id));
  const marks = (att ?? []) as unknown as { status: string; classes: { course_id: string } | null }[];
  return (
    <section className="card">
      <h2 className="card-title">Enrolled courses &amp; attendance</h2>
      <form action={enrollStudent} className="mb-4 flex gap-2">
        <input type="hidden" name="student_id" value={id} />
        <input type="hidden" name="back" value={here} />
        <select name="course_id" required className="input">
          <option value="">Enroll in a course…</option>
          {(all ?? []).filter((c) => !have.has(c.id)).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <button className="btn btn-primary shrink-0">Enroll</button>
      </form>
      {list.length ? (
        <table className="table">
          <thead><tr><th>Course</th><th>Attendance</th><th /></tr></thead>
          <tbody>
            {list.map((r) => (
              <tr key={r.course_id}>
                <td>
                  <Link href={`/admin/courses/${r.course_id}`} className="link">{r.courses!.title}</Link>{" "}
                  {r.courses!.status === "archived" && <Badge value="archived" />}
                  <div className="text-xs text-slate-500">Enrolled {date(r.enrolled_on)}</div>
                </td>
                <td><AttendanceSummary rows={marks.filter((m) => m.classes?.course_id === r.course_id)} /></td>
                <td className="text-right">
                  <form action={unenrollStudent}>
                    <input type="hidden" name="course_id" value={r.course_id} />
                    <input type="hidden" name="student_id" value={id} />
                    <input type="hidden" name="back" value={here} />
                    <ConfirmButton message="Remove this student from the course?">Remove</ConfirmButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>Not enrolled in any course.</Empty>
      )}
    </section>
  );
}

async function StudentFees({ id }: { id: string }) {
  const { supabase: db } = await requireRole("admin");
  const { data: fees } = await db.from("student_fee_status").select("*").eq("student_id", id);
  const { data: courses } = await db.from("courses").select("id,title").in("id", (fees ?? []).map((f) => f.course_id));
  const title = new Map((courses ?? []).map((c) => [c.id, c.title]));
  return (
    <section className="card">
      <h2 className="card-title">Fees</h2>
      {fees?.length ? (
        <table className="table">
          <thead><tr><th>Course</th><th>Plan</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-right">Balance</th><th /></tr></thead>
          <tbody>
            {fees.map((f) => (
              <tr key={f.id}>
                <td><Link href={`/admin/finance/fees/${f.id}`} className="link">{title.get(f.course_id) ?? "—"}</Link></td>
                <td>{LABELS[f.plan]}</td>
                <td className="text-right tabular-nums">{money(f.total_amount)}</td>
                <td className="text-right tabular-nums">{money(f.amount_paid)}</td>
                <td className="text-right tabular-nums">{money(f.balance)}</td>
                <td className="text-right"><Badge value={f.payment_status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>No fee records. Enrolling in a course with a fee creates one automatically.</Empty>
      )}
    </section>
  );
}

async function MemberAttendance({ id }: { id: string }) {
  const { supabase: db } = await requireRole("admin");
  const { data } = await db.from("member_attendance").select("attendance_date,status").eq("member_id", id).order("attendance_date", { ascending: false }).limit(60);
  const rows = data ?? [];
  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="card-title mb-0">Attendance (last 60 records)</h2>
        <Link href="/admin/attendance" className="link text-sm">Mark attendance →</Link>
      </div>
      {rows.length ? (
        <>
          <AttendanceSummary rows={rows} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            {rows.map((r) => (
              <span key={r.attendance_date} title={`${date(r.attendance_date)}: ${LABELS[r.status]}`} className="text-xs">
                <Badge value={r.status} /> <span className="text-slate-500">{date(r.attendance_date).slice(0, 6)}</span>
              </span>
            ))}
          </div>
        </>
      ) : (
        <Empty>No attendance recorded yet.</Empty>
      )}
    </section>
  );
}

async function Salaries({ member, here }: { member: Member; here: string }) {
  const { supabase: db } = await requireRole("admin");
  const { data } = await db.from("salary_status").select("*").eq("member_id", member.id).order("period", { ascending: false });
  const rows = data ?? [];
  return (
    <section className="card">
      <h2 className="card-title">Monthly salary</h2>
      <form action={addSalary} className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <input type="hidden" name="member_id" value={member.id} />
        <input type="hidden" name="back" value={here} />
        <Field label="Month"><input type="month" name="period" required defaultValue={today().slice(0, 7)} className="input" /></Field>
        <Field label="Amount"><input type="number" name="amount_due" required min="0" step="0.01" defaultValue={member.monthly_salary ?? ""} className="input" /></Field>
        <Field label="Due date"><input type="date" name="due_date" className="input" /></Field>
        <div className="flex items-end"><button className="btn w-full">Add month</button></div>
      </form>
      {rows.length ? (
        <table className="table">
          <thead><tr><th>Month</th><th className="text-right">Due</th><th className="text-right">Paid</th><th>Status</th><th>Record payment</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{month(r.period)}<div className="text-xs text-slate-500">due {date(r.due_date)}</div></td>
                <td className="text-right tabular-nums">{money(r.amount_due)}</td>
                <td className="text-right tabular-nums">{money(r.amount_paid)}</td>
                <td><Badge value={r.payment_status} /></td>
                <td>
                  {r.payment_status !== "paid" && (
                    <form action={recordSalaryPayment} className="flex gap-1">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="back" value={here} />
                      <input type="number" name="amount" min="0.01" step="0.01" defaultValue={r.balance} className="input w-28 py-1 text-xs" aria-label="Amount" />
                      <button className="btn btn-sm">Pay</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <Empty>No salary records yet.</Empty>
      )}
    </section>
  );
}
