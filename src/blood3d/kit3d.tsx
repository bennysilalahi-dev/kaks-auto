import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { blockTextures } from "../castle/stone";
import { rng, shade } from "../three/common";
import { inkBack, mat, V3 } from "./rig";

/* ======================================================================== *
 *  Shared 3D kit for the Blood sets: world-scaled stone boxes, instancing,  *
 *  cupolas, merlons, waving flags, water, simple boats, trees, ravens,      *
 *  candles, flame sprites.                                                  *
 * ======================================================================== */

type BlockOpts = { base: string; rows?: number; mortar?: string; seed?: number; vary?: number; flag?: boolean };
const stoneCache = new Map<string, THREE.MeshStandardMaterial>();
/** stone material with world-unit tiling (use with worldBox / world UV geometry) */
export const stoneMat = (o: BlockOpts, size: number, rough = 0.88, emissive?: string) => {
  const key = JSON.stringify(o) + size + rough + (emissive ?? "");
  let m = stoneCache.get(key);
  if (m) return m;
  const { map, normal } = blockTextures(o);
  const mm = map.clone(), nn = normal.clone();
  for (const t of [mm, nn]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / size, 1 / size); t.needsUpdate = true; }
  m = new THREE.MeshStandardMaterial({ map: mm, normalMap: nn, normalScale: new THREE.Vector2(1, 1), roughness: rough, emissive: emissive ?? "#000000", emissiveIntensity: emissive ? 0.12 : 0 });
  stoneCache.set(key, m);
  return m;
};
/** BoxGeometry whose UVs are in metres (so tiled textures keep their scale) */
const boxCache = new Map<string, THREE.BoxGeometry>();
export const worldBox = (w: number, h: number, d: number) => {
  const key = `${w}|${h}|${d}`;
  let g = boxCache.get(key);
  if (g) return g;
  g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  uv.needsUpdate = true;
  boxCache.set(key, g);
  return g;
};
export const SBox: React.FC<{ p: V3; size: V3; m: THREE.Material; ry?: number; shadow?: boolean }> = ({ p, size, m, ry = 0, shadow = true }) => (
  <mesh position={p} rotation={[0, ry, 0]} geometry={worldBox(size[0], size[1], size[2])} material={m} castShadow={shadow} receiveShadow />
);
/** open cylinder (tower drum) with world-scaled UVs */
const cylCache = new Map<string, THREE.CylinderGeometry>();
export const worldCyl = (r: number, h: number, seg = 28) => {
  const key = `${r}|${h}|${seg}`;
  let g = cylCache.get(key);
  if (g) return g;
  g = new THREE.CylinderGeometry(r, r, h, seg, 1, false);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * r, uv.getY(i) * h);
  uv.needsUpdate = true;
  cylCache.set(key, g);
  return g;
};

const bgCache = new Map<string, THREE.BoxGeometry>();
/** cached plain box geometry (for instancing) */
export const bg = (w: number, h: number, d: number) => {
  const k = `${w}|${h}|${d}`;
  let g = bgCache.get(k);
  if (!g) { g = new THREE.BoxGeometry(w, h, d); bgCache.set(k, g); }
  return g;
};
/** instanced copies of one geometry: items = [x, y, z, ry, sx, sy, sz] */
export const Inst: React.FC<{ geo: THREE.BufferGeometry; m: THREE.Material; items: number[][]; shadow?: boolean }> = ({ geo, m, items, shadow = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const o = new THREE.Object3D();
    items.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, ry, 0);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    });
    im.instanceMatrix.needsUpdate = true;
    im.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geo, m, items.length]} castShadow={shadow} receiveShadow frustumCulled={false} />;
};

/** merlons along a straight top edge from a to b (at height y) */
export const merlonsAlong = (a: [number, number], b: [number, number], y: number, step = 1.6, out: number[][] = [], offset = 0) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const L = Math.hypot(dx, dz);
  const n = Math.floor(L / step);
  const ry = Math.atan2(dx, dz);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    out.push([a[0] + dx * t + Math.cos(ry) * offset, y, a[1] + dz * t - Math.sin(ry) * offset, ry]);
  }
  return out;
};

/** onion/lead cupola, base radius w, origin at its base */
let cupGeoC: THREE.LatheGeometry | null = null;
export const Cupola: React.FC<{ p: V3; w: number; color?: string }> = ({ p, w, color = "#626870" }) => {
  if (!cupGeoC) {
    const pts = [[0.001, 0], [1.0, 0], [1.08, 0.22], [1.02, 0.5], [0.78, 0.86], [0.42, 1.12], [0.16, 1.3], [0.06, 1.45], [0.001, 1.55]].map(([r, y]) => new THREE.Vector2(r, y));
    cupGeoC = new THREE.LatheGeometry(pts, 32);
  }
  return (
    <group position={p} scale={w}>
      <mesh geometry={cupGeoC} material={mat(color, { rough: 0.6, metal: 0.15 })} castShadow />
      <mesh geometry={cupGeoC} material={inkBack} scale={[1.04, 1.02, 1.04]} />
      <mesh position={[0, 0.02, 0]} material={mat(shade(color, -0.1), { rough: 0.5 })}><cylinderGeometry args={[1.1, 1.1, 0.08, 32]} /></mesh>
      <mesh position={[0, 1.95, 0]} material={mat("#3A3A40")}><cylinderGeometry args={[0.025, 0.025, 0.9, 6]} /></mesh>
      <mesh position={[0, 1.75, 0]} material={mat("#E0B040", { metal: 0.8, rough: 0.3 })}><sphereGeometry args={[0.09, 10, 8]} /></mesh>
      <mesh position={[0.18, 2.25, 0]} material={mat("#E0B040", { metal: 0.8, rough: 0.3 })} scale={[1, 0.6, 0.08]}><coneGeometry args={[0.16, 0.42, 3]} /></mesh>
    </group>
  );
};

/** cloth flag waving along +x from a vertical pole at the origin */
export const WaveFlag: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; ry?: number; pole?: number; amp?: number; speed?: number }> = ({ p, w, h, tex, ry = 0, pole = 0, amp = 0.12, speed = 0.18 }) => {
  const f = useCurrentFrame();
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 16, 6), [w, h]);
  useLayoutEffect(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 17) / 16, v = Math.floor(i / 17) / 6;
      const x = u * w;
      pos.setXYZ(i, x, h / 2 - v * h - u * u * h * 0.06, Math.sin(f * speed - u * 5 + v * 0.8) * amp * w * u);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [f, geo, w, h, amp, speed]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {pole > 0 && <mesh position={[0, -pole / 2 + h / 2, 0]} material={mat("#2A2420")}><cylinderGeometry args={[0.04 * Math.max(1, w / 2), 0.05 * Math.max(1, w / 2), pole, 8]} /></mesh>}
      {pole > 0 && <mesh position={[0, h / 2 + 0.1, 0]} material={mat("#E0B040", { metal: 0.8, rough: 0.3 })}><sphereGeometry args={[0.09 * Math.max(1, w / 2), 10, 8]} /></mesh>}
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
};
let standardTex: THREE.CanvasTexture | null = null;
/** the Royal Standard of Charles II (England / Scotland / Ireland quarters) */
export const royalStandard = () => {
  if (standardTex) return standardTex;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 320;
  const x = c.getContext("2d")!;
  const q = (qx: number, qy: number, bg: string, draw: () => void) => { x.save(); x.translate(qx, qy); x.fillStyle = bg; x.fillRect(0, 0, 256, 160); draw(); x.restore(); };
  const lions = (n: number, color: string) => { x.fillStyle = color; for (let i = 0; i < n; i++) { const y = 30 + i * 46; x.beginPath(); x.ellipse(128, y, 50, 14, 0, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(84, y - 8, 14, 0, Math.PI * 2); x.fill(); x.fillRect(166, y - 26, 6, 26); } };
  q(0, 0, "#C8202A", () => lions(3, "#F2C440"));
  q(256, 0, "#F2C440", () => { x.fillStyle = "#C8202A"; x.beginPath(); x.ellipse(128, 80, 40, 50, 0, 0, Math.PI * 2); x.fill(); x.strokeStyle = "#C8202A"; x.lineWidth = 8; x.strokeRect(20, 14, 216, 132); });
  q(0, 160, "#2A4AA8", () => { x.fillStyle = "#F2C440"; x.fillRect(120, 20, 16, 100); x.beginPath(); x.moveTo(80, 40); x.quadraticCurveTo(128, 140, 176, 40); x.lineWidth = 12; x.strokeStyle = "#F2C440"; x.stroke(); });
  q(256, 160, "#C8202A", () => lions(3, "#F2C440"));
  standardTex = new THREE.CanvasTexture(c);
  standardTex.colorSpace = THREE.SRGBColorSpace;
  return standardTex;
};
let lionTex: THREE.CanvasTexture | null = null;
export const lionBannerTex = () => {
  if (lionTex) return lionTex;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = "#B8202A"; x.fillRect(0, 0, 256, 512);
  x.strokeStyle = "#F2C440"; x.lineWidth = 10; x.strokeRect(14, 14, 228, 440);
  // rampant lion silhouette (path from the 2D Lion, scaled)
  x.save(); x.translate(128, 210); x.scale(1.9, 1.9);
  x.fillStyle = "#F2C440"; x.strokeStyle = "#171314"; x.lineWidth = 2;
  const p = new Path2D("M -6 -50 C -20 -58 -30 -48 -26 -36 C -36 -34 -38 -22 -28 -18 L -34 -8 L -46 -16 L -50 -6 L -38 2 C -30 6 -22 2 -16 -2 L -14 10 C -22 18 -26 30 -20 40 L -34 48 L -30 54 L -12 48 L -6 36 L 4 40 L 6 52 L 22 54 L 20 46 L 12 42 C 18 30 16 18 8 8 C 16 2 22 -8 20 -20 L 30 -26 L 38 -18 L 44 -24 L 34 -36 L 22 -32 C 16 -40 6 -46 -6 -50 Z");
  x.fill(p); x.stroke(p);
  x.restore();
  x.globalCompositeOperation = "destination-out";
  x.beginPath(); x.moveTo(0, 512); x.lineTo(128, 440); x.lineTo(256, 512); x.closePath(); x.fill();
  lionTex = new THREE.CanvasTexture(c);
  lionTex.colorSpace = THREE.SRGBColorSpace;
  return lionTex;
};
/** hanging banner on a wall (faces +z), gentle sway */
export const WallBanner: React.FC<{ p: V3; ry?: number; w?: number; h?: number; seed?: number }> = ({ p, ry = 0, w = 1.2, h = 2.6, seed = 0 }) => {
  const f = useCurrentFrame();
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 6, 10), [w, h]);
  useLayoutEffect(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 7) / 6, v = Math.floor(i / 7) / 10;
      pos.setXYZ(i, (u - 0.5) * w, h / 2 - v * h, Math.sin(f * 0.06 + seed + u * 2) * 0.06 * v + Math.sin(u * Math.PI * 3) * 0.03);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [f, geo, w, h, seed]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, h / 2 + 0.05, 0.05]} rotation={[0, 0, Math.PI / 2]} material={mat("#6A4424")}><cylinderGeometry args={[0.04, 0.04, w + 0.3, 8]} /></mesh>
      <mesh geometry={geo} position={[0, 0, 0.06]} castShadow>
        <meshStandardMaterial map={lionBannerTex()} side={THREE.DoubleSide} roughness={0.85} alphaTest={0.5} />
      </mesh>
    </group>
  );
};

/** calm river water: dark green-blue, glossy, frame-driven ripple normals */
let rippleTex: THREE.CanvasTexture | null = null;
const ripple = () => {
  if (rippleTex) return rippleTex;
  const N = 256;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d")!;
  const img = x.createImageData(N, N);
  const r = rng(3);
  const waves = Array.from({ length: 10 }, () => [Math.floor(r() * 6) + 1, Math.floor(r() * 6) - 3, r() * 6.28, 0.3 + r() * 0.7]);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, ph, a] of waves) { const arg = ((i * kx + j * ky) / N) * Math.PI * 2 + ph; dx += Math.cos(arg) * kx * a; dy += Math.cos(arg) * ky * a; }
    const k = (j * N + i) * 4;
    img.data[k] = 128 + dx * 9; img.data[k + 1] = 128 + dy * 9; img.data[k + 2] = 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  rippleTex = new THREE.CanvasTexture(c);
  rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping;
  return rippleTex;
};
export const Water: React.FC<{ p: V3; size: [number, number]; color?: string; rep?: number; env?: THREE.Texture }> = ({ p, size, color = "#3E6A78", rep = 40, env }) => {
  const f = useCurrentFrame();
  const m = useMemo(() => {
    const n = ripple().clone();
    n.repeat.set(rep, (rep * size[1]) / size[0]);
    n.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.3, normalMap: n, normalScale: new THREE.Vector2(0.35, 0.35), envMap: env ?? null, envMapIntensity: 0.9 });
  }, [color, rep, size, env]);
  useLayoutEffect(() => { m.normalMap!.offset.set(f * 0.0016, f * 0.0009); }, [f, m]);
  return <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} material={m} receiveShadow><planeGeometry args={size} /></mesh>;
};

/** a Thames wherry or small sailing ship */
export const Boat: React.FC<{ p: V3; ry?: number; s?: number; sail?: boolean; f?: number }> = ({ p, ry = 0, s = 1, sail = false, f = 0 }) => {
  const bob = Math.sin(f * 0.08 + p[0]) * 0.06;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[Math.sin(f * 0.06 + p[2]) * 0.03, ry, Math.sin(f * 0.07 + p[0]) * 0.04]} scale={s}>
      <mesh scale={[1, 0.45, 0.32]} rotation={[0, 0, 0]} material={mat("#7A4A26", { rough: 0.85 })} castShadow><sphereGeometry args={[2, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /></mesh>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.32, 1]} material={mat("#A87A4A")}><circleGeometry args={[1.95, 20]} /></mesh>
      {sail && (
        <group>
          <mesh position={[0, 2.4, 0]} material={mat("#5A3A20")}><cylinderGeometry args={[0.06, 0.08, 5, 8]} /></mesh>
          <mesh position={[0.05, 2.8, 0]} rotation={[0, Math.PI / 2, 0]} material={new THREE.MeshStandardMaterial({ color: "#EDE2C8", side: THREE.DoubleSide, roughness: 0.9 })} castShadow><planeGeometry args={[2.2, 3]} /></mesh>
        </group>
      )}
    </group>
  );
};

/** round deciduous tree */
export const Tree: React.FC<{ p: V3; s?: number; c?: string }> = ({ p, s = 1, c = "#4E8A3A" }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1.2, 0]} material={mat("#5A3E26")} castShadow><cylinderGeometry args={[0.18, 0.26, 2.4, 8]} /></mesh>
    {[[0, 3.2, 0, 1.7], [0.9, 2.7, 0.3, 1.1], [-0.8, 2.8, -0.2, 1.2], [0.1, 2.6, -0.9, 1.0]].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]} material={mat(shade(c, (i - 1.5) * 0.04), { rough: 0.95 })} castShadow><icosahedronGeometry args={[r, 1]} /></mesh>
    ))}
  </group>
);

/** a Tower raven, pecking and hopping */
export const Raven3: React.FC<{ p: V3; ry?: number; s?: number; seed?: number }> = ({ p, ry = 0, s = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const hop = Math.pow(Math.max(0, Math.sin(f * 0.09 + seed)), 8) * 0.12;
  const peck = Math.pow(Math.max(0, Math.sin(f * 0.05 + seed * 2)), 10) * 0.7;
  const black = mat("#141218", { rough: 0.4 });
  return (
    <group position={[p[0], p[1] + hop, p[2]]} rotation={[0, ry, 0]} scale={s * 0.35}>
      <mesh position={[0, 0.35, 0]} scale={[0.55, 0.5, 1]} material={black} castShadow><sphereGeometry args={[0.4, 12, 10]} /></mesh>
      <mesh position={[0, 0.3, -0.45]} rotation={[0.4, 0, 0]} scale={[0.4, 0.08, 0.6]} material={black}><boxGeometry args={[1, 1, 1]} /></mesh>
      <group position={[0, 0.55, 0.32]} rotation={[peck, 0, 0]}>
        <mesh material={black}><sphereGeometry args={[0.2, 12, 10]} /></mesh>
        <mesh position={[0, -0.02, 0.24]} rotation={[Math.PI / 2, 0, 0]} material={mat("#2A2830")}><coneGeometry args={[0.07, 0.26, 6]} /></mesh>
      </group>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.1, 0.08, 0]} material={mat("#3A3A40")}><cylinderGeometry args={[0.02, 0.02, 0.18, 4]} /></mesh>)}
    </group>
  );
};

/** flame sprite cluster (fireplace, torches) */
let flameTexC: THREE.CanvasTexture | null = null;
export const flameTex = () => {
  if (flameTexC) return flameTexC;
  const c = document.createElement("canvas");
  c.width = 128; c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 190, 4, 64, 160, 110);
  g.addColorStop(0, "rgba(255,250,210,1)"); g.addColorStop(0.3, "rgba(255,190,70,0.95)"); g.addColorStop(0.7, "rgba(255,110,30,0.5)"); g.addColorStop(1, "rgba(255,80,20,0)");
  x.fillStyle = g;
  x.beginPath(); x.moveTo(64, 10); x.quadraticCurveTo(128, 150, 100, 230); x.quadraticCurveTo(64, 260, 28, 230); x.quadraticCurveTo(0, 150, 64, 10); x.fill();
  flameTexC = new THREE.CanvasTexture(c);
  return flameTexC;
};
export const Fire: React.FC<{ p: V3; s?: number; n?: number; seed?: number; light?: number }> = ({ p, s = 1, n = 5, seed = 0, light = 4 }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 0.9 + seed) * 0.1 + Math.sin(f * 2.1 + seed) * 0.06;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2 + seed;
        const k = 0.75 + 0.35 * Math.sin(f * 0.7 + i * 1.7 + seed);
        return (
          <sprite key={i} position={[Math.cos(a) * 0.12 * s, 0.25 * s * k, Math.sin(a) * 0.08 * s]} scale={[0.32 * s * k, 0.6 * s * k, 1]}>
            <spriteMaterial map={flameTex()} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </sprite>
        );
      })}
      {light > 0 && <pointLight position={[0, 0.5 * s, 0]} color="#FF9A40" intensity={light * fl} distance={9 * s} decay={1.5} />}
    </group>
  );
};
/** wall torch (iron bracket + flame + light), faces +z */
export const Torch3: React.FC<{ p: V3; ry?: number; light?: number; seed?: number }> = ({ p, ry = 0, light = 3, seed = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0, 0.05]} material={mat("#2A2420", { metal: 0.6, rough: 0.5 })}><boxGeometry args={[0.1, 0.18, 0.06]} /></mesh>
    <mesh position={[0, 0.12, 0.2]} rotation={[0.45, 0, 0]} material={mat("#5A3A20")}><cylinderGeometry args={[0.03, 0.025, 0.42, 8]} /></mesh>
    <mesh position={[0, 0.3, 0.3]} rotation={[0.45, 0, 0]} material={mat("#2A2420", { metal: 0.6, rough: 0.5 })}><cylinderGeometry args={[0.055, 0.04, 0.1, 10]} /></mesh>
    <Fire p={[0, 0.33, 0.34]} s={0.55} n={4} seed={seed} light={light} />
  </group>
);
export const Candle3: React.FC<{ p: V3; s?: number; seed?: number; light?: number }> = ({ p, s = 1, seed = 0, light = 0.6 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.07, 0]} material={mat("#FBF3DC", { rough: 0.6, emissive: "#3A2A10", ei: 0.3 })}><cylinderGeometry args={[0.018, 0.02, 0.14, 10]} /></mesh>
    <mesh position={[0, 0.005, 0]} material={mat("#C8A040", { metal: 0.7, rough: 0.35 })}><cylinderGeometry args={[0.045, 0.05, 0.01, 14]} /></mesh>
    <Fire p={[0, 0.14, 0]} s={0.14} n={2} seed={seed} light={light} />
  </group>
);

/** spot light aimed at a world point (its target lives in the scene graph) */
export const Spot: React.FC<{ p: V3; at: V3; angle?: number; penumbra?: number; intensity?: number; distance?: number; color?: string; shadow?: boolean }> = ({ p, at, angle = 0.5, penumbra = 0.7, intensity = 10, distance = 12, color = "#FFFFFF", shadow = true }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <primitive object={target} position={at} />
      <spotLight position={p} target={target} angle={angle} penumbra={penumbra} intensity={intensity} distance={distance} color={color} castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} decay={1.4} />
    </>
  );
};
