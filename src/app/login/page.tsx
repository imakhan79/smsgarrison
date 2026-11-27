import Image from "next/image";
import Link from "next/link";
import { Flash } from "@/components/ui";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, demoEnabled } from "@/lib/demo";
import { signIn, signUp, demoSignIn } from "./actions";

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
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-950 via-brand-900 to-brand-700 p-6">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <Image src="/logo.png" alt="Lahore Garrison Institute of Technical Education crest" width={112} height={112} className="mx-auto mb-4 h-28 w-28 rounded-full bg-white p-1 shadow-lg ring-4 ring-gold-500/70" priority />
          <h1 className="text-xl font-semibold tracking-wide">Lahore Garrison Institute of Technical Education</h1>
          <p className="mt-1 text-sm text-brand-100/80">{signup ? "Create your account" : "Sign in to continue"}</p>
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
        {demoEnabled() && !signup && (
          <section className="card mt-4">
            <h2 className="card-title mb-1">Try a demo account</h2>
            <p className="mb-3 text-xs text-slate-500">
              One click signs you in. Password for all: <code className="rounded bg-slate-100 px-1">{DEMO_PASSWORD}</code>
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((a) => (
                <form key={a.role} action={demoSignIn}>
                  <input type="hidden" name="role" value={a.role} />
                  <button className="btn h-full w-full flex-col items-start text-left" title={a.email}>
                    <span className="font-semibold text-brand-700">{a.name}</span>
                    <span className="text-xs font-normal text-slate-500">{a.blurb}</span>
                  </button>
                </form>
              ))}
            </div>
          </section>
        )}
        <p className="mt-4 text-center text-sm text-brand-100/80 [&_a]:text-gold-300">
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
