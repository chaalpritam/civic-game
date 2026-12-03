import NextAuth from "next-auth";
import PostgresAdapter from "@auth/pg-adapter";
import { pool } from "@/lib/db";

/**
 * Auth.js with database sessions in PostgreSQL. The NestJS API validates the
 * same session cookie against the sessions table, so there is one source of
 * truth for who is signed in.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PostgresAdapter(pool),
  session: { strategy: "database", maxAge: 30 * 24 * 60 * 60 },
  providers: [],
  pages: {
    signIn: "/signin",
    verifyRequest: "/signin/check-email",
    error: "/signin",
  },
  trustHost: true,
});
