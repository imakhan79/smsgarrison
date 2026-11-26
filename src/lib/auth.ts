import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Member, Role } from "@/lib/types";

/** Returns the signed-in, active member; redirects to /login otherwise. */
export async function getMember(): Promise<{ member: Member; supabase: Awaited<ReturnType<typeof createClient>> }> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const uid = claims?.claims?.sub;
  if (!uid) redirect("/login");

  const { data: member } = await supabase
    .from("members")
    .select("*")
    .eq("user_id", uid)
    .eq("status", "active")
    .maybeSingle<Member>();
  if (!member) redirect("/login?error=no-access");
  return { member, supabase };
}

/** Same as getMember, but only for the given role(s). */
export async function requireRole(...roles: Role[]) {
  const ctx = await getMember();
  if (!roles.includes(ctx.member.role)) redirect(homeFor(ctx.member.role));
  return ctx;
}

export function homeFor(role: Role) {
  return role === "admin" ? "/admin" : `/${role}`;
}
