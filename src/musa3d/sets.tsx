import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import { Inst } from "../blood3d/kit3d";
import { inkBack, mat, V3 } from "../blood3d/rig";
import { CoinPile, useGold } from "../every3d/gold";
import { Palm3 } from "../every3d/sets";
import { Lights, rng } from "../three/common";
import { Sky } from "../three/sea";

/* ======================================================================== *
 *  3D sets for the Mansa Musa Short: walking camels, Saharan dunes with a  *
 *  caravan to the horizon, the mud palace of Mali, a mountain of gold,     *
 *  the Giza camp, a street in Mamluk Cairo, and the Sultan's striped-arch  *
 *  hall. Plus in-world props: price board, I.O.U., calendar, balance.      *
 * ======================================================================== */

/* ------------------------------ shared bits ------------------------------ */
const SPH = new THREE.SphereGeometry(1, 28, 18);
const SPH_LO = new THREE.SphereGeometry(1, 12, 8);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
const CONE = new THREE.ConeGeometry(1, 1, 20);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const HEMI = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2);
const PAN = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
const TENT = new THREE.ConeGeometry(1, 1, 8, 1, true);
const texCache = new Map<string, THREE.CanvasTexture>();
export const canvasTex = (key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  texCache.set(key, t);
  return t;
};
const speckle = (key: string, base: string, specks: string[], rep: number, seed = 3) =>
  canvasTex(`sp|${key}|${rep}`, 512, 512, (x) => {
    const r = rng(seed);
    x.fillStyle = base; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 7000; i++) { x.fillStyle = specks[Math.floor(r() * specks.length)]; x.globalAlpha = 0.15 + r() * 0.35; const s = 1 + r() * 3; x.fillRect(r() * 512, r() * 512, s, s); }
    x.globalAlpha = 1;
  }, [rep, rep]);
const matCache = new Map<string, THREE.Material>();
const texMat = (key: string, make: () => THREE.Material) => { let m = matCache.get(key); if (!m) { m = make(); matCache.set(key, m); } return m; };
const SERIF = "Georgia, 'DejaVu Serif', serif";

/** mesh + inverted-hull ink outline */
const Ol: React.FC<{ geo: THREE.BufferGeometry; m: THREE.Material; p?: V3; r?: V3; s?: V3; w?: number; shadow?: boolean }> = ({ geo, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], w = 0.05, shadow = true }) => (
  <group position={p} rotation={r} scale={s}>
    <mesh geometry={geo} material={m} castShadow={shadow} receiveShadow />
    <mesh geometry={geo} material={inkBack} scale={1 + w} />
  </group>
);
/** a cylinder between two points */
const Seg: React.FC<{ a: V3; b: V3; r: number; r2?: number; m: THREE.Material; outline?: boolean }> = ({ a, b, r, r2, m, outline = true }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const d = B.clone().sub(A), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const geo = r2 === undefined ? CYL : taper(r2 / r);
  return (
    <group position={mid} quaternion={q} scale={[r, len, r]}>
      <mesh geometry={geo} material={m} castShadow />
      {outline && <mesh geometry={geo} material={inkBack} scale={[1.18, 1.0, 1.18]} />}
    </group>
  );
};
const taperCache = new Map<number, THREE.CylinderGeometry>();
const taper = (k: number) => { const kk = Math.round(k * 20) / 20; let g = taperCache.get(kk); if (!g) { g = new THREE.CylinderGeometry(kk, 1, 1, 16); taperCache.set(kk, g); } return g; };

/* ======================================================================== */
/*  Camel                                                                   */
/* ======================================================================== */
/** where a rider sits on Camel3 (camel space, before scale) */
export const CAMEL_SEAT: V3 = [0, 2.02, -0.06];
export const Sack3: React.FC<{ p: V3; s?: number; spill?: boolean; empty?: boolean; r?: V3 }> = ({ p, s = 1, spill, empty, r = [0, 0, 0] }) => {
  const gold = useGold({ coin: false, rough: 0.28 });
  const geo = useMemo(() => {
    const pts = empty
      ? [[0, 0], [0.16, 0.02], [0.2, 0.08], [0.17, 0.14], [0.1, 0.16], [0.08, 0.18], [0, 0.18]]
      : [[0, 0], [0.18, 0.02], [0.27, 0.12], [0.26, 0.26], [0.17, 0.36], [0.08, 0.4], [0.1, 0.46], [0, 0.46]];
    return new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 18);
  }, [empty]);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={geo} material={mat("#C8A070", { rough: 0.95 })} castShadow />
      <mesh geometry={geo} material={inkBack} scale={1.05} />
      {!empty && <mesh position={[0, 0.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#7A5A30")}><torusGeometry args={[0.085, 0.018, 6, 16]} /></mesh>}
      {spill && !empty && [[-0.05, 0.47, 0.02], [0.05, 0.49, -0.03], [0.0, 0.5, 0.05]].map((q, i) => <mesh key={i} position={q as V3} rotation={[0.4 * i, 0.3, 0.2]} material={gold}><cylinderGeometry args={[0.045, 0.045, 0.012, 16]} /></mesh>)}
    </group>
  );
};

export const Camel3: React.FC<{ p: V3; ry?: number; s?: number; walk?: number | null; load?: "gold" | "empty" | "none"; expr?: "neutral" | "smug" | "tired"; chew?: number; necklace?: boolean; head?: number }> = ({ p, ry = 0, s = 1, walk = null, load = "none", expr = "neutral", chew = 0, necklace = false, head = 0 }) => {
  const fur = mat("#D2A062", { rough: 0.92 });
  const furL = mat("#E2BC86", { rough: 0.92 });
  const dark = mat("#5A3A20", { rough: 0.9 });
  const red = mat("#B8282E", { rough: 0.85 });
  const trim = mat("#E8B830", { metal: 0.5, rough: 0.35 });
  const coinGold = useGold({ coin: true });
  const ph = walk ?? 0;
  const amp = walk === null ? 0 : 0.38;
  const bob = walk === null ? 0 : Math.abs(Math.sin(ph)) * 0.035;
  const leg = (x: number, z: number, off: number, front: boolean) => {
    const a = Math.sin(ph + off) * amp;
    const k = walk === null ? 0.05 : Math.max(0, Math.cos(ph + off)) * 0.85 + 0.05;
    return (
      <group key={`${x}${z}`} position={[x, 1.16, z]} rotation={[a, 0, 0]}>
        <Seg a={[0, 0.05, 0]} b={[0, -0.56, 0]} r={front ? 0.075 : 0.09} r2={0.055} m={fur} />
        <group position={[0, -0.56, 0]} rotation={[front ? k : -k * 0.6, 0, 0]}>
          <mesh material={furL} scale={0.065} geometry={SPH_LO} />
          <Seg a={[0, 0, 0]} b={[0, -0.54, 0]} r={0.05} r2={0.045} m={fur} />
          <Ol geo={SPH} m={dark} p={[0, -0.56, 0.04]} s={[0.085, 0.035, 0.12]} w={0.1} />
        </group>
      </group>
    );
  };
  const eyeLid = expr === "tired" ? 0.55 : expr === "smug" ? 0.35 : 0;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group position={[0, bob, 0]}>
        {/* body, hump, belly */}
        <Ol geo={SPH} m={fur} p={[0, 1.38, 0]} s={[0.44, 0.44, 0.95]} w={0.04} />
        <Ol geo={SPH} m={fur} p={[0, 1.74, -0.08]} s={[0.36, 0.36, 0.5]} w={0.05} />
        {/* tail */}
        <Seg a={[0, 1.5, -0.9]} b={[0, 1.02, -1.05]} r={0.025} m={fur} />
        <mesh position={[0, 0.98, -1.06]} scale={[0.04, 0.09, 0.04]} geometry={SPH_LO} material={dark} />
        {/* neck + head */}
        <group rotation={[head, 0, 0]} position={[0, 1.5, 0.78]}>
          <Seg a={[0, 0, 0]} b={[0, 0.3, 0.36]} r={0.17} r2={0.14} m={fur} />
          <Seg a={[0, 0.3, 0.36]} b={[0, 0.56, 0.5]} r={0.14} r2={0.12} m={fur} />
          {necklace && <group position={[0, 0.3, 0.36]}><mesh rotation={[Math.PI / 2 - 0.9, 0, 0]} material={trim}><torusGeometry args={[0.16, 0.025, 8, 24]} /></mesh><mesh position={[0, -0.12, 0.12]} material={coinGold} rotation={[0.6, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.02, 20]} /></mesh></group>}
          <group position={[0, 0.6, 0.66]}>
            <Ol geo={SPH} m={fur} s={[0.15, 0.15, 0.27]} w={0.06} />
            <Ol geo={SPH} m={furL} p={[0, -0.06, 0.22]} s={[0.13, 0.115, 0.14]} w={0.06} />
            <mesh position={[0, -0.15 - chew * 0.03, 0.22]} scale={[0.1, 0.045, 0.1]} geometry={SPH_LO} material={furL} />
            {[-1, 1].map((sd) => (
              <group key={sd}>
                <mesh position={[sd * 0.06, -0.02, 0.35]} scale={0.015} geometry={SPH_LO} material={dark} />
                <group position={[sd * 0.115, 0.06, 0.06]}>
                  <mesh scale={0.055} geometry={SPH} material={mat("#FBF8F0", { rough: 0.3 })} />
                  <mesh position={[sd * 0.03, 0, 0.03]} scale={0.028} geometry={SPH} material={mat("#141012", { rough: 0.2 })} />
                  {eyeLid > 0 && <mesh rotation={[-Math.PI / 2 + eyeLid * 2.2, 0, 0]} scale={0.06}><sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#D2A062" roughness={0.92} side={THREE.DoubleSide} /></mesh>}
                </group>
                <mesh position={[sd * 0.1, 0.15, -0.1]} rotation={[-0.3, 0, sd * -0.4]} scale={[0.035, 0.09, 0.035]} geometry={CONE} material={fur} />
              </group>
            ))}
          </group>
        </group>
        {/* saddle blanket over the hump, side panels */}
        <group position={[0, 1.74, -0.08]} scale={[0.375, 0.375, 0.52]}>
          <mesh material={red} castShadow><sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.42]} /></mesh>
          <mesh position={[0, Math.cos(Math.PI * 0.42), 0]} rotation={[Math.PI / 2, 0, 0]} material={trim}><torusGeometry args={[Math.sin(Math.PI * 0.42), 0.06, 8, 32]} /></mesh>
        </group>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.46, 1.42, -0.08]} rotation={[0, 0, sd * 0.12]}>
            <mesh material={red} castShadow><boxGeometry args={[0.03, 0.5, 0.72]} /></mesh>
            <mesh position={[sd * 0.005, -0.25, 0]} material={trim}><boxGeometry args={[0.035, 0.05, 0.74]} /></mesh>
          </group>
        ))}
        {/* load */}
        {load !== "none" && [-1, 1].map((sd) => <Sack3 key={sd} p={[sd * 0.56, 1.0, 0.18]} s={1.05} spill={load === "gold"} empty={load === "empty"} r={[0, 0, sd * 0.12]} />)}
        {load === "gold" && <group position={[0, 1.95, -0.55]}><sprite scale={[1.3, 1.3, 1]}><spriteMaterial map={softTex()} color="#FFD870" transparent opacity={0.35} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite></group>}
        {/* legs: a camel paces (both legs on one side move together) */}
        {leg(-0.22, 0.6, 0, true)}
        {leg(0.22, 0.6, Math.PI, true)}
        {leg(-0.22, -0.6, 0, false)}
        {leg(0.22, -0.6, Math.PI, false)}
      </group>
    </group>
  );
};

/** cheap far-away camel for the endless caravan (instanced parts) */
export const CaravanLine: React.FC<{ path: (t: number) => [number, number, number]; n: number; t0: number; spacing: number; people?: number }> = ({ path, n, t0, spacing, people = 2 }) => {
  const f = useCurrentFrame();
  const items = useMemo(() => {
    const body: number[][] = [], hump: number[][] = [], neck: number[][] = [], head: number[][] = [], legs: number[][] = [], sacks: number[][] = [], men: number[][] = [], heads: number[][] = [], hats: number[][] = [];
    for (let i = 0; i < n; i++) {
      const t = t0 - i * spacing;
      const [x, y, z] = path(t);
      const [x2, , z2] = path(t + 0.01);
      const ry = Math.atan2(x2 - x, z2 - z);
      const fx = Math.sin(ry), fz = Math.cos(ry);
      const ph = f * 0.3 + i * 1.7;
      body.push([x, y + 1.38, z, ry, 0.44, 0.44, 0.95]);
      hump.push([x - fx * 0.08, y + 1.74, z - fz * 0.08, ry, 0.36, 0.36, 0.5]);
      neck.push([x + fx * 0.95, y + 1.8, z + fz * 0.95, ry, 0.13, 0.5, 0.13]);
      head.push([x + fx * 1.3, y + 2.12, z + fz * 1.3, ry, 0.14, 0.14, 0.26]);
      for (const [lx, lz, o] of [[-0.22, 0.6, 0], [0.22, 0.6, Math.PI], [-0.22, -0.6, 0], [0.22, -0.6, Math.PI]] as const) {
        const sw = Math.sin(ph + o) * 0.18;
        legs.push([x + Math.cos(ry) * lx + fx * (lz + sw), y + 0.58, z - Math.sin(ry) * lx + fz * (lz + sw), ry, 0.06, 1.16, 0.06]);
      }
      for (const sd of [-1, 1]) sacks.push([x + Math.cos(ry) * sd * 0.55, y + 1.15, z - Math.sin(ry) * sd * 0.55, ry, 0.26, 0.3, 0.26]);
      for (let k = 0; k < people; k++) {
        const side = k % 2 ? 1.1 : -1.1, ahead = 1.6 + k * 0.4;
        const bx = x + Math.cos(ry) * side + fx * ahead, bz = z - Math.sin(ry) * side + fz * ahead;
        const bb = Math.abs(Math.sin(ph * 1.2 + k)) * 0.04;
        men.push([bx, y + 0.42 + bb, bz, ry, 0.2, 0.42, 0.2]);
        heads.push([bx, y + 1.02 + bb, bz, ry, 0.2, 0.2, 0.2]);
        hats.push([bx, y + 1.17 + bb, bz, ry, 0.17, 0.08, 0.17]);
      }
    }
    return { body, hump, neck, head, legs, sacks, men, heads, hats };
  }, [f, n, t0, spacing, people, path]);
  const fur = mat("#C89458", { rough: 0.92 });
  return (
    <group>
      <Inst geo={SPH_LO} m={fur} items={items.body} />
      <Inst geo={SPH_LO} m={fur} items={items.hump} />
      <Inst geo={CYL8} m={fur} items={items.neck} />
      <Inst geo={SPH_LO} m={fur} items={items.head} />
      <Inst geo={CYL8} m={fur} items={items.legs} />
      <Inst geo={SPH_LO} m={mat("#C8A070", { rough: 0.95 })} items={items.sacks} />
      <Inst geo={CYL8} m={mat("#2E3E8A", { rough: 0.9 })} items={items.men} />
      <Inst geo={SPH_LO} m={mat("#8A5634", { rough: 0.6 })} items={items.heads} />
      <Inst geo={SPH_LO} m={mat("#F4EEDC", { rough: 0.9 })} items={items.hats} />
    </group>
  );
};

/* ======================================================================== */
/*  Skies & terrain                                                         */
/* ======================================================================== */
export type DesertLook = "day" | "noon" | "sunset" | "dusk" | "storm" | "night";
export const DesertSky: React.FC<{ mood?: DesertLook; shadowAt?: V3; shadowSize?: number; sunDisc?: boolean }> = ({ mood = "day", shadowAt = [0, 0, 0], shadowSize = 20, sunDisc = true }) => {
  const P = {
    day: { bg: "#E8D2AC", fog: ["#E6CDA4", 60, 420], sun: 3.2, key: [40, 30, -30], kc: "#FFF0D0", hemi: 0.95, sky: "#C8DCF8", gr: "#8A5A30", top: "#2E72C8", hor: "#F4DCB0", glow: "#FFF6D8", gx: 0.62, cl: 0.25, cc: "#FFFFFF", sd: [180, 120, -320], sc: "#FFF8E0", ss: 22 },
    noon: { bg: "#EAD6B0", fog: ["#E8D0A8", 70, 450], sun: 3.4, key: [20, 60, 10], kc: "#FFF4DC", hemi: 1.0, sky: "#C8E0FA", gr: "#8A5A30", top: "#2A6EC8", hor: "#F6E2BC", glow: "#FFFBEA", gx: 0.5, cl: 0.2, cc: "#FFFFFF", sd: [80, 300, -260], sc: "#FFFBEA", ss: 20 },
    sunset: { bg: "#E49A68", fog: ["#E0956A", 50, 380], sun: 2.6, key: [-60, 12, -80], kc: "#FFA868", hemi: 0.75, sky: "#B8A0E0", gr: "#4A2A20", top: "#3E4A90", hor: "#FFB07A", glow: "#FFD49A", gx: 0.45, cl: 0.4, cc: "#F2A890", sd: [-300, 50, -400], sc: "#FFD89A", ss: 30 },
    storm: { bg: "#C8986A", fog: ["#C8966A", 4, 60], sun: 1.5, key: [30, 40, -20], kc: "#FFE0B0", hemi: 1.35, sky: "#E0B890", gr: "#8A5A30", top: "#B07E52", hor: "#D8A878", glow: "#F0D0A0", gx: 0.5, cl: 1, cc: "#C8A07A", sd: [120, 160, -300], sc: "#FFF0D0", ss: 10 },
    night: { bg: "#141C38", fog: ["#18224A", 30, 280], sun: 1.1, key: [-40, 50, -30], kc: "#A8BCFF", hemi: 0.55, sky: "#3A4A88", gr: "#2A2234", top: "#070C26", hor: "#2E3C70", glow: "#C8D4FF", gx: 0.4, cl: 0.15, cc: "#5A6A9A", sd: [-150, 160, -380], sc: "#F2F4FF", ss: 9 },
    dusk: { bg: "#8A5A6A", fog: ["#8A5868", 40, 320], sun: 1.8, key: [-60, 8, -80], kc: "#FF8A60", hemi: 0.7, sky: "#7A6AB0", gr: "#2A1A20", top: "#2A2A6A", hor: "#E0806A", glow: "#FFB080", gx: 0.45, cl: 0.3, cc: "#C88090", sd: [-300, 20, -400], sc: "#FFB070", ss: 34 },
  }[mood];
  return (
    <>
      <Lights bg={P.bg} fog={P.fog as [string, number, number]} sun={P.sun} keyPos={P.key as V3} keyColor={P.kc} hemi={P.hemi} sky={P.sky} ground={P.gr} shadowAt={shadowAt} shadowSize={shadowSize} />
      <Sky top={P.top} horizon={P.hor} glow={P.glow} glowX={P.gx} radius={600} clouds={P.cl} cloudColor={P.cc} />
      {sunDisc && <mesh position={P.sd as V3}><circleGeometry args={[P.ss, 40]} /><meshBasicMaterial color={P.sc} toneMapped={false} fog={false} /></mesh>}
    </>
  );
};

/** dune height: flat along the road (|z| < ~4), rolling dunes elsewhere */
export const duneY = (x: number, z: number, road = 4) => {
  const k = Math.min(1, Math.max(0, (Math.abs(z) - road) / 16)) ** 1.4;
  const h = Math.sin(x * 0.045 + Math.sin(z * 0.03) * 1.5) * 3.2 + Math.sin(z * 0.07 + x * 0.02) * 1.8 + Math.sin((x + z) * 0.11) * 0.6 + 2.4;
  return h * k * 1.5;
};
export const Dunes3: React.FC<{ color?: string; road?: number; size?: number; seg?: number; dusk?: boolean }> = ({ color = "#E2B478", road = 4, size = 900, seg = 200, dusk = false }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const base = new THREE.Color(color), lite = base.clone().offsetHSL(0.0, 0.02, 0.08), deep = base.clone().offsetHSL(0.01, 0.05, -0.12);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = duneY(x, z, road);
      pos.setY(i, y);
      const c = deep.clone().lerp(lite, Math.min(1, Math.max(0, y / 6)));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [color, road, size, seg]);
  const ripple = canvasTex("ripple", 512, 512, (x) => {
    x.fillStyle = "#808080"; x.fillRect(0, 0, 512, 512);
    for (let yy = 0; yy < 512; yy += 2) for (let xx = 0; xx < 512; xx += 4) { const v = 128 + Math.sin((yy + Math.sin(xx * 0.03) * 14) * 0.25) * 70; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(xx, yy, 4, 2); }
  }, [160, 160]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, bumpMap: ripple, bumpScale: 0.8, emissive: dusk ? "#2A1018" : "#3A2410", emissiveIntensity: 0.18 }), [ripple, dusk]);
  return <mesh geometry={geo} material={m} receiveShadow />;
};

/* ======================================================================== */
/*  Savanna trees, parasol, palace                                          */
/* ======================================================================== */
export const Baobab3: React.FC<{ p: V3; s?: number; ry?: number }> = ({ p, s = 1, ry = 0 }) => {
  const bark = mat("#9A7A5A", { rough: 0.95 });
  const leaf = mat("#6E8E3A", { rough: 0.9 });
  return (
    <group position={p} scale={s} rotation={[0, ry, 0]}>
      <Ol geo={taper(0.72)} m={bark} p={[0, 2.2, 0]} s={[1.3, 4.4, 1.3]} w={0.03} />
      {[[-1.6, 5.6, 0.3], [1.5, 6.0, -0.2], [0.2, 6.6, 1.2], [0.1, 6.2, -1.4], [-0.6, 6.8, -0.4]].map(([x, y, z], i) => (
        <group key={i}>
          <Seg a={[x * 0.25, 4.2, z * 0.25]} b={[x, y, z]} r={0.22} r2={0.12} m={bark} />
          <Ol geo={SPH_LO} m={leaf} p={[x, y + 0.2, z]} s={[1.1, 0.55, 1.1]} w={0.06} />
        </group>
      ))}
    </group>
  );
};
export const Acacia3: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const bark = mat("#6A4A2E", { rough: 0.95 });
  return (
    <group position={p} scale={s}>
      <Seg a={[0, 0, 0]} b={[0.2, 2.4, 0]} r={0.16} r2={0.1} m={bark} />
      <Seg a={[0.2, 2.4, 0]} b={[-1.0, 3.4, 0.3]} r={0.09} m={bark} />
      <Seg a={[0.2, 2.4, 0]} b={[1.2, 3.5, -0.3]} r={0.09} m={bark} />
      <Ol geo={SPH_LO} m={mat("#6A8A34", { rough: 0.9 })} p={[0.1, 3.6, 0]} s={[3.0, 0.5, 2.2]} w={0.03} />
    </group>
  );
};
/** the royal silk parasol of the Mali court, topped with a golden bird */
export const Parasol3: React.FC<{ p: V3; s?: number; tilt?: number }> = ({ p, s = 1, tilt = 0 }) => {
  const gold = useGold({ coin: false, rough: 0.25 });
  const f = useCurrentFrame();
  return (
    <group position={p} scale={s} rotation={[0, 0, tilt]}>
      <Seg a={[0, 0, 0]} b={[0, 3.4, 0]} r={0.04} m={mat("#6A4424")} />
      <group position={[0, 3.2, 0]}>
        <Ol geo={HEMI} m={mat("#2E8A4A", { rough: 0.7 })} s={[1.3, 0.62, 1.3]} w={0.03} />
        <mesh rotation={[Math.PI / 2, 0, 0]} material={gold}><torusGeometry args={[1.3, 0.04, 8, 40]} /></mesh>
        {Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 1.3, -0.12 + Math.sin(f * 0.15 + i) * 0.01, Math.cos(a) * 1.3]} rotation={[Math.PI, 0, 0]} scale={[0.07, 0.2, 0.07]} geometry={CONE} material={gold} />; })}
        {/* golden falcon */}
        <group position={[0, 0.72, 0]} rotation={[0, 0.6, 0]}>
          <mesh scale={[0.12, 0.12, 0.22]} geometry={SPH} material={gold} />
          <mesh position={[0, 0.1, 0.16]} scale={0.08} geometry={SPH} material={gold} />
          <mesh position={[0, 0.09, 0.26]} rotation={[Math.PI / 2, 0, 0]} scale={[0.03, 0.08, 0.03]} geometry={CONE} material={gold} />
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.16, 0.08, -0.02]} rotation={[0, 0, sd * 0.6]} scale={[0.2, 0.03, 0.12]} geometry={SPH} material={gold} />)}
          <mesh position={[0, -0.04, -0.24]} rotation={[0.4, 0, 0]} scale={[0.08, 0.02, 0.14]} geometry={SPH} material={gold} />
        </group>
      </group>
    </group>
  );
};

const plaster = (key: string, base: string) => texMat(`pl|${key}|${base}`, () => new THREE.MeshStandardMaterial({ map: speckle(`pl${base}`, base, ["#8A5A34", "#D89A60", "#A86A40"], 3, 7), roughness: 0.96 }));

/** Sudano-Sahelian mud palace (like Mali's great adobe buildings), front face at z = 0 */
export const MudPalace3: React.FC<{ p: V3; ry?: number; s?: number }> = ({ p, ry = 0, s = 1 }) => {
  const m = plaster("mali", "#C88A50");
  const md = plaster("mali2", "#B8784A");
  const toron = useMemo(() => {
    const out: number[][] = [];
    for (let i = -6; i <= 6; i++) for (const y of [1.6, 3.2, 4.6]) out.push([i * 2.6 + 1.3, y, 0.35, 0, 1, 1, 1]);
    for (const x of [-1.8, 0, 1.8]) for (const y of [3, 5, 7, 9]) out.push([x, y, 0.85, 0, 1, 1, 1]);
    for (const sx of [-1, 1]) for (const y of [2.5, 4.5, 6.5]) for (const dx of [-0.8, 0.8]) out.push([sx * 10 + dx, y, 0.55, 0, 1, 1, 1]);
    return out;
  }, []);
  const beam = useMemo(() => { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6); g.rotateX(Math.PI / 2); return g; }, []);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      {/* long wall */}
      <mesh position={[0, 3, -1]} scale={[34, 6, 2]} geometry={BOX} material={m} castShadow receiveShadow />
      <mesh position={[0, 6.05, -1]} scale={[34.2, 0.2, 2.2]} geometry={BOX} material={md} />
      {/* buttresses with cone tops */}
      {Array.from({ length: 13 }, (_, i) => { const x = (i - 6) * 2.6; return (
        <group key={i} position={[x, 0, 0.15]}>
          <mesh position={[0, 3.3, 0]} scale={[0.5, 6.6, 0.5]} geometry={taper(0.55)} material={md} castShadow />
          <mesh position={[0, 7.0, 0]} scale={[0.27, 0.9, 0.27]} geometry={CONE} material={md} castShadow />
        </group>
      ); })}
      {/* central tower */}
      <mesh position={[0, 5.5, -0.5]} scale={[6, 11, 2.6]} geometry={BOX} material={m} castShadow receiveShadow />
      {[-2.4, -1.2, 0, 1.2, 2.4].map((x, i) => <group key={x} position={[x, 11, 0.5]}><mesh position={[0, 0.7 + (i === 2 ? 0.6 : 0), 0]} scale={[0.45, 1.4 + (i === 2 ? 1.2 : 0), 0.45]} geometry={taper(0.4)} material={md} castShadow /><mesh position={[0, 1.6 + (i === 2 ? 1.8 : 0), 0]} scale={[0.2, 0.6, 0.2]} geometry={CONE} material={md} /><mesh position={[0, 2.0 + (i === 2 ? 1.8 : 0), 0]} scale={0.1} geometry={SPH_LO} material={mat("#F4EEDC")} /></group>)}
      {/* great door */}
      <mesh position={[0, 1.7, 0.82]}><planeGeometry args={[2.2, 3.4]} /><meshStandardMaterial color="#2A1810" roughness={1} /></mesh>
      <mesh position={[0, 3.4, 0.82]}><circleGeometry args={[1.1, 24, 0, Math.PI]} /><meshStandardMaterial color="#2A1810" roughness={1} /></mesh>
      {/* side towers */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 10, 0, -0.2]}>
          <mesh position={[0, 4.2, 0]} scale={[3, 8.4, 2.4]} geometry={BOX} material={m} castShadow />
          {[-0.9, 0, 0.9].map((x) => <mesh key={x} position={[x, 9.0, 0.6]} scale={[0.3, 1.4, 0.3]} geometry={taper(0.35)} material={md} castShadow />)}
          <Seg a={[0, 8.4, 0]} b={[0, 11.2, 0]} r={0.04} m={mat("#3A2414")} outline={false} />
          <mesh position={[0.45, 10.8, 0]}><planeGeometry args={[0.9, 0.55]} /><meshStandardMaterial color="#2E8A4A" side={THREE.DoubleSide} /></mesh>
        </group>
      ))}
      <Inst geo={beam} m={mat("#4A2E18", { rough: 0.95 })} items={toron} />
    </group>
  );
};

/** red-earth ground with speckle */
export const Earth3: React.FC<{ color?: string; size?: number; rep?: number }> = ({ color = "#B86A3C", size = 1000, rep = 200 }) => {
  const m = texMat(`earth|${color}|${rep}`, () => new THREE.MeshStandardMaterial({ map: speckle(`earth${color}`, color, ["#8A4A26", "#D8884E", "#A05A30", "#C8A070"], rep, 11), roughness: 0.97 }));
  return <mesh rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow><planeGeometry args={[size, size]} /></mesh>;
};

/** A. the court of Mali */
export const MaliCourt3: React.FC<{ mood?: DesertLook }> = ({ mood = "day" }) => (
  <>
    <DesertSky mood={mood} shadowAt={[0, 0, -3]} shadowSize={14} />
    <Earth3 />
    <MudPalace3 p={[0, 0, -14]} />
    <Baobab3 p={[-24, 0, -30]} s={1.2} />
    <Baobab3 p={[26, 0, -36]} s={1.4} ry={1} />
    <Acacia3 p={[-40, 0, -60]} s={1.6} />
    <Acacia3 p={[44, 0, -70]} s={1.8} />
    <Baobab3 p={[-60, 0, -110]} s={2} />
    {/* royal dais */}
    <mesh position={[0, 0.2, -5]} scale={[5, 0.4, 3]} geometry={BOX} material={plaster("dais", "#B8784A")} castShadow receiveShadow />
    <mesh position={[0, 0.41, -5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[4.4, 2.4]} /><meshStandardMaterial map={rugTex("mali")} roughness={0.9} /></mesh>
  </>
);
const rugTex = (kind: "mali" | "cairo") => canvasTex(`rug|${kind}`, 512, 512, (x) => {
  const c = kind === "mali" ? ["#B8282E", "#E8B830", "#1E1A2E", "#F4EEDC"] : ["#8A1A24", "#E8B830", "#1E3A5A", "#F4EEDC"];
  x.fillStyle = c[0]; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = c[1]; x.lineWidth = 22; x.strokeRect(24, 24, 464, 464);
  x.strokeStyle = c[2]; x.lineWidth = 10; x.strokeRect(54, 54, 404, 404);
  x.fillStyle = c[3];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { x.save(); x.translate(110 + i * 58, 110 + j * 58); x.rotate(Math.PI / 4); x.fillRect(-12, -12, 24, 24); x.restore(); }
  x.fillStyle = c[1]; x.beginPath(); x.moveTo(256, 150); x.lineTo(340, 256); x.lineTo(256, 362); x.lineTo(172, 256); x.closePath(); x.fill();
});

/** B. a mountain of gold on the savanna */
export const GoldHill3: React.FC = () => (
  <>
    <DesertSky mood="day" shadowAt={[0, 2, -2]} shadowSize={14} />
    <Earth3 color="#B8743E" />
    <CoinPile p={[0, 0, -2]} r={1.5} h={0.85} n={2600} seed={21} bars={14} gems={40} s={4} />
    <Baobab3 p={[-11, 0, -14]} s={1.0} />
    <Acacia3 p={[20, 0, -30]} s={1.5} />
    <Baobab3 p={[34, 0, -60]} s={1.6} ry={2} />
    <pointLight position={[0, 6, 4]} color="#FFD27A" intensity={30} distance={22} />
  </>
);

/* ======================================================================== */
/*  Giza camp                                                               */
/* ======================================================================== */
const stepTex = () => canvasTex("pyr", 256, 512, (x) => {
  x.fillStyle = "#D8B074"; x.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 64; i++) { x.fillStyle = i % 2 ? "#C89C60" : "#E2BC82"; x.fillRect(0, i * 8, 256, 4); }
  const r = rng(4); for (let i = 0; i < 2000; i++) { x.fillStyle = r() > 0.5 ? "#B88A52" : "#EAC890"; x.globalAlpha = 0.3; x.fillRect(r() * 256, r() * 512, 2, 2); }
  x.globalAlpha = 1;
});
export const Pyramid3: React.FC<{ p: V3; h: number; r: number }> = ({ p, h, r }) => {
  const m = texMat("pyr", () => new THREE.MeshStandardMaterial({ map: stepTex(), roughness: 0.95, flatShading: true }));
  return <mesh position={[p[0], p[1] + h / 2, p[2]]} rotation={[0, Math.PI / 4, 0]} scale={[r, h, r]} material={m} castShadow receiveShadow><coneGeometry args={[1, 1, 4, 1]} /></mesh>;
};
const tentTex = (c: string) => canvasTex(`tent|${c}`, 256, 256, (x) => {
  x.fillStyle = "#F4EEDC"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) if (i % 2) { x.fillStyle = c; x.fillRect(i * 32, 0, 32, 256); }
  x.fillStyle = "#E8B830"; x.fillRect(0, 236, 256, 20);
});
export const Tent3: React.FC<{ p: V3; s?: number; c?: string; ry?: number }> = ({ p, s = 1, c = "#B8282E", ry = 0 }) => {
  const m = texMat(`tent|${c}`, () => new THREE.MeshStandardMaterial({ map: tentTex(c), roughness: 0.9, side: THREE.DoubleSide }));
  return (
    <group position={p} scale={s} rotation={[0, ry, 0]}>
      <Ol geo={TENT} m={m} p={[0, 1.3, 0]} s={[2.2, 2.6, 2.2]} w={0.02} />
      <mesh position={[0, 0.6, 2.0]} rotation={[-0.4, 0, 0]}><planeGeometry args={[0.9, 1.3]} /><meshStandardMaterial color="#2A1810" /></mesh>
      <Seg a={[0, 2.6, 0]} b={[0, 3.3, 0]} r={0.03} m={mat("#3A2414")} outline={false} />
      <mesh position={[0.3, 3.15, 0]}><planeGeometry args={[0.6, 0.35]} /><meshStandardMaterial color="#2E8A4A" side={THREE.DoubleSide} /></mesh>
    </group>
  );
};
export const Giza3: React.FC<{ mood?: DesertLook }> = ({ mood = "sunset" }) => (
  <>
    <DesertSky mood={mood} shadowAt={[0, 0, -4]} shadowSize={16} />
    <Dunes3 color={mood === "sunset" ? "#D89A62" : "#E2B478"} road={10} dusk={mood === "dusk"} />
    <Pyramid3 p={[-40, 0, -120]} h={56} r={44} />
    <Pyramid3 p={[22, 0, -150]} h={64} r={50} />
    <Pyramid3 p={[72, 0, -100]} h={32} r={26} />
    <Tent3 p={[-7, 0, -9]} c="#B8282E" ry={0.3} />
    <Tent3 p={[6, 0, -11]} c="#2E8A4A" s={1.2} ry={-0.2} />
    <Tent3 p={[-15, 0, -16]} c="#2E3E8A" s={1.1} />
    <Tent3 p={[16, 0, -18]} c="#B8282E" s={1.3} />
    <Tent3 p={[0, 0, -22]} c="#E8B830" s={1.4} />
    {[[-24, -26], [26, -28], [-34, -40], [40, -44]].map(([x, z], i) => <Palm3 key={i} p={[x, duneY(x, z, 10), z]} s={0.9} seed={i} lean={0.15} />)}
  </>
);

/* ======================================================================== */
/*  Cairo                                                                   */
/* ======================================================================== */
const facadeTex = (seed: number) => canvasTex(`fac|${seed}`, 512, 768, (x) => {
  const r = rng(seed);
  const base = ["#EAD9B6", "#E2CCA0", "#F0E4C8", "#DCC498"][seed % 4];
  x.fillStyle = base; x.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 3000; i++) { x.fillStyle = r() > 0.5 ? "#C8B088" : "#F6EEDA"; x.globalAlpha = 0.25; x.fillRect(r() * 512, r() * 768, 3, 3); }
  x.globalAlpha = 1;
  // ablaq bands
  for (let k = 0; k < 4; k++) { x.fillStyle = k % 2 ? "#A85A36" : base; x.fillRect(0, 60 + k * 26, 512, 13); }
  x.fillStyle = "#A85A36"; x.fillRect(0, 0, 512, 24);
  // windows
  x.fillStyle = "#3A2A22";
  for (const wx of [80, 400]) { x.beginPath(); x.moveTo(wx - 28, 330); x.lineTo(wx - 28, 260); x.arc(wx, 260, 28, Math.PI, 0); x.lineTo(wx + 28, 330); x.closePath(); x.fill(); }
  // mashrabiya
  x.fillStyle = "#6A4424"; x.fillRect(170, 220, 172, 190);
  x.fillStyle = "#3A2414"; for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { x.beginPath(); x.arc(190 + i * 27, 240 + j * 25, 8, 0, Math.PI * 2); x.fill(); }
  x.strokeStyle = "#171314"; x.lineWidth = 6; x.strokeRect(170, 220, 172, 190);
  // door
  x.fillStyle = "#4A2E1A"; x.beginPath(); x.moveTo(196, 768); x.lineTo(196, 600); x.arc(256, 600, 60, Math.PI, 0); x.lineTo(316, 768); x.closePath(); x.fill();
  x.strokeStyle = "#A85A36"; x.lineWidth = 12; x.stroke();
});
export const House3: React.FC<{ p: V3; w: number; h: number; d?: number; seed?: number; ry?: number }> = ({ p, w, h, d = 6, seed = 1, ry = 0 }) => {
  const front = texMat(`fac|${seed}`, () => new THREE.MeshStandardMaterial({ map: facadeTex(seed), roughness: 0.92 }));
  const side = plaster(`side${seed % 3}`, ["#E2CCA0", "#D8C094", "#EAD9B6"][seed % 3]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, h / 2, -d / 2]} scale={[w, h, d]} geometry={BOX} material={[side, side, side, side, front, side]} castShadow receiveShadow />
      <mesh position={[0, h + 0.15, -d / 2]} scale={[w + 0.3, 0.3, d + 0.3]} geometry={BOX} material={mat("#C8A878", { rough: 0.95 })} castShadow />
      {/* projecting oriel */}
      <mesh position={[0, h * 0.58, 0.35]} scale={[w * 0.32, h * 0.24, 0.7]} geometry={BOX} material={mat("#6A4424", { rough: 0.9 })} castShadow />
    </group>
  );
};
export const Dome3: React.FC<{ p: V3; r: number; c?: string }> = ({ p, r, c = "#D8C49A" }) => {
  const m = plaster(`dome${c}`, c);
  return (
    <group position={p}>
      <mesh position={[0, r * 0.4, 0]} scale={[r * 1.05, r * 0.8, r * 1.05]} geometry={CYL8} material={m} castShadow />
      <Ol geo={HEMI} m={m} p={[0, r * 0.8, 0]} s={[r, r * 1.15, r]} w={0.02} />
      <Seg a={[0, r * 1.95, 0]} b={[0, r * 2.4, 0]} r={r * 0.04} m={mat("#E8B830", { metal: 0.6, rough: 0.3 })} outline={false} />
      <mesh position={[0, r * 2.45, 0]} scale={r * 0.08} geometry={SPH_LO} material={mat("#E8B830", { metal: 0.6, rough: 0.3 })} />
    </group>
  );
};
export const Minaret3: React.FC<{ p: V3; h: number; c?: string }> = ({ p, h, c = "#E2D2AE" }) => {
  const m = plaster(`min${c}`, c);
  return (
    <group position={p}>
      <mesh position={[0, h * 0.25, 0]} scale={[h * 0.12, h * 0.5, h * 0.12]} geometry={BOX} material={m} castShadow />
      <mesh position={[0, h * 0.68, 0]} scale={[h * 0.07, h * 0.4, h * 0.07]} geometry={CYL8} material={m} castShadow />
      <mesh position={[0, h * 0.5, 0]} scale={[h * 0.1, h * 0.025, h * 0.1]} geometry={CYL8} material={m} />
      <mesh position={[0, h * 0.88, 0]} scale={[h * 0.09, h * 0.02, h * 0.09]} geometry={CYL8} material={m} />
      <mesh position={[0, h * 0.95, 0]} scale={[h * 0.05, h * 0.14, h * 0.05]} geometry={CYL8} material={m} />
      <Ol geo={SPH} m={m} p={[0, h * 1.05, 0]} s={[h * 0.055, h * 0.075, h * 0.055]} w={0.03} />
      <mesh position={[0, h * 1.14, 0]} scale={[h * 0.006, h * 0.06, h * 0.006]} geometry={CYL8} material={mat("#E8B830", { metal: 0.6 })} />
    </group>
  );
};
const awnTex = (c: string) => canvasTex(`awn|${c}`, 256, 128, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? c : "#F6F0E0"; x.fillRect(i * 32, 0, 32, 128); } x.fillStyle = "#171314"; x.fillRect(0, 120, 256, 8); });
export const Stall3: React.FC<{ p: V3; ry?: number; c?: string; goods?: "fruit" | "pots" | "gold" }> = ({ p, ry = 0, c = "#B8282E", goods = "fruit" }) => {
  const wood = mat("#8A5A30", { rough: 0.9 });
  const gold = useGold({ coin: true });
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.5, 0]} scale={[2.6, 1, 1]} geometry={BOX} material={wood} castShadow receiveShadow />
      {[[-1.25, -0.45], [1.25, -0.45], [-1.25, 0.45], [1.25, 0.45]].map(([x, z]) => <Seg key={`${x}${z}`} a={[x, 0, z]} b={[x, 2.4, z]} r={0.05} m={wood} outline={false} />)}
      <mesh position={[0, 2.45, 0.2]} rotation={[-Math.PI / 2 + 0.25, 0, 0]}><planeGeometry args={[3, 1.8]} /><meshStandardMaterial map={awnTex(c)} side={THREE.DoubleSide} roughness={0.9} /></mesh>
      {goods === "fruit" && Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[-1.0 + (i % 7) * 0.33, 1.08 + Math.floor(i / 7) * 0.12, -0.15 + Math.floor(i / 7) * 0.25]} scale={0.12} geometry={SPH_LO} material={mat(["#E8743A", "#7A9A44", "#D8202E", "#E8B830"][i % 4], { rough: 0.6 })} castShadow />)}
      {goods === "pots" && [-0.8, -0.2, 0.4, 0.9].map((x, i) => <mesh key={x} position={[x, 1.25, 0]} scale={[0.2, 0.25 + (i % 2) * 0.08, 0.2]} geometry={SPH} material={mat(["#A85A36", "#2E6A9A"][i % 2], { rough: 0.7 })} castShadow />)}
      {goods === "gold" && Array.from({ length: 40 }, (_, i) => { const g = rng(i + 50); return <mesh key={i} position={[-1.1 + g() * 2.2, 1.02 + g() * 0.08, -0.4 + g() * 0.8]} rotation={[g() * 0.4, g() * 3, g() * 0.3]} material={gold}><cylinderGeometry args={[0.06, 0.06, 0.015, 16]} /></mesh>; })}
    </group>
  );
};
/** gold coins scattered over the street */
export const StreetGold3: React.FC<{ n: number; area: [number, number, number, number]; seed?: number }> = ({ n, area, seed = 5 }) => {
  const gold = useGold({ coin: true });
  const items = useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => [area[0] + r() * (area[1] - area[0]), 0.008, area[2] + r() * (area[3] - area[2]), r() * 6, 1, 1, 1]); }, [n, area, seed]);
  const geo = useMemo(() => new THREE.CylinderGeometry(0.07, 0.07, 0.016, 18), []);
  return <Inst geo={geo} m={gold} items={items} />;
};
/** C. a street in Mamluk Cairo (street along x at z ≈ 0, houses behind at z = -5) */
export const Cairo3: React.FC<{ gold?: number; stalls?: boolean }> = ({ gold = 0, stalls = true }) => (
  <>
    <DesertSky mood="noon" shadowAt={[0, 0, -1]} shadowSize={14} sunDisc={false} />
    <Earth3 color="#D4B886" rep={180} />
    {[[-15, 7, 6.5], [-8, 6.5, 5.5], [-1.5, 6, 6], [5, 7, 5.2], [11.5, 6, 6.8], [18, 7, 6]].map(([x, w, h], i) => <House3 key={i} p={[x, 0, -8]} w={w} h={h} seed={i + 1} />)}
    {[[-14, 7, 7, 1.1], [14, 7, 7.5, -1.1]].map(([x, w, h, ry], i) => <House3 key={i} p={[x, 0, -2]} w={w} h={h} seed={i + 7} ry={ry} />)}
    <Dome3 p={[-10, 9, -20]} r={4.5} c="#CBB68A" />
    <Minaret3 p={[-2, 0, -24]} h={34} />
    <Dome3 p={[12, 8, -26]} r={5.5} c="#D6C29A" />
    <Minaret3 p={[22, 0, -30]} h={28} c="#E8DCC0" />
    <Minaret3 p={[-28, 0, -36]} h={30} />
    <Dome3 p={[34, 6, -50]} r={6} c="#C8B488" />
    {[[-40, -70], [40, -80], [0, -90]].map(([x, z], i) => <mesh key={i} position={[x, 6, z]} scale={[30, 12, 8]} geometry={BOX} material={plaster(`far${i}`, "#D8C8A4")} />)}
    {stalls && <><Stall3 p={[-4.2, 0, -3.6]} c="#B8282E" goods="fruit" /><Stall3 p={[5.2, 0, -3.8]} c="#2E6A9A" goods="pots" /></>}
    <Palm3 p={[-9, 0, -5.5]} s={0.75} seed={1} lean={0.12} />
    <Palm3 p={[9.5, 0, -6]} s={0.8} seed={2} lean={0.18} />
    {gold > 0 && <StreetGold3 n={Math.round(260 * gold)} area={[-10, 10, -3, 4]} />}
  </>
);

/* ======================================================================== */
/*  The Sultan's hall in the Citadel                                        */
/* ======================================================================== */
const marbleTex = () => canvasTex("marble", 512, 512, (x) => {
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? "#E8DCC0" : "#B8A47E"; x.fillRect(i * 128, j * 128, 128, 128); }
  x.strokeStyle = "#8A7A5A"; x.lineWidth = 3; for (let k = 0; k <= 4; k++) { x.beginPath(); x.moveTo(k * 128, 0); x.lineTo(k * 128, 512); x.moveTo(0, k * 128); x.lineTo(512, k * 128); x.stroke(); }
  x.fillStyle = "#8A1A24"; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.save(); x.translate(i * 128 + 64, j * 128 + 64); x.rotate(Math.PI / 4); x.fillRect(-14, -14, 28, 28); x.restore(); }
}, [8, 8]);
const bandTex = () => canvasTex("bands", 512, 256, (x) => {
  x.fillStyle = "#E8DCC0"; x.fillRect(0, 0, 512, 256);
  const cs = ["#2A2626", "#E8DCC0", "#B8282E", "#E8DCC0"];
  for (let k = 0; k < 8; k++) { x.fillStyle = cs[k % 4]; x.fillRect(0, k * 32, 512, 32); }
  x.fillStyle = "#E8B830"; x.font = `bold 26px ${SERIF}`; for (let i = 0; i < 8; i++) x.fillText("❖", 20 + i * 64, 120);
}, [6, 1]);
const lattice = () => canvasTex("lattice", 256, 256, (x) => {
  x.fillStyle = "#1E4E5A"; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "#6AA8B0"; x.lineWidth = 5;
  for (let i = -256; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.moveTo(i + 256, 0); x.lineTo(i, 256); x.stroke(); }
}, [2, 3]);
export const MosqueLamp3: React.FC<{ p: V3; s?: number; light?: number; seed?: number }> = ({ p, s = 1, light = 3, seed = 0 }) => {
  const f = useCurrentFrame();
  const fl = 0.9 + Math.sin(f * 0.37 + seed) * 0.08;
  const geo = useMemo(() => new THREE.LatheGeometry([[0.0, 0], [0.12, 0.02], [0.2, 0.12], [0.16, 0.3], [0.1, 0.4], [0.16, 0.56], [0.14, 0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 20), []);
  return (
    <group position={p} scale={s}>
      <Seg a={[0, 0.6, 0]} b={[0, 4, 0]} r={0.008} m={mat("#3A3030")} outline={false} />
      <mesh geometry={geo}><meshStandardMaterial color="#E8F2D8" emissive="#FFC870" emissiveIntensity={1.2 * fl} transparent opacity={0.9} side={THREE.DoubleSide} roughness={0.2} /></mesh>
      <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#2E7A8A", { rough: 0.3 })}><torusGeometry args={[0.19, 0.02, 8, 24]} /></mesh>
      <sprite position={[0, 0.25, 0]} scale={[1.6, 1.6, 1]}><spriteMaterial map={softTex()} color="#FFC870" transparent opacity={0.45 * fl} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite>
      <pointLight position={[0, 0.1, 0]} color="#FFC070" intensity={light * fl} distance={9} decay={1.6} />
    </group>
  );
};
/** D. the Sultan's audience hall: dais at (0, 0, -6), throne seat at y ≈ 0.55 */
export const SultanHall3: React.FC = () => {
  const wall = plaster("hall", "#E2D4B4");
  const red = mat("#B8282E", { rough: 0.6 }), white = mat("#F4EEDC", { rough: 0.6 });
  const bands = texMat("bands", () => new THREE.MeshStandardMaterial({ map: bandTex(), roughness: 0.8 }));
  const lat = texMat("lat", () => new THREE.MeshStandardMaterial({ map: lattice(), roughness: 0.6, emissive: "#0A1A20", emissiveIntensity: 0.4 }));
  const arch = (x: number, key: number) => (
    <group key={key} position={[x, 0, -9.7]}>
      <mesh position={[0, 2.6, 0.02]} material={lat}><planeGeometry args={[2.6, 5.2]} /></mesh>
      <mesh position={[0, 5.2, 0.02]} material={lat}><circleGeometry args={[1.3, 24, 0, Math.PI]} /></mesh>
      {Array.from({ length: 11 }, (_, k) => { const a = Math.PI - (k + 0.5) / 11 * Math.PI; return <mesh key={k} position={[Math.cos(a) * 1.55, 5.2 + Math.sin(a) * 1.55, 0.2]} rotation={[0, 0, a - Math.PI / 2]} scale={[0.42, 0.5, 0.4]} geometry={BOX} material={k % 2 ? red : white} castShadow />; })}
      {[-1, 1].map((sd) => <group key={sd}><mesh position={[sd * 1.55, 2.6, 0.25]} scale={[0.26, 5.2, 0.26]} geometry={CYL} material={mat("#D8C8A4", { rough: 0.7 })} castShadow /><mesh position={[sd * 1.55, 5.25, 0.25]} scale={[0.5, 0.2, 0.5]} geometry={BOX} material={mat("#C8B48C")} /></group>)}
    </group>
  );
  return (
    <>
      <color attach="background" args={["#2A1E18"]} />
      <fog attach="fog" args={["#3A2A20", 18, 60]} />
      <hemisphereLight args={["#FFE8C8", "#4A3020", 0.9]} />
      <directionalLight position={[8, 14, 10]} intensity={1.6} color="#FFE2B8" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-bias={-0.0004} />
      <ambientLight intensity={0.25} color="#FFD8B0" />
      {/* floor, walls, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial map={marbleTex()} roughness={0.35} metalness={0.05} /></mesh>
      <mesh position={[0, 6, -10]} scale={[40, 12, 0.4]} geometry={BOX} material={wall} receiveShadow />
      <mesh position={[0, 8.6, -9.75]}><planeGeometry args={[40, 2.2]} /><meshStandardMaterial map={bandTex()} roughness={0.8} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 14, 6, 0]} scale={[0.4, 12, 40]} geometry={BOX} material={wall} receiveShadow />)}
      <mesh position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#4A2E1C" roughness={0.9} /></mesh>
      {[-9, -4.5, 0, 4.5, 9].map((x, i) => arch(x, i))}
      <mesh position={[0, 10.2, -9.7]} scale={[40, 0.4, 0.5]} geometry={BOX} material={bands} />
      {/* dais, cushions, carpet runner */}
      <mesh position={[0, 0.25, -6.3]} scale={[5.4, 0.5, 3]} geometry={BOX} material={mat("#6A3A20", { rough: 0.7 })} castShadow receiveShadow />
      <mesh position={[0, 0.52, -6.3]} scale={[5.5, 0.05, 3.1]} geometry={BOX} material={mat("#E8B830", { metal: 0.5, rough: 0.35 })} />
      <mesh position={[0, 0.85, -7.4]} scale={[2.4, 0.6, 0.5]} geometry={SPH} material={mat("#2E6A4A", { rough: 0.7 })} castShadow />
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.5, 0.75, -6.6]} scale={[0.5, 0.3, 0.7]} geometry={SPH} material={mat("#2E6A4A", { rough: 0.7 })} castShadow />)}
      <mesh position={[0, 0.012, -1.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2.6, 9]} /><meshStandardMaterial map={rugTex("cairo")} roughness={0.9} /></mesh>
      {[[-5, 6.3, -4], [5, 6.0, -4], [-2.5, 6.8, -1], [2.5, 6.6, -1], [0, 7.2, -7]].map(([x, y, z], i) => <MosqueLamp3 key={i} p={[x, y, z]} s={1.4} seed={i} />)}
    </>
  );
};

/* ======================================================================== */
/*  In-world props                                                          */
/* ======================================================================== */
const boardTex = (price: number, trend: number, title: string) => canvasTex(`board|${price}|${trend}|${title}`, 512, 448, (x) => {
  x.fillStyle = "#2E3A2E"; x.fillRect(0, 0, 512, 448);
  x.fillStyle = "#F4EEDC"; x.textAlign = "center"; x.font = `bold 46px ${SERIF}`; x.fillText(title, 256, 70);
  x.font = `bold 150px ${SERIF}`; x.fillStyle = trend < 0 ? "#FF7A6A" : "#FFE680"; x.fillText(`${price}`, 256, 230);
  x.font = `bold 40px ${SERIF}`; x.fillStyle = "#C8D4C0"; x.fillText("DIRHAMS", 256, 285);
  x.strokeStyle = "#F4EEDC"; x.lineWidth = 7; x.lineJoin = "round";
  x.beginPath(); x.moveTo(60, 370); x.lineTo(150, 356); x.lineTo(230, 366); x.lineTo(270, 352); x.stroke();
  if (trend < 0) { x.strokeStyle = "#FF5A4A"; x.lineWidth = 10; x.beginPath(); x.moveTo(270, 352); const e = Math.min(1, -trend); x.lineTo(270 + 180 * e, 352 + 70 * e); x.stroke(); if (e >= 1) { x.fillStyle = "#FF5A4A"; x.beginPath(); x.moveTo(470, 440); x.lineTo(430, 434); x.lineTo(462, 404); x.closePath(); x.fill(); } }
});
export const PriceBoard3: React.FC<{ p: V3; ry?: number; s?: number; price: number; trend?: number; title?: string; cobweb?: boolean }> = ({ p, ry = 0, s = 1, price, trend = 0, title = "1 GOLD DINAR =", cobweb }) => {
  const t = boardTex(price, Math.round(trend * 10) / 10, title);
  const wood = mat("#5A3A20", { rough: 0.85 });
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh position={[0, 0, -0.04]} scale={[1.36, 1.2, 0.08]} geometry={BOX} material={wood} castShadow />
      <mesh position={[0, 0, 0.005]}><planeGeometry args={[1.22, 1.07]} /><meshStandardMaterial map={t} roughness={0.9} emissive="#FFFFFF" emissiveMap={t} emissiveIntensity={0.15} /></mesh>
      {[-0.5, 0.5].map((x) => <Seg key={x} a={[x, -0.6, -0.05]} b={[x * 1.1, -2.1, -0.2]} r={0.035} m={wood} outline={false} />)}
      {cobweb && <group position={[0.62, 0.55, 0.03]}>{[0, 1, 2, 3].map((k) => <mesh key={k} rotation={[0, 0, -Math.PI / 2 - k * 0.35]} position={[0, 0, 0]}><planeGeometry args={[0.005, 0.7]} /><meshBasicMaterial color="#F4F4F0" transparent opacity={0.8} /></mesh>)}{[0.15, 0.3, 0.45].map((r) => <mesh key={r} rotation={[0, 0, Math.PI]}><ringGeometry args={[r, r + 0.006, 16, 1, Math.PI * 0.5, Math.PI * 0.5]} /><meshBasicMaterial color="#F4F4F0" transparent opacity={0.8} side={THREE.DoubleSide} /></mesh>)}</group>}
    </group>
  );
};
const iouTex = (signed: number) => canvasTex(`iou|${signed}`, 384, 512, (x) => {
  x.fillStyle = "#F4E8C8"; x.fillRect(0, 0, 384, 512);
  const r = rng(3); for (let i = 0; i < 1500; i++) { x.fillStyle = "#C8B48A"; x.globalAlpha = 0.25; x.fillRect(r() * 384, r() * 512, 2, 2); } x.globalAlpha = 1;
  x.textAlign = "center"; x.fillStyle = "#8A1A1A"; x.font = `bold 84px ${SERIF}`; x.fillText("I.O.U.", 192, 110);
  x.fillStyle = "#3A2A1A"; x.font = `bold 30px ${SERIF}`; x.fillText("LOTS OF GOLD", 192, 165);
  x.strokeStyle = "#7A6A54"; x.lineWidth = 4; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(50, 220 + i * 40); x.bezierCurveTo(130, 212 + i * 40, 250, 228 + i * 40, 334, 220 + i * 40); x.stroke(); }
  if (signed > 0) { x.strokeStyle = "#1A1A6A"; x.lineWidth = 6; x.lineCap = "round"; x.beginPath(); const n = Math.round(signed * 40); for (let i = 0; i <= n; i++) { const t = i / 40; const xx = 70 + t * 240, yy = 440 + Math.sin(t * 18) * 22 - t * 20; if (i === 0) x.moveTo(xx, yy); else x.lineTo(xx, yy); } x.stroke(); }
});
export const IOU3: React.FC<{ p?: V3; r?: V3; s?: number; open?: number; signed?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1, open = 1, signed = 0 }) => {
  const t = iouTex(Math.round(signed * 8) / 8);
  const h = 0.06 + 0.94 * open;
  const roll = mat("#E4D4AC", { rough: 0.8 });
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh position={[0, 0, 0]} scale={[1, h, 1]}><planeGeometry args={[0.6, 0.8]} /><meshStandardMaterial map={t} side={THREE.DoubleSide} roughness={0.9} emissive="#FFFFFF" emissiveMap={t} emissiveIntensity={0.12} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[0, sd * 0.4 * h, 0.02]} rotation={[0, 0, Math.PI / 2]} material={roll} castShadow><cylinderGeometry args={[0.035, 0.035, 0.68, 14]} /></mesh>)}
    </group>
  );
};
const calTex = (year: number) => canvasTex(`cal|${year}`, 384, 448, (x) => {
  x.fillStyle = "#FBF6EC"; x.fillRect(0, 0, 384, 448);
  x.fillStyle = "#B8282E"; x.fillRect(0, 0, 384, 110);
  x.textAlign = "center"; x.fillStyle = "#FFF"; x.font = `bold 60px ${SERIF}`; x.fillText("YEAR", 192, 78);
  x.fillStyle = "#171314"; x.font = `bold 150px ${SERIF}`; x.fillText(`${year}`, 192, 330);
});
export const YearCal3: React.FC<{ p: V3; s?: number; year: number; flip?: number }> = ({ p, s = 1, year, flip = 0 }) => {
  const t = calTex(year), tPrev = calTex(Math.max(1324, year - 1));
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0, -0.03]} scale={[0.86, 1.0, 0.05]} geometry={BOX} material={mat("#5A3A20")} castShadow />
      <mesh position={[0, 0, 0.001]}><planeGeometry args={[0.78, 0.92]} /><meshStandardMaterial map={t} roughness={0.9} emissive="#FFFFFF" emissiveMap={t} emissiveIntensity={0.15} /></mesh>
      {flip > 0.02 && flip < 0.98 && <group position={[0, 0.46, 0.01]} rotation={[-flip * Math.PI * 0.95, 0, 0]}><mesh position={[0, -0.46, 0]}><planeGeometry args={[0.78, 0.92]} /><meshStandardMaterial map={tPrev} side={THREE.FrontSide} roughness={0.9} /></mesh></group>}
      {[-0.22, 0.22].map((x) => <mesh key={x} position={[x, 0.48, 0.02]} rotation={[0, 0, Math.PI / 2]} material={mat("#5A5A60", { metal: 0.6 })}><torusGeometry args={[0.05, 0.012, 6, 16]} /></mesh>)}
    </group>
  );
};
export const Balance3: React.FC<{ p: V3; s?: number; tip?: number }> = ({ p, s = 1, tip = 0 }) => {
  const brass = mat("#C8982A", { metal: 0.7, rough: 0.3 });
  const gold = useGold({ coin: true });
  return (
    <group position={p} scale={s}>
      <Seg a={[0, 0, 0]} b={[0, 1.0, 0]} r={0.03} m={brass} />
      <mesh position={[0, 0.02, 0]} scale={[0.25, 0.04, 0.25]} geometry={CYL} material={brass} />
      <group position={[0, 1.0, 0]} rotation={[0, 0, tip]}>
        <mesh scale={[0.9, 0.03, 0.03]} geometry={BOX} material={brass} />
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.43, 0, 0]} rotation={[0, 0, -tip]}>
            <Seg a={[0, 0, 0]} b={[0, -0.4, 0]} r={0.004} m={mat("#3A3030")} outline={false} />
            <mesh position={[0, -0.42, 0]} scale={[0.2, 0.04, 0.2]} geometry={PAN} material={brass} />
            {sd < 0 ? <mesh position={[0, -0.41, 0]} material={gold}><cylinderGeometry args={[0.07, 0.07, 0.02, 20]} /></mesh> : [0, 1, 2].map((k) => <mesh key={k} position={[-0.06 + k * 0.06, -0.41, 0]} material={mat("#C8C8D0", { metal: 0.8, rough: 0.3 })}><cylinderGeometry args={[0.04, 0.04, 0.015, 16]} /></mesh>)}
          </group>
        ))}
      </group>
    </group>
  );
};
export const Nugget3: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const gold = useGold({ coin: false, rough: 0.3 });
  return <group scale={s}><mesh material={gold} scale={[0.09, 0.075, 0.08]} castShadow><dodecahedronGeometry args={[1, 1]} /></mesh><sprite scale={[0.45, 0.45, 1]}><spriteMaterial map={softTex()} color="#FFD870" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} /></sprite></group>;
};
export const GoldBar3: React.FC<{ p?: V3; r?: V3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => {
  const gold = useGold({ coin: false, rough: 0.22 });
  return <mesh position={p} rotation={r} scale={s} material={gold} castShadow><boxGeometry args={[0.26, 0.08, 0.12]} /></mesh>;
};
export const Staff3: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const gold = useGold({ coin: false, rough: 0.25 });
  return <group scale={s}><mesh position={[0, 0.35, 0]} material={gold}><cylinderGeometry args={[0.022, 0.022, 1.5, 10]} /></mesh><mesh position={[0, 1.12, 0]} material={gold} scale={0.07} geometry={SPH} /></group>;
};
export { CYL, SPH, BOX, Ol, Seg };
