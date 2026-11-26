import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PageHeader, Empty, Flash, Field, AttendanceSummary } from "@/components/ui";
import { DAYS, date, time, today } from "@/lib/format";
import { addClass } from "../../../class-actions";
import type { Course, Schedule, ClassSession } from "@/lib/types";

export default async function FacultyCoursePage({ params, searchParams }: PageProps<"/faculty/courses/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase: db } = await requireRole("faculty");

  // RLS returns the course only if it is assigned to this faculty member.
  const { data: course } = await db.from("courses").select("*").eq("id", id).maybeSingle<Course>();
  if (!course) notFound();

  const [{ data: sched }, { data: cls }, { data: enr }, { data: att }] = await Promise.all([
    db.from("course_schedules").select("*").eq("course_id", id).order("day_of_week"),
    db.from("classes").select("*").eq("course_id", id).order("class_date", { ascending: false }),
    db.from("enrollments").select("student_id, members(full_name, code)").eq("course_id", id),
    db.from("student_attendance").select("class_id,student_id,status,classes!inner(course_id)").eq("classes.course_id", id),
  ]);
  const classes = (cls ?? []) as ClassSession[];
  const marks = (att ?? []) as unknown as { class_id: string; student_id: string; status: string }[];
  const students = ((enr ?? []) as unknown as { student_id: string; members: { full_name: string; code: string | null } | null }[])
    .sort((a, b) => (a.members?.full_name ?? "").localeCompare(b.members?.full_name ?? ""));
  const perClass = marks.reduce<Record<string, number>>((a, m) => ((a[m.class_id] = (a[m.class_id] ?? 0) + 1), a), {});

  return (
    <>
      <PageHeader
        title={course.title}
        subtitle={`${date(course.start_date)} – ${date(course.end_date)} · ${((sched ?? []) as Schedule[]).map((s) => `${DAYS[s.day_of_week].slice(0, 3)} ${time(s.start_time)}–${time(s.end_time)}`).join(" · ") || "No timings set"}`}
        back={{ href: "/faculty", label: "My dashboard" }}
      />
      <Flash error={sp.error} ok={sp.ok} />
      {course.description && <p className="mb-6 max-w-3xl text-sm text-slate-600">{course.description}</p>}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="card">
          <h2 className="card-title">Classes</h2>
          <form action={addClass} className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            <input type="hidden" name="course_id" value={id} />
            <input type="hidden" name="back" value={`/faculty/courses/${id}`} />
            <Field label="Date"><input type="date" name="class_date" required defaultValue={today()} className="input" /></Field>
            <Field label="From"><input type="time" name="start_time" className="input" /></Field>
            <Field label="Topic"><input name="topic" className="input" /></Field>
            <div className="flex items-end"><button className="btn btn-primary w-full">Take attendance</button></div>
          </form>
          {classes.length ? (
            <table className="table">
              <thead><tr><th>Date</th><th>Topic</th><th className="text-right">Marked</th></tr></thead>
              <tbody>
                {classes.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/faculty/classes/${c.id}`} className="link">{date(c.class_date)}</Link> <span className="text-xs text-slate-500">{time(c.start_time)}</span></td>
                    <td>{c.topic ?? "—"}</td>
                    <td className="text-right tabular-nums">{perClass[c.id] ?? 0} / {students.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>No classes yet. Add today&apos;s class to take attendance.</Empty>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">Enrolled students&apos; attendance</h2>
          {students.length ? (
            <table className="table">
              <thead><tr><th>Student</th><th>Attendance</th></tr></thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.student_id}>
                    <td className="font-medium">{s.members?.full_name}<div className="text-xs font-normal text-slate-500">{s.members?.code}</div></td>
                    <td><AttendanceSummary rows={marks.filter((m) => m.student_id === s.student_id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>No students enrolled.</Empty>
          )}
        </section>
      </div>
    </>
  );
}
