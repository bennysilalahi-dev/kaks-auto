import React, { createContext, useContext } from "react";
import * as THREE from "three";
import { mat, Toon3D, type Pose3, P3 } from "../blood3d/rig";
import { POSES, type Pose } from "../toon/Toon";
import { V3 } from "../three/common";
import { Card as Card2D, type CardProps } from "./card";

/* ======================================================================== *
 *  One actor, two looks: the same shot code plays either the flat 2D card  *
 *  (reference style) or a fully 3D toon (Edin3D) depending on context.     *
 * ======================================================================== */
export const Is3D = createContext(false);

const SH_X = 0.11, SH_Y = 0.815, UP = 0.2, LO = 0.19;
const d2r = Math.PI / 180;
/** convert a 2D rig arm (shoulder angle outward from down, elbow fold) into a 3D hand target */
const arm = (a: number, e: number, sd: number): V3 => {
  const A = a * d2r, B = (a + e) * d2r;
  let x = SH_X + UP * Math.sin(A) + LO * Math.sin(B);
  const y = SH_Y - UP * Math.cos(A) - LO * Math.cos(B);
  const up = y > SH_Y + 0.05;
  if (!up && Math.abs(x) < 0.07) x = 0.07;
  return [sd * x, y, up ? 0.06 : 0.16];
};
const STR: Record<string, Pose3 | string> = { idle: "idle", hips: "hips", armsUp: "armsUp", wave: "wave", facepalm: "facepalm", run: "idle", cheer: "cheer", point: "point", shout: "shout" };
const pose3 = (p: Pose | string | undefined): Pose3 | string => {
  if (!p) return "idle";
  if (typeof p === "string") return STR[p] ?? (POSES[p] ? pose3(POSES[p]) : "idle");
  return { L: arm(p.L[0], p.L[1], -1), R: arm(p.R[0], p.R[1], 1) };
};

/* ------------------------------- 3D hand props ------------------------------- */
const DODE = new THREE.DodecahedronGeometry(1, 0);
export const Apple3: React.FC = () => <group position={[0, 0.03, 0]}><mesh scale={0.045} castShadow material={mat("#D8282E", { rough: 0.35 })}><sphereGeometry args={[1, 16, 12]} /></mesh><mesh position={[0, 0.05, 0]} scale={[0.005, 0.02, 0.005]} material={mat("#5A3A1C")}><cylinderGeometry args={[1, 1, 1, 6]} /></mesh></group>;
export const Rock3: React.FC = () => <mesh position={[0, 0.04, 0]} scale={0.06} geometry={DODE} castShadow material={mat("#6A6870", { rough: 0.9 })} />;
export const Sword3: React.FC = () => (
  <group>
    <mesh position={[0, 0.36, 0]} castShadow material={mat("#C8D0D8", { metal: 0.85, rough: 0.25 })}><boxGeometry args={[0.04, 0.62, 0.012]} /></mesh>
    <mesh position={[0, 0.04, 0]} material={mat("#8A6A3A", { metal: 0.5, rough: 0.4 })}><boxGeometry args={[0.18, 0.03, 0.03]} /></mesh>
    <mesh position={[0, -0.04, 0]} material={mat("#5A3A1C")}><cylinderGeometry args={[0.016, 0.016, 0.12, 8]} /></mesh>
  </group>
);
export const Lantern3: React.FC = () => (
  <group position={[0, -0.12, 0]}>
    <mesh material={mat("#FFD27A", { emissive: "#FFB040", ei: 2.5 })}><boxGeometry args={[0.09, 0.12, 0.09]} /></mesh>
    <mesh position={[0, 0.08, 0]} material={mat("#3A3030", { metal: 0.5 })}><coneGeometry args={[0.07, 0.06, 4]} /></mesh>
    <pointLight color="#FFB060" intensity={2.5} distance={4} decay={1.6} />
  </group>
);
export const Flower3: React.FC = () => (
  <group>
    <mesh position={[0, 0.1, 0]} material={mat("#3E8A3A")}><cylinderGeometry args={[0.006, 0.006, 0.2, 6]} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return <mesh key={i} position={[Math.cos(a) * 0.03, 0.21 + Math.sin(a) * 0.03, 0]} scale={0.022} material={mat("#F07AA0", { rough: 0.6 })}><sphereGeometry args={[1, 10, 8]} /></mesh>; })}
    <mesh position={[0, 0.21, 0.01]} scale={0.016} material={mat("#F2C440")}><sphereGeometry args={[1, 8, 6]} /></mesh>
  </group>
);
const PROP3 = new Map<unknown, React.FC>();
export const registerProp = (svg: unknown, three: React.FC) => PROP3.set(svg, three);
const prop3 = (n: React.ReactNode) => {
  if (!React.isValidElement(n)) return undefined;
  const C = PROP3.get(n.type);
  return C ? <C /> : undefined;
};

export type ActorProps = CardProps & {
  /** climbing phase (radians, grows while going up, shrinks going down): faces the wall and grips it */
  climbing?: number; wallYaw?: number; turn?: number; grip?: "rock" | "rope" | "ladder";
};
export const Card: React.FC<ActorProps> = ({ climbing, wallYaw = Math.PI, turn = 0.5, grip = "rock", ...props }) => {
  const three = useContext(Is3D);
  if (!three) return <Card2D {...props} />;
  const { p, size = 1, expr, talk, pose, walk, run, sit, squash, blink, holdR, holdL, lean } = props;
  if (climbing !== undefined) {
    const s = Math.sin(climbing);
    const w = grip === "rope" ? 0.03 : grip === "ladder" ? 0.2 : 0.17;
    const hi = 1.12, lo = 0.9;
    const yR = lo + (hi - lo) * (0.5 + 0.5 * s), yL = lo + (hi - lo) * (0.5 - 0.5 * s);
    const zz = grip === "rope" ? 0.24 : 0.22;
    return (
      <Toon3D who={props.who} p={p} s={size / 1.08} expr={expr} talk={talk} yaw={wallYaw + turn}
        pose={{ L: [-w, yL, zz], R: [w, yR, zz] }} walk={climbing} lean={0.12} blink={blink === undefined ? undefined : blink > 0.5} />
    );
  }
  return (
    <Toon3D who={props.who} p={p} s={size / 1.08} expr={expr} talk={talk} pose={pose3(pose)} walk={walk ?? null} run={run} sit={sit}
      squash={squash} blink={blink === undefined ? undefined : blink > 0.5} lean={(lean ?? 0) * d2r * 0.6}
      holdR={prop3(holdR)} holdL={prop3(holdL)} />
  );
};
export { P3 };
