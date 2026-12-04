import Link from "next/link";

/** Full-screen, game-menu styled frame for the account pages. */
export function AuthShell({ kicker, title, children }: { kicker: string; title: string; children: React.ReactNode }) {
  return (
    <main className="fixed inset-0 overflow-auto bg-[radial-gradient(ellipse_at_top_left,#3a2a12_0%,#0b0b0d_55%)] text-white">
      <div className="mx-auto flex min-h-full max-w-md flex-col justify-center px-8 py-16">
        <Link href="/" className="text-5xl font-black tracking-tight hover:text-amber-300">
          CIVIC
        </Link>
        <p className="mt-10 text-xs font-semibold tracking-[0.35em] text-amber-300 uppercase">{kicker}</p>
        <h1 className="mt-2 text-3xl font-black">{title}</h1>
        <div className="mt-8">{children}</div>
      </div>
    </main>
  );
}
