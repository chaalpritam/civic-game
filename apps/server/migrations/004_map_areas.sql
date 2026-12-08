-- Real-world map areas converted from OpenStreetMap (see @civic/shared osm.ts),
-- cached so each area is fetched from Overpass only once in a while.
-- Data © OpenStreetMap contributors, ODbL.
CREATE TABLE map_areas (
  z          SMALLINT    NOT NULL,
  x          INTEGER     NOT NULL,
  y          INTEGER     NOT NULL,
  -- MAP_FORMAT_VERSION the data was converted with; older rows are refetched.
  version    SMALLINT    NOT NULL,
  data       JSONB       NOT NULL,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (z, x, y)
);
