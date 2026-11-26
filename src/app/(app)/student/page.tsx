import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, AttendanceSummary } from "@/components/ui";
import { DAYS, LABELS, date, money, time } from "@/lib/format";
import type { Course, Schedule } from "@/lib/types";

export default async function StudentHome() {
  const { supabase: db, member } = await requireRole("student");
  const { data: enr } = await db.from("enrollments").select("course_id").eq("student_id", member.id);
  const ids = (enr ?? []).map((e) => e.course_id);

  const [{ data: courses }, { data: sched }, { data: att }, { data: fees }] = await Promise.all([
    db.from("courses").select("*").in("id", ids).order("start_date"),
    db.from("course_schedules").select("*").in("course_id", ids).order("day_of_week"),
    db.from("student_attendance").select("status, classes(course_id, class_date, topic)").eq("student_id", member.id),
    db.from("student_fee_status").select("*").eq("student_id", member.id),
  ]);
  const schedules = (sched ?? []) as Schedule[];
  type Mark = { status: string; classes: { course_id: string; class_date: string; topic: string | null } | null };
  const marks = ((att ?? []) as unknown as Mark[]).sort((a, b) => (b.classes?.class_date ?? "").localeCompare(a.classes?.class_date ?? ""));
  const list = (courses ?? []) as Course[];
  const title = new Map(list.map((c) => [c.id, c.title]));

  return (
    <>
      <PageHeader title={`Welcome, ${member.full_name}`} subtitle={member.code ? `Roll no. ${member.code}` : "Student"} />

      <section className="card mb-6">
        <h2 className="card-title">My fee status</h2>
        {fees?.length ? (
          <table className="table">
            <thead><tr><th>Course</th><th>Method</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-right">Balance</th><th>Status</th></tr></thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.id}>
                  <td>{title.get(f.course_id) ?? "—"}</td>
                  <td className="text-slate-500">{LABELS[f.plan]}{f.due_date && f.plan !== "installment" ? ` · due ${date(f.due_date)}` : ""}</td>
                  <td className="text-right tabular-nums">{money(f.total_amount)}</td>
                  <td className="text-right tabular-nums">{money(f.amount_paid)}</td>
                  <td className="text-right tabular-nums">{money(f.balance)}</td>
                  <td><Badge value={f.payment_status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <Empty>No fee records.</Empty>
        )}
      </section>

      <h2 className="mb-3 text-lg font-semibold">My courses &amp; attendance</h2>
      {list.length ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {list.map((c) => {
            const mine = marks.filter((m) => m.classes?.course_id === c.id);
            return (
              <section key={c.id} className="card">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{c.title}</h3>
                  {c.status === "archived" && <Badge value="archived" />}
                </div>
                <div className="text-xs text-slate-500">{date(c.start_date)} – {date(c.end_date)}</div>
                <div className="mt-1 text-sm text-slate-600">
                  {schedules.filter((s) => s.course_id === c.id).map((s) => `${DAYS[s.day_of_week].slice(0, 3)} ${time(s.start_time)}–${time(s.end_time)}`).join(" · ") || "Timings to be announced"}
                </div>
                <div className="mt-4 border-t border-slate-100 pt-3">
                  <AttendanceSummary rows={mine} />
                  {mine.length ? (
                    <table className="table mt-2">
                      <tbody>
                        {mine.slice(0, 10).map((m, i) => (
                          <tr key={i}>
                            <td>{date(m.classes?.class_date)}</td>
                            <td className="text-slate-500">{m.classes?.topic ?? ""}</td>
                            <td className="text-right"><Badge value={m.status} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="mt-2 text-sm text-slate-500">No attendance recorded yet.</p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="card"><Empty>You are not enrolled in any course yet.</Empty></div>
      )}
    </>
  );
}
