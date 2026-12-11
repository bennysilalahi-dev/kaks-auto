import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import { Inst } from "../blood3d/kit3d";
import { mat } from "../blood3d/rig";
import { Palm } from "../ice/sets";
import { Lights, rng } from "../three/common";
import { Sky } from "../three/sea";

/* ======================================================================== *
 *  Survival sets: rainforest river clearing and a castaway island.         *
 *  (Snow pass, pine valley, lifeboat at sea come from earlier episodes.)   *
 * ======================================================================== */

const SPH = new THREE.SphereGeometry(1, 12, 9);
const CYL = new THREE.CylinderGeometry(0.75, 1, 1, 9);
const DODE = new THREE.DodecahedronGeometry(1, 0);

/* ------------------------------- jungle ------------------------------- */
export const RIVER_Z = -3.6;
export const jungleY = (x: number, z: number) => Math.sin(x * 0.35) * 0.12 + Math.sin(z * 0.5 + x * 0.2) * 0.1 - Math.max(0, 1 - Math.abs(z - RIVER_Z) / 1.8) * 0.55;
export const Jungle3: React.FC<{ rain?: boolean; night?: boolean }> = ({ rain = false, night = false }) => {
  const f = useCurrentFrame();
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(90, 90, 120, 120);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const mud = new THREE.Color("#4A3A22"), moss = new THREE.Color("#3E5A26"), leaf = new THREE.Color("#5A6A2A");
    const r = rng(5);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      pos.setY(i, jungleY(x, z));
      const near = Math.max(0, 1 - Math.abs(z - RIVER_Z) / 2.4);
      const c = moss.clone().lerp(leaf, r() * 0.6).lerp(mud, near * 0.8);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const gm = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), []);
  const { trunks, crowns, ferns, vines, leaves, rocks } = useMemo(() => {
    const r = rng(17);
    const trunks: number[][] = [], crowns: number[][] = [], ferns: number[][] = [], vines: number[][] = [], leaves: number[][] = [], rocks: number[][] = [];
    for (let i = 0; i < 140; i++) {
      const x = (r() - 0.5) * 70, z = -40 + r() * 60;
      if (Math.hypot(x, z) < 4.5 || Math.abs(z - RIVER_Z) < 2.6) continue;
      const h = 9 + r() * 10, w = 0.25 + r() * 0.35;
      trunks.push([x, jungleY(x, z) + h / 2, z, r() * 6, w, h, w]);
      for (let k = 0; k < 4; k++) crowns.push([x + (r() - 0.5) * 3.5, h - 0.5 + r() * 2.5, z + (r() - 0.5) * 3.5, 0, 2.2 + r() * 1.8, 1.3 + r() * 0.8, 2.2 + r() * 1.8]);
      if (r() < 0.5) vines.push([x + (r() - 0.5) * 1.6, h * 0.55, z + (r() - 0.5) * 1.6, 0, 0.03, h * 0.9, 0.03]);
    }
    for (let i = 0; i < 260; i++) {
      const x = (r() - 0.5) * 50, z = -30 + r() * 42;
      if (Math.hypot(x, z) < 2.2 || Math.abs(z - RIVER_Z) < 1.4) continue;
      const s = 0.35 + r() * 0.55;
      // a fern = a few flattened leaf blobs fanned out
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + r(); ferns.push([x + Math.cos(a) * s * 0.55, jungleY(x, z) + s * 0.28, z + Math.sin(a) * s * 0.55, a, s * 0.75, s * 0.16, s * 0.3]); }
    }
    for (let i = 0; i < 40; i++) leaves.push([(r() - 0.5) * 30, 0, RIVER_Z + (r() - 0.5) * 2.4, r() * 6, 0.18, 0.02, 0.12]);
    for (let i = 0; i < 22; i++) { const x = (r() - 0.5) * 30, z = RIVER_Z + (r() > 0.5 ? 1 : -1) * (1.4 + r() * 0.8); rocks.push([x, jungleY(x, z) + 0.1, z, r() * 6, 0.3 + r() * 0.5, 0.2 + r() * 0.3, 0.3 + r() * 0.4]); }
    return { trunks, crowns, ferns, vines, leaves, rocks };
  }, []);
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: night ? "#1A3A3A" : "#3A6A5A", roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.88 }), [night]);
  const drift = (f * 0.03) % 30;
  const drops = useMemo(() => { const r = rng(9); return Array.from({ length: 220 }, () => [(r() - 0.5) * 16, r() * 10, (r() - 0.5) * 12] as const); }, []);
  return (
    <group>
      <Lights bg={night ? "#0E1A14" : "#9AB89A"} fog={[night ? "#16261E" : "#8AA88A", 6, night ? 45 : 70]} sun={night ? 0.5 : 1.8} keyPos={[14, 40, -8]} keyColor={night ? "#9AB4FF" : "#FFF0C8"} hemi={night ? 0.45 : 0.95} sky={night ? "#3A4A6A" : "#C8E8B0"} ground="#2A3A1A" shadowAt={[0, 0, 0]} shadowSize={14} />
      <Sky top={night ? "#0A1020" : "#6AA8C8"} horizon={night ? "#1A2A30" : "#D8F0D8"} glow="#FFF8E0" glowX={0.5} radius={500} clouds={0.4} cloudColor={night ? "#2A3440" : "#F4F8F0"} />
      <mesh geometry={ground} material={gm} receiveShadow />
      <mesh position={[0, -0.32, RIVER_Z]} rotation={[-Math.PI / 2, 0, 0]} material={water} receiveShadow><planeGeometry args={[120, 3.2]} /></mesh>
      <Inst geo={CYL} m={mat("#5A4430", { rough: 0.9 })} items={trunks} />
      <Inst geo={SPH} m={mat(night ? "#1E3A22" : "#2E6A2E", { rough: 0.9 })} items={crowns.filter((_, i) => i % 2 === 0)} />
      <Inst geo={SPH} m={mat(night ? "#28482A" : "#4A8A36", { rough: 0.9 })} items={crowns.filter((_, i) => i % 2 === 1)} />
      <Inst geo={SPH} m={mat(night ? "#24442A" : "#4E8E3A", { rough: 0.8 })} items={ferns} />
      <Inst geo={CYL} m={mat("#3E5A26", { rough: 0.9 })} items={vines} shadow={false} />
      <Inst geo={DODE} m={mat("#5A5A52", { rough: 0.9 })} items={rocks} />
      <group position={[drift - 15, -0.3, 0]}><Inst geo={SPH} m={mat("#7A8A2A")} items={leaves} shadow={false} /></group>
      {[-8, -2, 5, 11].map((x, i) => <Palm key={i} position={[x, jungleY(x, -9 - i), -9 - i * 1.5]} s={1.3} seed={i + 2} />)}
      {/* god rays + mist */}
      {!night && [[-3, 6, -6], [4, 7, -10], [9, 6, -4]].map(([x, y, z], i) => <sprite key={i} position={[x, y, z]} scale={[2.2, 14, 1]}><spriteMaterial map={softTex()} color="#FFF4C8" transparent opacity={0.16} depthWrite={false} blending={THREE.AdditiveBlending} /></sprite>)}
      {Array.from({ length: 10 }, (_, i) => <sprite key={`m${i}`} position={[(i - 5) * 6 + Math.sin(f * 0.01 + i) * 2, 0.6, RIVER_Z - 4 - (i % 3) * 5]} scale={[12, 3, 1]}><spriteMaterial map={softTex()} color={night ? "#3A4A4A" : "#E0EAD8"} transparent opacity={0.22} depthWrite={false} /></sprite>)}
      {rain && drops.map(([x, y, z], i) => <mesh key={`r${i}`} position={[x, ((y - f * 0.45) % 10 + 10) % 10, z]} scale={[0.01, 0.35, 0.01]}><boxGeometry /><meshBasicMaterial color="#C8D8E0" transparent opacity={0.5} /></mesh>)}
    </group>
  );
};

/* ------------------------------- castaway island ------------------------------- */
export const islY = (x: number, z: number) => Math.max(-0.4, 0.7 * (1 - Math.pow(x / 9, 2) - Math.pow(z / 6.5, 2))) + Math.sin(x * 0.8 + z) * 0.03;
export const Island3: React.FC<{ sos?: boolean; wreck?: boolean }> = ({ sos = false, wreck = true }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(26, 20, 90, 70);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const sand = new THREE.Color("#E8D49A"), wet = new THREE.Color("#B8A070"), grass = new THREE.Color("#7A9A4A");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = islY(x, z);
      pos.setY(i, y);
      const c = sand.clone().lerp(wet, Math.max(0, Math.min(1, (0.15 - y) * 4))).lerp(grass, Math.max(0, (y - 0.5) * 3) * 0.7);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), []);
  const { rocks, shells, stones } = useMemo(() => {
    const r = rng(21);
    const rocks: number[][] = [], shells: number[][] = [], stones: number[][] = [];
    for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 0.8 + r() * 0.15; const x = Math.cos(a) * 9 * d, z = Math.sin(a) * 6.5 * d; rocks.push([x, islY(x, z) + 0.1, z, r() * 6, 0.4 + r() * 0.6, 0.3 + r() * 0.4, 0.4 + r() * 0.5]); }
    for (let i = 0; i < 30; i++) { const x = (r() - 0.5) * 14, z = (r() - 0.5) * 9; shells.push([x, islY(x, z) + 0.02, z, r() * 6, 0.05, 0.03, 0.07]); }
    // S O S in stones on the sand
    if (sos) {
      const letter = (cx: number, pts: [number, number][]) => pts.forEach(([u, v]) => stones.push([cx + u * 0.35, islY(cx + u * 0.35, 2.4 + v * 0.35) + 0.06, 2.4 + v * 0.35, r() * 6, 0.14, 0.1, 0.14]));
      const S: [number, number][] = [[1, -2], [0, -2], [-1, -2], [-1, -1], [-1, 0], [0, 0], [1, 0], [1, 1], [1, 2], [0, 2], [-1, 2]];
      const O: [number, number][] = [[1, -2], [0, -2], [-1, -2], [-1, -1], [-1, 0], [-1, 1], [-1, 2], [0, 2], [1, 2], [1, 1], [1, 0], [1, -1]];
      letter(-2.2, S); letter(0, O); letter(2.2, S);
    }
    return { rocks, shells, stones };
  }, [sos]);
  return (
    <group>
      <mesh geometry={geo} material={m} receiveShadow castShadow />
      <Inst geo={DODE} m={mat("#7A7468", { rough: 0.9 })} items={rocks} />
      <Inst geo={SPH} m={mat("#F4E8E0", { rough: 0.6 })} items={shells} shadow={false} />
      {sos && <Inst geo={DODE} m={mat("#5A5650", { rough: 0.9 })} items={stones} />}
      {[[-4.5, -2.5, 1.5, 0.25], [-2.8, -3.6, 1.7, 0.3], [3.8, -2.2, 1.4, -0.2], [5.6, -0.6, 1.2, -0.3], [-6, 0.8, 1.2, 0.35], [1.2, -4.4, 1.6, 0.1]].map(([x, z, s, lean], i) => <Palm key={i} position={[x, islY(x, z), z]} s={s} lean={lean} seed={i + 3} />)}
      {/* driftwood + a washed-up crate */}
      <mesh position={[2.6, islY(2.6, 2.8) + 0.08, 2.8]} rotation={[0, 0.6, Math.PI / 2]} scale={[0.12, 2.2, 0.12]} geometry={CYL} material={mat("#9A8A6A", { rough: 0.95 })} castShadow />
      <mesh position={[-3.2, islY(-3.2, 2.2) + 0.07, 2.2]} rotation={[0, -0.4, Math.PI / 2]} scale={[0.09, 1.6, 0.09]} geometry={CYL} material={mat("#8A7A5A", { rough: 0.95 })} castShadow />
      {wreck && <group position={[6.6, islY(6.6, 2.4) - 0.1, 2.4]} rotation={[0.15, -0.7, 0.4]}>
        <mesh scale={[3.2, 0.7, 1.2]} material={mat("#6A4A2A", { rough: 0.9 })} castShadow><boxGeometry /></mesh>
        <mesh position={[0, 1.4, 0]} scale={[0.1, 2.8, 0.1]} geometry={CYL} material={mat("#5A3A20")} castShadow />
      </group>}
    </group>
  );
};
