import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";

export default function CheckEmailPage() {
  const dev = process.env.NODE_ENV === "development";
  return (
    <AuthShell kicker="Account" title="Check your email">
      <p className="text-white/75">
        We sent you a sign-in link. Open it on this device to come back to Thiru Nagar signed in. It expires in 24
        hours.
      </p>
      {dev && (
        <Link
          href="/dev/outbox"
          className="mt-8 inline-block rounded-xl border border-amber-400/60 px-5 py-3 text-sm font-semibold text-amber-200 hover:bg-amber-400/10"
        >
          Development: open the local outbox →
        </Link>
      )}
      <p className="mt-8">
        <Link href="/" className="text-sm text-white/60 underline-offset-4 hover:text-white hover:underline">
          ← Back to the game
        </Link>
      </p>
    </AuthShell>
  );
}
