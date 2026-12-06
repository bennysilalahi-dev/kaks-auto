import React from "react";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Sign, Wharf } from "./sets";

const CAST: [Who, string, "smug" | "laughing" | "determined" | "neutral" | "deadpan" | "shocked"][] = [
  ["critic", "THE CRITIC", "laughing"],
  ["dockhand", "DOCKHAND", "smug"],
  ["tudor", "TUDOR", "determined"],
  ["tudorking", "ICE KING", "smug"],
  ["islander", "MARTINIQUE", "shocked"],
  ["colonist", "CALCUTTA", "neutral"],
];

/** Cast line-up for the Ice King Short (same round heads, new costumes). */
export const IceCast: React.FC = () => (
  <Stage>
    <Wharf shadowAt={[0, 0, 1]} shadowSize={6} snow={250} empty />
    {CAST.map(([w, label, e], i) => {
      const x = (i - 2.5) * 0.95;
      return (
        <group key={w}>
          <Actor who={w} at={[x, 1.2]} expr={e} pose={w === "tudorking" ? "cheer" : w === "critic" ? "point" : "idle"} face={0} />
          <Sign text={label} position={[x, 0.12, 1.75]} rot={[-0.5, 0, 0]} w={0.82} h={0.18} bg="#1F2A3A" fg="#F4ECD8" size={150} />
        </group>
      );
    })}
    <Cam dur={1} from={[0, 1.15, 9.5]} to={[0, 1.15, 9.5]} lookFrom={[0, 0.85, 1.2]} fov={30} />
  </Stage>
);
