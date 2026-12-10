"use client";

import { useProgress } from "../core/progress";
import { useAreaMissions } from "../missions/area";
import { useCleanup } from "../missions/cleanup";
import { useFootpaths } from "../missions/footpaths";
import { useCrossings } from "../missions/crossings";
import { plantedAt, useParkDrive } from "../missions/planting";
import { useSharedWorld } from "../net/world";

/** Map markers for the missions of the place being played. World x/z map to SVG x/y. */

/** Someone with a mission to give: a "!" in their colour. */
export function GiverMarker({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <g transform={`translate(${x} ${z})`}>
      <circle r={4.5} fill={color} stroke="#000" strokeWidth={0.7} />
      <text y={1.8} fontSize={5.4} fontWeight={900} textAnchor="middle" fill="#000">
        !
      </text>
    </g>
  );
}

/** Clean-up: Meena while on offer, then the sorting stations and the litter still lying around. */
function CleanupMarkers() {
  const mission = useAreaMissions((s) => s.missions.cleanup);
  const status = useProgress((s) => (mission ? (s.missions[mission.def.id] ?? "available") : "complete"));
  const collected = useCleanup((s) => s.collected);
  if (!mission || status === "complete") return null;
  if (status === "available") return <GiverMarker x={mission.host.x} z={mission.host.z} color="#fbbf24" />;
  return (
    <g>
      {mission.stations.map((st) => (
        <g key={st.id}>
          <rect x={st.wet.x - 1.5} y={st.wet.z - 1.5} width={3} height={3} rx={0.6} fill="#2f9e44" stroke="#fff" strokeWidth={0.5} />
          <rect x={st.dry.x - 1.5} y={st.dry.z - 1.5} width={3} height={3} rx={0.6} fill="#1c7ed6" stroke="#fff" strokeWidth={0.5} />
        </g>
      ))}
      {mission.litter
        .filter((l) => !collected.includes(l.id))
        .map((l) => (
          <circle key={l.id} cx={l.x} cy={l.z} r={1.5} fill="#fbbf24" stroke="#000" strokeWidth={0.4} />
        ))}
    </g>
  );
}

/** Footpaths: Selvi while on offer, then whatever still blocks the paths. */
function FootpathMarkers() {
  const mission = useAreaMissions((s) => s.missions.footpaths);
  const status = useProgress((s) => (mission ? (s.missions[mission.def.id] ?? "available") : "complete"));
  const cleared = useFootpaths((s) => s.cleared);
  if (!mission || status === "complete") return null;
  if (status === "available") return <GiverMarker x={mission.host.x} z={mission.host.z} color="#f472b6" />;
  return (
    <g>
      {mission.obstructions
        .filter((o) => !cleared.includes(o.id))
        .map((o) => (
          <rect key={o.id} x={o.x - 1.6} y={o.z - 1.6} width={3.2} height={3.2} fill="#f472b6" stroke="#000" strokeWidth={0.5} />
        ))}
    </g>
  );
}

/** Crossings: residents still waiting to cross. */
function CrossingMarkers() {
  const mission = useAreaMissions((s) => s.missions.crossings);
  const done = useProgress((s) => (mission ? s.missions[mission.def.id] === "complete" : true));
  const helped = useCrossings((s) => s.helped);
  if (!mission || done) return null;
  return (
    <g>
      {mission.elders
        .filter((e) => !helped.includes(e.id))
        .map((e) => (
          <GiverMarker key={e.id} x={e.start.x} z={e.start.z} color="#7dd3fc" />
        ))}
    </g>
  );
}

/** Planting: Kavya while on offer, then the beds still empty. */
function PlantMarkers() {
  const drive = useParkDrive((s) => s.drive);
  const status = useProgress((s) => (drive ? (s.missions[drive.def.id] ?? "available") : "complete"));
  const planted = useSharedWorld((s) => (drive ? drive.spots.filter((t) => plantedAt(s, t.id) !== undefined).map((t) => t.id) : []));
  if (!drive || status === "complete") return null;
  if (status === "available") return <GiverMarker x={drive.host.x} z={drive.host.z} color="#7cb342" />;
  return (
    <g>
      {drive.spots
        .filter((t) => !planted.includes(t.id))
        .map((t) => (
          <circle key={t.id} cx={t.x} cy={t.z} r={1.6} fill="#7cb342" stroke="#000" strokeWidth={0.4} />
        ))}
    </g>
  );
}

/** Every mission in this place. */
export function AreaMissionMarkers() {
  return (
    <g>
      <CleanupMarkers />
      <FootpathMarkers />
      <CrossingMarkers />
      <PlantMarkers />
    </g>
  );
}
