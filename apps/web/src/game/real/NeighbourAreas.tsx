"use client";

import { useMemo } from "react";
import { areaBuildings } from "./buildings";
import { useNeighbours, type LoadedArea } from "./neighbours";
import { RealBuildings } from "./RealBuildings";
import { RealProps } from "./RealProps";
import { RealStreets } from "./RealStreets";

/** One neighbouring area, drawn at its place beside the home area (colliders included). */
function Neighbour({ area }: { area: LoadedArea }) {
  const buildings = useMemo(() => areaBuildings(area.data), [area.data]);
  return (
    <group position={[area.offset[0], 0, area.offset[1]]}>
      <RealStreets area={area.data} ground={false} />
      <RealBuildings buildings={buildings} />
      <RealProps area={area.data} buildings={buildings} />
    </group>
  );
}

/** Every neighbouring area loaded so far. Missions stay in the home area. */
export function NeighbourAreas() {
  const loaded = useNeighbours((s) => s.loaded);
  return (
    <>
      {Object.values(loaded).map((a) => (
        <Neighbour key={a.id} area={a} />
      ))}
    </>
  );
}
