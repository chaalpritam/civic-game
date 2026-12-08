import { Module } from "@nestjs/common";
import { DbModule } from "./db/db.module.js";
import { HealthController } from "./health.controller.js";
import { MeController } from "./players/me.controller.js";
import { SessionGuard } from "./auth/session.guard.js";
import { SessionService } from "./auth/session.service.js";
import { ProgressController } from "./progress/progress.controller.js";
import { ProgressService } from "./progress/progress.service.js";
import { CityController } from "./city/city.controller.js";
import { WorldGateway } from "./realtime/world.gateway.js";
import { WorldRoom } from "./realtime/world-room.service.js";
import { SharedWorldService } from "./realtime/shared-world.service.js";
import { MapsController } from "./maps/maps.controller.js";
import { MapsService } from "./maps/maps.service.js";
import { OverpassClient } from "./maps/overpass.client.js";
import { NominatimClient } from "./places/nominatim.client.js";
import { PlacesController } from "./places/places.controller.js";

@Module({
  imports: [DbModule],
  controllers: [HealthController, MeController, ProgressController, CityController, MapsController, PlacesController],
  providers: [SessionService, SessionGuard, ProgressService, SharedWorldService, WorldRoom, WorldGateway, OverpassClient, MapsService, NominatimClient],
})
export class AppModule {}
