import { Directory } from "@/components/directory";

export default async function FacultyPage({ searchParams }: PageProps<"/admin/faculty">) {
  return <Directory role="faculty" searchParams={await searchParams} />;
}
