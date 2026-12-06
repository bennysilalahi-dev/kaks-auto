import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Plaque } from "../mail/props";
import { Bear, Wolf } from "./animals";
import { AlpsMood, Boulders, Mountains, passY } from "./sets";

type E = "smug" | "laughing" | "determined" | "neutral" | "shocked" | "worried";
type P = "idle" | "hips" | "cheer" | "pointL" | "wave" | "shrug" | "point" | "shade";
const CAST: [Who, string, E, P][] = [
  ["otz", "TRAVELLER", "determined", "hips"],
  ["otzcape", "IN THE STORM", "worried", "shade"],
  ["warden", "WARDEN, 2011", "shocked", "point"],
  ["swiss1", "ARCHAEOLOGIST", "laughing", "cheer"],
  ["swiss2", "ARCHAEOLOGIST", "smug", "wave"],
];

export const AlpsCast: React.FC = () => (
  <Stage>
    <AlpsMood mood="clear" shadowAt={[0, 0, 3]} shadowSize={8} />
    <Mountains snow={1} />
    <Boulders n={30} inner={10} outer={70} />
    {CAST.map(([w, label, e, pose], i) => {
      const x = -3.0 + i * 0.95;
      return (
        <group key={w}>
          <Actor who={w} at={[x, 3]} y={passY(x, 3)} expr={e} pose={pose} face={0} />
          <Plaque lines={[label]} p={[x * 0.9, passY(x, 3) + 0.1, 3.55]} r={[-0.9, 0, 0]} w={0.84} h={0.15} bg="#2B1E1A" fg="#F2D27A" size={label.length > 11 ? 60 : 78} />
        </group>
      );
    })}
    <Bear p={[3.0, passY(3.0, 2.0), 2.0]} ry={-0.5} s={0.85} pose="stand" />
    <Wolf p={[1.75, passY(1.75, 3.3), 3.3]} ry={-0.35} s={1.0} pose="stand" />
    <Plaque lines={["BEAR & WOLF"]} p={[2.2, passY(2, 3.6) + 0.1, 3.6]} r={[-0.9, 0, 0]} w={0.9} h={0.15} bg="#2B1E1A" fg="#F2D27A" size={72} />
    <Cam dur={1} from={[0, 1.5, 8.6]} to={[0, 1.5, 8.6]} lookFrom={[0, 1.15, 3]} fov={44} far={2000} />
    <Post />
  </Stage>
);
