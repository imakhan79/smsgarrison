import { saveStudentAttendance } from "@/app/(app)/class-actions";
import { Badge, Empty, AttendanceSummary } from "@/components/ui";
import type { createClient } from "@/lib/supabase/server";

type DB = Awaited<ReturnType<typeof createClient>>;
type Row = { student_id: string; members: { full_name: string; code: string | null; status: string } | null };

/** Present / Absent / Late sheet for one class session. */
export async function AttendanceSheet({ db, classId, courseId, back, canClear }: { db: DB; classId: string; courseId: string; back: string; canClear?: boolean }) {
  const [{ data: enrolled }, { data: marks }] = await Promise.all([
    db.from("enrollments").select("student_id, members(full_name, code, status)").eq("course_id", courseId),
    db.from("student_attendance").select("student_id,status").eq("class_id", classId),
  ]);
  const students = ((enrolled ?? []) as unknown as Row[]).sort((a, b) =>
    (a.members?.full_name ?? "").localeCompare(b.members?.full_name ?? ""),
  );
  const current = new Map((marks ?? []).map((m) => [m.student_id, m.status as string]));

  if (!students.length) return <Empty>No students are enrolled in this course yet.</Empty>;

  return (
    <form action={saveStudentAttendance}>
      <input type="hidden" name="class_id" value={classId} />
      <input type="hidden" name="back" value={back} />
      <div className="mb-3"><AttendanceSummary rows={marks ?? []} /></div>
      <div className="overflow-x-auto">
        <table className="table">
          <thead>
            <tr><th>Student</th><th>Roll no.</th><th>Status</th></tr>
          </thead>
          <tbody>
            {students.map((st) => {
              const cur = current.get(st.student_id) ?? "";
              return (
                <tr key={st.student_id}>
                  <td className="font-medium">
                    {st.members?.full_name}
                    {st.members?.status === "offboarded" && <span className="ml-2"><Badge value="offboarded" /></span>}
                  </td>
                  <td className="text-slate-500">{st.members?.code ?? "—"}</td>
                  <td>
                    <div className="flex flex-wrap gap-1">
                      {(["present", "late", "absent"] as const).map((v) => (
                        <label key={v} className="cursor-pointer">
                          <input type="radio" name={`status:${st.student_id}`} value={v} defaultChecked={cur === v} className="peer sr-only" />
                          <span className={`inline-block rounded-md border px-2.5 py-1 text-xs font-medium text-slate-600 peer-checked:text-white ${
                            v === "present" ? "peer-checked:border-emerald-600 peer-checked:bg-emerald-600" : v === "late" ? "peer-checked:border-amber-500 peer-checked:bg-amber-500" : "peer-checked:border-red-600 peer-checked:bg-red-600"
                          } border-slate-300 hover:bg-slate-50`}>
                            {v[0].toUpperCase() + v.slice(1)}
                          </span>
                        </label>
                      ))}
                      {canClear && (
                        <label className="cursor-pointer">
                          <input type="radio" name={`status:${st.student_id}`} value="" defaultChecked={cur === ""} className="peer sr-only" />
                          <span className="inline-block rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-400 peer-checked:bg-slate-100">Not marked</span>
                        </label>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex justify-end">
        <button className="btn btn-primary">Save attendance</button>
      </div>
    </form>
  );
}
