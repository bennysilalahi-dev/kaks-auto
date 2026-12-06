import React from "react";
import { Cam, Lights } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import type { Expr, Who } from "../toon/Toon";
import { CrownSE, Halberd3, Mallet3, Orb3, Pouch3, Sceptre3 } from "./props3d";
import { Toon3D } from "./rig";

const CAST: [Who, Expr, string][] = [
  ["blood", "smug", "hips"],
  ["bloodrogue", "sneaky", "sneaky"],
  ["edwards", "happy", "wave"],
  ["lizzie", "love", "heart"],
  ["son", "neutral", "idle"],
  ["hunt", "sneaky", "stuff"],
  ["perrot", "worried", "shrug"],
  ["wythe", "angry", "point"],
  ["guard", "determined", "hold"],
  ["king", "smug", "chin"],
];

export const Blood3DCast: React.FC = () => (
  <Stage>
    <Lights bg="#E8D8B8" sun={2.6} keyPos={[4, 6, 6]} shadowAt={[0, 0, 0]} shadowSize={6} hemi={1.2} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[40, 40]} />
      <meshStandardMaterial color="#D8C8A4" roughness={0.9} />
    </mesh>
    {CAST.map(([w, e, pose], i) => (
      <Toon3D key={w} who={w} p={[-4.05 + i * 0.9, 0, 0]} yaw={0.18} expr={e} pose={pose} holdR={w === "guard" ? <Halberd3 s={0.9} /> : undefined} holdRRot={[0, 0, 0]} />
    ))}
    <group position={[2.6, 0, 1.4]}><CrownSE s={1.2} /></group>
    <group position={[2.1, 0.09, 1.5]}><Orb3 /></group>
    <group position={[3.2, 0.03, 1.4]} rotation={[0, 0, Math.PI / 2]}><Sceptre3 s={0.8} /></group>
    <group position={[1.4, 0.07, 1.5]} rotation={[0, 0.4, Math.PI / 2]}><Mallet3 /></group>
    <group position={[3.8, 0.22, 1.4]}><Pouch3 s={1.2} /></group>
    <Cam dur={1} from={[0.6, 1.6, 7.4]} to={[0.6, 1.6, 7.4]} lookFrom={[0, 0.85, 0]} fov={44} />
    <Post />
  </Stage>
);
