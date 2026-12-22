import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import { bg, Inst, SBox, stoneMat, worldCyl } from "../blood3d/kit3d";
import { faceTexture, inkBack, mat, V3 } from "../blood3d/rig";
import { Carrack } from "../griffin/carrack";
import { Barrel } from "../griffin/sets";
import { useSpeckle } from "../mail/look";
import { Lights, rng, usePlanks } from "../three/common";
import { Ocean, Sky } from "../three/sea";
import type { Who } from "../toon/Toon";
import { useGold } from "./gold";

/* ======================================================================== *
 *  3D sets for the Henry Every Short: seas in several moods, the pirate    *
 *  deck (rocking, with cannon, wheel, barrels, rigging), the Spanish       *
 *  harbour, the captain's cabin, the treasure hold, a chart table, a wall  *
 *  of WANTED posters, Nassau beach, and a foggy dock.                      *
 * ======================================================================== */

/* ------------------------------ flags ------------------------------ */
const flagCache = new Map<string, THREE.CanvasTexture>();
export const flagTex = (kind: "english" | "jolly" | "mughal") => {
  const hit = flagCache.get(kind);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 384; c.height = 256;
  const x = c.getContext("2d")!;
  if (kind === "english") { x.fillStyle = "#F6F2E8"; x.fillRect(0, 0, 384, 256); x.fillStyle = "#C8102E"; x.fillRect(166, 0, 52, 256); x.fillRect(0, 102, 384, 52); }
  if (kind === "mughal") { x.fillStyle = "#16804A"; x.fillRect(0, 0, 384, 256); x.fillStyle = "#E8B830"; x.beginPath(); x.arc(192, 128, 60, 0, Math.PI * 2); x.fill(); x.fillStyle = "#16804A"; x.beginPath(); x.arc(212, 118, 52, 0, Math.PI * 2); x.fill(); }
  if (kind === "jolly") {
    x.fillStyle = "#121014"; x.fillRect(0, 0, 384, 256);
    x.fillStyle = "#F4F0E6"; x.strokeStyle = "#F4F0E6"; x.lineWidth = 26; x.lineCap = "round";
    x.beginPath(); x.moveTo(110, 210); x.lineTo(274, 120); x.moveTo(110, 120); x.lineTo(274, 210); x.stroke();
    x.beginPath(); x.arc(192, 100, 56, 0, Math.PI * 2); x.fill(); x.fillRect(160, 120, 64, 48);
    x.fillStyle = "#121014"; x.beginPath(); x.arc(170, 96, 15, 0, Math.PI * 2); x.arc(214, 96, 15, 0, Math.PI * 2); x.fill();
    x.fillRect(174, 140, 8, 22); x.fillRect(190, 140, 8, 22); x.fillRect(206, 140, 8, 22);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  flagCache.set(kind, t);
  return t;
};

/* ------------------------------ seas & skies ------------------------------ */
export type SeaLook = "sunset" | "night" | "day" | "tropic" | "battle" | "fog";
export const SeaMood: React.FC<{ mood: SeaLook; shadowAt?: V3; shadowSize?: number; rough?: number; size?: number; noSea?: boolean }> = ({ mood, shadowAt = [0, 0, 0], shadowSize = 20, rough, size = 420, noSea = false }) => {
  const f = useCurrentFrame();
  const P = {
    sunset: { bg: "#E89A6A", fog: ["#D8906E", 120, 700], sun: 2.6, key: [-60, 14, -80], kc: "#FFA868", hemi: 0.75, sky: "#B0A0F0", gr: "#3A2A30", top: "#3E4A90", hor: "#FFB07A", glow: "#FFD49A", gx: 0.45, cl: 0.5, cc: "#F2A890", deep: "#1A2440", crest: "#7A6070", foam: "#FFE2CC" },
    night: { bg: "#0A1020", fog: ["#0E1830", 60, 500], sun: 2.6, key: [-30, 40, -40], kc: "#B0C4FF", hemi: 1.05, sky: "#3A4A7A", gr: "#06080C", top: "#03050C", hor: "#16203A", glow: "#3A4A70", gx: 0.3, cl: 0.12, cc: "#1A2238", deep: "#040810", crest: "#1A2A40", foam: "#C8D4E8" },
    day: { bg: "#C8DCEC", fog: ["#C4D8E6", 120, 800], sun: 3.0, key: [30, 45, 30], kc: "#FFF2DC", hemi: 0.95, sky: "#BFD8FF", gr: "#2A3A44", top: "#2E6EC0", hor: "#D8EAF4", glow: "#FFFBEA", gx: 0.6, cl: 0.45, cc: "#FFFFFF", deep: "#0C3A52", crest: "#2A7A8A", foam: "#F2F8FA" },
    tropic: { bg: "#BFE6F2", fog: ["#BFE2EE", 140, 900], sun: 3.2, key: [40, 60, 20], kc: "#FFF4DA", hemi: 1.0, sky: "#BFE8FF", gr: "#4A6A5A", top: "#1E86D8", hor: "#D4F2F8", glow: "#FFFCE8", gx: 0.5, cl: 0.35, cc: "#FFFFFF", deep: "#0A5A72", crest: "#18B0B8", foam: "#F6FCFC" },
    battle: { bg: "#B8B0A0", fog: ["#B4A898", 80, 600], sun: 2.4, key: [-40, 30, 30], kc: "#FFD8A8", hemi: 0.8, sky: "#C8C0B0", gr: "#3A3028", top: "#5A6478", hor: "#E4D0B0", glow: "#FFE0B0", gx: 0.55, cl: 0.75, cc: "#E8E0D4", deep: "#142A38", crest: "#4A6068", foam: "#EEEAE2" },
    fog: { bg: "#8A96A6", fog: ["#8C98A8", 7, 75], sun: 1.0, key: [20, 30, -30], kc: "#D8E0EC", hemi: 0.75, sky: "#9EA8B8", gr: "#3A4048", top: "#5E6A7E", hor: "#A8B2C0", glow: "#D8DCE0", gx: 0.5, cl: 0.2, cc: "#E8ECF0", deep: "#2A3640", crest: "#5A6A74", foam: "#E4E8EC" },
  }[mood];
  return (
    <>
      <Lights bg={P.bg} fog={P.fog as [string, number, number]} sun={P.sun} keyPos={P.key as V3} keyColor={P.kc} hemi={P.hemi} sky={P.sky} ground={P.gr} shadowAt={shadowAt} shadowSize={shadowSize} />
      <Sky top={P.top} horizon={P.hor} glow={P.glow} glowX={P.gx} radius={800} clouds={P.cl} cloudColor={P.cc} />
      {mood === "night" && <Stars3 />}
      {mood === "night" && <mesh position={[-180, 150, -520]}><circleGeometry args={[16, 32]} /><meshBasicMaterial color="#F4EED8" toneMapped={false} fog={false} /></mesh>}
      {mood === "sunset" && <mesh position={[-300, 50, -620]}><circleGeometry args={[34, 40]} /><meshBasicMaterial color="#FFD89A" toneMapped={false} fog={false} /></mesh>}
      {!noSea && <Ocean deep={P.deep} crest={P.crest} foam={P.foam} rough={rough ?? (mood === "tropic" ? 0.35 : mood === "fog" ? 0.25 : 0.5)} size={size} seg={220} gloss={0.92} speed={1} />}
      {f < 0 && null}
    </>
  );
};
const Stars3: React.FC = () => {
  const geo = useMemo(() => {
    const r = rng(9); const v: number[] = [];
    for (let i = 0; i < 700; i++) { const a = r() * Math.PI * 2, e = 0.05 + r() * 1.3; v.push(Math.cos(a) * Math.cos(e) * 700, Math.sin(e) * 700, Math.sin(a) * Math.cos(e) * 700); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g;
  }, []);
  return <points geometry={geo}><pointsMaterial color="#FFFFFF" size={1.6} sizeAttenuation={false} fog={false} toneMapped={false} /></points>;
};

/* ------------------------------ deck kit ------------------------------ */
export const Cannon3: React.FC<{ p: V3; ry?: number; fire?: number; s?: number }> = ({ p, ry = 0, fire = 0, s = 1 }) => {
  const rec = fire > 0 ? Math.sin(Math.min(1, fire * 2.2) * Math.PI) * 0.35 : 0;
  const bronze = mat("#3A3436", { metal: 0.75, rough: 0.38 });
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group position={[0, 0, -rec]}>
        <mesh position={[0, 0.2, 0]} material={mat("#6A3E1E", { rough: 0.8 })} castShadow><boxGeometry args={[0.55, 0.3, 1.2]} /></mesh>
        {[-1, 1].map((sd) => [-0.4, 0.4].map((z) => <mesh key={`${sd}${z}`} position={[sd * 0.3, 0.17, z]} rotation={[0, 0, Math.PI / 2]} material={mat("#5A3418")} castShadow><cylinderGeometry args={[0.17, 0.17, 0.08, 16]} /></mesh>))}
        <mesh position={[0, 0.5, 0.25]} rotation={[Math.PI / 2 - 0.06, 0, 0]} material={bronze} castShadow><cylinderGeometry args={[0.11, 0.17, 1.8, 18]} /></mesh>
        {[-0.5, 0.1, 0.7].map((z) => <mesh key={z} position={[0, 0.5 + z * 0.06, 0.25 + z]} rotation={[Math.PI / 2 - 0.06, 0, 0]} material={bronze}><torusGeometry args={[0.15 - z * 0.03, 0.025, 8, 18]} /></mesh>)}
        <mesh position={[0, 0.45, -0.68]} material={bronze}><sphereGeometry args={[0.11, 12, 10]} /></mesh>
      </group>
      {fire > 0 && fire < 1 && (
        <group position={[0, 0.55, 1.35]}>
          {fire < 0.25 && <pointLight color="#FFB060" intensity={60 * (1 - fire * 4)} distance={14} />}
          {fire < 0.22 && <sprite scale={[1.8, 1.8, 1]}><spriteMaterial color="#FFD070" transparent opacity={1 - fire * 4} blending={THREE.AdditiveBlending} toneMapped={false} depthWrite={false} /></sprite>}
          {Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, d = fire * (1.2 + (i % 4) * 0.5); return <sprite key={i} position={[Math.cos(a) * d * 0.5, Math.sin(i) * d * 0.3 + fire * 0.6, d * 1.6]} scale={[0.6 + fire * 2.2, 0.6 + fire * 2.2, 1]}><spriteMaterial map={softTex()} color="#ECE6DC" transparent opacity={(1 - fire) * 0.9} depthWrite={false} /></sprite>; })}
        </group>
      )}
    </group>
  );
};
export const Wheel3: React.FC<{ p: V3; ry?: number; rot?: number; s?: number }> = ({ p, ry = 0, rot = 0, s = 1 }) => {
  const wood = mat("#7A4A24", { rough: 0.6 });
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh position={[0, 0.5, -0.12]} material={wood} castShadow><boxGeometry args={[0.14, 1.0, 0.3]} /></mesh>
      <group position={[0, 1.05, 0.05]} rotation={[0, 0, rot]}>
        <mesh material={wood} castShadow><torusGeometry args={[0.42, 0.035, 10, 40]} /></mesh>
        {Array.from({ length: 8 }, (_, k) => <group key={k} rotation={[0, 0, (k * Math.PI) / 4]}><mesh position={[0, 0.3, 0]} material={wood}><cylinderGeometry args={[0.022, 0.022, 0.6, 8]} /></mesh><mesh position={[0, 0.58, 0]} material={wood}><cylinderGeometry args={[0.03, 0.022, 0.16, 8]} /></mesh></group>)}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={mat("#C8A040", { metal: 0.7, rough: 0.35 })}><cylinderGeometry args={[0.08, 0.08, 0.1, 16]} /></mesh>
      </group>
    </group>
  );
};
export const Lantern3: React.FC<{ p: V3; light?: number; seed?: number }> = ({ p, light = 3, seed = 0 }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 0.9 + seed) * 0.08;
  return (
    <group position={p} rotation={[0, 0, Math.sin(f * 0.05 + seed) * 0.08]}>
      <mesh position={[0, 0.18, 0]} material={mat("#2A2420", { metal: 0.6 })}><cylinderGeometry args={[0.005, 0.005, 0.3, 4]} /></mesh>
      <mesh material={mat("#FFD890", { emissive: "#FFB050", ei: 2.2 })}><cylinderGeometry args={[0.07, 0.07, 0.16, 8]} /></mesh>
      <mesh position={[0, 0.1, 0]} material={mat("#2A2420", { metal: 0.6 })}><coneGeometry args={[0.1, 0.08, 8]} /></mesh>
      <mesh position={[0, -0.09, 0]} material={mat("#2A2420", { metal: 0.6 })}><cylinderGeometry args={[0.08, 0.08, 0.025, 8]} /></mesh>
      {light > 0 && <pointLight color="#FFB868" intensity={light * fl} distance={8} decay={1.4} />}
    </group>
  );
};
const sailTexCache: THREE.CanvasTexture[] = [];
const sailTex = () => {
  if (sailTexCache[0]) return sailTexCache[0];
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#EFE4CC"; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "rgba(110,90,60,0.25)"; x.lineWidth = 2;
  for (let i = 0; i < 256; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; sailTexCache[0] = t; return t;
};
const BillowSail: React.FC<{ p: V3; w: number; h: number; bulge?: number; jolly?: boolean }> = ({ p, w, h, bulge = 0.8, jolly = false }) => {
  const f = useCurrentFrame();
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 16, 12), [w, h]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = (i % 17) / 16, v = Math.floor(i / 17) / 12;
    pos.setZ(i, Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85 + 0.2) * (bulge + Math.sin(f * 0.08) * 0.1));
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
  return (
    <group position={p}>
      <mesh geometry={geo} castShadow><meshStandardMaterial map={sailTex()} side={THREE.DoubleSide} roughness={0.95} /></mesh>
      {jolly && <mesh position={[0, -0.2, bulge + 0.03]}><planeGeometry args={[w * 0.42, w * 0.28]} /><meshStandardMaterial map={flagTex("jolly")} transparent alphaTest={0.5} side={THREE.DoubleSide} /></mesh>}
    </group>
  );
};
const Rope: React.FC<{ a: V3; b: V3; r?: number }> = ({ a, b, r = 0.02 }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q} material={mat("#4A3622", { rough: 0.9 })}><cylinderGeometry args={[r, r, d.length(), 5]} /></mesh>;
};

/** the pirate deck, rocking gently; children stand at deck level (y = 0 in their frame) */
export const DECK_Y = 4;
export const Deck3: React.FC<{ jolly?: boolean; sail?: boolean; children?: React.ReactNode; rock?: number; lanterns?: number; guns?: boolean }> = ({ jolly = true, sail = true, children, rock = 1, lanterns = 0, guns = true }) => {
  const f = useCurrentFrame();
  const planks = usePlanks("#A07A4E", "#3A2414", 14, [3, 2]);
  const deckM = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.78 }), [planks]);
  const wood = mat("#6A4426", { rough: 0.78 });
  return (
    <group position={[0, DECK_Y, 0]} rotation={[Math.sin(f * 0.035) * 0.02 * rock, 0, Math.sin(f * 0.045) * 0.03 * rock]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={deckM} receiveShadow><planeGeometry args={[18, 9]} /></mesh>
      {/* hull block kept 3 cm under the deck planks: coplanar faces z-fight into flickering grey bands */}
      <mesh position={[0, -0.83, 0]} material={mat("#3A2414")}><boxGeometry args={[18, 1.6, 9]} /></mesh>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[0, 0.5, sd * 4.4]} material={wood} castShadow receiveShadow><boxGeometry args={[18, 1.0, 0.2]} /></mesh>
          <mesh position={[0, 1.04, sd * 4.4]} material={mat("#4A2E18", { rough: 0.6 })}><boxGeometry args={[18.2, 0.1, 0.32]} /></mesh>
          {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-8 + i * 2, 0.5, sd * 4.28]} material={mat("#4A2E18")}><boxGeometry args={[0.12, 1.0, 0.1]} /></mesh>)}
        </group>
      ))}
      {/* quarterdeck step at the stern */}
      <mesh position={[-7.2, 0.45, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[3.6, 0.9, 9]} /></mesh>
      <mesh position={[-5.38, 0.95, 0]} material={mat("#4A2E18")}><boxGeometry args={[0.1, 0.1, 8.6]} /></mesh>
      {Array.from({ length: 10 }, (_, i) => <mesh key={i} position={[-5.38, 0.6, -4 + i * 0.9]} material={mat("#4A2E18")}><cylinderGeometry args={[0.04, 0.05, 0.7, 8]} /></mesh>)}
      {guns && [-3, 0.5, 4].map((x) => [-1, 1].map((sd) => <Cannon3 key={`${x}${sd}`} p={[x, 0, sd * 3.5]} ry={sd > 0 ? 0 : Math.PI} />))}
      <Barrel p={[6.2, 0, -2.8]} />
      <Barrel p={[6.9, 0, -2.3]} s={0.9} seed={4} />
      <Barrel p={[6.5, 0, -3.4]} s={0.95} seed={6} />
      <Barrel p={[6.6, 0.88, -2.85]} s={0.85} seed={8} />
      {[0, 1, 2].map((k) => <mesh key={k} position={[5.2, 0.05 + k * 0.07, 2.6]} rotation={[-Math.PI / 2, 0, 0]} material={mat("#B8925A", { rough: 0.9 })}><torusGeometry args={[0.42 - k * 0.05, 0.06, 8, 24]} /></mesh>)}
      {/* mainmast, yard, sail, shrouds */}
      <mesh position={[0.8, 8, 0]} material={wood} castShadow><cylinderGeometry args={[0.26, 0.36, 16, 14]} /></mesh>
      <mesh position={[1.0, 10.6, 0]} rotation={[Math.PI / 2, 0, 0]} material={wood} castShadow><cylinderGeometry args={[0.12, 0.12, 11, 10]} /></mesh>
      {sail && <group position={[1.15, 7.6, 0]} rotation={[0, Math.PI / 2, 0]}><BillowSail p={[0, 0, 0]} w={10} h={6} bulge={0.9} jolly={jolly} /></group>}
      {[-1, 1].map((sd) => [-1.2, 0, 1.2].map((dx) => <Rope key={`${sd}${dx}`} a={[0.8 + dx, 1.0, sd * 4.35]} b={[0.8, 11.5, sd * 0.25]} />))}
      <Rope a={[0.8, 14, 0]} b={[8.6, 1.0, 0]} r={0.03} />
      <Rope a={[0.8, 13, 0]} b={[-8.6, 1.9, 0]} r={0.025} />
      {jolly && <group position={[0.8, 16.2, 0]}><mesh position={[0, 0.6, 0]} material={wood}><cylinderGeometry args={[0.06, 0.06, 1.4, 6]} /></mesh><mesh position={[-0.9, 0.9, 0]}><planeGeometry args={[1.8, 1.2]} /><meshStandardMaterial map={flagTex("jolly")} side={THREE.DoubleSide} /></mesh></group>}
      <Wheel3 p={[-7.6, 0.9, 0]} ry={Math.PI / 2} />
      {lanterns > 0 && <><Lantern3 p={[-5.4, 2.3, 3.6]} light={lanterns} seed={1} /><Lantern3 p={[4.2, 2.6, -3.9]} light={lanterns} seed={3} /></>}
      {children}
    </group>
  );
};

/* ------------------------------ harbour (A Coruña) ------------------------------ */
const facadeTex = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, 128, 128);
  x.fillStyle = "#3A4A6A"; for (const xx of [18, 74]) { x.fillRect(xx, 24, 32, 36); }
  x.fillStyle = "#6A4024"; x.fillRect(48, 76, 30, 52);
  x.fillStyle = "#2E4A2E"; for (const xx of [12, 50, 68, 106]) x.fillRect(xx, 24, 6, 36);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const Harbour3: React.FC<{ mood?: "day" | "sunset" }> = ({ mood = "day" }) => {
  const fac = useMemo(facadeTex, []);
  const town = useMemo(() => {
    const r = rng(5); const o: { p: V3; s: V3; c: string; rc: string }[] = [];
    for (let i = 0; i < 140; i++) {
      const x = -120 + r() * 240, z = -40 - r() * 120; const y = Math.max(0, (-z - 40) * 0.28) + Math.sin(x * 0.05) * 2;
      o.push({ p: [x, y, z], s: [5 + r() * 4, 4 + r() * 5, 5 + r() * 3], c: ["#F6F0E4", "#F2E6CC", "#EADCC0", "#F4ECDC"][Math.floor(r() * 4)], rc: ["#C86A3A", "#B85A30", "#D07A44"][Math.floor(r() * 3)] });
    }
    return o;
  }, []);
  const quay = stoneMat({ base: "#B4A486", rows: 4, seed: 15, vary: 0.2 }, 1.6);
  const hill = useSpeckle("#A8A070", ["#8A9A5A", "#B8AA80", "#7A8A50"], 4, 60, 60);
  const hillM = useMemo(() => new THREE.MeshStandardMaterial({ map: hill, roughness: 1 }), [hill]);
  return (
    <group>
      <SeaMood mood={mood} shadowAt={[0, 0, 6]} shadowSize={18} rough={0.25} />
      {/* hill and town */}
      <mesh position={[0, -2, -110]} rotation={[-0.28, 0, 0]} material={hillM} receiveShadow><planeGeometry args={[400, 160]} /></mesh>
      {town.map((h, i) => (
        <group key={i} position={h.p}>
          <mesh position={[0, h.s[1] / 2, 0]} castShadow receiveShadow><boxGeometry args={h.s} /><meshStandardMaterial map={fac} color={h.c} roughness={0.9} /></mesh>
          <mesh position={[0, h.s[1], 0]} rotation={[0, 0, Math.PI / 4]} scale={[h.s[0] * 0.74, h.s[0] * 0.38, h.s[2] * 1.06]} material={mat(h.rc, { rough: 0.8 })} castShadow><boxGeometry args={[1, 1, 1]} /></mesh>
        </group>
      ))}
      <group position={[18, 12, -70]}>
        <mesh position={[0, 9, 0]} castShadow><boxGeometry args={[6, 18, 6]} /><meshStandardMaterial color="#F2EADA" roughness={0.9} /></mesh>
        <mesh position={[0, 21, 0]} material={mat("#C86A3A")}><coneGeometry args={[4.6, 6, 4]} /></mesh>
      </group>
      {/* quay */}
      <SBox p={[0, -0.6, 12]} size={[120, 2.4, 14]} m={quay} />
      {[-12, -2, 8, 18].map((x) => <mesh key={x} position={[x, 0.9, 5.6]} material={mat("#2E2A30", { metal: 0.5, rough: 0.5 })} castShadow><cylinderGeometry args={[0.22, 0.28, 0.6, 12]} /></mesh>)}
      <Barrel p={[-6, 0.6, 9]} /><Barrel p={[-5.2, 0.6, 9.6]} seed={4} /><Barrel p={[-5.6, 1.48, 9.2]} s={0.9} seed={7} />
      {[[10, 10], [11.2, 10.4]].map(([x, z], i) => <mesh key={i} position={[x, 1.0, z]} material={mat("#9A7044")} castShadow><boxGeometry args={[1, 0.8, 1]} /></mesh>)}
      {/* the English ship at anchor */}
      <Carrack p={[-4, 0.1, -6]} ry={0.1} s={0.8} sails={false} livery="fancy" flagTex={flagTex("english")} sea={[0.25, 0.6]} wake={false} />
    </group>
  );
};

/* ------------------------------ the captain's cabin ------------------------------ */
export const Cabin3: React.FC = () => {
  const planks = usePlanks("#6A4026", "#2A1608", 12, [2, 1]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.8 }), [planks]);
  return (
    <group>
      <color attach="background" args={["#05060C"]} />
      <SBox p={[0, -0.1, 0]} size={[7, 0.2, 6]} m={m} />
      <SBox p={[0, 2.7, 0]} size={[7, 0.2, 6]} m={m} />
      <SBox p={[0, 1.3, -3]} size={[7, 2.6, 0.2]} m={m} />
      <SBox p={[-3.5, 1.3, 0]} size={[0.2, 2.6, 6]} m={m} />
      <SBox p={[3.5, 1.3, 0]} size={[0.2, 2.6, 6]} m={m} />
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-2.8 + i * 1.4, 2.5, 0]} material={mat("#3A2210")}><boxGeometry args={[0.16, 0.2, 6]} /></mesh>)}
      {/* stern windows with moonlight */}
      {[-1.6, 0, 1.6].map((x) => <group key={x} position={[x, 1.55, -2.88]}><mesh><planeGeometry args={[1.1, 1.1]} /><meshBasicMaterial color="#4A6AB0" toneMapped={false} /></mesh>{[-0.27, 0.27].map((d) => <mesh key={d} position={[d, 0, 0.02]} material={mat("#2A1808")}><boxGeometry args={[0.05, 1.1, 0.04]} /></mesh>)}<mesh position={[0, 0, 0.02]} material={mat("#2A1808")}><boxGeometry args={[1.1, 0.05, 0.04]} /></mesh></group>)}
      <spotLight position={[0, 2.2, -3.4]} angle={0.8} penumbra={0.8} intensity={14} distance={9} color="#9AB4FF" castShadow />
      {/* bed with a red blanket */}
      <group position={[0.4, 0, -1.6]}>
        <mesh position={[0, 0.3, 0]} material={mat("#4A2A14")} castShadow><boxGeometry args={[2.2, 0.6, 1.3]} /></mesh>
        <mesh position={[0, 0.66, 0]} material={mat("#EDE6D8", { rough: 0.95 })} castShadow><boxGeometry args={[2.1, 0.16, 1.2]} /></mesh>
        <mesh position={[0.3, 0.8, 0.02]} material={mat("#8A2234", { rough: 0.95 })} castShadow scale={[1, 0.35, 1]}><sphereGeometry args={[0.7, 20, 12]} /></mesh>
        <mesh position={[-0.82, 0.8, 0]} material={mat("#FBF6EC")} scale={[0.5, 0.3, 0.9]}><sphereGeometry args={[0.42, 16, 10]} /></mesh>
        <mesh position={[-1.12, 0.8, 0]} material={mat("#4A2A14")}><boxGeometry args={[0.12, 1.0, 1.32]} /></mesh>
      </group>
      <Lantern3 p={[1.8, 2.15, 0.4]} light={2.6} seed={2} />
      <hemisphereLight args={["#6A7AAA", "#2A1A10", 0.35]} />
    </group>
  );
};
export const Bottle3: React.FC<{ p: V3; lying?: boolean; ry?: number }> = ({ p, lying = false, ry = 0 }) => (
  <group position={p} rotation={[lying ? Math.PI / 2 : 0, ry, 0]}>
    <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[0.05, 0.05, 0.24, 14]} /><meshPhysicalMaterial color="#2E6A3A" roughness={0.08} transmission={0.4} thickness={0.05} /></mesh>
    <mesh position={[0, 0.27, 0]}><cylinderGeometry args={[0.018, 0.045, 0.08, 12]} /><meshPhysicalMaterial color="#2E6A3A" roughness={0.08} /></mesh>
    <mesh position={[0, 0.32, 0]} material={mat("#8A5A30")}><cylinderGeometry args={[0.018, 0.018, 0.03, 8]} /></mesh>
  </group>
);

/* ------------------------------ treasure hold ------------------------------ */
export const Hold3: React.FC<{ lamps?: number }> = ({ lamps = 4 }) => {
  const planks = usePlanks("#7A5232", "#2A1808", 12, [3, 2]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.8 }), [planks]);
  const ribGeo = useMemo(() => new THREE.TorusGeometry(3.4, 0.14, 8, 24, Math.PI), []);
  return (
    <group>
      <color attach="background" args={["#060404"]} />
      <SBox p={[0, -0.1, 0]} size={[14, 0.2, 6.4]} m={m} />
      {/* curved hull planking (half cylinder) */}
      <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.95]}>
        <cylinderGeometry args={[3.4, 3.4, 14, 28, 1, true, Math.PI, Math.PI]} />
        <meshStandardMaterial map={planks} side={THREE.BackSide} roughness={0.85} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => <mesh key={i} geometry={ribGeo} position={[-6.3 + i * 1.8, 0, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.95, 1, 1]} material={mat("#4A2E16", { rough: 0.8 })} castShadow />)}
      <mesh position={[0, 3.25, 0]} material={mat("#3A2210")}><boxGeometry args={[14, 0.25, 0.3]} /></mesh>
      {Array.from({ length: lamps }, (_, i) => <Lantern3 key={i} p={[-4.5 + i * 3, 2.6, (i % 2 ? 1 : -1) * 0.6]} light={3.2} seed={i} />)}
      <hemisphereLight args={["#FFD8A8", "#1A0C06", 0.3]} />
    </group>
  );
};

/* ------------------------------ chart table ------------------------------ */
const mapCanvas = () => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 1360;
  const x = c.getContext("2d")!;
  x.fillStyle = "#E8D2A0"; x.fillRect(0, 0, 1024, 1360);
  const r = rng(3);
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(150,110,60,${0.05 + r() * 0.08})`; x.beginPath(); x.arc(r() * 1024, r() * 1360, 30 + r() * 120, 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = "rgba(90,60,30,0.25)"; x.lineWidth = 2;
  for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 1360); x.stroke(); x.beginPath(); x.moveTo(0, i * 170); x.lineTo(1024, i * 170); x.stroke(); }
  x.fillStyle = "#CDB27A"; x.strokeStyle = "#5A3A1A"; x.lineWidth = 6;
  const land = (d: string) => { const p = new Path2D(d); x.fill(p); x.stroke(p); };
  land("M 280 100 Q 420 60 520 120 Q 560 190 480 240 Q 420 280 380 320 Q 320 280 300 200 Z");
  land("M 340 360 Q 520 340 600 420 Q 640 580 600 720 Q 560 900 480 1040 Q 420 980 400 840 Q 340 640 340 360 Z");
  land("M 640 340 Q 760 360 800 440 Q 760 520 680 500 Q 640 440 640 340 Z");
  land("M 840 420 Q 950 420 970 500 Q 930 640 880 700 Q 840 620 820 520 Z");
  x.fillStyle = "#4A2A12"; x.font = "bold 40px Georgia";
  x.fillText("SPAIN", 330, 200); x.fillText("AFRICA", 400, 640); x.fillText("INDIA", 850, 520);
  x.font = "italic 44px Georgia"; x.fillStyle = "#2E4A6A"; x.fillText("Indian Ocean", 620, 900); x.fillText("Atlantic", 110, 600);
  x.strokeStyle = "#B8202A"; x.lineWidth = 9; x.setLineDash([26, 16]);
  x.beginPath(); x.moveTo(380, 330); x.bezierCurveTo(260, 560, 240, 860, 330, 1080); x.bezierCurveTo(400, 1220, 470, 1220, 540, 1110); x.bezierCurveTo(640, 980, 720, 840, 770, 720); x.stroke();
  x.setLineDash([]);
  x.beginPath(); x.arc(770, 720, 20, 0, Math.PI * 2); x.stroke();
  // compass rose
  x.save(); x.translate(160, 1180); x.fillStyle = "#8A6A3A";
  x.beginPath(); x.moveTo(0, -90); x.lineTo(16, 0); x.lineTo(0, 90); x.lineTo(-16, 0); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(-90, 0); x.lineTo(0, 16); x.lineTo(90, 0); x.lineTo(0, -16); x.closePath(); x.fill(); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
/** route on the chart: table-space points (metres, map 1.2 x 1.6 centred at 0) */
export const ROUTE = (t: number): [number, number] => {
  const P = [[380, 330], [260, 560], [240, 860], [330, 1080], [400, 1220], [470, 1220], [540, 1110], [640, 980], [720, 840], [770, 720]];
  const seg = Math.min(P.length - 2, Math.floor(t * (P.length - 1)));
  const k = t * (P.length - 1) - seg;
  const a = P[seg], b = P[seg + 1];
  const px = a[0] + (b[0] - a[0]) * k, py = a[1] + (b[1] - a[1]) * k;
  return [(px / 1024 - 0.5) * 1.2, (py / 1360 - 0.5) * 1.6];
};
export const MiniShip: React.FC<{ p: V3; ry?: number; s?: number; sail?: string; flag?: "jolly" | "english" }> = ({ p, ry = 0, s = 1, sail = "#F6F0E0", flag = "jolly" }) => {
  const sm = useMemo(() => new THREE.MeshStandardMaterial({ color: sail, side: THREE.DoubleSide, roughness: 0.8, emissive: "#6A5E48", emissiveIntensity: 0.35 }), [sail]);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s * 0.06}>
      <mesh position={[0, 0.3, 0]} scale={[1.05, 0.55, 0.36]} material={mat("#7A4622")} castShadow><sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.05, 0.36, 1]} material={mat("#C89A62")}><circleGeometry args={[1, 18]} /></mesh>
      <mesh position={[-0.82, 0.48, 0]} material={mat("#6A3A1A")} castShadow><boxGeometry args={[0.36, 0.34, 0.6]} /></mesh>
      <mesh position={[1.15, 0.5, 0]} rotation={[0, 0, -1.2]} material={mat("#4A2E18")}><cylinderGeometry args={[0.025, 0.03, 0.7, 6]} /></mesh>
      {[-0.4, 0.15, 0.62].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.25, 0]} material={mat("#4A2E18")}><cylinderGeometry args={[0.035, 0.045, 2.1, 6]} /></mesh>
          {[0.95, 1.65].map((y, k) => (
            <mesh key={y} position={[0.06, y, 0]} rotation={[0, Math.PI / 2 - 0.55, 0]} scale={[1, 1, 1]} material={sm} castShadow>
              <planeGeometry args={[(0.95 - i * 0.08) * (k ? 0.78 : 1), k ? 0.5 : 0.62]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0.36, 2.42, 0]}><planeGeometry args={[0.46, 0.3]} /><meshStandardMaterial map={flagTex(flag)} side={THREE.DoubleSide} emissive="#FFFFFF" emissiveIntensity={0.15} emissiveMap={flagTex(flag)} /></mesh>
    </group>
  );
};
export const MapTable3: React.FC = () => {
  const tex = useMemo(mapCanvas, []);
  const planks = usePlanks("#7A4A26", "#3A2210", 8, [2, 2]);
  const tm = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.7 }), [planks]);
  const gold = useGold({ rough: 0.25 });
  return (
    <group>
      <color attach="background" args={["#0A0604"]} />
      <mesh position={[0, -0.03, 0]} material={tm} receiveShadow castShadow><boxGeometry args={[5, 0.06, 5]} /></mesh>
      <pointLight position={[0.3, 1.5, 0.5]} color="#FFD8A8" intensity={3.2} distance={5} decay={1.3} castShadow />
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1.2, 1.6]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
      {/* compass, dividers, coins, candle */}
      <group position={[-0.78, 0.012, 0.55]}><mesh material={gold} castShadow><cylinderGeometry args={[0.11, 0.11, 0.03, 32]} /></mesh><mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0.6]}><planeGeometry args={[0.03, 0.18]} /><meshBasicMaterial color="#B8202A" /></mesh></group>
      <group position={[0.75, 0.01, -0.45]} rotation={[0, 0.5, 0]}>{[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.04, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#B8B8C0", { metal: 0.9, rough: 0.25 })}><cylinderGeometry args={[0.006, 0.002, 0.34, 6]} /></mesh>)}</group>
      {[[0.72, 0.5], [0.78, 0.56], [0.68, 0.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.006 + i * 0.006, z]} material={gold}><cylinderGeometry args={[0.03, 0.03, 0.006, 20]} /></mesh>)}
      <group position={[-0.8, 0, -0.75]}><mesh position={[0, 0.09, 0]} material={mat("#F4ECD8", { emissive: "#3A2A10", ei: 0.3 })}><cylinderGeometry args={[0.03, 0.03, 0.18, 12]} /></mesh><sprite position={[0, 0.22, 0]} scale={[0.05, 0.09, 1]}><spriteMaterial color="#FFC060" blending={THREE.AdditiveBlending} toneMapped={false} /></sprite><pointLight position={[0, 0.3, 0]} color="#FFB868" intensity={1.4} distance={3} decay={1.4} /></group>
      <hemisphereLight args={["#FFE2B8", "#1A0C06", 0.6]} />
    </group>
  );
};

/* ------------------------------ WANTED posters ------------------------------ */
const posterCache = new Map<string, THREE.CanvasTexture>();
export const posterTex = (who: Who, reward: string, stamp = false) => {
  const key = `${who}|${reward}|${stamp}`;
  const hit = posterCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = 384; c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#EED8A8"; x.fillRect(0, 0, 384, 512);
  const g = x.createRadialGradient(192, 256, 120, 192, 256, 360); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(90,50,10,0.45)"); x.fillStyle = g; x.fillRect(0, 0, 384, 512);
  x.fillStyle = "#3A2210"; x.textAlign = "center";
  x.font = "bold 76px Georgia"; x.fillText("WANTED", 192, 90);
  x.fillStyle = "#E4C890"; x.fillRect(82, 112, 220, 220); x.strokeStyle = "#3A2210"; x.lineWidth = 5; x.strokeRect(82, 112, 220, 220);
  // portrait: white head + painted face + tricorn
  x.fillStyle = "#FFFFFF"; x.beginPath(); x.arc(192, 236, 78, 0, Math.PI * 2); x.fill(); x.lineWidth = 7; x.strokeStyle = "#171314"; x.stroke();
  const face = faceTexture(who, "smug", 0, false).image as HTMLCanvasElement;
  x.save(); x.beginPath(); x.arc(192, 236, 76, 0, Math.PI * 2); x.clip(); x.drawImage(face, 192 - 78, 236 - 78, 156, 156); x.restore();
  x.fillStyle = "#1E1A1C"; x.beginPath(); x.moveTo(96, 176); x.quadraticCurveTo(192, 120, 288, 176); x.quadraticCurveTo(250, 120, 192, 112); x.quadraticCurveTo(134, 120, 96, 176); x.fill();
  x.fillStyle = "#3A2210"; x.font = "bold 34px Georgia"; x.fillText(who === "every" ? "HENRY EVERY" : "PIRATE", 192, 380);
  x.fillStyle = "#A8182A"; x.font = "bold 44px Georgia"; x.fillText(reward, 192, 440);
  if (stamp) { x.save(); x.translate(192, 250); x.rotate(-0.32); x.strokeStyle = "#C8102E"; x.lineWidth = 12; x.strokeRect(-160, -52, 320, 104); x.fillStyle = "#C8102E"; x.font = "bold 74px Georgia"; x.fillText("HANGED", 0, 26); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  posterCache.set(key, t);
  return t;
};
export const Poster3: React.FC<{ p: V3; ry?: number; rz?: number; s?: number; who?: Who; reward?: string; stamp?: boolean; sway?: number }> = ({ p, ry = 0, rz = 0, s = 1, who = "every", reward = "£500 REWARD", stamp = false, sway = 0 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p} rotation={[Math.sin(f * 0.07 + sway) * 0.03 * (sway ? 1 : 0), ry, rz]} scale={s}>
      <mesh castShadow><planeGeometry args={[0.6, 0.8]} /><meshStandardMaterial map={posterTex(who, reward, stamp)} roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0.36, 0.01]} material={mat("#8A8A90", { metal: 0.8, rough: 0.3 })}><sphereGeometry args={[0.015, 8, 6]} /></mesh>
    </group>
  );
};
export const PosterWall3: React.FC<{ children?: React.ReactNode; bare?: boolean }> = ({ children, bare = false }) => {
  const wall = stoneMat({ base: "#A89878", rows: 5, seed: 31, vary: 0.22 }, 1.4);
  const cob = useSpeckle("#7A6E5E", ["#9A8E7A", "#5E5446"], 3, 20, 20, 5);
  const cobM = useMemo(() => new THREE.MeshStandardMaterial({ map: cob, roughness: 0.95 }), [cob]);
  return (
    <group>
      <SeaMood mood="day" shadowAt={[0, 1, 0]} shadowSize={8} noSea />
      <SBox p={[0, 2.5, -0.25]} size={[16, 5, 0.5]} m={wall} />
      <mesh position={[0, 0, 3]} rotation={[-Math.PI / 2, 0, 0]} material={cobM} receiveShadow><planeGeometry args={[30, 10]} /></mesh>
      {!bare && [[-2.6, 1.9, 0.08], [-1.5, 2.2, -0.05], [-0.4, 1.8, 0.04], [0.7, 2.25, -0.07], [1.8, 1.85, 0.06], [2.9, 2.15, -0.04], [-2.0, 3.1, -0.06], [0.2, 3.15, 0.05], [2.3, 3.05, -0.03]].map(([x, y, r], i) => (
        <Poster3 key={i} p={[x, y, 0.02]} rz={r} reward={i % 3 === 1 ? "£1000 REWARD" : "£500 REWARD"} sway={i} />
      ))}
      <mesh position={[3.9, 3.2, 0.25]} material={mat("#2A2420", { metal: 0.6 })}><boxGeometry args={[0.05, 0.05, 0.5]} /></mesh>
      <Lantern3 p={[3.9, 2.95, 0.5]} light={1.2} seed={4} />
      {children}
    </group>
  );
};

/* ------------------------------ Nassau ------------------------------ */
export const sandY = (x: number, z: number) => 0.45 + Math.sin(x * 0.08) * 0.2 + Math.sin(z * 0.11 + x * 0.03) * 0.15 - Math.max(0, z - 3) * 0.2;
export const Palm3: React.FC<{ p: V3; s?: number; lean?: number; ry?: number; seed?: number }> = ({ p, s = 1, lean = 0.25, ry = 0, seed = 0 }) => {
  const f = useCurrentFrame();
  const trunk = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(Math.sin(t * 1.3) * lean * 4 * t, t * 7, 0)); }
    return new THREE.CatmullRomCurve3(pts);
  }, [lean]);
  const tg = useMemo(() => new THREE.TubeGeometry(trunk, 20, 0.2, 8, false), [trunk]);
  const top = trunk.getPoint(1);
  const frond = useMemo(() => {
    const g = new THREE.PlaneGeometry(3.4, 0.7, 10, 1);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) + 1.7; pos.setX(i, x); pos.setY(i, pos.getY(i) * (1 - x / 3.6) - (x * x) * 0.09); }
    g.computeVertexNormals();
    return g;
  }, []);
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3A8A34", side: THREE.DoubleSide, roughness: 0.8 }), []);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh geometry={tg} material={mat("#8A6A44", { rough: 0.9 })} castShadow />
      <group position={[top.x, top.y, top.z]}>
        {Array.from({ length: 9 }, (_, k) => <mesh key={k} geometry={frond} material={leaf} rotation={[Math.sin(f * 0.05 + k + seed) * 0.08 + 0.3, (k / 9) * Math.PI * 2, -0.15]} castShadow />)}
        {[0, 1, 2].map((k) => <mesh key={k} position={[Math.cos(k * 2) * 0.22, -0.25, Math.sin(k * 2) * 0.22]} material={mat("#6A4A24")}><sphereGeometry args={[0.16, 10, 8]} /></mesh>)}
      </group>
    </group>
  );
};
export const Nassau3: React.FC<{ porch?: boolean }> = ({ porch = false }) => {
  const sand = useSpeckle("#EAD4A0", ["#F4E2B8", "#D8BE88", "#C8AE78"], 6, 30, 30);
  const sandM = useMemo(() => new THREE.MeshStandardMaterial({ map: sand, roughness: 1 }), [sand]);
  const beach = useMemo(() => {
    const g = new THREE.PlaneGeometry(220, 120, 160, 90); g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, sandY(pos.getX(i), pos.getZ(i) - 40));
    g.computeVertexNormals(); return g;
  }, []);
  const fort = stoneMat({ base: "#E8DCC0", rows: 5, seed: 41, vary: 0.12 }, 1.4);
  const palms = useMemo(() => { const r = rng(17); return Array.from({ length: 16 }, () => [-60 + r() * 120, -20 - r() * 30, 0.8 + r() * 0.5, 0.15 + r() * 0.3, r() * 6]); }, []);
  return (
    <group>
      <SeaMood mood="tropic" shadowAt={[0, 0, 4]} shadowSize={16} />
      <mesh geometry={beach} position={[0, 0, -40]} material={sandM} receiveShadow />
      {palms.map(([x, z, s, l, ry], i) => <Palm3 key={i} p={[x, sandY(x, z) - 0.2, z]} s={s} lean={l} ry={ry} seed={i} />)}
      <Palm3 p={[-7, sandY(-7, -3) - 0.2, -3]} s={1.1} lean={0.35} ry={0.4} seed={3} />
      <Palm3 p={[7.5, sandY(7.5, -2) - 0.2, -2]} s={1.2} lean={0.3} ry={2.6} seed={5} />
      {/* little fort with the English flag */}
      <group position={[24, 0, -24]}>
        <SBox p={[0, 2, 0]} size={[16, 4, 10]} m={fort} />
        <Inst geo={bg(0.9, 0.9, 0.6)} m={fort} items={Array.from({ length: 9 }, (_, i) => [-7.2 + i * 1.8, 4.45, 5, 0])} />
        <mesh position={[0, 7, 0]} material={mat("#2A2420")}><cylinderGeometry args={[0.06, 0.08, 6, 8]} /></mesh>
        <mesh position={[0.9, 9.3, 0]}><planeGeometry args={[1.8, 1.2]} /><meshStandardMaterial map={flagTex("english")} side={THREE.DoubleSide} /></mesh>
      </group>
      {/* the governor's house with a columned porch */}
      {porch && (
        <group position={[0, 0.4, -6]}>
          <mesh position={[0, 0.15, 1.5]} material={mat("#C8B898", { rough: 0.8 })} receiveShadow><boxGeometry args={[12, 0.3, 4]} /></mesh>
          <mesh position={[0, 2.5, -1]} material={mat("#F4EEE2", { rough: 0.9 })} castShadow receiveShadow><boxGeometry args={[12, 5, 1]} /></mesh>
          {[-4.5, -1.5, 1.5, 4.5].map((x) => <mesh key={x} position={[x, 2.4, 3.2]} material={mat("#FBF8F0", { rough: 0.6 })} castShadow><cylinderGeometry args={[0.2, 0.24, 4.2, 16]} /></mesh>)}
          <mesh position={[0, 4.7, 1.2]} material={mat("#C8703A", { rough: 0.8 })} castShadow><boxGeometry args={[12.6, 0.3, 5.2]} /></mesh>
          {[-3, 3].map((x) => <group key={x}><mesh position={[x, 2.4, -0.48]} material={mat("#5AA0C8", { rough: 0.3 })}><boxGeometry args={[1.4, 2, 0.05]} /></mesh>{[-1, 1].map((sd) => <mesh key={sd} position={[x + sd * 1.0, 2.4, -0.45]} material={mat("#2E7A4A")}><boxGeometry args={[0.6, 2.1, 0.06]} /></mesh>)}</group>)}
          <mesh position={[0, 1.6, -0.48]} material={mat("#5A3418")}><boxGeometry args={[1.4, 2.8, 0.06]} /></mesh>
        </group>
      )}
      {/* the Fancy at anchor offshore */}
      <Carrack p={[-18, 0.1, 30]} ry={0.6} s={0.7} sails={false} livery="fancy" flagTex={flagTex("jolly")} sea={[0.25, 0.6]} wake={false} />
    </group>
  );
};

/* ------------------------------ foggy dock ------------------------------ */
export const FogDock3: React.FC = () => {
  const f = useCurrentFrame();
  const planks = usePlanks("#8A7460", "#3A2E24", 10, [4, 1]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.9 }), [planks]);
  const fog = useMemo(() => { const r = rng(4); return Array.from({ length: 26 }, () => [(r() - 0.5) * 30, 0.4 + r() * 3, -2 - r() * 26, 4 + r() * 6, r()]); }, []);
  return (
    <group>
      <SeaMood mood="fog" shadowAt={[0, 1, 0]} shadowSize={8} rough={0.2} size={200} />
      <SBox p={[0, 0.9, 2]} size={[4, 0.25, 22]} m={m} />
      {Array.from({ length: 8 }, (_, i) => [-1.9, 1.9].map((x) => <mesh key={`${i}${x}`} position={[x, 0.4, -8 + i * 3]} material={mat("#4A3A2E", { rough: 0.9 })} castShadow><cylinderGeometry args={[0.16, 0.18, 2.2, 10]} /></mesh>))}
      <Lantern3 p={[1.9, 2.0, -1]} light={2.6} seed={5} />
      <mesh position={[1.9, 1.3, -1]} material={mat("#4A3A2E")}><cylinderGeometry args={[0.05, 0.05, 1.4, 6]} /></mesh>
      <Carrack p={[14, 0.1, -26]} ry={-0.7} s={0.6} sails={false} livery="fancy" flagTex={flagTex("english")} sea={[0.2, 0.5]} wake={false} />
      {fog.map(([x, y, z, s, ph], i) => <sprite key={i} position={[x + Math.sin(f * 0.01 + ph * 6) * 2 + f * 0.01, y, z]} scale={[s * 2, s, 1]}><spriteMaterial map={softTex()} color="#B8C0CC" transparent opacity={0.42} depthWrite={false} /></sprite>)}
    </group>
  );
};
export const _s = { worldCyl, inkBack };
