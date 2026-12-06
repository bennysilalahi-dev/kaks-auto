import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Plaque } from "../mail/props";
import { StairTower } from "./sets";

const CAST: [Who, string, "smug" | "laughing" | "determined" | "neutral" | "shocked"][] = [
  ["richard", "RICHARD", "smug"],
  ["john", "JOHN", "laughing"],
  ["philip", "PHILIP II", "determined"],
  ["bogis", "BOGIS", "smug"],
  ["frsold1", "FRENCH", "laughing"],
  ["ensold1", "ENGLISH", "shocked"],
];

export const CastleCast: React.FC = () => (
  <Stage>
    <StairTower shadowAt={[-1.5, 0, 2.5]} />
    {CAST.map(([w, label, e], i) => {
      const x = (i - 2.5) * 0.85 - 1.6;
      return (
        <group key={w}>
          <Actor who={w} at={[x, 1.9]} expr={e} pose={w === "philip" ? "point" : w === "john" ? "cheer" : "idle"} face={0} />
          <Plaque lines={[label]} p={[x, 0.09, 2.45]} r={[-0.9, 0, 0]} w={0.76} h={0.16} bg="#2B1E1A" fg="#F2D27A" size={110} />
        </group>
      );
    })}
    <Cam dur={1} from={[-1.6, 1.25, 5.3]} to={[-1.6, 1.25, 5.3]} lookFrom={[-1.6, 1.0, 1.9]} fov={54} />
    <Post />
  </Stage>
);
