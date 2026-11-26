export type Role = "admin" | "faculty" | "student" | "staff";
export type AttendanceStatus = "present" | "absent" | "late";
export type PaymentStatus = "paid" | "unpaid" | "partially_paid" | "overdue";
export type FeePlan = "one_time" | "partial" | "installment";

export type Member = {
  id: string;
  user_id: string | null;
  role: Role;
  full_name: string;
  email: string;
  phone: string | null;
  code: string | null;
  designation: string | null;
  monthly_salary: number | null;
  status: "active" | "offboarded";
  joined_on: string;
  offboarded_on: string | null;
  notes: string | null;
};

export type Course = {
  id: string;
  title: string;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  fee: number;
  status: "active" | "archived";
  archived_on: string | null;
};

export type Schedule = { id: string; course_id: string; day_of_week: number; start_time: string; end_time: string };
export type ClassSession = { id: string; course_id: string; class_date: string; start_time: string | null; end_time: string | null; topic: string | null };
