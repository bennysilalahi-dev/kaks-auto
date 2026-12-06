import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Lights, rng, useCanvasTexture, V3 } from "../three/common";
import { Sky } from "../three/sea";
import { Flag } from "./sets";
import { SoftSmoke } from "./town";

/* ======================================================================== *
 *  The Swedish countryside, 1497: a smooth rolling heightfield (fbm noise)   *
 *  with grass shading by slope and height, a dirt road, grass clumps and     *
 *  wildflowers, pine and birch woods on the hills, a fortress on a far       *
 *  ridge, and King Hans's army: pike squares, a camp of striped pavilions,   *
 *  field guns and banners.                                                  *
 * ======================================================================== */

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number, o = 5) => { let f = 0, amp = 0.5, fr = 1; for (let i = 0; i < o; i++) { f += amp * vnoise(x * fr + i * 17.3, y * fr - i * 9.1); amp *= 0.5; fr *= 2.03; } return f; };
const roadX = (z: number) => 7 + 4.5 * Math.sin(z * 0.045) + z * 0.05;

/** terrain height: dead flat where the army stands, gentle swells nearby, rolling hills and a far ridge */
export const groundY = (x: number, z: number) => {
  const d = Math.hypot(x * 0.8, z);
  const near = (fbm(x * 0.08, z * 0.08, 3) - 0.5) * 1.2 * sm(10, 24, d);
  const hills = Math.pow(fbm(x * 0.011 + 3, z * 0.011 - 1, 5), 1.6) * 34 * sm(22, 110, d);
  const ridge = 30 * sm(150, 260, -z) * (0.6 + 0.4 * fbm(x * 0.02, 5, 3));
  const road = -0.25 * Math.exp(-(((x - roadX(z)) / 2.2) ** 2)) * sm(10, 20, d);
  return near + hills + ridge + road;
};

const Terrain: React.FC = () => {
  const geo = useMemo(() => {
    const W = 420, D = 330, NX = 230, NZ = 190;
    const g = new THREE.PlaneGeometry(W, D, NX, NZ);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -D / 2 + 40);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const n = g.attributes.normal;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color(), lush = new THREE.Color("#4E7A30"), dry = new THREE.Color("#8AA24E"), dark = new THREE.Color("#35532A"), soil = new THREE.Color("#7A6A4A"), road = new THREE.Color("#8E7E5E");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = fbm(x * 0.05, z * 0.05, 4);
      c.copy(lush).lerp(dry, sm(0.35, 0.75, k) * 0.8 + sm(8, 30, y) * 0.25);
      c.lerp(dark, sm(0.55, 0.25, fbm(x * 0.13 + 7, z * 0.13, 3)) * 0.45);
      const slope = 1 - n.getY(i);
      c.lerp(soil, sm(0.12, 0.35, slope) * 0.6);
      const rd = Math.exp(-(((x - roadX(z)) / 1.6) ** 2)) * sm(4, 10, Math.hypot(x, z));
      c.lerp(road, rd * 0.9);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const grass = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(4);
    ctx.fillStyle = "#D8E2C8"; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const x = r() * 512, y = r() * 512, l = 3 + r() * 8, v = 150 + r() * 105;
      ctx.strokeStyle = `rgba(${v * 0.82},${v},${v * 0.7},0.55)`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - 0.5) * 3, y - l); ctx.stroke();
    }
  }, []);
  useMemo(() => { grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(140, 110); grass.needsUpdate = true; }, [grass]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors map={grass} roughness={0.95} />
    </mesh>
  );
};

/** instanced object list with per-instance colour */
const Instances: React.FC<{ geo: THREE.BufferGeometry; mat: THREE.Material; items: { p: V3; r?: number; s: number | V3; c?: THREE.Color }[]; shadow?: boolean }> = ({ geo, mat, items, shadow = true }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      o.position.set(...it.p);
      o.rotation.set(0, it.r ?? 0, 0);
      if (typeof it.s === "number") o.scale.setScalar(it.s); else o.scale.set(...it.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (it.c) m.setColorAt(i, it.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  }, [geo, mat, items, shadow]);
  return <primitive object={mesh} />;
};

const Woods: React.FC = () => {
  const { pineF, pineT, birchF, birchT } = useMemo(() => {
    const cones = [0, 1, 2, 3, 4].map((k) => { const g = new THREE.ConeGeometry(2.6 - k * 0.45, 3.2, 9); g.translate(0, 3.2 + k * 1.55, 0); return g; });
    const pf = mergeGeometries(cones)!;
    const pt = new THREE.CylinderGeometry(0.16, 0.3, 4, 6); pt.translate(0, 2, 0);
    const blobs = [[0, 6.2, 0, 2.2], [0.9, 5.2, 0.4, 1.6], [-0.8, 5.4, -0.3, 1.7], [0.2, 7.4, 0.2, 1.4]].map(([x, y, z, r]) => { const g = new THREE.IcosahedronGeometry(r, 1); g.translate(x, y, z); return g; });
    const bf = mergeGeometries(blobs)!;
    const bt = new THREE.CylinderGeometry(0.12, 0.2, 5.4, 6); bt.translate(0, 2.7, 0);
    return { pineF: pf, pineT: pt, birchF: bf, birchT: bt };
  }, []);
  const mats = useMemo(() => ({
    pine: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.95, flatShading: true }),
    bark: new THREE.MeshStandardMaterial({ color: "#4A3A2A", roughness: 1 }),
    birchBark: new THREE.MeshStandardMaterial({ color: "#E4E0D4", roughness: 0.9 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.95, flatShading: true }),
  }), []);
  const { pines, birches } = useMemo(() => {
    const r = rng(61);
    const pines: { p: V3; r: number; s: number; c: THREE.Color }[] = [];
    const birches: { p: V3; r: number; s: number; c: THREE.Color }[] = [];
    let guard = 0;
    while (pines.length < 700 && guard++ < 9000) {
      const x = (r() - 0.5) * 380, z = 30 - r() * 300;
      const d = Math.hypot(x, z);
      if (d < 26 || Math.abs(x - roadX(z)) < 4) continue;
      const y = groundY(x, z);
      const dens = fbm(x * 0.02 + 11, z * 0.02, 3);
      if (dens < 0.48 - Math.min(0.15, y * 0.01)) continue;
      pines.push({ p: [x, y - 0.3, z], r: r() * 6, s: 0.8 + r() * 0.8, c: new THREE.Color().setHSL(0.3 + r() * 0.04, 0.42, 0.075 + r() * 0.05) });
    }
    guard = 0;
    while (birches.length < 160 && guard++ < 4000) {
      const x = (r() - 0.5) * 200, z = 10 - r() * 120;
      const d = Math.hypot(x, z);
      if (d < 20 || Math.abs(x - roadX(z)) < 4) continue;
      if (fbm(x * 0.03 - 4, z * 0.03, 3) < 0.52) continue;
      birches.push({ p: [x, groundY(x, z) - 0.2, z], r: r() * 6, s: 0.8 + r() * 0.6, c: new THREE.Color().setHSL(0.22 + r() * 0.05, 0.42, 0.17 + r() * 0.07) });
    }
    return { pines, birches };
  }, []);
  return (
    <>
      <Instances geo={pineT} mat={mats.bark} items={pines} />
      <Instances geo={pineF} mat={mats.pine} items={pines} />
      <Instances geo={birchT} mat={mats.birchBark} items={birches} />
      <Instances geo={birchF} mat={mats.leaf} items={birches} />
    </>
  );
};

/** grass clumps (crossed alpha cards) and wildflowers in the foreground */
const Meadow: React.FC = () => {
  const card = useCanvasTexture(128, 128, (ctx) => {
    const r = rng(12);
    ctx.clearRect(0, 0, 128, 128);
    for (let i = 0; i < 60; i++) {
      const x = 20 + r() * 88, h = 50 + r() * 75, bend = (r() - 0.5) * 30, v = 90 + r() * 90;
      ctx.strokeStyle = `rgb(${v * 0.6},${v},${v * 0.35})`; ctx.lineWidth = 1.5 + r() * 2;
      ctx.beginPath(); ctx.moveTo(x, 128); ctx.quadraticCurveTo(x + bend * 0.3, 128 - h * 0.6, x + bend, 128 - h); ctx.stroke();
    }
  }, []);
  const geo = useMemo(() => {
    const parts = [0, Math.PI / 3, (2 * Math.PI) / 3].map((a) => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); g.rotateY(a); return g; });
    return mergeGeometries(parts)!;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: card, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 }), [card]);
  const flowerGeo = useMemo(() => new THREE.SphereGeometry(0.05, 6, 4), []);
  const flowerMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.6 }), []);
  const { clumps, flowers } = useMemo(() => {
    const r = rng(33);
    const clumps: { p: V3; r: number; s: V3; c: THREE.Color }[] = [];
    const flowers: { p: V3; s: number; c: THREE.Color }[] = [];
    while (clumps.length < 2600) {
      const x = (r() - 0.5) * 44, z = 9 - r() * 30;
      if (Math.abs(x - roadX(z)) < 1.3) continue;
      const near = Math.hypot(x, z - 0.5) < 6.5;
      const h = near ? 0.22 + r() * 0.12 : 0.35 + r() * 0.35;
      clumps.push({ p: [x, groundY(x, z) - 0.02, z], r: r() * 6, s: [h * 1.4, h, h * 1.4], c: new THREE.Color().setHSL(0.24 + r() * 0.05, 0.5, 0.45 + r() * 0.2) });
    }
    const pal = ["#F4F0E0", "#F2D040", "#C84A8A", "#7A8AE0"];
    for (let i = 0; i < 500; i++) {
      const x = (r() - 0.5) * 40, z = 8 - r() * 26;
      flowers.push({ p: [x, groundY(x, z) + 0.18 + r() * 0.1, z], s: 0.6 + r() * 0.8, c: new THREE.Color(pal[Math.floor(r() * pal.length)]) });
    }
    return { clumps, flowers };
  }, []);
  return (
    <>
      <Instances geo={geo} mat={mat} items={clumps} shadow={false} />
      <Instances geo={flowerGeo} mat={flowerMat} items={flowers} shadow={false} />
    </>
  );
};

/** marching pike squares: bodies, heads, helmets and long pikes, bobbing in step */
const PikeSquare: React.FC<{ at: [number, number]; cols: number; rows: number; seed: number; ry?: number }> = ({ at, cols, rows, seed, ry = 0 }) => {
  const frame = useCurrentFrame();
  const g = useMemo(() => {
    const body = new THREE.CylinderGeometry(0.22, 0.28, 0.95, 8); body.translate(0, 0.95, 0);
    const legs = new THREE.CylinderGeometry(0.2, 0.18, 0.5, 6); legs.translate(0, 0.25, 0);
    const head = new THREE.SphereGeometry(0.2, 10, 8); head.translate(0, 1.62, 0);
    const helm = new THREE.SphereGeometry(0.23, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); helm.translate(0, 1.68, 0);
    const pike = new THREE.CylinderGeometry(0.025, 0.03, 5.6, 4); pike.translate(0.32, 2.3, 0);
    const tip = new THREE.ConeGeometry(0.05, 0.3, 4); tip.translate(0.32, 5.25, 0);
    return { body, legs, head, helm, pike: mergeGeometries([pike, tip])! };
  }, []);
  const mats = useMemo(() => ({
    body: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.85 }),
    legs: new THREE.MeshStandardMaterial({ color: "#3A3430", roughness: 0.9 }),
    head: new THREE.MeshStandardMaterial({ color: "#F0E2D0", roughness: 0.7 }),
    helm: new THREE.MeshStandardMaterial({ color: "#9AA0A8", roughness: 0.35, metalness: 0.8 }),
    pike: new THREE.MeshStandardMaterial({ color: "#6A5038", roughness: 0.8 }),
  }), []);
  const men = useMemo(() => {
    const r = rng(seed);
    const pal = ["#B8282E", "#E8E2D4", "#D8A838", "#2E4A8A", "#7A2A3A"];
    const out: { x: number; z: number; ph: number; c: THREE.Color; tilt: number }[] = [];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const lx = (i - cols / 2) * 1.05 + (r() - 0.5) * 0.25, lz = (j - rows / 2) * 1.05 + (r() - 0.5) * 0.25;
      const x = at[0] + lx * Math.cos(ry) + lz * Math.sin(ry), z = at[1] - lx * Math.sin(ry) + lz * Math.cos(ry);
      out.push({ x, z, ph: (i + j) % 2 ? 0 : Math.PI, c: new THREE.Color(pal[Math.floor(r() * pal.length)]), tilt: (r() - 0.5) * 0.08 });
    }
    return out;
  }, [at, cols, rows, seed, ry]);
  const meshes = useMemo(() => (["legs", "body", "head", "helm", "pike"] as const).map((k) => {
    const m = new THREE.InstancedMesh(g[k], mats[k], men.length);
    m.castShadow = true;
    if (k === "body") men.forEach((mn, i) => m.setColorAt(i, mn.c));
    return m;
  }), [g, mats, men]);
  useMemo(() => {
    const o = new THREE.Object3D();
    const t = frame / 30;
    meshes.forEach((m) => {
      men.forEach((mn, i) => {
        const bob = Math.abs(Math.sin(t * 3.4 + mn.ph)) * 0.06;
        o.position.set(mn.x, groundY(mn.x, mn.z) + bob, mn.z);
        o.rotation.set(0, ry + 0.4, mn.tilt + Math.sin(t * 3.4 + mn.ph) * 0.02);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    });
  }, [frame, meshes, men, ry]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} />)}</>;
};

const Pavilion: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 1 }) => {
  const tex = useCanvasTexture(256, 64, (ctx) => {
    for (let x = 0; x < 256; x += 16) { ctx.fillStyle = (x / 16) % 2 ? "#F2ECDC" : seed % 2 ? "#B8202E" : "#2E4A8A"; ctx.fillRect(x, 0, 16, 64); }
    ctx.fillStyle = "#D8B048"; ctx.fillRect(0, 54, 256, 10);
  }, [seed]);
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.0, 2.0, 2.0, 24, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.0, 0]} castShadow>
        <coneGeometry args={[2.3, 2.0, 24, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.9, 2.01]}>
        <planeGeometry args={[0.9, 1.8]} />
        <meshStandardMaterial color="#2A1E16" />
      </mesh>
      <Flag p={[0, 4.6, 0]} w={0.9} h={0.55} kind="dk" pole={1.0} />
    </group>
  );
};

const FieldGun: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 2 - 0.12]} castShadow>
      <cylinderGeometry args={[0.13, 0.19, 2.2, 14]} />
      <meshStandardMaterial color="#9A7440" metalness={0.85} roughness={0.32} />
    </mesh>
    <mesh position={[-0.6, 0.4, 0]} rotation={[0, 0, 0.25]} castShadow>
      <boxGeometry args={[2.4, 0.18, 0.4]} />
      <meshStandardMaterial color="#5A3E26" roughness={0.85} />
    </mesh>
    {[-0.34, 0.34].map((z) => (
      <group key={z} position={[0.2, 0.5, z]}>
        <mesh>
          <torusGeometry args={[0.46, 0.05, 8, 24]} />
          <meshStandardMaterial color="#4A3220" roughness={0.8} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI) / 6]}>
            <boxGeometry args={[0.9, 0.04, 0.04]} />
            <meshStandardMaterial color="#5A3E26" />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** the far fortress on its ridge, flying the Swedish flag */
const Fortress: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 4, 0]} castShadow>
      <boxGeometry args={[30, 8, 18]} />
      <meshStandardMaterial color="#B8B09C" roughness={0.9} />
    </mesh>
    {[[-15, 9], [15, 9], [-15, -9], [15, -9]].map(([x, z], i) => (
      <group key={i} position={[x, 0, z]}>
        <mesh position={[0, 6, 0]} castShadow>
          <cylinderGeometry args={[2.6, 2.9, 12, 16]} />
          <meshStandardMaterial color="#B0A894" roughness={0.9} />
        </mesh>
        <mesh position={[0, 14.5, 0]}>
          <coneGeometry args={[3.0, 5, 16]} />
          <meshStandardMaterial color="#5E9080" roughness={0.6} metalness={0.3} />
        </mesh>
      </group>
    ))}
    <mesh position={[0, 11, -2]} castShadow>
      <boxGeometry args={[7, 22, 7]} />
      <meshStandardMaterial color="#C0B8A4" roughness={0.9} />
    </mesh>
    <mesh position={[0, 25, -2]} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[5.2, 7, 4]} />
      <meshStandardMaterial color="#5E9080" roughness={0.6} metalness={0.3} />
    </mesh>
    <Flag p={[0, 31, -2]} w={4} h={2.5} kind="se" pole={3} />
  </group>
);

/** the whole landscape for "two more years and a whole army" */
export const Countryside: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 0, 2] }) => (
  <>
    <Lights bg="#BFD2E2" fog={["#C4D2DE", 70, 520]} sun={2.9} keyPos={[34, 40, 26]} keyColor="#FFF2DC" hemi={1.0} sky="#C4DAF4" ground="#3E4A2A" shadowAt={shadowAt} shadowSize={14} />
    <Sky top="#4A7EC0" horizon="#DCE8F0" glow="#FFF8E4" glowX={0.62} radius={800} clouds={0.5} cloudColor="#FFFFFF" />
    <Terrain />
    <Woods />
    <Meadow />
    <PikeSquare at={[-11, -22]} cols={12} rows={7} seed={3} ry={0.1} />
    <PikeSquare at={[13, -30]} cols={10} rows={7} seed={8} ry={-0.15} />
    <PikeSquare at={[-2, -44]} cols={14} rows={6} seed={13} ry={0.05} />
    {[[-16, -12, 1], [-21, -16, 2], [17, -14, 3], [22, -19, 4], [-27, -24, 5]].map(([x, z, k]) => (
      <Pavilion key={k} p={[x, groundY(x, z), z]} s={1.1} seed={k} />
    ))}
    <FieldGun p={[-6.4, groundY(-6.4, -3.6), -3.6]} ry={-0.5} />
    <FieldGun p={[6.6, groundY(6.6, -4.2), -4.2]} ry={Math.PI + 0.4} />
    <group position={[-12, groundY(-12, -9), -9]}>
      {[0, 1, 2, 3, 4].map((k) => (
        <mesh key={k} position={[0, 0.08, 0]} rotation={[0, (k * Math.PI) / 5, Math.PI / 2]}>
          <cylinderGeometry args={[0.06, 0.06, 1.0, 6]} />
          <meshStandardMaterial color="#2A1A10" />
        </mesh>
      ))}
      <SoftSmoke p={[0, 0.3, 0]} s={1.2} n={12} color="#DAD6D0" drift={0.8} rate={0.18} opacity={0.5} />
    </group>
    <Fortress p={[46, groundY(46, -175) - 2, -175]} s={1.2} />
  </>
);
