import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { PageHeader, Flash, Empty, AttendanceSummary } from "@/components/ui";
import { LABELS, date, today } from "@/lib/format";
import { saveMemberAttendance } from "../actions";

export default async function MemberAttendancePage({ searchParams }: PageProps<"/admin/attendance">) {
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const day = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : today();

  const [{ data: people }, { data: marks }] = await Promise.all([
    db.from("members").select("id,full_name,role,designation,code").in("role", ["faculty", "staff"]).eq("status", "active").order("role").order("full_name"),
    db.from("member_attendance").select("member_id,status").eq("attendance_date", day),
  ]);
  const current = new Map((marks ?? []).map((m) => [m.member_id, m.status as string]));
  const shift = (n: number) => {
    const d = new Date(day + "T00:00:00");
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };

  return (
    <>
      <PageHeader title="Faculty & staff attendance" subtitle={date(day)}>
        <Link href={`/admin/attendance?date=${shift(-1)}`} className="btn btn-sm">← Previous day</Link>
        <form className="flex gap-1">
          <input type="date" name="date" defaultValue={day} className="input py-1 text-xs" aria-label="Date" />
          <button className="btn btn-sm">Go</button>
        </form>
        <Link href={`/admin/attendance?date=${shift(1)}`} className="btn btn-sm">Next day →</Link>
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />

      <section className="card">
        {people?.length ? (
          <form action={saveMemberAttendance}>
            <input type="hidden" name="date" value={day} />
            <div className="mb-3"><AttendanceSummary rows={marks ?? []} /></div>
            <div className="overflow-x-auto">
              <table className="table">
                <thead><tr><th>Name</th><th>Role</th><th>Status</th></tr></thead>
                <tbody>
                  {people.map((p) => {
                    const cur = current.get(p.id) ?? "";
                    return (
                      <tr key={p.id}>
                        <td><Link href={`/admin/people/${p.id}`} className="link">{p.full_name}</Link></td>
                        <td className="text-slate-500">{LABELS[p.role]}{p.designation ? ` · ${p.designation}` : ""}</td>
                        <td>
                          <div className="flex flex-wrap gap-1">
                            {(["present", "late", "absent", ""] as const).map((v) => (
                              <label key={v || "none"} className="cursor-pointer">
                                <input type="radio" name={`status:${p.id}`} value={v} defaultChecked={cur === v} className="peer sr-only" />
                                <span className={`inline-block rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 peer-checked:text-white ${
                                  v === "present" ? "peer-checked:border-emerald-600 peer-checked:bg-emerald-600"
                                  : v === "late" ? "peer-checked:border-amber-500 peer-checked:bg-amber-500"
                                  : v === "absent" ? "peer-checked:border-red-600 peer-checked:bg-red-600"
                                  : "border-slate-200 text-slate-400 peer-checked:bg-slate-100 peer-checked:text-slate-600"
                                }`}>
                                  {v ? LABELS[v] : "Not marked"}
                                </span>
                              </label>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex justify-end"><button className="btn btn-primary">Save attendance</button></div>
          </form>
        ) : (
          <Empty>No active faculty or staff. Onboard people first.</Empty>
        )}
      </section>
    </>
  );
}
