"use client";

import { Physics } from "@react-three/rapier";
import { Environment } from "./world/Environment";
import { Streets } from "./world/Streets";
import { Buildings } from "./world/Buildings";
import { StreetProps, Vehicles } from "./world/Props";
import { Park } from "./world/Park";
import { Temple } from "./world/Temple";
import { NoticeBoard } from "./world/NoticeBoard";
import { Player } from "./player/Player";

export function Scene() {
  return (
    <>
      <Environment />
      <Physics timeStep={1 / 60} interpolate gravity={[0, -26, 0]}>
        <Streets />
        <Buildings />
        <StreetProps />
        <Vehicles />
        <Park />
        <Temple />
        <NoticeBoard />
        <Player />
      </Physics>
    </>
  );
}
