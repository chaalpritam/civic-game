import { notFound } from "next/navigation";
import { AuthShell } from "@/components/AuthShell";
import { readOutbox } from "@/lib/email";

export const dynamic = "force-dynamic";

/** Development only: emails the app "sent" (magic links), newest first. */
export default async function OutboxPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const mails = await readOutbox();

  return (
    <AuthShell kicker="Development" title="Local outbox">
      <p className="text-sm text-white/60">
        Email is stubbed locally: messages land here instead of being sent. Set EMAIL_TRANSPORT=ses to send through AWS
        SES.
      </p>
      {mails.length === 0 ? (
        <p className="mt-8 text-white/70">No emails yet. Ask for a sign-in link first.</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {mails.map((m) => (
            <li key={m.sentAt + m.to} className="rounded-xl border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-white/50">
                {new Date(m.sentAt).toLocaleString()} · to {m.to}
              </p>
              <p className="mt-1 font-semibold">{m.subject}</p>
              {m.link && (
                <a href={m.link} className="mt-3 inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-black hover:bg-amber-300">
                  Open link
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </AuthShell>
  );
}
