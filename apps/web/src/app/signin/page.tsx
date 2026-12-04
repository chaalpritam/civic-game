import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, googleEnabled, signIn, signOut } from "@/auth";
import { AuthShell } from "@/components/AuthShell";

const ERRORS: Record<string, string> = {
  Verification: "That sign-in link has expired or was already used. Ask for a new one.",
  OAuthAccountNotLinked: "That email is already linked to another sign-in method.",
  AccessDenied: "Sign-in was cancelled.",
  Configuration: "Sign-in is not configured correctly on the server.",
};

/** Only same-site paths: never redirect a player off to another origin. */
function safeCallback(value: string | undefined) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const redirectTo = safeCallback(callbackUrl);
  const session = await auth();

  if (session?.user) {
    return (
      <AuthShell kicker="Account" title="You're signed in">
        <p className="text-white/80">
          Playing as <span className="font-semibold text-white">{session.user.name ?? session.user.email}</span>. Your
          progress is saved to your account.
        </p>
        <div className="mt-8 flex items-center gap-4">
          <Link href={redirectTo} className="rounded-xl bg-amber-400 px-6 py-3 font-bold text-black hover:bg-amber-300">
            Back to the game
          </Link>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button className="text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">Sign out</button>
          </form>
        </div>
      </AuthShell>
    );
  }

  async function emailSignIn(formData: FormData) {
    "use server";
    const email = String(formData.get("email") ?? "").trim();
    if (!email) redirect(`/signin?callbackUrl=${encodeURIComponent(redirectTo)}`);
    await signIn("email", { email, redirectTo });
  }

  async function googleSignIn() {
    "use server";
    await signIn("google", { redirectTo });
  }

  return (
    <AuthShell kicker="Account" title="Save your progress">
      <p className="text-white/75">
        Sign in to keep your XP, achievements and the changes you make to Thiru Nagar across devices.
      </p>

      {error && (
        <p className="mt-6 rounded-lg border border-amber-400/50 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          {ERRORS[error] ?? "Something went wrong signing in. Please try again."}
        </p>
      )}

      <form action={emailSignIn} className="mt-8 space-y-3">
        <label className="block text-sm text-white/70" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white placeholder:text-white/30 focus:border-amber-400 focus:outline-none"
        />
        <button className="w-full rounded-xl bg-amber-400 px-6 py-3 font-bold text-black transition hover:bg-amber-300">
          Email me a sign-in link
        </button>
      </form>

      {googleEnabled && (
        <form action={googleSignIn} className="mt-3">
          <button className="w-full rounded-xl border border-white/20 bg-white/5 px-6 py-3 font-semibold transition hover:bg-white/10">
            Continue with Google
          </button>
        </form>
      )}

      <Link href={redirectTo} className="mt-8 inline-block text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">
        ← Keep playing as a guest
      </Link>
    </AuthShell>
  );
}
