"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";

const s = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && v.trim() !== "" ? v.trim() : null;
};

function back(f: FormData, fallback: string) {
  const b = s(f, "back");
  return b && b.startsWith("/") && !b.startsWith("//") ? b : fallback;
}

function go(path: string, error?: { message: string } | null, ok?: string): never {
  const sep = path.includes("?") ? "&" : "?";
  if (error) redirect(`${path}${sep}error=${encodeURIComponent(error.message)}`);
  revalidatePath("/", "layout");
  redirect(ok ? `${path}${sep}ok=${encodeURIComponent(ok)}` : path);
}

/** Admin or the course's faculty: create a class session. Row-level security enforces "own courses". */
export async function addClass(f: FormData) {
  const { supabase, member } = await requireRole("admin", "faculty");
  const course_id = s(f, "course_id")!;
  const { data, error } = await supabase
    .from("classes")
    .insert({ course_id, class_date: s(f, "class_date"), start_time: s(f, "start_time"), end_time: s(f, "end_time"), topic: s(f, "topic") })
    .select("id")
    .single();
  const base = member.role === "admin" ? "/admin/classes" : "/faculty/classes";
  if (error) go(back(f, "/"), error);
  go(`${base}/${data!.id}`, null, "Class added. Mark attendance below.");
}

export async function deleteClass(f: FormData) {
  const { supabase } = await requireRole("admin");
  const { error } = await supabase.from("classes").delete().eq("id", s(f, "id")!);
  if (error) go(back(f, "/admin/courses"), error);
  go(`/admin/courses/${s(f, "course_id")}`, null, "Class deleted.");
}

/** Save Present / Absent / Late for each enrolled student of a class. */
export async function saveStudentAttendance(f: FormData) {
  const { supabase, member } = await requireRole("admin", "faculty");
  const class_id = s(f, "class_id")!;
  const path = back(f, "/");
  const rows: { class_id: string; student_id: string; status: string; marked_by: string; marked_at: string }[] = [];
  const clear: string[] = [];
  const now = new Date().toISOString();
  for (const [k, v] of f.entries()) {
    if (!k.startsWith("status:")) continue;
    const student_id = k.slice(7);
    if (v === "") clear.push(student_id);
    else rows.push({ class_id, student_id, status: String(v), marked_by: member.id, marked_at: now });
  }
  if (rows.length) {
    const { error } = await supabase.from("student_attendance").upsert(rows, { onConflict: "class_id,student_id" });
    if (error) go(path, error);
  }
  if (clear.length && member.role === "admin") {
    await supabase.from("student_attendance").delete().eq("class_id", class_id).in("student_id", clear);
  }
  go(path, null, "Attendance saved.");
}
