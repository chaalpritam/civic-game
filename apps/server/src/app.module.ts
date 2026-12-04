import { Module } from "@nestjs/common";
import { DbModule } from "./db/db.module.js";
import { HealthController } from "./health.controller.js";
import { MeController } from "./players/me.controller.js";
import { SessionGuard } from "./auth/session.guard.js";
import { SessionService } from "./auth/session.service.js";
import { ProgressController } from "./progress/progress.controller.js";
import { ProgressService } from "./progress/progress.service.js";
import { CityController } from "./city/city.controller.js";

@Module({
  imports: [DbModule],
  controllers: [HealthController, MeController, ProgressController, CityController],
  providers: [SessionService, SessionGuard, ProgressService],
})
export class AppModule {}
