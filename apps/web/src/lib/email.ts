import { appendFile, mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

/**
 * Outgoing email. Production sends through AWS SES; development writes to a
 * local outbox (apps/web/.local/outbox.jsonl, viewable at /dev/outbox) so
 * magic links work without any email account.
 */

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** The primary link in the message, surfaced by the dev outbox. */
  link?: string;
}

export interface OutboxEntry extends OutgoingEmail {
  sentAt: string;
}

const OUTBOX = join(process.cwd(), ".local", "outbox.jsonl");

type Transport = "ses" | "outbox";

function transport(): Transport {
  const configured = process.env.EMAIL_TRANSPORT;
  if (configured === "ses" || configured === "outbox") return configured;
  return process.env.NODE_ENV === "production" ? "ses" : "outbox";
}

let ses: SESv2Client | null = null;

async function sendWithSes(mail: OutgoingEmail) {
  const from = process.env.EMAIL_FROM;
  if (!from) throw new Error("EMAIL_FROM must be set to send email with SES");
  ses ??= new SESv2Client({ region: process.env.AWS_REGION });
  await ses.send(
    new SendEmailCommand({
      FromEmailAddress: from,
      Destination: { ToAddresses: [mail.to] },
      Content: {
        Simple: {
          Subject: { Data: mail.subject, Charset: "UTF-8" },
          Body: { Text: { Data: mail.text, Charset: "UTF-8" }, Html: { Data: mail.html, Charset: "UTF-8" } },
        },
      },
    }),
  );
}

async function writeToOutbox(mail: OutgoingEmail) {
  const entry: OutboxEntry = { ...mail, sentAt: new Date().toISOString() };
  await mkdir(join(process.cwd(), ".local"), { recursive: true });
  await appendFile(OUTBOX, JSON.stringify(entry) + "\n", "utf8");
  console.log(`\n✉️  [dev outbox] To: ${mail.to} · ${mail.subject}${mail.link ? `\n    ${mail.link}` : ""}\n`);
}

export async function sendEmail(mail: OutgoingEmail) {
  if (transport() === "ses") return sendWithSes(mail);
  if (process.env.NODE_ENV === "production" && process.env.EMAIL_TRANSPORT !== "outbox") {
    throw new Error("Refusing to drop email in production: set EMAIL_TRANSPORT=ses");
  }
  return writeToOutbox(mail);
}

/** Most recent first. Development only. */
export async function readOutbox(limit = 20): Promise<OutboxEntry[]> {
  try {
    const lines = (await readFile(OUTBOX, "utf8")).trim().split("\n").filter(Boolean);
    return lines
      .slice(-limit)
      .reverse()
      .map((l) => JSON.parse(l) as OutboxEntry);
  } catch {
    return [];
  }
}

export function magicLinkEmail(to: string, url: string): OutgoingEmail {
  const host = new URL(url).host;
  return {
    to,
    link: url,
    subject: "Your CIVIC sign-in link",
    text: `Sign in to CIVIC\n\n${url}\n\nThis link expires in 24 hours. If you did not ask for it, ignore this email.\n`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px">
  <h1 style="font-size:28px;margin:0 0 8px">CIVIC</h1>
  <p style="color:#444">Tap the button to sign in on <b>${host}</b> and keep your progress in Thiru Nagar.</p>
  <p><a href="${url}" style="display:inline-block;background:#fbbf24;color:#000;font-weight:700;padding:12px 24px;border-radius:10px;text-decoration:none">Sign in</a></p>
  <p style="color:#888;font-size:13px">This link expires in 24 hours. If you did not ask for it, ignore this email.</p>
</div>`,
  };
}
