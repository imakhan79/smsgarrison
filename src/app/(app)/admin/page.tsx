import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Stat, Badge, Empty } from "@/components/ui";
import { money, date, today } from "@/lib/format";
import { byId } from "@/lib/lookup";

export default async function AdminDashboard() {
  const { supabase: db } = await requireRole("admin");
  const count = (q: PromiseLike<{ count: number | null }>) => q.then((r) => r.count ?? 0);
  const t = today();
  const monthStart = t.slice(0, 8) + "01";

  const [courses, faculty, students, staff, fees, salaries, classesToday] = await Promise.all([
    count(db.from("courses").select("*", { count: "exact", head: true }).eq("status", "active")),
    count(db.from("members").select("*", { count: "exact", head: true }).eq("role", "faculty").eq("status", "active")),
    count(db.from("members").select("*", { count: "exact", head: true }).eq("role", "student").eq("status", "active")),
    count(db.from("members").select("*", { count: "exact", head: true }).eq("role", "staff").eq("status", "active")),
    db.from("student_fee_status").select("id,student_id,course_id,balance,payment_status,due_date"),
    db.from("salary_status").select("payment_status,balance").eq("period", monthStart),
    db.from("classes").select("id,start_time,topic,courses(title)").eq("class_date", t).order("start_time"),
  ]);

  type FeeRow = { id: string; student_id: string; course_id: string; balance: number; payment_status: string; due_date: string | null };
  const feeRows = (fees.data ?? []) as FeeRow[];
  const outstanding = feeRows.reduce((a, r) => a + Number(r.balance), 0);
  const overdue = feeRows.filter((r) => r.payment_status === "overdue");
  const [people, titles] = await Promise.all([
    byId<{ id: string; full_name: string }>(db, "members", overdue.map((r) => r.student_id), "full_name"),
    byId<{ id: string; title: string }>(db, "courses", overdue.map((r) => r.course_id), "title"),
  ]);
  const salaryRows = salaries.data ?? [];
  const salaryDue = salaryRows.filter((r) => r.payment_status !== "paid");

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Overview of the institute today." />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Active courses" value={courses} href="/admin/courses" />
        <Stat label="Faculty" value={faculty} href="/admin/faculty" />
        <Stat label="Students" value={students} href="/admin/students" />
        <Stat label="Staff" value={staff} href="/admin/staff" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Outstanding student fees" value={money(outstanding)} href="/admin/finance/fees" />
        <Stat label="Overdue fee records" value={overdue.length} href="/admin/finance/fees?status=overdue" />
        <Stat label="Salaries unpaid this month" value={`${salaryDue.length} / ${salaryRows.length}`} href="/admin/finance/salaries" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="card-title">Today&apos;s classes</h2>
          {classesToday.data?.length ? (
            <ul className="divide-y divide-slate-100">
              {(classesToday.data as unknown as { id: string; start_time: string | null; topic: string | null; courses: { title: string } | null }[]).map((c) => (
                <li key={c.id} className="flex justify-between py-2 text-sm">
                  <Link href={`/admin/classes/${c.id}`} className="link">{c.courses?.title}</Link>
                  <span className="text-slate-500">{c.start_time?.slice(0, 5)} {c.topic}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No classes recorded for today.</Empty>
          )}
        </section>
        <section className="card">
          <h2 className="card-title">Overdue fees</h2>
          {overdue.length ? (
            <table className="table">
              <tbody>
                {overdue.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td><Link href={`/admin/finance/fees/${r.id}`} className="link">{people.get(r.student_id)?.full_name}</Link><div className="text-xs text-slate-500">{titles.get(r.course_id)?.title}</div></td>
                    <td className="text-right tabular-nums">{money(r.balance)}</td>
                    <td className="text-right"><Badge value="overdue" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <Empty>Nothing overdue. {date(t)}</Empty>
          )}
        </section>
      </div>
    </>
  );
}
