import { BadRequestException, Controller, Get, Header, Param, ServiceUnavailableException } from "@nestjs/common";
import { AREA_ZOOM, isValidTile, type MapAreaData } from "@civic/shared";
import { MapsService } from "./maps.service.js";
import { OverpassUnavailable } from "./overpass.client.js";

@Controller("map")
export class MapsController {
  constructor(private readonly maps: MapsService) {}

  /**
   * One playable area of the real world, by map tile. Public: the client
   * works out the tile itself, so only the rounded area (never an exact
   * location) reaches the server.
   */
  @Get("areas/:z/:x/:y")
  @Header("Cache-Control", "public, max-age=86400")
  async area(@Param("z") z: string, @Param("x") x: string, @Param("y") y: string): Promise<MapAreaData> {
    const tile = { z: Number(z), x: Number(x), y: Number(y) };
    if (!isValidTile(tile) || tile.z !== AREA_ZOOM) throw new BadRequestException(`Areas are zoom-${AREA_ZOOM} map tiles`);
    try {
      return await this.maps.area(tile);
    } catch (err) {
      if (err instanceof OverpassUnavailable) throw new ServiceUnavailableException("Map data is unavailable right now; try again shortly");
      throw err;
    }
  }
}
