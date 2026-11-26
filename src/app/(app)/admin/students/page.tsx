import { Directory } from "@/components/directory";

export default async function StudentsPage({ searchParams }: PageProps<"/admin/students">) {
  return <Directory role="student" searchParams={await searchParams} />;
}
