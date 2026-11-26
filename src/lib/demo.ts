import type { Role } from "@/lib/types";

/** Demo accounts created by supabase/seed_demo.sql. Shown only when DEMO_LOGIN=true. */
export const DEMO_PASSWORD = "Demo@12345";

export const DEMO_ACCOUNTS: { role: Role; email: string; name: string; blurb: string }[] = [
  { role: "admin", email: "demo-admin@example.com", name: "Administrator", blurb: "Full access to all five components" },
  { role: "faculty", email: "demo-faculty@example.com", name: "Faculty", blurb: "Own courses, take attendance, own salary" },
  { role: "student", email: "demo-student@example.com", name: "Student", blurb: "Own courses, attendance and fees" },
  { role: "staff", email: "demo-staff@example.com", name: "Staff", blurb: "Own attendance and salary" },
];

export const demoEnabled = () => process.env.DEMO_LOGIN === "true";
