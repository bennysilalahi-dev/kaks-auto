import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "./look";
import { Plaque } from "./props";
import { Lobby } from "./sets";

const CAST: [Who, string, "smug" | "laughing" | "determined" | "neutral" | "deadpan" | "shocked" | "worried", number][] = [
  ["papa", "PAPA", "worried", 1],
  ["mama", "MAMA", "neutral", 1],
  ["may", "MAY", "laughing", 0.62],
  ["clerk", "CLERK", "shocked", 1],
  ["mochel", "COUSIN LEONARD", "smug", 1],
  ["conductor", "CONDUCTOR", "laughing", 1],
  ["boss", "THE BOSS", "determined", 1],
  ["postmaster", "POSTMASTER GEN.", "deadpan", 1],
  ["grandma", "GRANDMA", "laughing", 0.95],
];

export const MailCast: React.FC = () => (
  <Stage>
    <Lobby />
    {CAST.map(([w, label, e, s], i) => {
      const x = (i - 4) * 0.82 + 0.6;
      return (
        <group key={w}>
          <Actor who={w} at={[x, -2.5]} expr={e} pose={w === "may" ? "wave" : w === "boss" ? "point" : "idle"} face={0} scale={s} />
          <Plaque lines={[label]} p={[x, 0.09, -1.95]} r={[-0.9, 0, 0]} w={0.74} h={0.16} bg="#1F2A3A" fg="#F4ECD8" size={110} />
        </group>
      );
    })}
    <Cam dur={1} from={[0.6, 1.25, 2.75]} to={[0.6, 1.25, 2.75]} lookFrom={[0.6, 1.0, -2.5]} fov={40} />
    <Post />
  </Stage>
);
