import { Badge, Empty, AttendanceSummary } from "@/components/ui";
import { date, money, month } from "@/lib/format";
import type { createClient } from "@/lib/supabase/server";

type DB = Awaited<ReturnType<typeof createClient>>;

/** Own faculty/staff attendance (RLS returns only the viewer's rows). */
export async function MyAttendance({ db, memberId }: { db: DB; memberId: string }) {
  const { data } = await db.from("member_attendance").select("attendance_date,status").eq("member_id", memberId).order("attendance_date", { ascending: false }).limit(90);
  const rows = data ?? [];
  return (
    <section className="card">
      <h2 className="card-title">My attendance</h2>
      {rows.length ? (
        <>
          <AttendanceSummary rows={rows} />
          <table className="table mt-3">
            <thead><tr><th>Date</th><th>Status</th></tr></thead>
            <tbody>
              {rows.slice(0, 30).map((r) => (
                <tr key={r.attendance_date}><td>{date(r.attendance_date)}</td><td><Badge value={r.status} /></td></tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        <Empty>No attendance recorded yet.</Empty>
      )}
    </section>
  );
}

/** Own monthly salary payment status. */
export async function MySalary({ db, memberId }: { db: DB; memberId: string }) {
  const { data } = await db.from("salary_status").select("*").eq("member_id", memberId).order("period", { ascending: false }).limit(24);
  const rows = data ?? [];
  return (
    <section className="card">
      <h2 className="card-title">My salary</h2>
      {rows.length ? (
        <table className="table">
          <thead><tr><th>Month</th><th className="text-right">Amount</th><th className="text-right">Paid</th><th>Status</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{month(r.period)}</td>
                <td className="text-right tabular-nums">{money(r.amount_due)}</td>
                <td className="text-right tabular-nums">{money(r.amount_paid)}{r.paid_on && <div className="text-xs text-slate-500">{date(r.paid_on)}</div>}</td>
                <td><Badge value={r.payment_status} /></td>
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
