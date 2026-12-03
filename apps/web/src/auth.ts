import NextAuth from "next-auth";
import PostgresAdapter from "@auth/pg-adapter";
import Google from "next-auth/providers/google";
import type { EmailConfig } from "next-auth/providers/email";
import { pool } from "@/lib/db";
import { magicLinkEmail, sendEmail } from "@/lib/email";

/** Passwordless sign-in: Auth.js stores a one-time token and we email the link. */
const magicLink: EmailConfig = {
  id: "email",
  type: "email",
  name: "Email",
  maxAge: 24 * 60 * 60,
  sendVerificationRequest: ({ identifier, url }) => sendEmail(magicLinkEmail(identifier, url)),
};

/**
 * Auth.js with database sessions in PostgreSQL. The NestJS API validates the
 * same session cookie against the sessions table, so there is one source of
 * truth for who is signed in.
 */
/** Google sign-in is offered only when its OAuth credentials are configured. */
export const googleEnabled = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PostgresAdapter(pool),
  session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
  providers: googleEnabled
    ? [
        // Google verifies email ownership, so a player who first signed in by
        // magic link can later use Google with the same address.
        Google({ allowDangerousEmailAccountLinking: true }),
        magicLink,
      ]
    : [magicLink],
  pages: {
    signIn: "/signin",
    verifyRequest: "/signin/check-email",
    error: "/signin",
  },
  trustHost: true,
});
