import Link from "next/link";
import { LABELS } from "@/lib/format";

const TONES: Record<string, string> = {
  paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  present: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  active: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  partially_paid: "bg-amber-50 text-amber-700 ring-amber-200",
  late: "bg-amber-50 text-amber-700 ring-amber-200",
  overdue: "bg-red-50 text-red-700 ring-red-200",
  absent: "bg-red-50 text-red-700 ring-red-200",
  unpaid: "bg-slate-100 text-slate-700 ring-slate-200",
  offboarded: "bg-slate-100 text-slate-600 ring-slate-200",
  archived: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function Badge({ value }: { value: string }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[value] ?? "bg-brand-50 text-brand-700 ring-brand-200"}`}>
      {LABELS[value] ?? value}
    </span>
  );
}

export function PageHeader({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && (
          <Link href={back.href} className="mb-1 inline-block text-sm text-slate-500 hover:text-slate-800">
            ← {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-brand-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Flash({ error, ok }: { error?: string | string[]; ok?: string | string[] }) {
  if (error) return <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{String(error)}</div>;
  if (ok) return <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{String(ok)}</div>;
  return null;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

export function Stat({ label, value, href }: { label: string; value: React.ReactNode; href?: string }) {
  const body = (
    <div className="card border-t-4 border-t-brand-600">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums text-brand-900">{value}</div>
    </div>
  );
  return href ? <Link href={href} className="block hover:opacity-90">{body}</Link> : body;
}

export function Field({ label, children, className = "block" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={className}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

/** Attendance summary counts for a list of statuses. */
export function AttendanceSummary({ rows }: { rows: { status: string }[] }) {
  const c = { present: 0, late: 0, absent: 0 } as Record<string, number>;
  rows.forEach((r) => (c[r.status] = (c[r.status] ?? 0) + 1));
  const total = rows.length;
  const rate = total ? Math.round(((c.present + c.late) / total) * 100) : 0;
  return (
    <div className="flex flex-wrap gap-3 text-sm">
      <span><b className="tabular-nums">{rate}%</b> attended</span>
      <span className="text-emerald-700">{c.present} present</span>
      <span className="text-amber-700">{c.late} late</span>
      <span className="text-red-700">{c.absent} absent</span>
    </div>
  );
}
