import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PageHeader, Flash } from "@/components/ui";
import { AttendanceSheet } from "@/components/attendance-sheet";
import { ConfirmButton } from "@/components/confirm-button";
import { date, time } from "@/lib/format";
import { deleteClass } from "../../../class-actions";

export default async function AdminClassPage({ params, searchParams }: PageProps<"/admin/classes/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase: db } = await requireRole("admin");
  const { data: cls } = await db.from("classes").select("*, courses(id,title)").eq("id", id).maybeSingle();
  if (!cls) notFound();
  const course = cls.courses as { id: string; title: string };

  return (
    <>
      <PageHeader
        title={`${course.title} — ${date(cls.class_date)}`}
        subtitle={[cls.start_time && `${time(cls.start_time)}${cls.end_time ? `–${time(cls.end_time)}` : ""}`, cls.topic].filter(Boolean).join(" · ") || undefined}
        back={{ href: `/admin/courses/${course.id}`, label: course.title }}
      >
        <form action={deleteClass}>
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="course_id" value={course.id} />
          <input type="hidden" name="back" value={`/admin/classes/${id}`} />
          <ConfirmButton message="Delete this class and its attendance records?">Delete class</ConfirmButton>
        </form>
      </PageHeader>
      <Flash error={sp.error} ok={sp.ok} />
      <section className="card">
        <h2 className="card-title">Student attendance</h2>
        <AttendanceSheet db={db} classId={id} courseId={course.id} back={`/admin/classes/${id}`} canClear />
      </section>
    </>
  );
}
