import { Body, Controller, Get, Put, UseGuards } from "@nestjs/common";
import type { Profile, ProgressResponse, SaveProgressResponse } from "@civic/shared";
import { CurrentUser, SessionGuard } from "../auth/session.guard.js";
import { ProgressService } from "./progress.service.js";

@Controller("progress")
@UseGuards(SessionGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get()
  load(@CurrentUser() user: Profile): Promise<ProgressResponse> {
    return this.progress.load(user.id);
  }

  @Put()
  save(@CurrentUser() user: Profile, @Body() body: unknown): Promise<SaveProgressResponse> {
    return this.progress.save(user.id, body);
  }
}
