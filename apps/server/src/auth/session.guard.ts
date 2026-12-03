import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import type { Profile } from "@civic/shared";
import { Db } from "../db/db.service.js";

/** Auth.js database-session cookie names (the __Secure- variant is used over HTTPS). */
const SESSION_COOKIES = ["__Secure-authjs.session-token", "authjs.session-token"];

export type AuthedRequest = Request & { user: Profile };

function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === name) return decodeURIComponent(part.slice(eq + 1).trim());
  }
  return null;
}

/**
 * Authenticates requests with the session Auth.js created in the web app:
 * the session cookie is looked up in the shared sessions table.
 */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly db: Db) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const token = SESSION_COOKIES.map((n) => readCookie(req.headers.cookie, n)).find(Boolean);
    if (!token) throw new UnauthorizedException("Not signed in");

    const user = await this.db.one<{ id: number; name: string | null; email: string | null; image: string | null }>(
      `SELECT u.id, u.name, u.email, u.image
         FROM sessions s
         JOIN users u ON u.id = s."userId"
        WHERE s."sessionToken" = $1 AND s.expires > now()`,
      [token],
    );
    if (!user) throw new UnauthorizedException("Session expired");
    req.user = { ...user, id: String(user.id) };
    return true;
  }
}

/** The signed-in player, in a handler guarded by SessionGuard. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): Profile => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user;
});
