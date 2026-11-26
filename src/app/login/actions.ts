"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function creds(form: FormData) {
  return { email: String(form.get("email") ?? "").trim(), password: String(form.get("password") ?? "") };
}

export async function signIn(form: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(creds(form));
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect("/");
}

export async function signUp(form: FormData) {
  const supabase = await createClient();
  const { email, password } = creds(form);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: String(form.get("full_name") ?? "").trim() || undefined } },
  });
  if (error) redirect(`/login?mode=signup&error=${encodeURIComponent(error.message)}`);
  if (!data.session) redirect(`/login?ok=${encodeURIComponent("Account created. Confirm your email, then sign in.")}`);
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function demoSignIn(form: FormData) {
  const { DEMO_ACCOUNTS, DEMO_PASSWORD, demoEnabled } = await import("@/lib/demo");
  const account = DEMO_ACCOUNTS.find((a) => a.role === form.get("role"));
  if (!demoEnabled() || !account) redirect("/login");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: account.email, password: DEMO_PASSWORD });
  if (error) redirect(`/login?error=${encodeURIComponent(error.message)}`);
  redirect("/");
}
