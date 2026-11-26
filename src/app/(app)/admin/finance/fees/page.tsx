import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field, Stat } from "@/components/ui";
import { LABELS, date, money } from "@/lib/format";
import { byId } from "@/lib/lookup";
import { createFee } from "../../actions";

const STATUSES = ["all", "unpaid", "partially_paid", "overdue", "paid"] as const;

type FeeRow = {
  id: string; student_id: string; course_id: string; plan: string; total_amount: number;
  amount_paid: number; balance: number; due_date: string | null; payment_status: string;
};

export default async function FeesPage({ searchParams }: PageProps<"/admin/finance/fees">) {
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const status = STATUSES.includes(sp.status as (typeof STATUSES)[number]) ? (sp.status as string) : "all";
  const courseFilter = typeof sp.course === "string" ? sp.course : "";

  let q = db.from("student_fee_status").select("*").order("created_at", { ascending: false });
  if (status !== "all") q = q.eq("payment_status", status);
  if (courseFilter) q = q.eq("course_id", courseFilter);

  const [{ data }, { data: courses }, { data: students }, { data: allFees }] = await Promise.all([
    q,
    db.from("courses").select("id,title,fee,status").order("title"),
    db.from("members").select("id,full_name,code").eq("role", "student").eq("status", "active").order("full_name"),
    db.from("student_fee_status").select("total_amount,amount_paid,balance,payment_status"),
  ]);
  const rows = (data ?? []) as FeeRow[];
  const people = await byId<{ id: string; full_name: string; code: string | null }>(db, "members", rows.map((r) => r.student_id), "full_name,code");
  const title = new Map((courses ?? []).map((c) => [c.id, c.title]));
  const totals = (allFees ?? []).reduce(
    (a, r) => ({ billed: a.billed + Number(r.total_amount), collected: a.collected + Number(r.amount_paid), outstanding: a.outstanding + Number(r.balance), overdue: a.overdue + (r.payment_status === "overdue" ? 1 : 0) }),
    { billed: 0, collected: 0, outstanding: 0, overdue: 0 },
  );

  return (
    <>
      <PageHeader title="Student fees" subtitle="Course fee structure, student fee records and payment status." />
      <Flash error={sp.error} ok={sp.ok} />

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Billed" value={money(totals.billed)} />
        <Stat label="Collected" value={money(totals.collected)} />
        <Stat label="Outstanding" value={money(totals.outstanding)} />
        <Stat label="Overdue records" value={totals.overdue} href="/admin/finance/fees?status=overdue" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <form className="mb-4 flex flex-wrap gap-2">
            <select name="status" defaultValue={status} className="input w-auto">
              {STATUSES.map((s) => <option key={s} value={s}>{s === "all" ? "All statuses" : LABELS[s]}</option>)}
            </select>
            <select name="course" defaultValue={courseFilter} className="input w-auto">
              <option value="">All courses</option>
              {(courses ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <button className="btn">Filter</button>
          </form>
          {rows.length ? (
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Student</th><th>Course</th><th>Plan</th><th className="text-right">Total</th><th className="text-right">Paid</th><th className="text-right">Balance</th><th>Status</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td><Link href={`/admin/finance/fees/${r.id}`} className="link">{people.get(r.student_id)?.full_name ?? "—"}</Link><div className="text-xs text-slate-500">{people.get(r.student_id)?.code}</div></td>
                      <td>{title.get(r.course_id)}</td>
                      <td className="text-slate-500">{LABELS[r.plan]}{r.due_date && r.plan !== "installment" ? <div className="text-xs">due {date(r.due_date)}</div> : null}</td>
                      <td className="text-right tabular-nums">{money(r.total_amount)}</td>
                      <td className="text-right tabular-nums">{money(r.amount_paid)}</td>
                      <td className="text-right tabular-nums">{money(r.balance)}</td>
                      <td><Badge value={r.payment_status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No fee records match.</Empty>
          )}
        </section>

        <div className="space-y-6">
          <section className="card">
            <h2 className="card-title">New fee record</h2>
            <form action={createFee} className="space-y-3">
              <Field label="Student">
                <select name="student_id" required className="input">
                  <option value="">Select…</option>
                  {(students ?? []).map((s) => <option key={s.id} value={s.id}>{s.full_name}{s.code ? ` (${s.code})` : ""}</option>)}
                </select>
              </Field>
              <Field label="Course">
                <select name="course_id" required className="input">
                  <option value="">Select…</option>
                  {(courses ?? []).filter((c) => c.status === "active").map((c) => <option key={c.id} value={c.id}>{c.title} — {money(c.fee)}</option>)}
                </select>
              </Field>
              <Field label="Collection method">
                <select name="plan" className="input">
                  <option value="one_time">One-time payment</option>
                  <option value="partial">Partial payments</option>
                  <option value="installment">Installments</option>
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Total amount"><input type="number" name="total_amount" required min="0" step="0.01" className="input" /></Field>
                <Field label="Due / first installment"><input type="date" name="due_date" className="input" /></Field>
              </div>
              <Field label="No. of monthly installments (installment plan)"><input type="number" name="installments" min="1" max="36" className="input" /></Field>
              <button className="btn btn-primary w-full">Create fee record</button>
            </form>
          </section>

          <section className="card">
            <h2 className="card-title">Course fee structure</h2>
            <table className="table">
              <tbody>
                {(courses ?? []).filter((c) => c.status === "active").map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/admin/courses/${c.id}`} className="link">{c.title}</Link></td>
                    <td className="text-right tabular-nums">{money(c.fee)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-slate-500">Edit a course to change its fee. Enrolling a student in a course with a fee creates a one-time fee record automatically.</p>
          </section>
        </div>
      </div>
    </>
  );
}
