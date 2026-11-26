import Link from "next/link";
import { Flash } from "@/components/ui";
import { signIn, signUp } from "./actions";

// Every view depends on the signed-in user, so render per request.
export const instant = false;

const MESSAGES: Record<string, string> = {
  "no-access":
    "Your account isn't linked to an active institute record. Ask the administrator to onboard you with this email address.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const signup = sp.mode === "signup";
  const error = typeof sp.error === "string" ? (MESSAGES[sp.error] ?? sp.error) : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold text-white">IMS</div>
          <h1 className="text-xl font-semibold">Institute Management System</h1>
          <p className="mt-1 text-sm text-slate-500">{signup ? "Create your account" : "Sign in to continue"}</p>
        </div>
        <Flash error={error} ok={sp.ok} />
        <form action={signup ? signUp : signIn} className="card space-y-4">
          {signup && (
            <label className="block">
              <span className="label">Full name</span>
              <input name="full_name" className="input" autoComplete="name" />
            </label>
          )}
          <label className="block">
            <span className="label">Email</span>
            <input name="email" type="email" required className="input" autoComplete="email" />
          </label>
          <label className="block">
            <span className="label">Password</span>
            <input name="password" type="password" required minLength={6} className="input" autoComplete={signup ? "new-password" : "current-password"} />
          </label>
          <button className="btn btn-primary w-full">{signup ? "Create account" : "Sign in"}</button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-500">
          {signup ? (
            <>Already have an account? <Link href="/login" className="link">Sign in</Link></>
          ) : (
            <>First time here? <Link href="/login?mode=signup" className="link">Create an account</Link> with the email the institute registered for you.</>
          )}
        </p>
      </div>
    </main>
  );
}
