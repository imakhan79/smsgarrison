import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { DAYS, date, time, today } from "@/lib/format";
import {
  saveCourse, setCourseStatus, deleteCourse, addSchedule, deleteSchedule,
  assignFaculty, unassignFaculty, enrollStudent, unenrollStudent,
} from "../../actions";
import { addClass } from "../../../class-actions";
import type { Course, Schedule, ClassSession } from "@/lib/types";

type Person = { id: string; full_name: string; code: string | null; status: string };

export default async function CoursePage({ params, searchParams }: PageProps<"/admin/courses/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const here = `/admin/courses/${id}`;

  const { data: course } = await db.from("courses").select("*").eq("id", id).maybeSingle<Course>();
  if (!course) notFound();

  const [sched, fac, enr, cls, allFaculty, allStudents, att] = await Promise.all([
    db.from("course_schedules").select("*").eq("course_id", id).order("day_of_week").order("start_time"),
    db.from("course_faculty").select("faculty_id, members(id,full_name,code,status)").eq("course_id", id),
    db.from("enrollments").select("student_id, enrolled_on, members(id,full_name,code,status)").eq("course_id", id),
    db.from("classes").select("*").eq("course_id", id).order("class_date", { ascending: false }),
    db.from("members").select("id,full_name").eq("role", "faculty").eq("status", "active").order("full_name"),
    db.from("members").select("id,full_name,code").eq("role", "student").eq("status", "active").order("full_name"),
    db.from("student_attendance").select("class_id,classes!inner(course_id)").eq("classes.course_id", id),
  ]);

  const faculty = ((fac.data ?? []) as unknown as { members: Person | null }[]).map((r) => r.members).filter((m): m is Person => !!m);
  const students = ((enr.data ?? []) as unknown as { enrolled_on: string; members: Person | null }[])
    .filter((r): r is { enrolled_on: string; members: Person } => !!r.members)
    .sort((a, b) => a.members.full_name.localeCompare(b.members.full_name));
  const facIds = new Set(faculty.map((f) => f.id));
  const stuIds = new Set(students.map((s) => s.members.id));
  const classes = (cls.data ?? []) as ClassSession[];
  const schedules = (sched.data ?? []) as Schedule[];
  const marked = ((att.data ?? []) as { class_id: string }[]).reduce<Record<string, number>>(
    (a, r) => ((a[r.class_id] = (a[r.class_id] ?? 0) + 1), a),
    {},
  );
  const archived = course.status === "archived";

  return (
    <>
      <PageHeader title={course.title} subtitle={`${date(course.start_date)} – ${date(course.end_date)}`} back={{ href: "/admin/courses", label: "Courses" }}>
        <Badge value={course.status} />
        <form action={setCourseStatus}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="status" value={archived ? "active" : "archived"} />
          <button className="btn btn-sm">{archived ? "Restore course" : "Archive course"}</button>
        </form>
        {archived && (
          <form action={deleteCourse}>
            <input type="hidden" name="id" value={id} />
            <ConfirmButton message="Permanently delete this course with its classes, attendance and fee records?">Delete course</ConfirmButton>
          </form>
        )}
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="card">
            <h2 className="card-title">Classes &amp; student attendance</h2>
            <form action={addClass} className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-5">
              <input type="hidden" name="course_id" value={id} />
              <input type="hidden" name="back" value={here} />
              <Field label="Date"><input type="date" name="class_date" required defaultValue={today()} className="input" /></Field>
              <Field label="From"><input type="time" name="start_time" className="input" /></Field>
              <Field label="To"><input type="time" name="end_time" className="input" /></Field>
              <Field label="Topic"><input name="topic" className="input" /></Field>
              <div className="flex items-end"><button className="btn btn-primary w-full">Add class</button></div>
            </form>
            {classes.length ? (
              <table className="table">
                <thead><tr><th>Date</th><th>Time</th><th>Topic</th><th className="text-right">Marked</th></tr></thead>
                <tbody>
                  {classes.map((c) => (
                    <tr key={c.id}>
                      <td><Link href={`/admin/classes/${c.id}`} className="link">{date(c.class_date)}</Link></td>
                      <td className="text-slate-500">{time(c.start_time)}{c.end_time ? `–${time(c.end_time)}` : ""}</td>
                      <td>{c.topic ?? "—"}</td>
                      <td className="text-right tabular-nums">{marked[c.id] ?? 0} / {students.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Empty>No classes yet. Add a class to start taking attendance.</Empty>
            )}
          </section>

          <section className="card">
            <h2 className="card-title">Enrolled students ({students.length})</h2>
            <form action={enrollStudent} className="mb-4 flex gap-2">
              <input type="hidden" name="course_id" value={id} />
              <input type="hidden" name="back" value={here} />
              <select name="student_id" required className="input">
                <option value="">Select a student…</option>
                {(allStudents.data ?? []).filter((s) => !stuIds.has(s.id)).map((s) => (
                  <option key={s.id} value={s.id}>{s.full_name}{s.code ? ` (${s.code})` : ""}</option>
                ))}
              </select>
              <button className="btn btn-primary shrink-0">Enroll</button>
            </form>
            {students.length ? (
              <table className="table">
                <thead><tr><th>Student</th><th>Roll no.</th><th>Enrolled</th><th /></tr></thead>
                <tbody>
                  {students.map(({ members: s, enrolled_on }) => (
                    <tr key={s.id}>
                      <td>
                        <Link href={`/admin/people/${s.id}`} className="link">{s.full_name}</Link>{" "}
                        {s.status === "offboarded" && <Badge value="offboarded" />}
                      </td>
                      <td className="text-slate-500">{s.code ?? "—"}</td>
                      <td className="text-slate-500">{date(enrolled_on)}</td>
                      <td className="text-right">
                        <form action={unenrollStudent}>
                          <input type="hidden" name="course_id" value={id} />
                          <input type="hidden" name="student_id" value={s.id} />
                          <input type="hidden" name="back" value={here} />
                          <ConfirmButton message="Remove this student from the course?">Remove</ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Empty>No students enrolled.</Empty>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card">
            <h2 className="card-title">Course details</h2>
            <form action={saveCourse} className="space-y-3">
              <input type="hidden" name="id" value={id} />
              <Field label="Course title"><input name="title" required defaultValue={course.title} className="input" /></Field>
              <Field label="Description"><textarea name="description" rows={3} defaultValue={course.description ?? ""} className="input" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Start date"><input type="date" name="start_date" defaultValue={course.start_date ?? ""} className="input" /></Field>
                <Field label="End date"><input type="date" name="end_date" defaultValue={course.end_date ?? ""} className="input" /></Field>
              </div>
              <Field label="Course fee"><input type="number" name="fee" min="0" step="0.01" defaultValue={course.fee} className="input" /></Field>
              <button className="btn btn-primary w-full">Save</button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title">Class timings</h2>
            {schedules.length ? (
              <ul className="mb-4 divide-y divide-slate-100">
                {schedules.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2 text-sm">
                    <span><b className="font-medium">{DAYS[s.day_of_week]}</b> · {time(s.start_time)}–{time(s.end_time)}</span>
                    <form action={deleteSchedule}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="course_id" value={id} />
                      <button className="btn btn-sm btn-danger">Remove</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No timings set.</Empty>
            )}
            <form action={addSchedule} className="space-y-3">
              <input type="hidden" name="course_id" value={id} />
              <div className="flex flex-wrap gap-1">
                {DAYS.map((d, i) => (
                  <label key={d} className="cursor-pointer">
                    <input type="checkbox" name="day_of_week" value={i} className="peer sr-only" />
                    <span className="inline-block rounded-md border border-slate-300 px-2 py-1 text-xs peer-checked:border-indigo-600 peer-checked:bg-indigo-600 peer-checked:text-white">{d.slice(0, 3)}</span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="From"><input type="time" name="start_time" required className="input" /></Field>
                <Field label="To"><input type="time" name="end_time" required className="input" /></Field>
              </div>
              <button className="btn w-full">Add timing</button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title">Assigned faculty</h2>
            {faculty.length ? (
              <ul className="mb-4 divide-y divide-slate-100">
                {faculty.map((f) => (
                  <li key={f.id} className="flex items-center justify-between py-2 text-sm">
                    <Link href={`/admin/people/${f.id}`} className="link">{f.full_name}</Link>
                    <form action={unassignFaculty}>
                      <input type="hidden" name="course_id" value={id} />
                      <input type="hidden" name="faculty_id" value={f.id} />
                      <input type="hidden" name="back" value={here} />
                      <button className="btn btn-sm btn-danger">Unassign</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No faculty assigned.</Empty>
            )}
            <form action={assignFaculty} className="flex gap-2">
              <input type="hidden" name="course_id" value={id} />
              <input type="hidden" name="back" value={here} />
              <select name="faculty_id" required className="input">
                <option value="">Select faculty…</option>
                {(allFaculty.data ?? []).filter((f) => !facIds.has(f.id)).map((f) => (
                  <option key={f.id} value={f.id}>{f.full_name}</option>
                ))}
              </select>
              <button className="btn shrink-0">Assign</button>
            </form>
          </section>
        </div>
      </div>
    </>
  );
}
