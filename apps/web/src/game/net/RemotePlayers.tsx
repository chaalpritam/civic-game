"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group, Sprite } from "three";
import type { NetPlayer } from "@civic/shared";
import { CharacterModel, type AnimState, type Outfit } from "../player/CharacterModel";
import { outfitFor } from "../player/appearance";
import { BIKE_OFFSET, Bicycle } from "../player/Bicycle";
import { mulberry32 } from "../world/layout";
import { nameTagTexture } from "../world/textures";
import { useNet } from "./store";
import { sampleRemote, type RemoteView } from "./remotes";

const TOPS = ["#e53935", "#8e24aa", "#3949ab", "#00897b", "#f4511e", "#6d4c41", "#c0ca33", "#d81b60", "#1e88e5", "#ffb300"];
const BOTTOMS = ["#263238", "#37474f", "#4e342e", "#1a237e", "#efe6d2", "#5d4037"];
const SKIN = ["#c68642", "#a8724f", "#8d5a3b", "#6f4430", "#e0ac69"];
const HAIR = ["#1b1410", "#2b1d14", "#3b2a20", "#141010"];

/** Until a player shares their appearance, their look seed gives the same default clothes on every screen. */
function seededOutfit(look: number): Outfit {
  const rand = mulberry32(look);
  const pick = (arr: string[]) => arr[Math.floor(rand() * arr.length)];
  const saree = rand() < 0.4;
  const top = pick(TOPS);
  const build = (["slim", "average", "broad"] as const)[Math.floor(rand() * 3)];
  const height = 0.95 + rand() * 0.1;
  return saree
    ? { top, bottom: "#000", skirt: pick(TOPS), drape: top, skin: pick(SKIN), hair: pick(HAIR), shoes: "#4e342e", hairStyle: rand() < 0.5 ? "bun" : "braid", build, height }
    : { top, bottom: pick(BOTTOMS), skin: pick(SKIN), hair: pick(HAIR), shoes: "#2b2b2b", build, height, facialHair: rand() < 0.5 ? "moustache" : "none" };
}

function RemotePlayer({ player }: { player: NetPlayer }) {
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const tag = useRef<Sprite>(null);
  const view = useRef<RemoteView>({ x: 0, y: 0, z: 0, facing: 0, speed: 0, action: "idle" });
  const anim = useRef<AnimState>({ speed: 0, grounded: true, action: "idle" });
  const bike = useRef<Group>(null);
  const outfit = useMemo(
    () => (player.appearance ? outfitFor(player.appearance) : seededOutfit(player.look)),
    [player.appearance, player.look],
  );
  const texture = useMemo(() => nameTagTexture(player.name), [player.name]);
  useEffect(() => () => texture.dispose(), [texture]);

  useFrame(() => {
    const v = view.current;
    const visible = sampleRemote(player.id, v);
    if (!root.current || !body.current) return;
    root.current.visible = visible;
    if (!visible) return;
    root.current.position.set(v.x, v.y, v.z);
    body.current.rotation.y = v.facing;
    const a = anim.current;
    a.speed = v.speed;
    a.action = v.action;
    a.grounded = v.action !== "jump" && v.action !== "fall";
    if (bike.current) bike.current.visible = v.action === "ride";
  });

  return (
    <group ref={root} visible={false}>
      <group ref={body}>
        <CharacterModel anim={() => anim.current} outfit={outfit} />
        <group ref={bike} visible={false} position-z={BIKE_OFFSET}>
          <Bicycle color="#1565c0" speed={() => anim.current.speed} />
        </group>
      </group>
      <sprite ref={tag} position={[0, 2.35, 0]} scale={[1.6, 0.4, 1]} renderOrder={10}>
        <spriteMaterial map={texture} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}

/**
 * Other players in the neighbourhood, drawn from interpolated snapshots.
 * They have no colliders: you walk through each other rather than fight
 * over network-lagged positions.
 */
export function RemotePlayers() {
  const players = useNet((s) => s.players);
  return (
    <>
      {Object.values(players).map((p) => (
        <RemotePlayer key={p.id} player={p} />
      ))}
    </>
  );
}
