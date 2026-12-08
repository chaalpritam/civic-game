import assert from "node:assert/strict";
import { test } from "node:test";
import { normalisePlaceQuery, parseNominatim } from "./placesearch";

test("normalises queries and rejects junk", () => {
  assert.equal(normalisePlaceQuery("  Mylapore   Chennai "), "mylapore chennai");
  assert.equal(normalisePlaceQuery("a"), null);
  assert.equal(normalisePlaceQuery(42), null);
  assert.equal(normalisePlaceQuery("x".repeat(500))?.length, 120);
});

test("parses Nominatim results into names and details", () => {
  const results = parseNominatim([
    { osm_type: "relation", osm_id: 1, lat: "13.0339", lon: "80.2619", name: "Mylapore", display_name: "Mylapore, Chennai, Chennai District, Tamil Nadu, 600004, India" },
    { osm_type: "node", osm_id: 2, lat: "13.03", lon: "80.26", name: "Mylapore", display_name: "Mylapore, Chennai, Chennai District, Tamil Nadu, 600004, India" },
    { osm_type: "node", osm_id: 3, lat: "nope", lon: "80", name: "Broken" },
    { osm_type: "way", osm_id: 4, lat: "51.5", lon: "-0.12", display_name: "Covent Garden, London, England" },
  ]);
  assert.equal(results.length, 2, "duplicate and invalid entries dropped");
  assert.deepEqual(results[0], { id: "relation/1", name: "Mylapore", detail: "Chennai District, Tamil Nadu, India", lat: 13.0339, lon: 80.2619 });
  assert.equal(results[1].name, "Covent Garden");
  assert.equal(results[1].detail, "London, England");
  assert.deepEqual(parseNominatim({ error: "x" }), []);
});
