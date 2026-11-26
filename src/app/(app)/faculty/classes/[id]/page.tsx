import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { PageHeader, Flash } from "@/components/ui";
import { AttendanceSheet } from "@/components/attendance-sheet";
import { date, time } from "@/lib/format";

export default async function FacultyClassPage({ params, searchParams }: PageProps<"/faculty/classes/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const { supabase: db } = await requireRole("faculty");
  const { data: cls } = await db.from("classes").select("*, courses(id,title)").eq("id", id).maybeSingle();
  if (!cls) notFound();
  const course = cls.courses as { id: string; title: string };

  return (
    <>
      <PageHeader
        title={`${course.title} — ${date(cls.class_date)}`}
        subtitle={[time(cls.start_time), cls.topic].filter(Boolean).join(" · ") || undefined}
        back={{ href: `/faculty/courses/${course.id}`, label: course.title }}
      />
      <Flash error={sp.error} ok={sp.ok} />
      <section className="card">
        <h2 className="card-title">Mark attendance</h2>
        <AttendanceSheet db={db} classId={id} courseId={course.id} back={`/faculty/classes/${id}`} />
      </section>
    </>
  );
}
