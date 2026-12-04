import {
  createParamDecorator,
  Injectable,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import type { Request } from "express";
import type { Profile } from "@civic/shared";
import { SessionService } from "./session.service.js";

export type AuthedRequest = Request & { user: Profile };

/** Rejects HTTP requests without a valid Auth.js session (401). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const user = await this.sessions.userFromCookie(req.headers.cookie);
    if (!user) throw new UnauthorizedException("Not signed in");
    req.user = user;
    return true;
  }
}

/** The signed-in player, in a handler guarded by SessionGuard. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): Profile => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user;
});
