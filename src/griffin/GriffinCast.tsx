import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Plaque } from "../mail/props";
import { BalticMood, Kalmar, KalmarQuay } from "./sets";

type E = "smug" | "laughing" | "determined" | "neutral" | "shocked" | "deadpan";
type P = "idle" | "hips" | "cheer" | "pointL" | "wave" | "shrug";
const CAST: [Who, string, E, P][] = [
  ["hans", "KING HANS", "smug", "hips"],
  ["hansarmor", "HANS AT WAR", "determined", "pointL"],
  ["sten", "STEN STURE", "deadpan", "shrug"],
  ["merc1", "MERCENARY", "laughing", "cheer"],
  ["merc2", "MERCENARY", "smug", "hips"],
  ["sailor", "SAILOR", "shocked", "idle"],
  ["diver", "DIVER", "neutral", "wave"],
  ["arch1", "ARCHAEOLOGIST", "laughing", "cheer"],
  ["arch2", "ARCHAEOLOGIST", "smug", "idle"],
];

export const GriffinCast: React.FC = () => (
  <Stage>
    <BalticMood mood="summer" shadowAt={[0, 0.5, 5]} shadowSize={12} rough={0.22} />
    <Kalmar />
    <KalmarQuay />
    {CAST.map(([w, label, e, pose], i) => {
      const x = (i - 4) * 0.86;
      return (
        <group key={w}>
          <Actor who={w} at={[x, 5]} y={0.45} expr={e} pose={pose} face={0} />
          <Plaque lines={[label]} p={[x * 0.9, 0.54, 5.55]} r={[-0.9, 0, 0]} w={0.74} h={0.15} bg="#2B1E1A" fg="#F2D27A" size={label.length > 11 ? 64 : 84} />
        </group>
      );
    })}
    <Cam dur={1} from={[0, 1.75, 10.6]} to={[0, 1.75, 10.6]} lookFrom={[0, 1.95, 5]} fov={48} far={1000} />
    <Post />
  </Stage>
);
