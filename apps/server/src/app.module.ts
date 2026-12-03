import { Module } from "@nestjs/common";
import { DbModule } from "./db/db.module.js";
import { HealthController } from "./health.controller.js";
import { MeController } from "./players/me.controller.js";
import { SessionGuard } from "./auth/session.guard.js";
import { ProgressController } from "./progress/progress.controller.js";
import { ProgressService } from "./progress/progress.service.js";

@Module({
  imports: [DbModule],
  controllers: [HealthController, MeController, ProgressController],
  providers: [SessionGuard, ProgressService],
})
export class AppModule {}
