"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function NavLink({ href, children, exact }: { href: string; children: React.ReactNode; exact?: boolean }) {
  const path = usePathname();
  const active = exact ? path === href : path === href || path.startsWith(href + "/");
  return (
    <Link
      href={href}
      className={`block rounded-lg border-l-4 px-3 py-2 text-sm font-medium ${active ? "border-gold-500 bg-white/10 text-white" : "border-transparent text-brand-100/80 hover:bg-white/5 hover:text-white"}`}
    >
      {children}
    </Link>
  );
}
