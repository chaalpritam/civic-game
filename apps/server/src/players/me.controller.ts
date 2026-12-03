import { Controller, Get, UseGuards } from "@nestjs/common";
import type { Profile } from "@civic/shared";
import { CurrentUser, SessionGuard } from "../auth/session.guard.js";

@Controller("me")
@UseGuards(SessionGuard)
export class MeController {
  /** The signed-in player's profile. */
  @Get()
  me(@CurrentUser() user: Profile): Profile {
    return user;
  }
}
