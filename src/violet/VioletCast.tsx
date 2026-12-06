import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Plaque } from "../mail/props";
import { GrandStair } from "./sets";

const CAST: [Who, string, "smug" | "laughing" | "determined" | "neutral" | "shocked" | "deadpan"][] = [
  ["violet", "VIOLET", "smug"],
  ["violetnurse", "NURSE VIOLET", "laughing"],
  ["steward", "STEWARD", "shocked"],
  ["officer", "OFFICER", "determined"],
  ["capsmith", "CAPTAIN", "smug"],
  ["mother", "MOTHER", "deadpan"],
];

export const VioletCast: React.FC = () => (
  <Stage>
    <GrandStair shadowAt={[0, 0, 2.4]} />
    {CAST.map(([w, label, e], i) => {
      const x = (i - 2.5) * 0.9;
      return (
        <group key={w}>
          <Actor who={w} at={[x, 2.6]} expr={e} pose={w === "violet" ? "hips" : w === "violetnurse" ? "cheer" : w === "officer" ? "pointL" : "idle"} face={0} />
          <Plaque lines={[label]} p={[x, 0.09, 3.15]} r={[-0.9, 0, 0]} w={0.84} h={0.16} bg="#2B1E1A" fg="#F2D27A" size={90} />
        </group>
      );
    })}
    <Cam dur={1} from={[0, 1.3, 7.2]} to={[0, 1.3, 7.2]} lookFrom={[0, 1.2, 2.4]} fov={48} />
    <Post />
  </Stage>
);
