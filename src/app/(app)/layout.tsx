import Image from "next/image";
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
      <aside className="border-b-4 border-gold-500 bg-brand-900 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:border-b-0 md:border-r-4">
        <div className="flex h-full flex-col p-4">
          <div className="mb-6 flex items-center gap-3 px-1">
            <Image src="/logo.png" alt="LGITE crest" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full bg-white p-0.5" priority />
            <div className="leading-tight">
              <div className="text-base font-bold tracking-wider">LGITE</div>
              <div className="text-[11px] text-brand-100/80">Lahore Garrison Institute of Technical Education</div>
            </div>
          </div>
          <nav className="flex flex-wrap gap-1 md:block md:space-y-1">
            {NAV[member.role].map((n) => (
              <NavLink key={n.href} href={n.href} exact={n.exact}>{n.label}</NavLink>
            ))}
          </nav>
          <div className="mt-6 border-t border-white/10 px-2 pt-4 md:mt-auto">
            <div className="truncate text-sm font-medium">{member.full_name}</div>
            <div className="mb-3 text-xs text-gold-300">{LABELS[member.role]}</div>
            <form action={signOut}>
              <button className="btn btn-sm w-full border-white/20 bg-white/5 text-white hover:bg-white/15">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
