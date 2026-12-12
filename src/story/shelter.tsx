import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Fire } from "../blood3d/kit3d";
import { Lights, type V3 } from "../three/common";
import { paintTex } from "./look";

/* ======================================================================== *
 *  Tight survival interiors (the reference Short lives in cramped, packed  *
 *  rooms): one parametric "shelter" set, open towards the camera (+z).     *
 *   shrine – mud-brick desert shrine, bright doorway, drifted sand         *
 *   cave   – rock cave with a campfire, mouth to the night/day outside     *
 *   ice    – inside a glacier crevasse: blue ice walls, slit of sky above  *
 *   tent   – expedition tent interior: canvas, lantern, sleeping bags      *
 * ======================================================================== */
export type ShelterKind = "shrine" | "cave" | "ice" | "tent";

const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
const lumpGeo = (seed: number, detail = 2, sharp = 0.28) => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position, r = rng(seed), o = [r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    v.multiplyScalar(1 + sharp * (Math.sin(v.x * 2.3 + o[0]) * Math.sin(v.y * 1.9 + o[1]) * Math.sin(v.z * 2.1 + o[2])) + 0.08 * Math.sin(v.x * 7 + v.z * 5));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
const std = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.92, flatShading: true, ...o });

/** the bright world seen through the opening */
const Outside: React.FC<{ kind: ShelterKind; night: boolean; z: number; w: number; h: number }> = ({ kind, night, z, w, h }) => {
  const sky = night ? "#1E2A52" : kind === "shrine" ? "#FFE6B8" : kind === "ice" ? "#CFE6FF" : "#BFD8F0";
  const far = night ? "#121A38" : kind === "shrine" ? "#E8B878" : "#8AA0B8";
  return (
    <group position={[0, 0, z]}>
      <mesh position={[0, h / 2, -4]}><planeGeometry args={[w * 4, h * 3]} /><meshBasicMaterial color={sky} toneMapped={false} fog={false} /></mesh>
      <mesh position={[0, 0.2, -3.6]} scale={[w * 1.8, 0.9, 1]}><circleGeometry args={[1, 32, 0, Math.PI]} /><meshBasicMaterial color={far} fog={false} /></mesh>
      <pointLight position={[0, h * 0.7, 0.4]} color={night ? "#8AA0FF" : "#FFE2B0"} intensity={night ? 2.5 : 14} distance={9} decay={1.3} />
    </group>
  );
};

export const Shelter: React.FC<{ kind: ShelterKind; night?: boolean; at: V3 }> = ({ kind, night = false, at }) => {
  const f = useCurrentFrame();
  const P = {
    shrine: { bg: night ? "#0E1428" : "#3A2416", fog: [night ? "#141A30" : "#4A2E1C", 5, 26] as [string, number, number], hemi: night ? 0.35 : 0.75, sky: night ? "#6A7AB0" : "#FFD8A8", ground: "#5A3A24", key: night ? "#9AB0FF" : "#FFD6A0", sun: night ? 0.5 : 1.4 },
    cave: { bg: "#1A1410", fog: ["#241A14", 6, 26] as [string, number, number], hemi: 0.7, sky: "#8A7A6A", ground: "#2A2018", key: "#FFB070", sun: 0.5 },
    ice: { bg: "#0E2A44", fog: ["#2A5A80", 3, 22] as [string, number, number], hemi: 0.9, sky: "#BFE4FF", ground: "#2A5A7A", key: "#DFF2FF", sun: 1.2 },
    tent: { bg: "#2A1A10", fog: ["#3A2414", 4, 20] as [string, number, number], hemi: 0.45, sky: "#FFC890", ground: "#4A3020", key: "#FFC080", sun: 0.6 },
  }[kind];
  const mats = useMemo(() => ({
    mud: std("#C89468", { map: paintTex("sand") }),
    mudDark: std("#9A6A44", { map: paintTex("sand") }),
    rock: std("#6E655C", { map: paintTex("rock") }),
    ice: std("#9CCBEA", { map: paintTex("ice"), roughness: 0.35, emissive: "#1E5A8A", emissiveIntensity: 0.35 }),
    iceDeep: std("#4E8EC0", { map: paintTex("ice"), roughness: 0.4, emissive: "#0E3A64", emissiveIntensity: 0.4 }),
    canvas: std("#E89A3A", { side: THREE.DoubleSide, roughness: 0.95, emissive: "#6A3A10", emissiveIntensity: 0.25 }),
    floorSand: std("#D8A874", { map: paintTex("sand") }),
    floorRock: std("#5A5048", { map: paintTex("soil") }),
    floorSnow: std("#E4F0FA", { map: paintTex("snow") }),
    sheet: std("#3A4A5A"),
    wood: std("#6A4A2E", { map: paintTex("wood") }),
    pot: std("#A8603A"),
    bagR: std("#C8382E"), bagB: std("#2E5A9A"), metal: std("#8A9098", { roughness: 0.5, metalness: 0.4 }),
  }), []);
  const G = useMemo(() => ({ a: lumpGeo(3), b: lumpGeo(7), c: lumpGeo(11), d: lumpGeo(15, 1, 0.4) }), []);

  const floorMat = kind === "shrine" ? mats.floorSand : kind === "cave" ? mats.floorRock : kind === "ice" ? mats.floorSnow : mats.sheet;
  const flick = 1 + Math.sin(f * 0.7) * 0.08 + Math.sin(f * 1.9) * 0.05;
  return (
    <group position={at}>
      <Lights bg={P.bg} fog={P.fog} sun={P.sun} keyPos={[0.4, 3, -6]} keyColor={P.key} hemi={P.hemi} sky={P.sky} ground={P.ground} shadowAt={[0, 0, 0]} shadowSize={5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} material={floorMat} receiveShadow><planeGeometry args={[9, 12]} /></mesh>

      {kind === "shrine" && (
        <group>
          {/* side walls, back wall with an arched doorway, low beamed ceiling */}
          <mesh position={[-2.3, 1.5, 0.5]} material={mats.mud} receiveShadow><boxGeometry args={[0.5, 3, 8]} /></mesh>
          <mesh position={[2.3, 1.5, 0.5]} material={mats.mud} receiveShadow><boxGeometry args={[0.5, 3, 8]} /></mesh>
          <mesh position={[-1.45, 1.5, -3.3]} material={mats.mud}><boxGeometry args={[1.7, 3, 0.5]} /></mesh>
          <mesh position={[1.45, 1.5, -3.3]} material={mats.mud}><boxGeometry args={[1.7, 3, 0.5]} /></mesh>
          <mesh position={[0, 2.55, -3.3]} material={mats.mud}><boxGeometry args={[1.3, 0.9, 0.5]} /></mesh>
          <mesh position={[0, 2.1, -3.3]} rotation={[Math.PI / 2, 0, 0]} material={mats.mudDark}><cylinderGeometry args={[0.6, 0.6, 0.5, 20, 1, false, 0, Math.PI]} /></mesh>
          <mesh position={[0, 3.05, 0.5]} material={mats.mudDark}><boxGeometry args={[5.2, 0.2, 8]} /></mesh>
          {[-2.4, -0.9, 0.6, 2.1].map((z) => <mesh key={z} position={[0, 2.88, z]} material={mats.wood}><boxGeometry args={[4.6, 0.16, 0.18]} /></mesh>)}
          {/* niche with a candle, clay pots, a fallen beam, drifted sand in the doorway */}
          <mesh position={[-2.03, 1.5, -1.2]} material={mats.mudDark}><boxGeometry args={[0.1, 0.5, 0.5]} /></mesh>
          <mesh position={[-1.98, 1.32, -1.2]}><cylinderGeometry args={[0.03, 0.03, 0.12, 8]} /><meshStandardMaterial color="#F4ECD8" emissive="#FFB060" emissiveIntensity={0.6} /></mesh>
          <pointLight position={[-1.9, 1.5, -1.2]} color="#FFB060" intensity={1.6 * flick} distance={3.5} decay={1.6} />
          <mesh position={[1.75, 0.3, -1.6]} material={mats.pot} castShadow><sphereGeometry args={[0.32, 12, 10]} /></mesh>
          <mesh position={[1.45, 0.2, -2.3]} material={mats.pot} castShadow scale={[1, 1.3, 1]}><sphereGeometry args={[0.18, 12, 10]} /></mesh>
          <mesh position={[-1.2, 0.12, 1.4]} rotation={[0, 0.5, Math.PI / 2]} material={mats.wood} castShadow><cylinderGeometry args={[0.1, 0.12, 2.2, 8]} /></mesh>
          <mesh position={[0, 0, -2.7]} scale={[1.4, 0.35, 1.3]} material={mats.floorSand}><sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
          <Outside kind={kind} night={night} z={-3.6} w={1.2} h={2.4} />
          {!night && <mesh position={[0, 1.2, -1.6]} rotation={[-0.5, 0, 0]}><planeGeometry args={[1.2, 3.6]} /><meshBasicMaterial color="#FFE8B8" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>}
        </group>
      )}

      {(kind === "cave" || kind === "ice") && (
        <group>
          {kind === "cave" ? (
            <>
              <mesh geometry={G.a} material={mats.rock} position={[-3.1, 1.4, 0.2]} scale={[1.6, 2.6, 4.6]} receiveShadow />
              <mesh geometry={G.b} material={mats.rock} position={[3.1, 1.4, 0]} scale={[1.6, 2.6, 4.6]} receiveShadow />
              <mesh geometry={G.c} material={mats.rock} position={[0, 4.3, 0.2]} scale={[4.2, 1.5, 4.8]} />
              <mesh geometry={G.d} material={mats.rock} position={[-1.9, 1.2, -4]} scale={[1.6, 1.8, 1.2]} />
              <mesh geometry={G.a} material={mats.rock} position={[2.0, 1.4, -4.1]} scale={[1.7, 2.0, 1.2]} />
              <mesh geometry={G.b} material={mats.rock} position={[0, 3.3, -4.3]} scale={[2.6, 1.5, 1.3]} />
              <mesh geometry={G.c} material={mats.rock} position={[-0.2, 2.2, 3.6]} scale={[3.6, 1.2, 1.0]} />
              <mesh geometry={G.d} material={mats.rock} position={[1.7, 0.2, -0.9]} scale={[0.5, 0.4, 0.45]} castShadow />
              <Fire p={[0.9, 0, -1.1]} s={0.55} light={6} />
              <pointLight position={[0.2, 1.6, 2.2]} color="#FFB880" intensity={2.2} distance={8} decay={1.4} />
              <Outside kind={kind} night={night} z={-4.6} w={1.4} h={2.6} />
            </>
          ) : (
            <>
              {/* crevasse: two tall converging ice walls, a slit of sky high above */}
              <mesh geometry={G.a} material={mats.ice} position={[-2.6, 3, 0]} scale={[1.4, 4.6, 6]} rotation={[0, 0, -0.1]} receiveShadow />
              <mesh geometry={G.b} material={mats.ice} position={[2.6, 3, 0]} scale={[1.4, 4.6, 6]} rotation={[0, 0, 0.1]} receiveShadow />
              <mesh geometry={G.c} material={mats.iceDeep} position={[0, 2, -5.2]} scale={[3, 3.5, 1.4]} />
              {[[-1.2, 0.15, 0.8], [1.4, 0.12, -1.6], [-0.6, 0.1, -2.6]].map(([x, y, z], i) => <mesh key={i} geometry={G.d} material={mats.ice} position={[x, y, z]} scale={[0.35, 0.3, 0.3]} castShadow />)}
              {Array.from({ length: 10 }, (_, i) => <mesh key={`ic${i}`} position={[-1.35 + (i % 2) * 2.7 + (i % 3) * 0.05, 5.4 - (i % 4) * 0.2, -2.5 + i * 0.55]} rotation={[Math.PI, 0, 0]} material={mats.ice}><coneGeometry args={[0.07, 0.6 + (i % 3) * 0.25, 5]} /></mesh>)}
              <mesh position={[0, 8.4, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.2, 14]} /><meshBasicMaterial color={night ? "#2A3A70" : "#F4FAFF"} toneMapped={false} fog={false} /></mesh>
              <mesh position={[0, 4, 0]} rotation={[0, 0, 0]}><planeGeometry args={[1.0, 8]} /><meshBasicMaterial color="#E8F6FF" transparent opacity={0.08} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
              <pointLight position={[0, 6, 0]} color="#CFEAFF" intensity={night ? 2 : 10} distance={12} decay={1.2} />
            </>
          )}
        </group>
      )}

      {kind === "tent" && (
        <group>
          {/* A-frame canvas: two sloped roof panels (ridge 2.5 m), seams, ridge pole, back panel */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 1.15, 1.25, 0]} rotation={[0, 0, -sd * 0.827]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} material={mats.canvas} receiveShadow><planeGeometry args={[3.4, 7]} /></mesh>
              {[-2.6, -1.2, 0.2, 1.6].map((z) => <mesh key={z} position={[0, -0.02, z]}><boxGeometry args={[3.4, 0.02, 0.05]} /><meshStandardMaterial color="#9A5A1C" /></mesh>)}
            </group>
          ))}
          <mesh position={[0, 0, -3.3]} material={mats.canvas}><shapeGeometry args={[(() => { const sh = new THREE.Shape(); sh.moveTo(-2.3, 0); sh.lineTo(2.3, 0); sh.lineTo(0, 2.5); sh.closePath(); return sh; })()]} /></mesh>
          <mesh position={[0, 0.55, -3.28]}><planeGeometry args={[0.05, 1.1]} /><meshStandardMaterial color="#3A2A1A" /></mesh>
          <mesh position={[0, 2.46, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.metal}><cylinderGeometry args={[0.03, 0.03, 7, 6]} /></mesh>
          <group position={[0.15, 2.05, -0.5]}>
            <mesh material={mats.metal}><cylinderGeometry args={[0.07, 0.09, 0.05, 10]} /></mesh>
            <mesh position={[0, 0.2, 0]} material={mats.metal}><cylinderGeometry args={[0.006, 0.006, 0.4, 4]} /></mesh>
            <mesh position={[0, -0.12, 0]} scale={1.01}><cylinderGeometry args={[0.06, 0.06, 0.16, 10]} /><meshStandardMaterial color="#FFE6A0" emissive="#FFB040" emissiveIntensity={2.2 * flick} toneMapped={false} /></mesh>
            <pointLight position={[0, -0.15, 0]} color="#FFB868" intensity={4.5 * flick} distance={6} decay={1.4} castShadow={false} />
          </group>
          {/* sleeping bags, backpack, stove, mug */}
          <mesh position={[-1.25, 0.14, -0.6]} rotation={[Math.PI / 2, 0, 0.06]} material={mats.bagR} castShadow><capsuleGeometry args={[0.24, 1.5, 4, 10]} /></mesh>
          <mesh position={[1.25, 0.14, -1.0]} rotation={[Math.PI / 2, 0, -0.05]} material={mats.bagB} castShadow><capsuleGeometry args={[0.24, 1.5, 4, 10]} /></mesh>
          <mesh position={[-1.1, 0.35, -2.6]} material={std("#4E6A3A")} castShadow><boxGeometry args={[0.5, 0.7, 0.32]} /></mesh>
          <mesh position={[0.9, 0.08, 0.9]} material={mats.metal} castShadow><cylinderGeometry args={[0.12, 0.14, 0.16, 10]} /></mesh>
          <mesh position={[0.6, 0.06, 1.1]} material={std("#C8282E")}><cylinderGeometry args={[0.05, 0.05, 0.11, 10]} /></mesh>
        </group>
      )}
    </group>
  );
};
