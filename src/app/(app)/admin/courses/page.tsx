import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field } from "@/components/ui";
import { date, money } from "@/lib/format";
import { saveCourse } from "../actions";
import type { Course } from "@/lib/types";

export default async function CoursesPage({ searchParams }: PageProps<"/admin/courses">) {
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const status = sp.status === "archived" ? "archived" : "active";
  const [{ data: courses }, { data: assigned }, { data: enrolled }] = await Promise.all([
    db.from("courses").select("*").eq("status", status).order("start_date", { ascending: false, nullsFirst: false }),
    db.from("course_faculty").select("course_id"),
    db.from("enrollments").select("course_id"),
  ]);
  const tally = (rows: { course_id: string }[] | null) =>
    (rows ?? []).reduce<Record<string, number>>((a, r) => ((a[r.course_id] = (a[r.course_id] ?? 0) + 1), a), {});
  const fac = tally(assigned);
  const stu = tally(enrolled);

  return (
    <>
      <PageHeader title="Courses" subtitle="Course details, class timings, faculty assignment and enrolment.">
        <Link href="/admin/courses" className={`btn btn-sm ${status === "active" ? "btn-primary" : ""}`}>Active</Link>
        <Link href="/admin/courses?status=archived" className={`btn btn-sm ${status === "archived" ? "btn-primary" : ""}`}>Archived</Link>
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          {courses?.length ? (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Course</th><th>Dates</th><th className="text-right">Fee</th><th className="text-right">Faculty</th><th className="text-right">Students</th><th /></tr></thead>
                <tbody>
                  {(courses as Course[]).map((c) => (
                    <tr key={c.id}>
                      <td><Link href={`/admin/courses/${c.id}`} className="link">{c.title}</Link></td>
                      <td className="whitespace-nowrap text-slate-500">{date(c.start_date)} – {date(c.end_date)}</td>
                      <td className="text-right tabular-nums">{money(c.fee)}</td>
                      <td className="text-right tabular-nums">{fac[c.id] ?? 0}</td>
                      <td className="text-right tabular-nums">{stu[c.id] ?? 0}</td>
                      <td className="text-right"><Badge value={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{status === "archived" ? "No archived courses." : "No courses yet. Create the first one."}</Empty>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">New course</h2>
          <form action={saveCourse} className="space-y-3">
            <input type="hidden" name="back" value="/admin/courses" />
            <Field label="Course title" className="block"><input name="title" required className="input" /></Field>
            <Field label="Description" className="block"><textarea name="description" rows={3} className="input" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start date"><input type="date" name="start_date" className="input" /></Field>
              <Field label="End date"><input type="date" name="end_date" className="input" /></Field>
            </div>
            <Field label="Course fee" className="block"><input type="number" name="fee" min="0" step="0.01" defaultValue="0" className="input" /></Field>
            <button className="btn btn-primary w-full">Create course</button>
          </form>
        </section>
      </div>
    </>
  );
}
