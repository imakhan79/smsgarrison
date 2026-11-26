import { getMember } from "@/lib/auth";
import { LABELS } from "@/lib/format";
import { NavLink } from "@/components/nav-link";
import { signOut } from "@/app/login/actions";
import type { Role } from "@/lib/types";

// Every view depends on the signed-in user, so render per request.
export const instant = false;

const NAV: Record<Role, { href: string; label: string; exact?: boolean }[]> = {
  admin: [
    { href: "/admin", label: "Dashboard", exact: true },
    { href: "/admin/courses", label: "Courses" },
    { href: "/admin/faculty", label: "Faculty" },
    { href: "/admin/students", label: "Students" },
    { href: "/admin/staff", label: "Staff" },
    { href: "/admin/attendance", label: "Faculty & Staff Attendance" },
    { href: "/admin/finance/fees", label: "Student Fees" },
    { href: "/admin/finance/salaries", label: "Salaries" },
  ],
  faculty: [{ href: "/faculty", label: "My Dashboard", exact: true }],
  student: [{ href: "/student", label: "My Dashboard", exact: true }],
  staff: [{ href: "/staff", label: "My Dashboard", exact: true }],
};

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { member } = await getMember();
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex h-full flex-col p-4">
          <div className="mb-6 flex items-center gap-2 px-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">IMS</div>
            <div className="text-sm font-semibold leading-tight">Institute<br />Management</div>
          </div>
          <nav className="flex flex-wrap gap-1 md:block md:space-y-1">
            {NAV[member.role].map((n) => (
              <NavLink key={n.href} href={n.href} exact={n.exact}>{n.label}</NavLink>
            ))}
          </nav>
          <div className="mt-6 border-t border-slate-100 px-2 pt-4 md:mt-auto">
            <div className="truncate text-sm font-medium">{member.full_name}</div>
            <div className="mb-3 text-xs text-slate-500">{LABELS[member.role]}</div>
            <form action={signOut}>
              <button className="btn btn-sm w-full">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
