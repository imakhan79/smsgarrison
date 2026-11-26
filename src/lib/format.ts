export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function money(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function date(d: string | null | undefined) {
  if (!d) return "—";
  return new Date(d + (d.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function month(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

export function time(t: string | null | undefined) {
  return t ? t.slice(0, 5) : "";
}

export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export const LABELS: Record<string, string> = {
  paid: "Paid",
  unpaid: "Unpaid",
  partially_paid: "Partially Paid",
  overdue: "Overdue",
  present: "Present",
  absent: "Absent",
  late: "Late",
  active: "Active",
  offboarded: "Off-boarded",
  archived: "Archived",
  one_time: "One-time",
  partial: "Partial",
  installment: "Installments",
  admin: "Administrator",
  faculty: "Faculty",
  student: "Student",
  staff: "Staff",
};
