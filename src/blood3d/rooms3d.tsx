import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { ArchWall } from "../castle/stone";
import { Chandelier } from "../eiffel/sets";
import { Beam, useCarpet, usePanels, usePlaster, useSpeckle } from "../mail/look";
import { rng, shade, useCanvasTexture, usePlanks } from "../three/common";
import { Sky } from "../three/sea";
import { bg, Candle3, Fire, Inst, lionBannerTex, SBox, Spot, stoneMat, Torch3, Tree, worldCyl } from "./kit3d";
import { CrownSE, Orb3, Sceptre3, Sparkles3 } from "./props3d";
import { inkBack, mat, V3 } from "./rig";

/* ======================================================================== *
 *  Interiors and the Irish estate for the Blood Short: the Jewel House in   *
 *  the Martin Tower, the Edwards family parlour, a Tower cell, the Whitehall *
 *  throne room, and Blood's land in Ireland. Floors at y = 0, metres.       *
 * ======================================================================== */

const DUNGEON = { base: "#8E8272", rows: 6, seed: 61, vary: 0.22 };
const FLAGS = { base: "#7E7466", rows: 4, seed: 62, flag: true, vary: 0.24 };

/** a box-room: floor, ceiling and four walls facing inward (front wall optional) */
const Room: React.FC<{ w: number; d: number; h: number; wall: THREE.Material; floor: THREE.Material; ceil?: THREE.Material; front?: boolean; t?: number; noLeft?: boolean; noBack?: boolean }> = ({ w, d, h, wall, floor, ceil, front = false, t = 0.5, noLeft = false, noBack = false }) => (
  <group>
    <SBox p={[0, -0.25, 0]} size={[w + 2 * t, 0.5, d + 2 * t]} m={floor} />
    {ceil && <SBox p={[0, h + 0.25, 0]} size={[w + 2 * t, 0.5, d + 2 * t]} m={ceil} />}
    {!noBack && <SBox p={[0, h / 2, -d / 2 - t / 2]} size={[w + 2 * t, h, t]} m={wall} />}
    {!noLeft && <SBox p={[-w / 2 - t / 2, h / 2, 0]} size={[t, h, d]} m={wall} />}
    <SBox p={[w / 2 + t / 2, h / 2, 0]} size={[t, h, d]} m={wall} />
    {front && <SBox p={[0, h / 2, d / 2 + t / 2]} size={[w + 2 * t, h, t]} m={wall} />}
  </group>
);

/** iron grille (bars + crossbars), hinged on its left edge; w x h */
const Grille: React.FC<{ p: V3; w: number; h: number; open?: number }> = ({ p, w, h, open = 0 }) => {
  const iron = mat("#22202A", { metal: 0.6, rough: 0.45 });
  return (
    <group position={p} rotation={[0, -open * 1.9, 0]}>
      <group position={[w / 2, 0, 0]}>
        {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / 9), h / 2, 0]} material={iron} castShadow><boxGeometry args={[0.05, h, 0.05]} /></mesh>)}
        {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[0, 0.1 + i * (h / 5.4), 0]} material={iron} castShadow><boxGeometry args={[w, 0.05, 0.06]} /></mesh>)}
        {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-w / 2 + (i + 0.5) * (w / 9), h + 0.08, 0]} material={iron}><coneGeometry args={[0.04, 0.16, 4]} /></mesh>)}
      </group>
    </group>
  );
};
/** heavy wooden door, hinged on its left edge, faces +z */
export const Door3: React.FC<{ p: V3; ry?: number; w?: number; h?: number; open?: number; back?: boolean }> = ({ p, ry = 0, w = 1.3, h = 2.4, open = 0, back = true }) => {
  const planks = usePlanks("#7A4A26", "#3A2210", 5, [1, 1]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 }), [planks]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {back && <mesh position={[0, h / 2, -0.02]} material={mat("#120C0A")}><boxGeometry args={[w + 0.06, h + 0.04, 0.1]} /></mesh>}
      <group position={[-w / 2, 0, 0.06]} rotation={[0, -open * 1.6, 0]}>
        <group position={[w / 2, 0, 0]}>
          <mesh position={[0, h / 2, 0]} rotation={[0, 0, Math.PI / 2]} material={m} castShadow><boxGeometry args={[h, w, 0.08]} /></mesh>
          {[0.25, 0.75].map((q) => <mesh key={q} position={[0, h * q, 0.05]} material={mat("#2A2A30", { metal: 0.6, rough: 0.4 })}><boxGeometry args={[w, 0.09, 0.02]} /></mesh>)}
          <mesh position={[w * 0.35, h * 0.5, 0.07]} rotation={[0, 0, 0]} material={mat("#2A2A30", { metal: 0.6, rough: 0.4 })}><torusGeometry args={[0.06, 0.012, 6, 14]} /></mesh>
        </group>
      </group>
    </group>
  );
};
export const Crate3: React.FC<{ p: V3; s?: number; ry?: number }> = ({ p, s = 1, ry = 0 }) => {
  const planks = usePlanks("#B08048", "#5A3A1E", 4, [1, 1]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.85 }), [planks]);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh position={[0, 0.3, 0]} material={m} castShadow receiveShadow><boxGeometry args={[0.7, 0.6, 0.6]} /></mesh>
      <mesh position={[0, 0.3, 0]} material={inkBack} scale={[1.03, 1.03, 1.03]}><boxGeometry args={[0.7, 0.6, 0.6]} /></mesh>
      {[0.03, 0.57].map((y) => <mesh key={y} position={[0, y, 0]} material={mat("#7A5428")}><boxGeometry args={[0.72, 0.06, 0.62]} /></mesh>)}
    </group>
  );
};

/* ======================================================================== */
/*  Jewel House (Martin Tower basement)                                      */
/* ======================================================================== */
export const JEWEL = { crown: [0, 1.18, -4.35] as V3, orb: [-0.75, 1.2, -4.3] as V3, sceptre: [0.85, 1.46, -4.35] as V3, door: [-4, 0, 1.2] as V3 };
export const JewelHouse3: React.FC<{ grille?: number; jewels?: boolean; door?: number; shadowFocus?: V3 }> = ({ grille = 0, jewels = true, door = 0 }) => {
  const f = useCurrentFrame();
  const wall = stoneMat(DUNGEON, 1.4, 0.9);
  const floor = stoneMat(FLAGS, 2.2, 0.85);
  const velvet = mat("#8A1024", { rough: 0.95 });
  return (
    <group>
      <color attach="background" args={["#0E0A0C"]} />
      <Room w={8} d={7} h={3.8} wall={wall} floor={floor} noLeft noBack />
      <ArchWall p={[-4.25, 0, 0]} ry={Math.PI / 2} w={7} h={3.8} t={0.5} holes={[{ x: -1.2, w: 1.4, spring: 1.75 }]} mat={wall} />
      {/* barrel vault */}
      <mesh position={[0, 3.8, 0]} rotation={[0, 0, Math.PI / 2]} material={wall} receiveShadow>
        <cylinderGeometry args={[3.5, 3.5, 8.6, 24, 1, true, 0, Math.PI]} />
      </mesh>
      <mesh position={[0, 3.8, 0]} rotation={[0, 0, Math.PI / 2]} material={new THREE.MeshStandardMaterial({ map: (wall as THREE.MeshStandardMaterial).map, side: THREE.BackSide, roughness: 0.9 })}>
        <cylinderGeometry args={[3.5, 3.5, 8.6, 24, 1, true, 0, Math.PI]} />
      </mesh>
      {/* back wall with the deep alcove for the regalia */}
      <ArchWall p={[0, 0, -3.5]} w={8.6} h={7.4} t={0.4} holes={[{ x: 0, w: 3.2, spring: 2.4, y0: 0.0 }]} mat={wall} trim={stoneMat({ ...DUNGEON, base: "#A89C88", seed: 63 }, 1.2)} />
      <SBox p={[0, 2, -5.2]} size={[3.6, 4, 0.4]} m={wall} />
      <SBox p={[-1.8, 2, -4.4]} size={[0.3, 4, 1.6]} m={wall} />
      <SBox p={[1.8, 2, -4.4]} size={[0.3, 4, 1.6]} m={wall} />
      {/* tiered velvet shelf */}
      <mesh position={[0, 0.45, -4.4]} material={velvet} castShadow receiveShadow><boxGeometry args={[3.0, 0.9, 1.2]} /></mesh>
      <mesh position={[0, 1.0, -4.65]} material={velvet} castShadow receiveShadow><boxGeometry args={[3.0, 0.2, 0.7]} /></mesh>
      <mesh position={[0, 0.9, -3.82]} material={mat("#E0B040", { metal: 0.7, rough: 0.35 })}><boxGeometry args={[3.02, 0.05, 0.05]} /></mesh>
      {/* drapes behind */}
      {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[-1.5 + i * 0.375, 2.3, -4.98]} material={mat(i % 2 ? "#7A0C1E" : "#9A1428", { rough: 0.95 })}><cylinderGeometry args={[0.2, 0.2, 2.8, 10, 1, false, 0, Math.PI]} /></mesh>)}
      {jewels && (
        <group>
          <mesh position={[0, 1.13, -4.35]} material={mat("#5A0A16", { rough: 0.9 })}><boxGeometry args={[0.5, 0.06, 0.4]} /></mesh>
          <group position={JEWEL.crown}><CrownSE s={1.25} /></group>
          <group position={JEWEL.orb}><mesh position={[0, -0.08, 0]} material={mat("#5A0A16")}><cylinderGeometry args={[0.1, 0.12, 0.05, 16]} /></mesh><Orb3 s={1.1} /></group>
          <group position={JEWEL.sceptre} rotation={[0.25, 0, -0.06]}><Sceptre3 s={0.75} /></group>
          <Sparkles3 at={[0, 1.4, -4.2]} r={0.9} n={14} size={0.14} seed={3} />
          <pointLight position={[0, 2.0, -3.6]} color="#FFD27A" intensity={2.6} distance={4} decay={1.6} />
        </group>
      )}
      {/* the iron grille in the alcove arch */}
      <Grille p={[-1.6, 0, -3.25]} w={3.2} h={3.6} open={grille} />
      {/* torches */}
      <Torch3 p={[-3.98, 2.1, -1.8]} ry={Math.PI / 2} light={3.4} seed={1} />
      <Torch3 p={[3.98, 2.1, -1.8]} ry={-Math.PI / 2} light={3.4} seed={3} />
      <Torch3 p={[3.98, 2.1, 1.8]} ry={-Math.PI / 2} light={2.6} seed={5} />
      {/* door on the left wall */}
      <Door3 p={[JEWEL.door[0] + 0.05, 0, JEWEL.door[2] + 0.02]} ry={Math.PI / 2} w={1.3} h={2.3} open={door} back={false} />
      {/* clutter */}
      <Crate3 p={[2.6, 0, -2.4]} ry={0.3} />
      <group position={[3.2, 0, 0.8]}>
        <mesh position={[0, 0.45, 0]} material={mat("#8A5A30")} castShadow><cylinderGeometry args={[0.35, 0.35, 0.9, 14]} /></mesh>
        {[0.15, 0.75].map((y) => <mesh key={y} position={[0, y, 0]} material={mat("#3A3A40", { metal: 0.5 })}><cylinderGeometry args={[0.37, 0.37, 0.06, 14]} /></mesh>)}
      </group>
      {/* iron-bound chest */}
      <group position={[-2.8, 0, -2.6]} rotation={[0, 0.4, 0]}>
        <mesh position={[0, 0.3, 0]} material={mat("#6A4424")} castShadow><boxGeometry args={[1.0, 0.6, 0.6]} /></mesh>
        <mesh position={[0, 0.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#6A4424")} castShadow><cylinderGeometry args={[0.3, 0.3, 1.0, 14, 1, false, 0, Math.PI]} /></mesh>
        {[-0.35, 0.35].map((x) => <mesh key={x} position={[x, 0.45, 0]} material={mat("#2A2A30", { metal: 0.6 })}><boxGeometry args={[0.06, 0.92, 0.64]} /></mesh>)}
      </group>
      {/* drifting dust in the torchlight */}
      {Array.from({ length: 40 }, (_, i) => { const r = rng(i + 5); const x = (r() - 0.5) * 7, z = (r() - 0.5) * 6, y = ((r() * 3 + f * 0.003 * (0.5 + r())) % 3.2) + 0.2; return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.008, 4, 3]} /><meshBasicMaterial color="#FFE2B0" transparent opacity={0.5} /></mesh>; })}
      <hemisphereLight args={["#6A5A7A", "#2A1A14", 0.35]} />
    </group>
  );
};

/* ======================================================================== */
/*  The Edwards family parlour                                               */
/* ======================================================================== */
const portraitTex = () => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 320;
  const x = c.getContext("2d")!;
  x.fillStyle = "#2A3A2E"; x.fillRect(0, 0, 256, 320);
  x.fillStyle = "#1E1614"; for (let k = 0; k < 6; k++) { x.beginPath(); x.arc(78 + (k % 2) * 100, 110 + Math.floor(k / 2) * 40, 26, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = "#F4EEE4"; x.beginPath(); x.arc(128, 120, 54, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#1E1614"; x.beginPath(); x.arc(108, 112, 5, 0, Math.PI * 2); x.arc(148, 112, 5, 0, Math.PI * 2); x.fill();
  x.strokeStyle = "#1E1614"; x.lineWidth = 4; x.beginPath(); x.moveTo(112, 140); x.quadraticCurveTo(128, 134, 144, 140); x.stroke();
  x.fillStyle = "#9A1A24"; x.beginPath(); x.moveTo(50, 320); x.quadraticCurveTo(60, 190, 128, 180); x.quadraticCurveTo(196, 190, 206, 320); x.fill();
  x.fillStyle = "#F2C440"; x.beginPath(); x.moveTo(90, 72); x.lineTo(96, 40); x.lineTo(112, 60); x.lineTo(128, 34); x.lineTo(144, 60); x.lineTo(160, 40); x.lineTo(166, 72); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const Parlour3: React.FC = () => {
  const panels = usePanels(4, 1, "#7A4426");
  const plaster = usePlaster(3, 2, "#E2CDA4");
  const planks = usePlanks("#9A6A3E", "#5A3A1E", 10, [3, 3]);
  const carpet = useCarpet(1, 1, "#8A1A24", "#E0B040");
  const ms = useMemo(() => ({
    panel: new THREE.MeshStandardMaterial({ map: panels, roughness: 0.75 }),
    plaster: new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.95 }),
    floor: new THREE.MeshStandardMaterial({ map: planks, roughness: 0.7 }),
    carpet: new THREE.MeshStandardMaterial({ map: carpet, roughness: 0.95 }),
  }), [panels, plaster, planks, carpet]);
  const port = useMemo(portraitTex, []);
  const leaded = useCanvasTexture(256, 384, (x) => {
    x.fillStyle = "#BFE0F2"; x.fillRect(0, 0, 256, 384);
    x.strokeStyle = "#3A3440"; x.lineWidth = 5;
    for (let k = -6; k < 12; k++) { x.beginPath(); x.moveTo(k * 40, 0); x.lineTo(k * 40 + 384, 384); x.stroke(); x.beginPath(); x.moveTo(k * 40, 384); x.lineTo(k * 40 + 384, 0); x.stroke(); }
  }, []);
  const W = 8, D = 6, H = 3.3;
  return (
    <group>
      <color attach="background" args={["#1A1210"]} />
      <SBox p={[0, -0.25, 0]} size={[W + 1, 0.5, D + 1]} m={ms.floor} />
      <SBox p={[0, H + 0.2, 0]} size={[W + 1, 0.4, D + 1]} m={mat("#5A3A22")} />
      {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[-W / 2 + (i + 0.5) * (W / 5), H - 0.1, 0]} material={mat("#4A2E18")} castShadow><boxGeometry args={[0.22, 0.24, D]} /></mesh>)}
      {/* walls: panelling below a plaster upper wall */}
      {([[0, -D / 2 - 0.2, W + 1, 0], [-W / 2 - 0.2, 0, D, Math.PI / 2], [W / 2 + 0.2, 0, D, -Math.PI / 2]] as number[][]).map(([x, z, len, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.65, 0]} material={ms.panel} receiveShadow><boxGeometry args={[len, 1.3, 0.4]} /></mesh>
          <mesh position={[0, 1.3 + (H - 1.3) / 2, 0]} material={ms.plaster} receiveShadow><boxGeometry args={[len, H - 1.3, 0.4]} /></mesh>
          <mesh position={[0, 1.32, 0.22]} material={mat("#5A3418")}><boxGeometry args={[len, 0.08, 0.06]} /></mesh>
        </group>
      ))}
      {/* leaded window with afternoon light */}
      <group position={[2.2, 1.3, -D / 2 + 0.01]}>
        <mesh position={[0, 0.85, 0]}><planeGeometry args={[1.2, 1.7]} /><meshBasicMaterial map={leaded} toneMapped={false} /></mesh>
        <mesh position={[0, 0.85, -0.03]} material={mat("#6A4424")}><boxGeometry args={[1.42, 1.92, 0.08]} /></mesh>
        <mesh position={[0, -0.05, 0.1]} material={mat("#6A4424")}><boxGeometry args={[1.6, 0.08, 0.25]} /></mesh>
      </group>
      <Beam from={[2.2, 2.2, -2.9]} dir={[-0.35, -0.75, 0.7]} len={4.2} w={1.3} h={1.6} color="#FFE2B0" opacity={0.16} />
      <Spot p={[2.6, 3.0, -3.6]} at={[0.5, 0, 0.8]} angle={0.5} penumbra={0.8} intensity={14} distance={10} color="#FFE2B0" />
      {/* portrait of the King */}
      <group position={[-1.6, 2.1, -D / 2 + 0.02]}>
        <mesh material={mat("#C8A040", { metal: 0.6, rough: 0.4 })}><boxGeometry args={[0.9, 1.1, 0.06]} /></mesh>
        <mesh position={[0, 0, 0.035]}><planeGeometry args={[0.74, 0.94]} /><meshStandardMaterial map={port} roughness={0.8} /></mesh>
      </group>
      {/* fireplace on the left wall */}
      <group position={[-W / 2 + 0.2, 0, 0.6]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.8, 0.1]} material={stoneMat({ base: "#B8AC98", rows: 5, seed: 64 }, 0.8)} castShadow><boxGeometry args={[1.8, 1.6, 0.5]} /></mesh>
        <mesh position={[0, 1.65, 0.15]} material={mat("#8A7E6E")} castShadow><boxGeometry args={[2.1, 0.12, 0.65]} /></mesh>
        <mesh position={[0, 0.55, 0.36]} material={mat("#120C0A")}><boxGeometry args={[1.0, 1.0, 0.02]} /></mesh>
        <Fire p={[0, 0.1, 0.32]} s={0.75} n={6} light={5} />
        <Candle3 p={[-0.7, 1.71, 0.2]} seed={1} light={0.8} />
        <Candle3 p={[0.7, 1.71, 0.2]} seed={2} light={0.8} />
      </group>
      {/* rug, table, chairs */}
      <mesh position={[0, 0.012, 0.7]} rotation={[-Math.PI / 2, 0, 0]} material={ms.carpet} receiveShadow><planeGeometry args={[3.6, 2.6]} /></mesh>
      <group position={[0, 0, 0.6]}>
        <mesh position={[0, 0.76, 0]} material={mat("#6A3E1E")} castShadow receiveShadow><boxGeometry args={[1.6, 0.06, 0.9]} /></mesh>
        <mesh position={[0, 0.77, 0]} material={mat("#FBF6EC", { rough: 0.9 })} castShadow><boxGeometry args={[1.7, 0.02, 1.0]} /></mesh>
        {[[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].map(([x, z], i) => <mesh key={i} position={[x, 0.37, z]} material={mat("#5A3418")} castShadow><boxGeometry args={[0.07, 0.74, 0.07]} /></mesh>)}
        <mesh position={[-0.3, 0.88, 0.05]} material={mat("#3A6A3A", { rough: 0.3 })} castShadow><cylinderGeometry args={[0.06, 0.09, 0.2, 14]} /></mesh>
        {[0.15, 0.45].map((x) => <mesh key={x} position={[x, 0.83, -0.1]} material={mat("#C8C8D0", { metal: 0.8, rough: 0.3 })} castShadow><cylinderGeometry args={[0.04, 0.03, 0.1, 12]} /></mesh>)}
        <Candle3 p={[0.0, 0.79, -0.25]} seed={3} light={0.7} />
      </group>
      <hemisphereLight args={["#FFE8C8", "#5A3A22", 0.5]} />
    </group>
  );
};

/* ======================================================================== */
/*  A cell in the Tower                                                       */
/* ======================================================================== */
export const Cell3: React.FC = () => {
  const wall = stoneMat({ ...DUNGEON, base: "#7A7062", seed: 71 }, 1.3, 0.92);
  const floor = stoneMat({ ...FLAGS, base: "#6A6256", seed: 72 }, 2, 0.9);
  const straw = useMemo(() => { const r = rng(9); return Array.from({ length: 140 }, () => [0.4 + r() * 1.8, 0.02, -1.6 + r() * 1.6, r() * Math.PI, 1, 1, 1]); }, []);
  return (
    <group>
      <color attach="background" args={["#0C0A0C"]} />
      <Room w={5} d={5} h={3.6} wall={wall} floor={floor} ceil={wall} />
      {/* high barred window + beam */}
      <group position={[0.8, 2.5, -2.49]}>
        <mesh material={mat("#C8E0F0", { emissive: "#BFE0FF", ei: 1.2 })}><planeGeometry args={[0.9, 0.6]} /></mesh>
        {[-0.3, -0.1, 0.1, 0.3].map((x) => <mesh key={x} position={[x, 0, 0.04]} material={mat("#2A2830", { metal: 0.6 })}><boxGeometry args={[0.05, 0.62, 0.05]} /></mesh>)}
      </group>
      <Beam from={[0.8, 2.6, -2.5]} dir={[0, -0.7, 0.75]} len={3.6} w={0.9} h={0.6} color="#DDEEFF" opacity={0.22} />
      <Spot p={[0.8, 2.6, -2.6]} at={[0.2, 0, 0.6]} angle={0.4} penumbra={0.6} intensity={18} distance={8} color="#DDEEFF" />
      {/* straw, bench, bucket, chains */}
      <Inst geo={bg(0.4, 0.02, 0.02)} m={mat("#D8B860", { rough: 0.9 })} items={straw} shadow={false} />
      <mesh position={[-1.7, 0.45, -1.8]} material={mat("#6A4424")} castShadow receiveShadow><boxGeometry args={[1.4, 0.1, 0.6]} /></mesh>
      {[-2.3, -1.1].map((x) => <mesh key={x} position={[x, 0.2, -1.8]} material={mat("#5A3418")}><boxGeometry args={[0.08, 0.4, 0.5]} /></mesh>)}
      <group position={[1.9, 0, 1.0]}>
        <mesh position={[0, 0.22, 0]} material={mat("#7A5A3A")} castShadow><cylinderGeometry args={[0.2, 0.17, 0.44, 14]} /></mesh>
        {[0.1, 0.34].map((y) => <mesh key={y} position={[0, y, 0]} material={mat("#3A3A40")}><cylinderGeometry args={[0.205, 0.205, 0.04, 14]} /></mesh>)}
      </group>
      {[-1.4, -0.4].map((x) => <group key={x} position={[x, 1.9, -2.45]}>{Array.from({ length: 6 }, (_, k) => <mesh key={k} position={[0, -k * 0.11, 0.04]} rotation={[0, k % 2 ? Math.PI / 2 : 0, 0]} material={mat("#4A4A52", { metal: 0.7, rough: 0.4 })}><torusGeometry args={[0.04, 0.012, 6, 12]} /></mesh>)}</group>)}
      {/* cell door bars across the front */}
      {Array.from({ length: 11 }, (_, i) => <mesh key={i} position={[-2.5 + i * 0.5, 1.8, 2.5]} material={mat("#24222A", { metal: 0.6, rough: 0.4 })} castShadow><cylinderGeometry args={[0.035, 0.035, 3.6, 8]} /></mesh>)}
      {[0.4, 3.2].map((y) => <mesh key={y} position={[0, y, 2.5]} material={mat("#24222A", { metal: 0.6, rough: 0.4 })}><boxGeometry args={[5, 0.08, 0.08]} /></mesh>)}
      <hemisphereLight args={["#5A6A8A", "#1A1414", 0.4]} />
    </group>
  );
};

/* ======================================================================== */
/*  Whitehall throne room                                                    */
/* ======================================================================== */
export const THRONE: V3 = [0, 0.75, -15.45];
const armsTex = () => {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 640;
  const x = c.getContext("2d")!;
  x.fillStyle = "#9A1428"; x.fillRect(0, 0, 512, 640);
  x.strokeStyle = "#E0B040"; x.lineWidth = 12; x.strokeRect(20, 20, 472, 600);
  x.save(); x.translate(256, 300);
  const shield = new Path2D("M -150 -170 L 150 -170 L 150 30 Q 150 160 0 210 Q -150 160 -150 30 Z");
  x.fillStyle = "#E0B040"; x.fill(shield);
  x.save(); x.clip(shield);
  x.fillStyle = "#C8202A"; x.fillRect(-150, -170, 150, 190); x.fillRect(0, 20, 150, 200);
  x.fillStyle = "#2A4AA8"; x.fillRect(0, -170, 150, 190); x.fillRect(-150, 20, 150, 200);
  x.restore();
  x.lineWidth = 8; x.strokeStyle = "#171314"; x.stroke(shield);
  x.fillStyle = "#F2C440";
  for (const [lx, ly] of [[-75, -75], [75, 120]]) { x.beginPath(); x.ellipse(lx, ly, 52, 18, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(lx - 40, ly - 12, 16, 0, Math.PI * 2); x.fill(); }
  x.beginPath(); x.moveTo(-60, -250); x.lineTo(-70, -200); x.lineTo(70, -200); x.lineTo(60, -250); x.lineTo(30, -220); x.lineTo(0, -262); x.lineTo(-30, -220); x.closePath(); x.fill();
  x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
export const ThroneRoom3: React.FC = () => {
  const checker = useCanvasTexture(512, 512, (x) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? "#2E2A34" : "#F2ECE0"; x.fillRect(i * 256, j * 256, 256, 256); }
    x.strokeStyle = "rgba(120,100,80,0.25)"; x.lineWidth = 2; const r = rng(4);
    for (let v = 0; v < 14; v++) { x.beginPath(); let px = r() * 512, py = r() * 512; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 90; py += (r() - 0.5) * 90; x.lineTo(px, py); } x.stroke(); }
  }, []);
  const floorM = useMemo(() => { const t = checker.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 13); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.25, metalness: 0.05 }); }, [checker]);
  const plaster = usePlaster(4, 3, "#EADCBE");
  const wallM = useMemo(() => new THREE.MeshStandardMaterial({ map: plaster, roughness: 0.9 }), [plaster]);
  const arms = useMemo(armsTex, []);
  const gold = mat("#E0B040", { metal: 0.75, rough: 0.3 });
  const velvet = mat("#A8142A", { rough: 0.95 });
  const W = 12, z0 = -18, z1 = 8, H = 9;
  return (
    <group>
      <color attach="background" args={["#2A1C18"]} />
      <mesh position={[0, 0, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]} material={floorM} receiveShadow><planeGeometry args={[W, z1 - z0]} /></mesh>
      <mesh position={[0, H, (z0 + z1) / 2]} rotation={[Math.PI / 2, 0, 0]} material={mat("#C8A060", { rough: 0.8 })}><planeGeometry args={[W, z1 - z0]} /></mesh>
      {/* ceiling beams (painted) */}
      {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[0, H - 0.3, z0 + 2 + i * 4.4]} material={mat("#8A6A30")}><boxGeometry args={[W, 0.6, 0.5]} /></mesh>)}
      <mesh position={[0, H / 2, z0 - 0.2]} material={wallM} receiveShadow><boxGeometry args={[W, H, 0.4]} /></mesh>
      <mesh position={[0, H / 2, z1 + 0.2]} material={wallM}><boxGeometry args={[W, H, 0.4]} /></mesh>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * (W / 2 + 0.2), H / 2, (z0 + z1) / 2]} material={wallM} receiveShadow><boxGeometry args={[0.4, H, z1 - z0]} /></mesh>
          {/* tall windows with light shafts */}
          {[-12, -5, 2].map((z, i) => (
            <group key={z}>
              <mesh position={[sd * (W / 2 - 0.01), 4.2, z]} rotation={[0, -sd * Math.PI / 2, 0]}><planeGeometry args={[1.8, 4.6]} /><meshBasicMaterial color="#DDF0FF" toneMapped={false} /></mesh>
              <mesh position={[sd * (W / 2 + 0.02), 4.2, z]} rotation={[0, -sd * Math.PI / 2, 0]} material={mat("#B89A5A")}><boxGeometry args={[2.1, 4.9, 0.1]} /></mesh>
              {sd === -1 && <Beam from={[sd * (W / 2), 5.5, z]} dir={[0.75, -0.62, 0.2]} len={9} w={1.6} h={3.4} color="#FFF2D6" opacity={0.12} />}
              {sd === -1 && i === 1 && <Spot p={[sd * (W / 2 + 0.5), 7, z]} at={[2, 0, z + 1.5]} angle={0.6} penumbra={0.7} intensity={40} distance={20} color="#FFF0D8" />}
            </group>
          ))}
          {/* gilded pillars */}
          {[-15, -9, -3, 3].map((z) => (
            <group key={z} position={[sd * (W / 2 - 0.8), 0, z]}>
              <mesh position={[0, H / 2, 0]} material={mat("#EDE2CC", { rough: 0.5 })} castShadow receiveShadow><cylinderGeometry args={[0.36, 0.4, H - 0.6, 20]} /></mesh>
              <mesh position={[0, 0.2, 0]} material={gold}><boxGeometry args={[1, 0.4, 1]} /></mesh>
              <mesh position={[0, H - 0.4, 0]} material={gold}><boxGeometry args={[0.95, 0.5, 0.95]} /></mesh>
            </group>
          ))}
          {/* red drapes beside the dais */}
          {Array.from({ length: 5 }, (_, k) => <mesh key={k} position={[sd * (3.6 + k * 0.32), 4.2, z0 + 0.4]} material={velvet}><cylinderGeometry args={[0.2, 0.26, 8.4, 10, 1, false, 0, Math.PI]} /></mesh>)}
        </group>
      ))}
      {/* red carpet runner up to the dais */}
      <mesh position={[0, 0.01, -3.5]} rotation={[-Math.PI / 2, 0, 0]} material={mat("#A8142A", { rough: 0.95 })} receiveShadow><planeGeometry args={[2.4, 22]} /></mesh>
      {[-1.15, 1.15].map((x) => <mesh key={x} position={[x, 0.012, -3.5]} rotation={[-Math.PI / 2, 0, 0]} material={gold}><planeGeometry args={[0.1, 22]} /></mesh>)}
      {/* dais (three steps) */}
      {[0, 1, 2].map((k) => <mesh key={k} position={[0, 0.125 + k * 0.25, -15.2 - k * 0.4]} material={mat(k % 2 ? "#E4D8C0" : "#D0C4AA", { rough: 0.6 })} castShadow receiveShadow><boxGeometry args={[6 - k * 0.8, 0.25, 3.6 - k * 0.8]} /></mesh>)}
      <mesh position={[0, 0.39, -13.8]} rotation={[-0.56, 0, 0]} material={mat("#A8142A", { rough: 0.95 })}><planeGeometry args={[2.4, 1.6]} /></mesh>
      {/* cloth of estate + canopy with the royal arms */}
      <mesh position={[0, 4.4, z0 + 0.25]}><planeGeometry args={[3.6, 4.5]} /><meshStandardMaterial map={arms} roughness={0.9} /></mesh>
      <mesh position={[0, 6.9, z0 + 1.2]} material={velvet} castShadow><boxGeometry args={[4.2, 0.5, 2.4]} /></mesh>
      <mesh position={[0, 6.62, z0 + 2.42]} material={gold}><boxGeometry args={[4.2, 0.08, 0.06]} /></mesh>
      {Array.from({ length: 14 }, (_, k) => <mesh key={k} position={[-2 + k * 0.31, 6.5, z0 + 2.42]} material={gold}><boxGeometry args={[0.05, 0.22, 0.03]} /></mesh>)}
      {/* the throne */}
      <group position={[THRONE[0], THRONE[1], THRONE[2] - 0.2]}>
        <mesh position={[0, 0.25, 0]} material={gold} castShadow><boxGeometry args={[1.1, 0.5, 0.9]} /></mesh>
        <mesh position={[0, 0.53, 0.05]} material={velvet} castShadow><boxGeometry args={[0.9, 0.12, 0.75]} /></mesh>
        <mesh position={[0, 1.3, -0.4]} material={gold} castShadow><boxGeometry args={[1.1, 1.6, 0.14]} /></mesh>
        <mesh position={[0, 1.25, -0.32]} material={velvet}><boxGeometry args={[0.8, 1.2, 0.04]} /></mesh>
        <mesh position={[0, 2.18, -0.4]} material={gold} castShadow><sphereGeometry args={[0.14, 14, 10]} /></mesh>
        {[-1, 1].map((sd) => <group key={sd}><mesh position={[sd * 0.55, 0.75, 0.02]} material={gold} castShadow><boxGeometry args={[0.14, 0.12, 0.85]} /></mesh><mesh position={[sd * 0.55, 0.62, 0.4]} material={gold}><sphereGeometry args={[0.09, 10, 8]} /></mesh></group>)}
      </group>
      {/* chandeliers */}
      <Chandelier p={[0, 6.6, -9]} s={1.0} />
      <Chandelier p={[0, 6.6, -1]} s={1.0} />
      <pointLight position={[0, 5.6, -9]} color="#FFD8A0" intensity={8} distance={14} decay={1.4} />
      <pointLight position={[0, 5.6, -1]} color="#FFD8A0" intensity={8} distance={14} decay={1.4} />
      <pointLight position={[0, 3.5, -12]} color="#FFC890" intensity={6} distance={9} decay={1.4} />
      <hemisphereLight args={["#FFF0DC", "#6A3A2A", 0.55]} />
    </group>
  );
};
/** King Charles spaniel, sitting; origin at the feet, faces +z */
export const Spaniel3: React.FC<{ p: V3; ry?: number; s?: number; seed?: number }> = ({ p, ry = 0, s = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const wag = Math.sin(f * 0.5 + seed) * 0.6;
  const tilt = Math.sin(f * 0.04 + seed) * 0.15;
  const white = mat("#FBF6EC", { rough: 0.9 }), tan = mat("#B8642E", { rough: 0.9 });
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s * 0.42}>
      <mesh position={[0, 0.32, -0.05]} scale={[0.8, 1, 1]} material={white} castShadow><sphereGeometry args={[0.3, 16, 12]} /></mesh>
      <mesh position={[0.1, 0.38, -0.12]} scale={[0.5, 0.7, 0.7]} material={tan}><sphereGeometry args={[0.3, 12, 10]} /></mesh>
      <group position={[0, 0.25, -0.33]} rotation={[0.9, wag, 0]}><mesh position={[0, 0.12, 0]} material={white}><cylinderGeometry args={[0.04, 0.02, 0.26, 6]} /></mesh></group>
      <group position={[0, 0.72, 0.08]} rotation={[0, 0, tilt]}>
        <mesh material={white} castShadow><sphereGeometry args={[0.22, 16, 12]} /></mesh>
        <mesh material={inkBack} scale={1.06}><sphereGeometry args={[0.22, 12, 10]} /></mesh>
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.2, -0.08, -0.02]} scale={[0.45, 1, 0.6]} material={tan} castShadow><sphereGeometry args={[0.18, 12, 10]} /></mesh>)}
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.08, 0.04, 0.19]} material={mat("#141012")}><sphereGeometry args={[0.035, 8, 6]} /></mesh>)}
        <mesh position={[0, -0.05, 0.22]} material={mat("#141012")}><sphereGeometry args={[0.04, 8, 6]} /></mesh>
      </group>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.1, 0.12, 0.15]} material={white}><cylinderGeometry args={[0.05, 0.05, 0.24, 8]} /></mesh>)}
    </group>
  );
};

/* ======================================================================== */
/*  Ireland: Blood's estate                                                  */
/* ======================================================================== */
const hillY = (x: number, z: number) => 7 * Math.sin(x * 0.009 + 1) * Math.cos(z * 0.008) + 3.2 * Math.sin(x * 0.022 + z * 0.016) + 0.5 * Math.sin(x * 0.05) * Math.sin(z * 0.045) - 2.4 * Math.max(0, 1 - Math.hypot(x, z) / 35);
export const irelandY = (x: number, z: number) => hillY(x, z) - hillY(0, 0) * Math.max(0, 1 - Math.hypot(x, z) / 40) * 0 ;
const hedgeGeo = new THREE.IcosahedronGeometry(1, 1);
const tuftGeo = new THREE.ConeGeometry(0.5, 1, 4);
const flowerGeo = new THREE.SphereGeometry(0.04, 6, 4);
export const Ireland3: React.FC = () => {
  const f = useCurrentFrame();
  const terrain = useMemo(() => {
    const g = new THREE.PlaneGeometry(1400, 1400, 280, 280);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    const fields = ["#6FA84A", "#83B856", "#5E9A40", "#9CC062", "#76AE4C", "#A8C46A", "#679E44"].map((h) => new THREE.Color(h));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = irelandY(x, z);
      pos.setY(i, y);
      // patchwork of fields (cells of ~55 m, slightly skewed), soft noise, darker hollows
      const cx = Math.floor((x + z * 0.18) / 55), cz = Math.floor((z - x * 0.12) / 48);
      const hsh = Math.abs(Math.sin(cx * 127.1 + cz * 311.7) * 43758.5453) % 1;
      const near = Math.max(0, 1 - Math.hypot(x, z) / 60);
      c.copy(fields[Math.floor(hsh * fields.length)]).lerp(fields[0], near * 0.7);
      const n = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 3) * Math.sin(z * 0.19 + x * 0.05);
      c.multiplyScalar(0.92 + n * 0.12 + y * 0.008);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const grassTex = useCanvasTexture(512, 512, (x) => {
    x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, 512, 512);
    const r = rng(8);
    for (let i = 0; i < 9000; i++) { const px = r() * 512, py = r() * 512, l = 4 + r() * 9; const v = 175 + Math.floor(r() * 80); x.strokeStyle = `rgb(${v - 30},${v},${v - 50})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 3, py - l); x.stroke(); }
  }, []);
  const grassMat = useMemo(() => { const t = grassTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(420, 420); t.anisotropy = 8; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: 0.95 }); }, [grassTex]);
  const hedges = useMemo(() => {
    const o: number[][] = []; const r = rng(44);
    for (let k = -7; k <= 7; k++) {
      for (let t = -520; t < 0; t += 2.6) { const x = k * 55 - t * 0.18 * 0 + (r() - 0.5), z = t; if (z > -45) continue; const xx = x - z * 0.18; o.push([xx, irelandY(xx, z) + 0.6, z, r() * 3, 1.4 + r() * 0.5, 0.9 + r() * 0.4, 1.4]); }
    }
    for (let k = -11; k <= -1; k++) {
      for (let t = -380; t < 380; t += 2.6) { const z = k * 48 + t * 0.12, x = t; if (z > -45) continue; o.push([x, irelandY(x, z) + 0.6, z, r() * 3, 1.4 + r() * 0.5, 0.9 + r() * 0.4, 1.4]); }
    }
    return o;
  }, []);
  const tufts = useMemo(() => { const r = rng(55); const o: number[][] = []; for (let i = 0; i < 2600; i++) { const a = r() * Math.PI * 2, d = 1 + Math.sqrt(r()) * 26; const x = Math.cos(a) * d, z = Math.sin(a) * d; const h = 0.12 + r() * 0.22; o.push([x, irelandY(x, z) + h / 2, z, r() * 3, h * 0.5, h, h * 0.5]); } return o; }, []);
  const flowers = useMemo(() => { const r = rng(66); return [0, 1, 2].map((k) => { const o: number[][] = []; for (let i = 0; i < 140; i++) { const a = r() * Math.PI * 2, d = 2 + Math.sqrt(r()) * 30; const x = Math.cos(a) * d, z = Math.sin(a) * d; o.push([x, irelandY(x, z) + 0.06, z, 0, 1, 1, 1]); } return o; }); }, []);
  const walls = useMemo(() => {
    const o: number[][] = [];
    const lines: [number, number, number, number][] = [[-120, 30, 140, 40], [-60, -40, -70, 120], [40, -60, 60, 140], [-140, 90, 160, 110]];
    for (const [x0, z0, x1, z1] of lines) {
      const n = Math.floor(Math.hypot(x1 - x0, z1 - z0) / 0.9);
      for (let i = 0; i < n; i++) { const t = i / n; const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; o.push([x, irelandY(x, z) + 0.35, z, Math.atan2(x1 - x0, z1 - z0) + (i % 3) * 0.2]); }
    }
    return o;
  }, []);
  const trees = useMemo(() => { const r = rng(31); const o: [number, number, number][] = []; for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 500, z = -60 - r() * 400; o.push([x, z, 0.9 + r() * 0.7]); } for (let i = 0; i < 20; i++) { const x = (r() - 0.5) * 120, z = 20 + r() * 80; if (Math.hypot(x, z - 10) > 25) o.push([x, z, 0.8 + r() * 0.5]); } return o; }, []);
  const wallStone = stoneMat({ base: "#A8A090", rows: 3, seed: 81 }, 1.2);
  const manorStone = stoneMat({ base: "#E4D8C2", rows: 8, seed: 83, vary: 0.1 }, 2.4);
  return (
    <group>
      <Sky top="#4E96E0" horizon="#DCEEF6" glow="#FFF6D0" glowX={0.25} radius={1600} clouds={0.42} />
      <fog attach="fog" args={["#D4E6EE", 90, 900]} />
      <mesh geometry={terrain} material={grassMat} receiveShadow castShadow />
      <Inst geo={hedgeGeo} m={mat("#3E7230", { rough: 0.95 })} items={hedges} />
      <Inst geo={tuftGeo} m={mat("#4E8A34", { rough: 0.95 })} items={tufts} shadow={false} />
      {flowers.map((it, k) => <Inst key={k} geo={flowerGeo} m={mat(["#FBF6EC", "#F2D040", "#E890B0"][k], { rough: 0.6 })} items={it} shadow={false} />)}
      <Inst geo={bg(0.9, 0.7, 0.7)} m={wallStone} items={walls} />
      {/* the manor house */}
      <group position={[0, irelandY(0, -26), -26]}>
        <SBox p={[0, 4, 0]} size={[22, 8, 10]} m={manorStone} />
        <mesh position={[0, 8, 0]} rotation={[Math.PI / 4, 0, 0]} scale={[22.6, 7.4, 7.4]} material={mat("#4E525E", { rough: 0.7 })} castShadow><boxGeometry args={[1, 1, 1]} /></mesh>
        {[-8, 8].map((x) => <group key={x}><SBox p={[x, 6, 5.6]} size={[5, 12, 2]} m={manorStone} /><mesh position={[x, 12, 5.6]} rotation={[0, 0, Math.PI / 4]} scale={[3.7, 3.7, 2.2]} material={mat("#4E525E")} castShadow><boxGeometry args={[1, 1, 1]} /></mesh></group>)}
        {[-6, 6].map((x) => <SBox key={x} p={[x, 11.5, -1]} size={[1.4, 4, 1.4]} m={stoneMat({ base: "#B8AC98", rows: 4, seed: 84 }, 1)} />)}
        {[-9.5, -4.5, 4.5, 9.5].map((x) => [2.2, 5.5].map((y) => <mesh key={`${x}${y}`} position={[x, y, 5.02]} material={mat("#3A5A8A", { rough: 0.2, metal: 0.3 })}><boxGeometry args={[1.4, 1.8, 0.1]} /></mesh>))}
        <mesh position={[0, 1.5, 5.05]} material={mat("#5A3418")}><boxGeometry args={[2, 3, 0.1]} /></mesh>
        {[-6, 6].map((x, i) => { const t = ((f * 0.02 + i * 0.5) % 1); return <mesh key={x} position={[x + t * 2, 14 + t * 5, -1]} scale={1 + t * 2}><sphereGeometry args={[0.6, 8, 6]} /><meshBasicMaterial color="#F4F0EA" transparent opacity={0.5 * (1 - t)} depthWrite={false} /></mesh>; })}
      </group>
      {trees.map(([x, z, s], i) => <Tree key={i} p={[x, irelandY(x, z), z]} s={s * 1.8} c={["#3E7A2E", "#4E8A36", "#5A9440", "#36702A"][i % 4]} />)}
      {/* rainbow arc over the hills */}
      <group position={[40, -10, -260]} rotation={[0, -0.25, 0]}>
        {["#E84040", "#F28A30", "#F2D040", "#5AB84E", "#4A86D8", "#7A5AC8"].map((c, i) => (
          <mesh key={c}><torusGeometry args={[170 - i * 5, 2.6, 6, 80, Math.PI]} /><meshBasicMaterial color={c} transparent opacity={0.45} toneMapped={false} depthWrite={false} fog={false} /></mesh>
        ))}
      </group>
    </group>
  );
};
/** fluffy Irish sheep, origin at the feet, faces +z */
export const Sheep3: React.FC<{ p: V3; ry?: number; s?: number; seed?: number }> = ({ p, ry = 0, s = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const chew = Math.sin(f * 0.3 + seed) * 0.02;
  const wool = mat("#FBF8F2", { rough: 1 }), face = mat("#2A2228", { rough: 0.7 });
  const puffs: V3[] = [[0, 0.62, 0], [0.18, 0.66, 0.18], [-0.18, 0.66, 0.18], [0.18, 0.66, -0.18], [-0.18, 0.66, -0.18], [0, 0.78, 0.05], [0, 0.6, -0.3], [0, 0.6, 0.3]];
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s * 0.8}>
      {puffs.map((q, i) => <mesh key={i} position={q} material={wool} castShadow><sphereGeometry args={[0.24, 12, 10]} /></mesh>)}
      <mesh position={[0, 0.66, 0]} material={inkBack} scale={[1.6, 1.2, 2.0]}><sphereGeometry args={[0.27, 12, 10]} /></mesh>
      <group position={[0, 0.72 + chew, 0.5]}>
        <mesh scale={[0.8, 1, 1.15]} material={face} castShadow><sphereGeometry args={[0.15, 12, 10]} /></mesh>
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.15, 0.05, -0.04]} rotation={[0, 0, sd * 1.2]} scale={[1, 0.4, 0.6]} material={face}><sphereGeometry args={[0.08, 8, 6]} /></mesh>)}
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.06, 0.04, 0.14]} material={mat("#FFFFFF")}><sphereGeometry args={[0.025, 8, 6]} /></mesh>)}
      </group>
      {[[-0.15, -0.25], [0.15, -0.25], [-0.15, 0.25], [0.15, 0.25]].map(([x, z], i) => <mesh key={i} position={[x, 0.22, z]} material={face}><cylinderGeometry args={[0.035, 0.035, 0.44, 6]} /></mesh>)}
    </group>
  );
};
export const _r = { shade, lionBannerTex, worldCyl, useSpeckle };
