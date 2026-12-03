import NextAuth from "next-auth";
import PostgresAdapter from "@auth/pg-adapter";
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
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PostgresAdapter(pool),
  session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
  providers: [magicLink],
  pages: {
    signIn: "/signin",
    verifyRequest: "/signin/check-email",
    error: "/signin",
  },
  trustHost: true,
});
