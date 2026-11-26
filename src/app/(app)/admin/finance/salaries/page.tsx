import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field, Stat } from "@/components/ui";
import { ConfirmButton } from "@/components/confirm-button";
import { LABELS, date, money, month, today } from "@/lib/format";
import { byId } from "@/lib/lookup";
import { generateSalaries, recordSalaryPayment, deleteSalary } from "../../actions";

export default async function SalariesPage({ searchParams }: PageProps<"/admin/finance/salaries">) {
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const ym = typeof sp.period === "string" && /^\d{4}-\d{2}$/.test(sp.period) ? sp.period : today().slice(0, 7);
  const role = sp.role === "faculty" || sp.role === "staff" ? sp.role : "";
  const here = `/admin/finance/salaries?period=${ym}${role ? `&role=${role}` : ""}`;

  const { data } = await db.from("salary_status").select("*").eq("period", `${ym}-01`);
  const all = data ?? [];
  const people = await byId<{ id: string; full_name: string; role: string; designation: string | null; status: string }>(
    db, "members", all.map((r) => r.member_id), "full_name,role,designation,status",
  );
  const rows = all
    .filter((r) => !role || people.get(r.member_id)?.role === role)
    .sort((a, b) => (people.get(a.member_id)?.full_name ?? "").localeCompare(people.get(b.member_id)?.full_name ?? ""));
  const sum = (k: "amount_due" | "amount_paid" | "balance") => rows.reduce((a, r) => a + Number(r[k]), 0);

  return (
    <>
      <PageHeader title="Salaries" subtitle={`Monthly faculty and staff salaries — ${month(`${ym}-01`)}`}>
        <form className="flex gap-1">
          <input type="month" name="period" defaultValue={ym} className="input py-1 text-xs" aria-label="Month" />
          <select name="role" defaultValue={role} className="input w-auto py-1 text-xs" aria-label="Role">
            <option value="">Faculty &amp; staff</option>
            <option value="faculty">Faculty</option>
            <option value="staff">Staff</option>
          </select>
          <button className="btn btn-sm">Show</button>
        </form>
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="mb-6 grid grid-cols-3 gap-4">
        <Stat label="Payable" value={money(sum("amount_due"))} />
        <Stat label="Paid" value={money(sum("amount_paid"))} />
        <Stat label="Outstanding" value={money(sum("balance"))} />
      </div>

      <section className="card">
        <form action={generateSalaries} className="mb-4 flex flex-wrap items-end gap-3 rounded-lg bg-slate-50 p-3">
          <input type="hidden" name="period" value={ym} />
          <Field label="Salary due date"><input type="date" name="due_date" defaultValue={`${ym}-28`} className="input" /></Field>
          <button className="btn btn-primary">Generate salary sheet for {month(`${ym}-01`)}</button>
          <p className="text-xs text-slate-500">Adds a row for each active faculty/staff member with a monthly salary. Existing rows are left as they are.</p>
        </form>

        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="table">
              <thead><tr><th>Name</th><th>Role</th><th className="text-right">Due</th><th className="text-right">Paid</th><th>Status</th><th>Record payment</th><th /></tr></thead>
              <tbody>
                {rows.map((r) => {
                  const p = people.get(r.member_id);
                  return (
                    <tr key={r.id}>
                      <td><Link href={`/admin/people/${r.member_id}`} className="link">{p?.full_name}</Link> {p?.status === "offboarded" && <Badge value="offboarded" />}</td>
                      <td className="text-slate-500">{p ? LABELS[p.role] : ""}{p?.designation ? ` · ${p.designation}` : ""}</td>
                      <td className="text-right tabular-nums">{money(r.amount_due)}<div className="text-xs text-slate-500">by {date(r.due_date)}</div></td>
                      <td className="text-right tabular-nums">{money(r.amount_paid)}{r.paid_on && <div className="text-xs text-slate-500">{date(r.paid_on)}</div>}</td>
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
                      <td className="text-right">
                        <form action={deleteSalary}>
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="back" value={here} />
                          <ConfirmButton message="Remove this salary record?">Remove</ConfirmButton>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No salary records for this month. Generate the salary sheet above.</Empty>
        )}
      </section>
    </>
  );
}
