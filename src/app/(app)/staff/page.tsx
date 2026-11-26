import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { MyAttendance, MySalary } from "@/components/self-service";

export default async function StaffHome() {
  const { supabase: db, member } = await requireRole("staff");
  return (
    <>
      <PageHeader title={`Welcome, ${member.full_name}`} subtitle={member.designation ?? "Staff"} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MyAttendance db={db} memberId={member.id} />
        <MySalary db={db} memberId={member.id} />
      </div>
    </>
  );
}
