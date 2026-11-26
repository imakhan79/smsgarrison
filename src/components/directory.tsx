import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Badge, Empty, Flash, Field } from "@/components/ui";
import { date, money, today } from "@/lib/format";
import { saveMember } from "@/app/(app)/admin/actions";
import type { Member } from "@/lib/types";

const META = {
  faculty: { title: "Faculty", one: "faculty member", path: "/admin/faculty", code: "Employee no.", desig: "Designation" },
  student: { title: "Students", one: "student", path: "/admin/students", code: "Roll no.", desig: null },
  staff: { title: "Staff", one: "staff member", path: "/admin/staff", code: "Employee no.", desig: "Designation" },
} as const;

type Props = { role: keyof typeof META; searchParams: Record<string, string | string[] | undefined> };

/** Directory + on-boarding form for one kind of person. */
export async function Directory({ role, searchParams: sp }: Props) {
  const { supabase: db } = await requireRole("admin");
  const m = META[role];
  const status = sp.status === "offboarded" ? "offboarded" : "active";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";

  let query = db.from("members").select("*").eq("role", role).eq("status", status).order("full_name");
  if (q) query = query.or(`full_name.ilike.%${q.replace(/[%,()]/g, "")}%,email.ilike.%${q.replace(/[%,()]/g, "")}%,code.ilike.%${q.replace(/[%,()]/g, "")}%`);
  const { data } = await query;
  const people = (data ?? []) as Member[];

  return (
    <>
      <PageHeader title={m.title} subtitle={`Directory of ${m.title.toLowerCase()}. Off-boarded records are kept as history.`}>
        <Link href={m.path} className={`btn btn-sm ${status === "active" ? "btn-primary" : ""}`}>Active</Link>
        <Link href={`${m.path}?status=offboarded`} className={`btn btn-sm ${status === "offboarded" ? "btn-primary" : ""}`}>Off-boarded</Link>
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <form className="mb-4 flex gap-2">
            {status === "offboarded" && <input type="hidden" name="status" value="offboarded" />}
            <input name="q" defaultValue={q} placeholder={`Search by name, email or ${m.code.toLowerCase()}`} className="input" />
            <button className="btn shrink-0">Search</button>
          </form>
          {people.length ? (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th><th>{m.code}</th><th>Contact</th>
                    {m.desig && <th>{m.desig}</th>}
                    {role !== "student" && <th className="text-right">Monthly salary</th>}
                    <th>{status === "active" ? "Joined" : "Off-boarded"}</th>
                  </tr>
                </thead>
                <tbody>
                  {people.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <Link href={`/admin/people/${p.id}`} className="link">{p.full_name}</Link>
                        {!p.user_id && <div className="text-xs text-slate-400">No login yet</div>}
                      </td>
                      <td className="text-slate-500">{p.code ?? "—"}</td>
                      <td className="text-slate-500"><div>{p.email}</div>{p.phone && <div className="text-xs">{p.phone}</div>}</td>
                      {m.desig && <td>{p.designation ?? "—"}</td>}
                      {role !== "student" && <td className="text-right tabular-nums">{p.monthly_salary != null ? money(p.monthly_salary) : "—"}</td>}
                      <td className="whitespace-nowrap text-slate-500">
                        {status === "active" ? date(p.joined_on) : <><Badge value="offboarded" /> {date(p.offboarded_on)}</>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>{q ? "No matches." : status === "active" ? `No ${m.title.toLowerCase()} yet. Onboard the first ${m.one}.` : "No off-boarded records."}</Empty>
          )}
        </section>

        <section className="card">
          <h2 className="card-title">Onboard a {m.one}</h2>
          <form action={saveMember} className="space-y-3">
            <input type="hidden" name="role" value={role} />
            <input type="hidden" name="back" value={m.path} />
            <Field label="Full name"><input name="full_name" required className="input" /></Field>
            <Field label="Email (used to sign in)"><input type="email" name="email" required className="input" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Phone"><input name="phone" className="input" /></Field>
              <Field label={m.code}><input name="code" className="input" /></Field>
            </div>
            {m.desig && <Field label={m.desig}><input name="designation" className="input" /></Field>}
            {role !== "student" && <Field label="Monthly salary"><input type="number" name="monthly_salary" min="0" step="0.01" className="input" /></Field>}
            <Field label="Joining date"><input type="date" name="joined_on" defaultValue={today()} className="input" /></Field>
            <button className="btn btn-primary w-full">Onboard</button>
          </form>
        </section>
      </div>
    </>
  );
}
