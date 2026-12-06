import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { inkBack, mat, V3 } from "../blood3d/rig";
import { rng, usePlanks } from "../three/common";
import { useStudioEnv } from "../three/Medal3D";

/* ======================================================================== *
 *  Real-looking 3D treasure: physically based gold (metal, clearcoat, env  *
 *  reflections) with embossed coins, instanced coin mounds, gold bars,     *
 *  gems, goblets, treasure chests, falling coin rain, ivory and a purse.    *
 * ======================================================================== */

/* ------------------------------ materials ------------------------------ */
let coinNormal: THREE.CanvasTexture | null = null;
/** embossed coin face (rim, beaded ring, crowned shield) baked to a normal map */
const coinNormalMap = () => {
  if (coinNormal) return coinNormal;
  const N = 256;
  const c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d")!;
  x.fillStyle = "#000"; x.fillRect(0, 0, N, N);
  const g = x.createRadialGradient(128, 128, 100, 128, 128, 128);
  g.addColorStop(0, "#000"); g.addColorStop(0.6, "#fff"); g.addColorStop(1, "#888");
  x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#000"; x.beginPath(); x.arc(128, 128, 104, 0, Math.PI * 2); x.fill();
  x.fillStyle = "#bbb";
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; x.beginPath(); x.arc(128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94, 4, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = "#fff";
  x.beginPath(); x.moveTo(88, 96); x.lineTo(168, 96); x.lineTo(168, 140); x.quadraticCurveTo(168, 170, 128, 186); x.quadraticCurveTo(88, 170, 88, 140); x.closePath(); x.fill();
  x.fillStyle = "#777"; x.fillRect(124, 100, 8, 80); x.fillRect(92, 130, 72, 8);
  x.fillStyle = "#fff"; x.beginPath(); x.moveTo(96, 90); x.lineTo(100, 64); x.lineTo(114, 80); x.lineTo(128, 58); x.lineTo(142, 80); x.lineTo(156, 64); x.lineTo(160, 90); x.closePath(); x.fill();
  // height -> normal
  const src = x.getImageData(0, 0, N, N).data;
  const out = x.createImageData(N, N);
  const h = (i: number, j: number) => src[((Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))) * 4)] / 255;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const dx = (h(i + 1, j) - h(i - 1, j)) * 2.2, dy = (h(i, j + 1) - h(i, j - 1)) * 2.2;
    const l = Math.hypot(dx, dy, 1);
    const k = (j * N + i) * 4;
    out.data[k] = (-dx / l * 0.5 + 0.5) * 255; out.data[k + 1] = (dy / l * 0.5 + 0.5) * 255; out.data[k + 2] = (1 / l * 0.5 + 0.5) * 255; out.data[k + 3] = 255;
  }
  x.putImageData(out, 0, 0);
  coinNormal = new THREE.CanvasTexture(c);
  return coinNormal;
};
export const useGold = (opts: { rough?: number; coin?: boolean; env?: number } = {}) => {
  const env = useStudioEnv();
  return useMemo(() => new THREE.MeshPhysicalMaterial({
    color: "#FFB540", metalness: 0.88, roughness: opts.rough ?? 0.24, envMap: env, envMapIntensity: opts.env ?? 1.25,
    clearcoat: 0.5, clearcoatRoughness: 0.12, normalMap: opts.coin ? coinNormalMap() : null, normalScale: new THREE.Vector2(0.9, 0.9),
    emissive: "#7A4400", emissiveIntensity: 0.42,
  }), [env, opts.rough, opts.coin, opts.env]);
};
export const useGems = () => {
  const env = useStudioEnv();
  return useMemo(() => ["#E0142E", "#1A56E8", "#14B060", "#F4F0FF", "#B030D8"].map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.03, metalness: 0.05, envMap: env, envMapIntensity: 2.4, clearcoat: 1, emissive: c, emissiveIntensity: 0.28, ior: 2.0, specularIntensity: 1 })), [env]);
};

/* ------------------------------ geometry ------------------------------ */
const coinGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.0055, 22);
const barGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-0.13, -0.03); s.lineTo(0.13, -0.03); s.lineTo(0.105, 0.03); s.lineTo(-0.105, 0.03); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.075, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  g.translate(0, 0, -0.0375);
  return g;
})();
const gemGeo = new THREE.OctahedronGeometry(0.035, 0);

/** instanced items: [x, y, z, rx, ry, rz, s] */
const Many: React.FC<{ geo: THREE.BufferGeometry; m: THREE.Material; items: number[][]; shadow?: boolean }> = ({ geo, m, items, shadow = true }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const im = ref.current; if (!im) return;
    const o = new THREE.Object3D();
    items.forEach(([x, y, z, rx = 0, ry = 0, rz = 0, s = 1], i) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
  }, [items]);
  return <instancedMesh ref={ref} args={[geo, m, items.length]} castShadow={shadow} receiveShadow frustumCulled={false} />;
};

/** a mound of gold coins with bars and gems on top. r = radius, h = height (metres) */
export const CoinPile: React.FC<{ p: V3; r?: number; h?: number; n?: number; seed?: number; bars?: number; gems?: number; s?: number }> = ({ p, r = 0.9, h = 0.55, n = 1400, seed = 1, bars = 6, gems = 26, s = 1 }) => {
  const gold = useGold({ coin: true, rough: 0.24 });
  const goldBase = useGold({ rough: 0.38 });
  const barM = useGold({ rough: 0.14 });
  const gemM = useGems();
  const surf = (d: number) => h * Math.pow(Math.max(0, 1 - d / r), 1.15);
  const { coins, barI, gemI } = useMemo(() => {
    const g = rng(seed);
    const coins: number[][] = [];
    for (let i = 0; i < n; i++) {
      const a = g() * Math.PI * 2, d = Math.sqrt(g()) * r * 1.05;
      const y = surf(d) + 0.004 + g() * 0.012;
      coins.push([Math.cos(a) * d, y, Math.sin(a) * d, (g() - 0.5) * 1.1, g() * 6.28, (g() - 0.5) * 1.1, 0.85 + g() * 0.35]);
    }
    const barI: number[][] = [];
    for (let i = 0; i < bars; i++) { const a = g() * Math.PI * 2, d = g() * r * 0.6; barI.push([Math.cos(a) * d, surf(d) + 0.02, Math.sin(a) * d, (g() - 0.5) * 0.6, g() * 6, (g() - 0.5) * 0.6, 1]); }
    const gemI: number[][] = [];
    for (let i = 0; i < gems; i++) { const a = g() * Math.PI * 2, d = Math.sqrt(g()) * r; gemI.push([Math.cos(a) * d, surf(d) + 0.02, Math.sin(a) * d, g() * 3, g() * 3, g() * 3, 0.7 + g() * 0.8]); }
    return { coins, barI, gemI };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, r, h, seed, bars, gems]);
  const mound = useMemo(() => { const pts: THREE.Vector2[] = []; for (let k = 0; k <= 16; k++) { const d = (k / 16) * r; pts.push(new THREE.Vector2(r - d + 0.001, surf(r - d) - 0.01)); } return new THREE.LatheGeometry(pts.reverse(), 40); }, [r, h]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={p} scale={s}>
      <mesh geometry={mound} material={goldBase} receiveShadow castShadow />
      <Many geo={coinGeo} m={gold} items={coins} />
      <Many geo={barGeo} m={barM} items={barI} />
      {gemM.map((m, k) => <Many key={k} geo={gemGeo} m={m} items={gemI.filter((_, i) => i % gemM.length === k)} shadow={false} />)}
    </group>
  );
};

/** neat stack of gold bars */
export const BarStack: React.FC<{ p: V3; ry?: number; rows?: number; cols?: number; s?: number }> = ({ p, ry = 0, rows = 3, cols = 4, s = 1 }) => {
  const barM = useGold({ rough: 0.12 });
  const items = useMemo(() => { const o: number[][] = []; for (let k = 0; k < rows; k++) for (let i = 0; i < cols - k; i++) o.push([(i - (cols - k - 1) / 2) * 0.27, 0.035 + k * 0.07, 0, 0, k % 2 ? 0.02 : -0.02, 0, 1]); return o; }, [rows, cols]);
  return <group position={p} rotation={[0, ry, 0]} scale={s}><Many geo={barGeo} m={barM} items={items} /></group>;
};

/** goblet (lathe) */
let gobletGeo: THREE.LatheGeometry | null = null;
export const Goblet: React.FC<{ p: V3; s?: number; tilt?: number }> = ({ p, s = 1, tilt = 0 }) => {
  const gold = useGold({ rough: 0.15 });
  const gemM = useGems();
  if (!gobletGeo) gobletGeo = new THREE.LatheGeometry([[0.001, 0], [0.07, 0], [0.072, 0.01], [0.02, 0.03], [0.014, 0.1], [0.03, 0.13], [0.07, 0.16], [0.085, 0.24], [0.08, 0.25], [0.06, 0.18], [0.02, 0.15]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
  return (
    <group position={p} rotation={[tilt, 0, tilt * 0.6]} scale={s}>
      <mesh geometry={gobletGeo} material={gold} castShadow />
      {[0, 1, 2].map((k) => <mesh key={k} position={[Math.cos(k * 2.1) * 0.08, 0.2, Math.sin(k * 2.1) * 0.08]} material={gemM[k]}><sphereGeometry args={[0.014, 10, 8]} /></mesh>)}
    </group>
  );
};

/** treasure chest: planks + gold bands + domed lid; `fill` heaps coins inside */
export const TreasureChest: React.FC<{ p: V3; ry?: number; s?: number; open?: number; fill?: boolean; glow?: number }> = ({ p, ry = 0, s = 1, open = 0, fill = true, glow = 1 }) => {
  const planks = usePlanks("#7A4A26", "#3A2210", 4, [1, 1]);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: planks, roughness: 0.8 }), [planks]);
  const band = useGold({ rough: 0.32, env: 1.2 });
  const W = 0.9, D = 0.55, H = 0.5;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh position={[0, H / 2, 0]} material={wood} castShadow receiveShadow><boxGeometry args={[W, H, D]} /></mesh>
      <mesh position={[0, H / 2, 0]} material={inkBack} scale={[1.02, 1.02, 1.03]}><boxGeometry args={[W, H, D]} /></mesh>
      {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, H / 2, 0]} material={band} castShadow><boxGeometry args={[0.07, H + 0.01, D + 0.012]} /></mesh>)}
      <mesh position={[0, 0.03, 0]} material={band}><boxGeometry args={[W + 0.012, 0.05, D + 0.012]} /></mesh>
      {!fill && <mesh position={[0, H + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[W - 0.07, D - 0.07]} /><meshStandardMaterial color="#160C06" roughness={1} /></mesh>}
      {fill && open > 0 && (
        <group position={[0, H - 0.08, 0]}>
          <CoinPile p={[0, 0, 0]} r={0.36} h={0.2} n={260} bars={1} gems={8} seed={7} s={1} />
          {glow > 0 && <pointLight position={[0, 0.35, 0.2]} color="#FFC860" intensity={1.6 * glow * open} distance={2.2} decay={1.5} />}
        </group>
      )}
      <group position={[0, H, -D / 2]} rotation={[-open * 1.75, 0, 0]}>
        <group position={[0, 0, D / 2]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={wood} castShadow><cylinderGeometry args={[D / 2, D / 2, W, 24, 1, false, 0, Math.PI]} /></mesh>
          <mesh position={[0, 0.005, 0]} material={wood}><boxGeometry args={[W, 0.012, D]} /></mesh>
          {[-0.3, 0.3].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={band}><cylinderGeometry args={[D / 2 + 0.008, D / 2 + 0.008, 0.07, 24, 1, true, 0, Math.PI]} /></mesh>)}
          <mesh position={[0, 0.0, D / 2 + 0.005]} material={band}><boxGeometry args={[0.1, 0.12, 0.02]} /></mesh>
        </group>
      </group>
    </group>
  );
};

/** coins falling from the sky (spinning), around c within `area` metres */
export const CoinRain3: React.FC<{ c: V3; from: number; n?: number; area?: number; height?: number; speed?: number }> = ({ c, from, n = 60, area = 4, height = 5, speed = 1 }) => {
  const f = useCurrentFrame();
  const gold = useGold({ coin: true, rough: 0.2 });
  const seeds = useMemo(() => { const g = rng(21); return Array.from({ length: n }, () => [g() - 0.5, g() - 0.5, g(), g()]); }, [n]);
  if (f < from) return null;
  return (
    <group position={c}>
      {seeds.map(([a, b, ph, sp], i) => {
        const y = height - (((f - from) * (0.07 + sp * 0.05) * speed + ph * height) % (height + 0.3));
        return <mesh key={i} geometry={coinGeo} material={gold} position={[a * area, y, b * area]} rotation={[f * 0.25 + i, f * 0.13 + i * 2, 0]} scale={2.2} castShadow />;
      })}
    </group>
  );
};

export const Tusk3: React.FC<{ p: V3; ry?: number; s?: number }> = ({ p, ry = 0, s = 1 }) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(new THREE.Vector3(t * 0.9, Math.sin(t * 1.6) * 0.35, 0)); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const g = new THREE.TubeGeometry(curve, 40, 0.07, 12, false);
    const pos = g.attributes.position as THREE.BufferAttribute;
    // taper toward the tip
    for (let i = 0; i < pos.count; i++) {
      const seg = Math.floor(i / 13) / 40;
      const cp = curve.getPoint(seg);
      const k = 1 - seg * 0.92;
      pos.setXYZ(i, cp.x + (pos.getX(i) - cp.x) * k, cp.y + (pos.getY(i) - cp.y) * k, cp.z + (pos.getZ(i) - cp.z) * k);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return <mesh geometry={geo} position={p} rotation={[0, ry, 0]} scale={s} material={mat("#F4EAD0", { rough: 0.35 })} castShadow />;
};
export const GiftBox3: React.FC<{ p?: V3; s?: number }> = ({ p = [0, 0, 0], s = 1 }) => (
  <group position={p} scale={s}>
    <mesh material={mat("#B8202E", { rough: 0.5 })} castShadow><boxGeometry args={[0.3, 0.22, 0.24]} /></mesh>
    <mesh material={mat("#F2C440", { metal: 0.4, rough: 0.35 })}><boxGeometry args={[0.06, 0.225, 0.245]} /></mesh>
    <mesh material={mat("#F2C440", { metal: 0.4, rough: 0.35 })}><boxGeometry args={[0.305, 0.225, 0.06]} /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.05, 0.13, 0]} rotation={[0, 0, sd * 0.6]} material={mat("#F2C440", { metal: 0.4, rough: 0.35 })}><torusGeometry args={[0.045, 0.012, 8, 16]} /></mesh>)}
  </group>
);
