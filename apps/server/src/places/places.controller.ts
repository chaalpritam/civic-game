import { BadRequestException, Controller, Get, Header, Logger, Query, ServiceUnavailableException } from "@nestjs/common";
import { ATTRIBUTION, normalisePlaceQuery, type PlaceSearchResponse } from "@civic/shared";
import { GeocoderUnavailable, NominatimClient } from "./nominatim.client.js";

@Controller("places")
export class PlacesController {
  private readonly logger = new Logger(PlacesController.name);

  constructor(private readonly geocoder: NominatimClient) {}

  /** Places matching a typed name, for the place picker. Public, and nothing about the player is stored. */
  @Get("search")
  @Header("Cache-Control", "public, max-age=86400")
  async search(@Query("q") q: unknown): Promise<PlaceSearchResponse> {
    const query = normalisePlaceQuery(q);
    if (!query) throw new BadRequestException("Type at least two letters to search");
    try {
      return { results: await this.geocoder.search(query), attribution: ATTRIBUTION };
    } catch (err) {
      if (err instanceof GeocoderUnavailable) {
        this.logger.warn(err.message);
        throw new ServiceUnavailableException("Place search is unavailable right now; try again shortly");
      }
      throw err;
    }
  }
}
