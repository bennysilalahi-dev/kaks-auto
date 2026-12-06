import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Plaque } from "../mail/props";
import { Salon } from "./sets";

const CAST: [Who, string, "smug" | "laughing" | "determined" | "neutral" | "shocked" | "deadpan"][] = [
  ["lustig", "LUSTIG", "smug"],
  ["poisson", "POISSON", "laughing"],
  ["dealer1", "DEALER", "shocked"],
  ["dealer2", "DEALER", "neutral"],
  ["buyer2", "BUYER #2", "determined"],
  ["gendarme", "GENDARME", "deadpan"],
  ["lustigcon", "ALCATRAZ", "smug"],
];

export const EiffelCast: React.FC = () => (
  <Stage>
    <Salon shadowAt={[0, 0, 1.6]} papers={false} />
    {CAST.map(([w, label, e], i) => {
      const x = (i - 3) * 0.85;
      return (
        <group key={w}>
          <Actor who={w} at={[x, 2.2]} expr={e} pose={w === "lustig" ? "hips" : w === "poisson" ? "cheer" : w === "gendarme" ? "pointL" : "idle"} face={0} />
          <Plaque lines={[label]} p={[x, 0.09, 2.75]} r={[-0.9, 0, 0]} w={0.76} h={0.16} bg="#2B1E1A" fg="#F2D27A" size={100} />
        </group>
      );
    })}
    <Cam dur={1} from={[0, 1.25, 6.4]} to={[0, 1.25, 6.4]} lookFrom={[0, 1.05, 2.2]} fov={50} />
    <Post />
  </Stage>
);
