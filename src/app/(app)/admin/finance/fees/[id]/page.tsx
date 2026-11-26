import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field, Stat } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { date, money, today } from "@/lib/format";
import { updateFee, deleteFee, addInstallment, deleteInstallment, addFeePayment, deleteFeePayment } from "../../../actions";

export default async function FeePage({ params, searchParams }: PageProps<"/admin/finance/fees/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");

  const { data: fee } = await db.from("student_fee_status").select("*").eq("id", id).maybeSingle();
  if (!fee) notFound();
  const [{ data: student }, { data: course }, { data: inst }, { data: pays }] = await Promise.all([
    db.from("members").select("id,full_name,code").eq("id", fee.student_id).single(),
    db.from("courses").select("id,title").eq("id", fee.course_id).single(),
    db.from("fee_installments").select("*").eq("fee_id", id).order("due_date"),
    db.from("fee_payments").select("*").eq("fee_id", id).order("paid_on", { ascending: false }),
  ]);

  // Mark each installment as covered by cumulative payments.
  const paid = Number(fee.amount_paid);
  const rawInst = inst ?? [];
  const installments = rawInst.map((i, idx) => {
    const before = rawInst.slice(0, idx).reduce((a, x) => a + Number(x.amount), 0);
    const covered = Math.max(0, Math.min(paid - before, Number(i.amount)));
    const status = covered >= Number(i.amount) ? "paid" : i.due_date < today() ? "overdue" : covered > 0 ? "partially_paid" : "unpaid";
    return { ...i, covered, status };
  });
  const scheduled = installments.reduce((a, i) => a + Number(i.amount), 0);

  return (
    <>
      <PageHeader title={`${student?.full_name} — ${course?.title}`} back={{ href: "/admin/finance/fees", label: "Student fees" }}>
        <Badge value={fee.payment_status} />
        <Link href={`/admin/people/${fee.student_id}`} className="btn btn-sm">Student profile</Link>
        <form action={deleteFee}>
          <input type="hidden" name="id" value={id} />
          <ConfirmButton message="Delete this fee record and all its payments?">Delete record</ConfirmButton>
        </form>
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="Total" value={money(fee.total_amount)} />
        <Stat label="Paid" value={money(fee.amount_paid)} />
        <Stat label="Balance" value={money(fee.balance)} />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="card">
            <h2 className="card-title">Payments received</h2>
            <form action={addFeePayment} className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              <input type="hidden" name="fee_id" value={id} />
              <Field label="Amount"><input type="number" name="amount" required min="0.01" step="0.01" defaultValue={Number(fee.balance) > 0 ? fee.balance : ""} className="input" /></Field>
              <Field label="Date"><input type="date" name="paid_on" defaultValue={today()} className="input" /></Field>
              <Field label="Note / receipt no."><input name="note" className="input" /></Field>
              <div className="flex items-end"><button className="btn btn-primary w-full">Record payment</button></div>
            </form>
            {pays?.length ? (
              <table className="table">
                <thead><tr><th>Date</th><th>Note</th><th className="text-right">Amount</th><th /></tr></thead>
                <tbody>
                  {pays.map((p) => (
                    <tr key={p.id}>
                      <td>{date(p.paid_on)}</td>
                      <td className="text-slate-500">{p.note ?? "—"}</td>
                      <td className="text-right tabular-nums">{money(p.amount)}</td>
                      <td className="text-right">
                        <form action={deleteFeePayment}>
                          <input type="hidden" name="id" value={p.id} />
                          <input type="hidden" name="fee_id" value={id} />
                          <ConfirmButton message="Delete this payment?">Delete</ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Empty>No payments yet.</Empty>
            )}
          </section>

          {fee.plan === "installment" && (
            <section className="card">
              <h2 className="card-title">Installment schedule</h2>
              {scheduled !== Number(fee.total_amount) && (
                <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  Installments add up to {money(scheduled)}, but the total fee is {money(fee.total_amount)}.
                </p>
              )}
              {installments.length ? (
                <table className="table">
                  <thead><tr><th>Due date</th><th className="text-right">Amount</th><th className="text-right">Covered</th><th>Status</th><th /></tr></thead>
                  <tbody>
                    {installments.map((i) => (
                      <tr key={i.id}>
                        <td>{date(i.due_date)}</td>
                        <td className="text-right tabular-nums">{money(i.amount)}</td>
                        <td className="text-right tabular-nums">{money(i.covered)}</td>
                        <td><Badge value={i.status} /></td>
                        <td className="text-right">
                          <form action={deleteInstallment}>
                            <input type="hidden" name="id" value={i.id} />
                            <input type="hidden" name="fee_id" value={id} />
                            <button className="btn btn-sm btn-danger">Remove</button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Empty>No installments scheduled.</Empty>
              )}
              <form action={addInstallment} className="mt-4 flex flex-wrap items-end gap-2">
                <input type="hidden" name="fee_id" value={id} />
                <Field label="Due date"><input type="date" name="due_date" required className="input" /></Field>
                <Field label="Amount"><input type="number" name="amount" required min="0.01" step="0.01" className="input" /></Field>
                <button className="btn">Add installment</button>
              </form>
            </section>
          )}
        </div>

        <section className="card h-fit">
          <h2 className="card-title">Fee terms</h2>
          <form action={updateFee} className="space-y-3">
            <input type="hidden" name="id" value={id} />
            <Field label="Collection method">
              <select name="plan" defaultValue={fee.plan} className="input">
                <option value="one_time">One-time payment</option>
                <option value="partial">Partial payments</option>
                <option value="installment">Installments</option>
              </select>
            </Field>
            <Field label="Total amount"><input type="number" name="total_amount" required min="0" step="0.01" defaultValue={fee.total_amount} className="input" /></Field>
            <Field label="Due date (one-time / partial)"><input type="date" name="due_date" defaultValue={fee.due_date ?? ""} className="input" /></Field>
            <button className="btn btn-primary w-full">Save terms</button>
          </form>
          <p className="mt-3 text-xs text-slate-500">
            Overdue means the due date (or an installment&apos;s due date) has passed and the amount due by then is not fully paid.
          </p>
        </section>
      </div>
    </>
  );
}
