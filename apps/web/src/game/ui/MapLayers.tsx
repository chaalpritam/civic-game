"use client";

import { forwardRef, useEffect, useRef } from "react";
import { useNet } from "../net/store";
import { sampleRemote, type RemoteView } from "../net/remotes";

/** SVG layers shared by the full map and the mini-map. World x/z map to SVG x/y; north is up (−z). */

/** The player. Position and heading are set every frame by the owner through the ref. */
export const PlayerArrow = forwardRef<SVGGElement>(
  function PlayerArrow(_, ref) {
    return (
      <g ref={ref}>
        <circle r={4} fill="#fbbf24" opacity={0.25} />
        <path
          d="M0 -3.4 L2.5 2.6 L0 1.2 L-2.5 2.6 Z"
          fill="#fff"
          stroke="#000"
          strokeWidth={0.5}
        />
      </g>
    );
  },
);

/** SVG transform for the player arrow at the current runtime position and facing. */
export function arrowTransform(x: number, z: number, facing: number) {
  return `translate(${x} ${z}) rotate(${((Math.PI - facing) * 180) / Math.PI})`;
}

/** Other players as blue dots (with names when labels is set), moved every frame from their interpolated positions. */
export function OtherPlayers({ labels = false }: { labels?: boolean }) {
  const players = useNet((s) => s.players);
  const dots = useRef(new Map<string, SVGGElement>());

  useEffect(() => {
    const view: RemoteView = {
      x: 0,
      y: 0,
      z: 0,
      facing: 0,
      speed: 0,
      action: "idle",
    };
    let raf = 0;
    const tick = () => {
      for (const [id, el] of dots.current) {
        const seen = sampleRemote(id, view);
        el.style.display = seen ? "" : "none";
        if (seen)
          el.setAttribute("transform", `translate(${view.x} ${view.z})`);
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
            <text
              y={-3}
              fontSize={2.6}
              fontWeight={700}
              textAnchor="middle"
              fill="#e0f2fe"
              stroke="#000"
              strokeWidth={0.5}
              paintOrder="stroke"
            >
              {p.name}
            </text>
          )}
        </g>
      ))}
    </g>
  );
}
