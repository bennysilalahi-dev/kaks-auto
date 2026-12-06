import { useLoader } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import { interpolate, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { INK, V3 } from "./common";

export type Who = "captain" | "gus" | "prof" | "bretz" | "bretzold" | "elder" | "pardee" | "keeper"
  | "tudor" | "tudorking" | "critic" | "dockhand" | "islander" | "colonist" | "seacaptain"
  | "towns1" | "towns2" | "towns3" | "towns4" | "towns5"
  | "may" | "papa" | "mama" | "clerk" | "mochel" | "conductor" | "boss" | "postmaster" | "grandma"
  | "richard" | "john" | "philip" | "bogis" | "frsold1" | "frsold2" | "ensold1" | "ensold2"
  | "lustig" | "lustigcon" | "poisson" | "dealer1" | "dealer2" | "dealer3" | "dealer4" | "buyer2" | "gendarme" | "guard" | "doorman"
  | "violet" | "violetnurse" | "officer" | "capsmith" | "mother" | "steward"
  | "hans" | "hansarmor" | "sten" | "merc1" | "merc2" | "sailor" | "diver" | "arch1" | "arch2" | "arch3"
  | "otz" | "otzcape" | "warden" | "swiss1" | "swiss2";
export type Expr = "neutral" | "smug" | "shocked" | "laughing" | "worried" | "deadpan" | "determined" | "teary";
const EXPRS: Expr[] = ["neutral", "smug", "shocked", "laughing", "worried", "deadpan", "determined", "teary"];

// Card geometry: the 400x660 px drawings map to 1 x 1.65 units (0.0025 u/px).
const PX = 0.0025;
const CARD_W = 1;
const CARD_H = 1.65;
const FEET = 0.08; // feet bottom sits 32 px above the drawing's bottom edge
const CENTER_Y = CARD_H / 2 - FEET;
const HIP_Y = (660 - 470) * PX - FEET;
const LEG_LEN = 0.36;

const Leg: React.FC<{ x: number; swing: number; out: number }> = ({ x, swing, out }) => (
  <group position={[x, HIP_Y, -0.004]} rotation={[0, 0, swing]}>
    <mesh position={[0, -LEG_LEN / 2, 0]}>
      <planeGeometry args={[0.021, LEG_LEN]} />
      <meshBasicMaterial color={INK} toneMapped={false} />
    </mesh>
    <mesh position={[out, -LEG_LEN - 0.005, 0.001]} scale={[0.062, 0.03, 1]}>
      <circleGeometry args={[1, 24]} />
      <meshBasicMaterial color={INK} toneMapped={false} />
    </mesh>
  </group>
);

/**
 * Flat 2D character card standing in the 3D world. Origin is at the feet.
 * All motion comes from the current frame: walk cycle, idle bob, squash on reaction.
 */
export const Character: React.FC<{
  who: Who;
  expr?: Expr;
  position: V3;
  rotY?: number;
  scale?: number;
  walk?: number; // walk speed, 0 = standing
  idle?: boolean;
  squashAt?: number; // frame (within the shot) to play a reaction squash
  tilt?: number; // head-less whole-card lean, radians
  shadow?: boolean;
}> = ({ who, expr = "neutral", position, rotY = 0, scale = 1, walk = 0, idle = true, squashAt, tilt = 0, shadow = true }) => {
  const frame = useCurrentFrame();
  const urls = [
    staticFile(`chars/${who}_body.png`),
    staticFile(`chars/${who}_head.png`),
    ...EXPRS.map((e) => staticFile(`chars/${who}_face_${e}.png`)),
  ];
  const tex = useLoader(THREE.TextureLoader, urls);
  useLayoutEffect(() => {
    tex.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
  }, [tex]);
  const face = tex[2 + EXPRS.indexOf(expr)];

  const phase = frame * 0.33 * walk;
  const swing = walk ? Math.sin(phase) * 0.42 : 0;
  const bob = walk ? Math.abs(Math.sin(phase)) * 0.035 : idle ? Math.sin(frame * 0.08 + position[0] * 3) * 0.008 : 0;
  const sq =
    squashAt === undefined
      ? 1
      : interpolate(frame - squashAt, [0, 2, 4, 7], [1, 0.9, 1.05, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
  const headNod = idle ? Math.sin(frame * 0.06 + position[2]) * 0.012 : 0;

  const cardMat = (map: THREE.Texture) => (
    <meshBasicMaterial map={map} transparent alphaTest={0.5} toneMapped={false} side={THREE.DoubleSide} />
  );

  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {shadow ? (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} scale={[0.34, 0.16, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial color="#2A1C2E" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ) : null}
      <group rotation={[0, 0, tilt]} scale={[1 / Math.sqrt(sq), sq, 1]}>
        <Leg x={-0.05} swing={swing} out={-0.02} />
        <Leg x={0.05} swing={-swing} out={0.02} />
        <group position={[0, bob, 0]}>
          <mesh position={[0, CENTER_Y, 0]}>
            <planeGeometry args={[CARD_W, CARD_H]} />
            {cardMat(tex[0])}
          </mesh>
          <group position={[0, 0.9, 0]} rotation={[0, 0, headNod]}>
            <mesh position={[0, CENTER_Y - 0.9, 0.004]}>
              <planeGeometry args={[CARD_W, CARD_H]} />
              {cardMat(tex[1])}
            </mesh>
            <mesh position={[0, CENTER_Y - 0.9, 0.008]}>
              <planeGeometry args={[CARD_W, CARD_H]} />
              {cardMat(face)}
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};

/** Plain silhouette audience head-and-shoulders card (no detail, crowd filler). */
export const Silhouette: React.FC<{ position: V3; color: string; hat?: boolean; bobPhase?: number; laugh?: number; head?: string }> = ({
  position,
  color,
  hat,
  bobPhase = 0,
  laugh = 0,
  head = "#F3E9DA",
}) => {
  const frame = useCurrentFrame();
  const b = Math.abs(Math.sin(frame * 0.45 + bobPhase)) * 0.05 * laugh;
  return (
    <group position={[position[0], position[1] + b, position[2]]}>
      <mesh position={[0, 0.28, 0]}>
        <circleGeometry args={[0.2, 32]} />
        <meshBasicMaterial color={head} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.28, -0.002]}>
        <circleGeometry args={[0.225, 32]} />
        <meshBasicMaterial color={INK} toneMapped={false} />
      </mesh>
      <mesh position={[0, -0.02, -0.004]}>
        <planeGeometry args={[0.46, 0.34]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      {hat ? (
        <mesh position={[0, 0.5, 0.002]}>
          <planeGeometry args={[0.3, 0.12]} />
          <meshBasicMaterial color={INK} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
};
