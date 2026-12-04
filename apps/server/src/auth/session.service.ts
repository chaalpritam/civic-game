import { Injectable } from "@nestjs/common";
import type { Profile } from "@civic/shared";
import { Db } from "../db/db.service.js";

/** Auth.js database-session cookie names (the __Secure- variant is used over HTTPS). */
const SESSION_COOKIES = ["__Secure-authjs.session-token", "authjs.session-token"];

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}

/**
 * Resolves the signed-in player from the session Auth.js created in the web
 * app: the session cookie is looked up in the shared sessions table. Used by
 * HTTP requests (SessionGuard) and the WebSocket handshake alike.
 */
@Injectable()
export class SessionService {
  constructor(private readonly db: Db) {}

  async userFromCookie(cookieHeader: string | undefined): Promise<Profile | null> {
    const token = SESSION_COOKIES.map((n) => readCookie(cookieHeader, n)).find(Boolean);
    if (!token) return null;
    const user = await this.db.one<{ id: number; name: string | null; email: string | null; image: string | null }>(
      `SELECT u.id, u.name, u.email, u.image
         FROM sessions s
         JOIN users u ON u.id = s."userId"
        WHERE s."sessionToken" = $1 AND s.expires > now()`,
      [token],
    );
    return user ? { ...user, id: String(user.id) } : null;
  }
}
