import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Empty } from "@/components/ui";
import { MyAttendance, MySalary } from "@/components/self-service";
import { DAYS, date, time } from "@/lib/format";
import type { Course, Schedule } from "@/lib/types";

export default async function FacultyHome() {
  const { supabase: db, member } = await requireRole("faculty");
  const { data: links } = await db.from("course_faculty").select("course_id").eq("faculty_id", member.id);
  const ids = (links ?? []).map((l) => l.course_id);
  const [{ data: courses }, { data: sched }, { data: enr }] = await Promise.all([
    db.from("courses").select("*").in("id", ids).order("start_date"),
    db.from("course_schedules").select("*").in("course_id", ids).order("day_of_week"),
    db.from("enrollments").select("course_id").in("course_id", ids),
  ]);
  const schedules = (sched ?? []) as Schedule[];
  const count = (enr ?? []).reduce<Record<string, number>>((a, r) => ((a[r.course_id] = (a[r.course_id] ?? 0) + 1), a), {});

  return (
    <>
      <PageHeader title={`Welcome, ${member.full_name}`} subtitle={member.designation ?? "Faculty"} />
      <section className="card mb-6">
        <h2 className="card-title">My assigned courses</h2>
        {courses?.length ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {(courses as Course[]).map((c) => (
              <Link key={c.id} href={`/faculty/courses/${c.id}`} className="rounded-lg border border-slate-200 p-4 hover:border-indigo-300 hover:bg-indigo-50/40">
                <div className="font-semibold">{c.title}</div>
                <div className="mt-1 text-xs text-slate-500">{date(c.start_date)} – {date(c.end_date)} · {count[c.id] ?? 0} students</div>
                <div className="mt-2 text-sm text-slate-600">
                  {schedules.filter((s) => s.course_id === c.id).map((s) => `${DAYS[s.day_of_week].slice(0, 3)} ${time(s.start_time)}–${time(s.end_time)}`).join(" · ") || "No timings set"}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <Empty>No courses are assigned to you yet.</Empty>
        )}
      </section>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MyAttendance db={db} memberId={member.id} />
        <MySalary db={db} memberId={member.id} />
      </div>
    </>
  );
}
