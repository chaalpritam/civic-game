"use client";

import { forwardRef, useEffect, useRef } from "react";
import { useNet } from "../net/store";
import { sampleRemote, type RemoteView } from "../net/remotes";
import { BOUNDS, CITY, INNER, LAKE, LAKE_NAME, LAYOUT, MARKET_NAME, NOTICE_BOARD, PARK_NAME, TEMPLE_NAME } from "../world/layout";
import { useProgress } from "../core/progress";
import { CLEANUP_ID, LITTER, MEENA, STATIONS, useCleanup } from "../missions/cleanup";
import { TREE_SPOTS } from "@civic/shared";
import { KAVYA, PLANT_ID } from "../missions/planting";
import { FOOTPATH_ID, OBSTRUCTIONS, SELVI, useFootpaths } from "../missions/footpaths";
import { ELDERS, useCrossings } from "../missions/crossings";
import { BUS_STOPS } from "../missions/travel";
import { BIKE_STANDS } from "../missions/bikes";
import { useSharedWorld } from "../net/world";

/** SVG layers shared by the full map and the mini-map. World x/z map to SVG x/y; north is up (−z). */

const LOT_COLOR = { residential: "#3b3a36", park: "#3f6b34", temple: "#5a4c35", market: "#6b5a45", lake: "#3f6b34" } as const;
const temple = LAYOUT.blocks.find((b) => b.kind === "temple")!;
const park = LAYOUT.blocks.find((b) => b.kind === "park")!;
const lake = LAYOUT.blocks.find((b) => b.kind === "lake")!;
const market = LAYOUT.blocks.find((b) => b.kind === "market")!;

/** Roads, blocks, buildings and landmarks; street and place names when labels is set. */
export function CityLayer({ labels = true }: { labels?: boolean }) {
  return (
    <g>
      <rect x={BOUNDS.minX} y={BOUNDS.minZ} width={BOUNDS.maxX - BOUNDS.minX} height={BOUNDS.maxZ - BOUNDS.minZ} fill="#4a4e55" />
      {LAYOUT.blocks.map((b) => (
        <g key={b.id}>
          <rect x={b.cx - CITY.block / 2} y={b.cz - CITY.block / 2} width={CITY.block} height={CITY.block} fill="#8d877b" />
          <rect x={b.cx - INNER / 2} y={b.cz - INNER / 2} width={INNER} height={INNER} fill={LOT_COLOR[b.kind]} />
        </g>
      ))}
      {/* Park paths */}
      <rect x={park.cx - 1.3} y={park.cz - INNER / 2} width={2.6} height={INNER} fill="#b9ae98" />
      <rect x={park.cx - INNER / 2} y={park.cz - 1.3} width={INNER} height={2.6} fill="#b9ae98" />
      {LAYOUT.buildings
        .filter((b) => !b.backdrop)
        .map((b) => (
          <rect key={b.id} x={b.x - b.w / 2} y={b.z - b.d / 2} width={b.w} height={b.d} fill={b.color} opacity={0.85} rx={0.4} />
        ))}
      {/* Lake and its path */}
      <circle cx={lake.cx} cy={lake.cz} r={LAKE.path} fill="#b9ae98" />
      <circle cx={lake.cx} cy={lake.cz} r={LAKE.r} fill="#2f7fb8" />
      {/* Gopuram */}
      <rect x={temple.cx - 5} y={temple.cz + 7} width={10} height={7} fill="#d94f30" />

      {labels && (
        <g>
          {LAYOUT.roads.map((r) => {
            const pos = r.center;
            return r.axis === "x" ? (
              <text key={r.id} x={r.from + 10} y={pos + 1.2} fontSize={3} fill="#e8e8e8" fontWeight={600}>
                {r.name}
              </text>
            ) : (
              <text key={r.id} x={pos + 1.2} y={BOUNDS.minZ + 10} fontSize={3} fill="#e8e8e8" fontWeight={600} transform={`rotate(90 ${pos + 1.2} ${BOUNDS.minZ + 10})`}>
                {r.name}
              </text>
            );
          })}
          <text x={park.cx} y={park.cz - 6} fontSize={3.4} fill="#fff" fontWeight={700} textAnchor="middle">
            {PARK_NAME}
          </text>
          <text x={temple.cx} y={temple.cz + 18.8} fontSize={2.8} fill="#fff" fontWeight={700} textAnchor="middle">
            {TEMPLE_NAME}
          </text>
          <text x={lake.cx} y={lake.cz + 1.2} fontSize={3.4} fill="#fff" fontWeight={700} textAnchor="middle">
            {LAKE_NAME}
          </text>
          <text x={market.cx} y={market.cz - 14} fontSize={3.2} fill="#fff" fontWeight={700} textAnchor="middle">
            {MARKET_NAME}
          </text>
        </g>
      )}
    </g>
  );
}

export function NoticeMarker() {
  return (
    <g transform={`translate(${NOTICE_BOARD.x} ${NOTICE_BOARD.z})`}>
      <circle r={2.4} fill="#fbbf24" stroke="#000" strokeWidth={0.5} />
      <text y={1.1} fontSize={3} fontWeight={800} textAnchor="middle" fill="#000">
        i
      </text>
    </g>
  );
}

/** Clean-up objectives: the giver while available, then stations and remaining litter. */
function CleanupMarkers() {
  const status = useProgress((s) => s.missions[CLEANUP_ID] ?? "available");
  const collected = useCleanup((s) => s.collected);
  if (status === "complete") return null;
  if (status === "available") {
    return (
      <g transform={`translate(${MEENA.x} ${MEENA.z})`}>
        <circle r={3} fill="#fbbf24" stroke="#000" strokeWidth={0.5} />
        <text y={1.2} fontSize={3.6} fontWeight={900} textAnchor="middle" fill="#000">
          !
        </text>
      </g>
    );
  }
  return (
    <g>
      {STATIONS.map((st) => (
        <g key={st.id}>
          <rect x={st.wet.x - 1} y={st.wet.z - 1} width={2} height={2} rx={0.4} fill="#2f9e44" stroke="#fff" strokeWidth={0.35} />
          <rect x={st.dry.x - 1} y={st.dry.z - 1} width={2} height={2} rx={0.4} fill="#1c7ed6" stroke="#fff" strokeWidth={0.35} />
        </g>
      ))}
      {LITTER.filter((l) => !collected.includes(l.id)).map((l) => (
        <circle key={l.id} cx={l.x} cy={l.z} r={1} fill="#fbbf24" stroke="#000" strokeWidth={0.3} />
      ))}
    </g>
  );
}

/** The player. Position and heading are set every frame by the owner through the ref. */
export const PlayerArrow = forwardRef<SVGGElement>(function PlayerArrow(_, ref) {
  return (
    <g ref={ref}>
      <circle r={4} fill="#fbbf24" opacity={0.25} />
      <path d="M0 -3.4 L2.5 2.6 L0 1.2 L-2.5 2.6 Z" fill="#fff" stroke="#000" strokeWidth={0.5} />
    </g>
  );
});

/** SVG transform for the player arrow at the current runtime position and facing. */
export function arrowTransform(x: number, z: number, facing: number) {
  return `translate(${x} ${z}) rotate(${((Math.PI - facing) * 180) / Math.PI})`;
}

/** Other players as blue dots (with names when labels is set), moved every frame from their interpolated positions. */
export function OtherPlayers({ labels = false }: { labels?: boolean }) {
  const players = useNet((s) => s.players);
  const dots = useRef(new Map<string, SVGGElement>());

  useEffect(() => {
    const view: RemoteView = { x: 0, y: 0, z: 0, facing: 0, speed: 0, action: "idle" };
    let raf = 0;
    const tick = () => {
      for (const [id, el] of dots.current) {
        const seen = sampleRemote(id, view);
        el.style.display = seen ? "" : "none";
        if (seen) el.setAttribute("transform", `translate(${view.x} ${view.z})`);
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <g>
      {Object.values(players).map((p) => (
        <g
          key={p.id}
          style={{ display: "none" }}
          ref={(el) => {
            if (el) dots.current.set(p.id, el);
            else dots.current.delete(p.id);
          }}
        >
          <circle r={1.9} fill="#38bdf8" stroke="#0c4a6e" strokeWidth={0.5} />
          {labels && (
            <text y={-3} fontSize={2.6} fontWeight={700} textAnchor="middle" fill="#e0f2fe" stroke="#000" strokeWidth={0.5} paintOrder="stroke">
              {p.name}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}

/** Park drive: Kavya while it is on offer, then the empty beds. */
function PlantMarkers() {
  const status = useProgress((s) => s.missions[PLANT_ID] ?? "available");
  const planted = useSharedWorld((s) => s.planted);
  const remaining = TREE_SPOTS.filter((t) => planted[t.id] === undefined);
  if (status === "complete" || remaining.length === 0) return null;
  if (status === "available") {
    return (
      <g transform={`translate(${KAVYA.x} ${KAVYA.z})`}>
        <circle r={3} fill="#7cb342" stroke="#000" strokeWidth={0.5} />
        <text y={1.2} fontSize={3.6} fontWeight={900} textAnchor="middle" fill="#000">
          !
        </text>
      </g>
    );
  }
  return (
    <g>
      {remaining.map((t) => (
        <circle key={t.id} cx={t.x} cy={t.z} r={1.4} fill="#7cb342" stroke="#1b5e20" strokeWidth={0.5} />
      ))}
    </g>
  );
}

function GiverMarker({ x, z, color }: { x: number; z: number; color: string }) {
  return (
    <g transform={`translate(${x} ${z})`}>
      <circle r={3} fill={color} stroke="#000" strokeWidth={0.5} />
      <text y={1.2} fontSize={3.6} fontWeight={900} textAnchor="middle" fill="#000">
        !
      </text>
    </g>
  );
}

/** Footpaths: Selvi while on offer, then whatever still blocks the paths. */
function FootpathMarkers() {
  const status = useProgress((s) => s.missions[FOOTPATH_ID] ?? "available");
  const cleared = useFootpaths((s) => s.cleared);
  if (status === "complete") return null;
  if (status === "available") return <GiverMarker x={SELVI.x} z={SELVI.z} color="#f472b6" />;
  return (
    <g>
      {OBSTRUCTIONS.filter((o) => !cleared.includes(o.id)).map((o) => (
        <rect key={o.id} x={o.x - 1.2} y={o.z - 1.2} width={2.4} height={2.4} fill="#f472b6" stroke="#000" strokeWidth={0.4} />
      ))}
    </g>
  );
}

/** Crossings: residents still waiting by the lake. */
function CrossingMarkers() {
  const done = useProgress((s) => s.world.crossingsDone);
  const helped = useCrossings((s) => s.helped);
  if (done) return null;
  return (
    <g>
      {ELDERS.filter((e) => !helped.includes(e.id)).map((e) => (
        <GiverMarker key={e.id} x={e.start.x} z={e.start.z} color="#7dd3fc" />
      ))}
    </g>
  );
}

/** Bus stops and cycle stands, always shown. */
export function TransportMarkers() {
  return (
    <g>
      {BUS_STOPS.map((s) => (
        <g key={s.id} transform={`translate(${s.x} ${s.z})`}>
          <rect x={-2.6} y={-2.6} width={5.2} height={5.2} rx={1} fill="#1565c0" stroke="#fff" strokeWidth={0.5} />
          <text y={1.3} fontSize={3.6} fontWeight={900} textAnchor="middle" fill="#fff">
            B
          </text>
        </g>
      ))}
      {BIKE_STANDS.map((s) => (
        <circle key={s.id} cx={s.x} cy={s.z} r={1.8} fill="#2e7d32" stroke="#fff" strokeWidth={0.5} />
      ))}
    </g>
  );
}

/** Every mission's objectives. */
export function MissionMarkers() {
  return (
    <g>
      <TransportMarkers />
      <CleanupMarkers />
      <PlantMarkers />
      <FootpathMarkers />
      <CrossingMarkers />
    </g>
  );
}
