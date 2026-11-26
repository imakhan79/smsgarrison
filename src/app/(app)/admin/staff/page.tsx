import { Directory } from "@/components/directory";

export default async function StaffPage({ searchParams }: PageProps<"/admin/staff">) {
  return <Directory role="staff" searchParams={await searchParams} />;
}
