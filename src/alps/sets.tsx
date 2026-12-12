import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Lights, rng, useCanvasTexture, V3 } from "../three/common";
import { Sky } from "../three/sea";
import { passY } from "./terrain";
export { passY, Mountains, Rock, Boulders, ShelterRock } from "./terrain";
export { Arrow, Bow, ChipBox, HornFlask, LeatherStrips, NeckRing } from "./kit";

/* ======================================================================== *
 *  The Lötschen Pass, Bernese Alps (c. 2,690 m).                            *
 *  Terrain: a snow saddle at the origin (travel along z) between ridged     *
 *  peaks; vertex colour by slope/height (snow, rock, ice, alpine meadow).   *
 *  Props: the boulder with its sheltering hollow, the Bronze Age kit        *
 *  (elm bow, flint-tipped arrows, leather, the wood-chip box of flour,      *
 *  horn flask), the bronze neck ring, blizzard, an ice block, the 2011      *
 *  excavation and a museum vitrine.                                         *
 * ======================================================================== */

export const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number, o = 5) => { let f = 0, a = 0.5, fr = 1; for (let i = 0; i < o; i++) { f += a * vnoise(x * fr + i * 17.3, y * fr - i * 9.1); a *= 0.5; fr *= 2.03; } return f; };

/* ------------------------------- atmosphere ------------------------------- */
export type Mood = "clear" | "storm" | "dusk" | "summer" | "autumn";
const MOODS: Record<Mood, { bg: string; fog: [string, number, number]; sun: number; key: string; keyPos: V3; hemi: number; sky: string; ground: string; top: string; hor: string; glow?: string; clouds: number; cloud?: string }> = {
  clear: { bg: "#B8D0E8", fog: ["#BCCDE2", 200, 1700], sun: 2.6, key: "#FFF4E2", keyPos: [40, 50, 30], hemi: 1.0, sky: "#CFE2FF", ground: "#5A5A60", top: "#2E66B8", hor: "#DDE8F4", glow: "#FFF6E0", clouds: 0.35 },
  storm: { bg: "#7E8A96", fog: ["#9AA6B2", 10, 160], sun: 1.1, key: "#DCE4EC", keyPos: [30, 40, 10], hemi: 1.4, sky: "#B8C4D0", ground: "#4A4E54", top: "#4E5A66", hor: "#A8B4C0", clouds: 1, cloud: "#B8C0C8" },
  dusk: { bg: "#3A3450", fog: ["#5A4A64", 180, 1100], sun: 1.6, key: "#FF9A6A", keyPos: [-60, 18, -40], hemi: 0.7, sky: "#8A7AB0", ground: "#2A2630", top: "#1E2448", hor: "#E8906A", glow: "#FFB070", clouds: 0.5, cloud: "#C88A8A" },
  summer: { bg: "#B4CCE6", fog: ["#BCCDE2", 200, 1700], sun: 2.6, key: "#FFF0DA", keyPos: [30, 45, 40], hemi: 1.0, sky: "#CFE2FF", ground: "#5A5A50", top: "#3A72C4", hor: "#E2ECF4", glow: "#FFF6E0", clouds: 0.45 },
  autumn: { bg: "#C2C8D2", fog: ["#C4C8D0", 150, 1300], sun: 2.2, key: "#FFE2B8", keyPos: [-40, 30, 30], hemi: 1.0, sky: "#D4DCE8", ground: "#5A5048", top: "#5A78A8", hor: "#E6E2DA", glow: "#FFE8C0", clouds: 0.7 },
};
export const AlpsMood: React.FC<{ mood: Mood; shadowAt?: V3; shadowSize?: number }> = ({ mood, shadowAt = [0, 0, 0], shadowSize = 10 }) => {
  const m = MOODS[mood];
  return (
    <>
      <Lights bg={m.bg} fog={m.fog} sun={m.sun} keyPos={m.keyPos} keyColor={m.key} hemi={m.hemi} sky={m.sky} ground={m.ground} shadowAt={shadowAt} shadowSize={shadowSize} />
      <Sky top={m.top} horizon={m.hor} glow={m.glow} glowX={0.6} radius={2200} clouds={m.clouds} cloudColor={m.cloud} />
    </>
  );
};

/* ---------------------------------- rocks --------------------------------- */
const rockGeo = (seed: number, detail = 3, sharp = 0.35) => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const r = rng(seed);
  const o = [r() * 10, r() * 10, r() * 10];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const k = 1 + sharp * (fbm(v.x * 1.6 + o[0], v.y * 1.6 + v.z * 0.7 + o[1], 4) - 0.5) * 2 + 0.12 * (vnoise(v.x * 5 + o[2], v.z * 5) - 0.5);
    const flat = v.y < -0.3 ? 0.6 + 0.4 * (1 + v.y) : 1;
    v.multiplyScalar(k);
    v.y *= flat;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};

/* ---------------------------------- weather --------------------------------- */
let flake: THREE.CanvasTexture | null = null;
const getFlake = () => {
  if (flake) return flake;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,0.6)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  flake = new THREE.CanvasTexture(c);
  return flake;
};
/** wind-driven snow: flakes stream along `wind` through a box centred on `at`, plus drifting veils */
export const Blizzard: React.FC<{ at: V3; size?: V3; n?: number; wind?: V3; k?: number; color?: string; flake?: number }> = ({ at, size = [16, 8, 16], n = 500, wind = [-9, -1.5, 2], k = 1, color = "#FFFFFF", flake = 0.09 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  const seeds = useMemo(() => { const r = rng(5); return Array.from({ length: n }, () => [r(), r(), r(), 0.6 + r() * 0.8]); }, [n]);
  useMemo(() => {
    const pos = new Float32Array(n * 3);
    seeds.forEach(([a, b, c, sp], i) => {
      const wrap = (v: number, s: number) => ((v % s) + s) % s - s / 2;
      pos[i * 3] = at[0] + wrap(a * size[0] + wind[0] * t * sp, size[0]);
      pos[i * 3 + 1] = at[1] + wrap(b * size[1] + wind[1] * t * sp + Math.sin(t * 3 + i) * 0.2, size[1]);
      pos[i * 3 + 2] = at[2] + wrap(c * size[2] + wind[2] * t * sp, size[2]);
    });
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  }, [geo, seeds, t, at, size, wind, n]);
  return (
    <>
      <points geometry={geo}>
        <pointsMaterial map={getFlake()} size={flake} transparent opacity={0.9 * k} depthWrite={false} color={color} sizeAttenuation />
      </points>
      {Array.from({ length: 8 }).map((_, i) => {
        const ph = (t * 0.35 + i / 8) % 1;
        return (
          <sprite key={i} position={[at[0] + size[0] * (0.5 - ph), at[1] - size[1] * 0.3 + (i % 3) * 0.8, at[2] + (i - 4) * 1.6]} scale={[9, 2.2, 1]}>
            <spriteMaterial map={getFlake()} color={color === "#FFFFFF" ? "#F4F8FC" : color} transparent opacity={0.22 * k * Math.sin(Math.PI * ph)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/* --------------------------- the survival kit --------------------------- */
/** the traveller's fur pelt, used for the flat-lay of the kit */
export const Pelt: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => {
  const tex = useCanvasTexture(256, 256, (ctx) => {
    const g = rng(21);
    ctx.fillStyle = "#7A6248"; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 12000; i++) { const x = g() * 256, y = g() * 256, l = 4 + g() * 9, v = 0.6 + g() * 0.7; ctx.strokeStyle = `rgba(${122 * v},${98 * v},${72 * v},0.7)`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (g() - 0.5) * 4, y + l); ctx.stroke(); }
  }, []);
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const g = rng(9);
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; const k = 1 + (g() - 0.5) * 0.25 + (Math.abs(Math.sin(a * 2)) > 0.95 ? 0.25 : 0); pts.push(new THREE.Vector2(Math.cos(a) * 0.9 * k, Math.sin(a) * 0.6 * k)); }
    const sg = new THREE.ShapeGeometry(new THREE.Shape(pts), 12);
    const pa = sg.attributes.position, uv = sg.attributes.uv;
    for (let i = 0; i < pa.count; i++) { uv.setXY(i, pa.getX(i) / 1.8 + 0.5, pa.getY(i) / 1.2 + 0.5); pa.setZ(i, (vnoise(pa.getX(i) * 4, pa.getY(i) * 4) - 0.5) * 0.03); }
    sg.computeVertexNormals();
    return sg;
  }, []);
  return (
    <mesh geometry={geo} position={p} rotation={[-Math.PI / 2 + r[0], r[1], r[2]]} scale={s} receiveShadow>
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
};

/** a block of old blue ice with the kit locked inside */
export const IceBlock: React.FC<{ p: V3; s?: number; melt?: number }> = ({ p, s = 1, melt = 0 }) => {
  const crack = useCanvasTexture(256, 256, (ctx) => {
    const g = rng(31);
    const gr = ctx.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#E8F6FC"); gr.addColorStop(1, "#8CC4DC");
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.3 + g() * 0.5})`; ctx.lineWidth = 0.5 + g() * 1.5; ctx.beginPath(); let x = g() * 256, y = g() * 256; ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (g() - 0.5) * 70; y += (g() - 0.5) * 70; ctx.lineTo(x, y); } ctx.stroke(); }
    for (let i = 0; i < 120; i++) { ctx.fillStyle = `rgba(255,255,255,${0.3 + g() * 0.5})`; ctx.beginPath(); ctx.arc(g() * 256, g() * 256, 0.8 + g() * 2.2, 0, Math.PI * 2); ctx.fill(); }
  }, []);
  const geo = useMemo(() => { const g = rockGeo(41, 2, 0.12); return g; }, []);
  return (
    <group position={p} scale={s}>
      <mesh geometry={geo} scale={[1.1 * (1 - melt * 0.3), 0.55 * (1 - melt * 0.4), 0.8 * (1 - melt * 0.3)]} renderOrder={3}>
        <meshPhysicalMaterial map={crack} color="#A8D8EE" transparent opacity={0.16} roughness={0.05} clearcoat={1} clearcoatRoughness={0.05} metalness={0} depthWrite={false} side={THREE.FrontSide} />
      </mesh>
    </group>
  );
};

/* --------------------------- the modern pass --------------------------- */
/** meltwater trickling over rock: animated rippled strips */
export const Meltwater: React.FC<{ pts: [number, number][]; w?: number }> = ({ pts, w = 0.5 }) => {
  const frame = useCurrentFrame();
  const tex = useCanvasTexture(64, 256, (ctx) => {
    const g = rng(2);
    ctx.fillStyle = "#8EB8C8"; ctx.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 80; i++) { ctx.strokeStyle = `rgba(255,255,255,${0.2 + g() * 0.5})`; ctx.lineWidth = 1 + g(); const y = g() * 256; ctx.beginPath(); ctx.moveTo(g() * 64, y); ctx.lineTo(g() * 64, y + 8 + g() * 10); ctx.stroke(); }
  }, []);
  useMemo(() => { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 6); tex.needsUpdate = true; }, [tex]);
  tex.offset.set(0, -frame * 0.03);
  const geo = useMemo(() => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let acc = 0;
    pts.forEach(([x, z], i) => {
      const [nx, nz] = i < pts.length - 1 ? [pts[i + 1][0] - x, pts[i + 1][1] - z] : [x - pts[i - 1][0], z - pts[i - 1][1]];
      const l = Math.hypot(nx, nz) || 1;
      const ox = (-nz / l) * w * 0.5, oz = (nx / l) * w * 0.5;
      if (i > 0) acc += Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]);
      pos.push(x + ox, passY(x + ox, z + oz) + 0.04, z + oz, x - ox, passY(x - ox, z - oz) + 0.04, z - oz);
      uv.push(0, acc / 3, 1, acc / 3);
      if (i > 0) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [pts, w]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial map={tex} transparent opacity={0.8} roughness={0.05} metalness={0.3} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** excavation under the rock: string grid, pegs, buckets, trowels, finds trays, a tarp */
export const Excavation: React.FC<{ p?: V3 }> = ({ p = [0, 0, 0] }) => (
  <group position={p}>
    {[-1.5, -0.5, 0.5, 1.5].map((x) => (
      <mesh key={`x${x}`} position={[x, 0.12, 0.6]}>
        <boxGeometry args={[0.008, 0.008, 3]} />
        <meshStandardMaterial color="#F2E040" emissive="#5A5010" emissiveIntensity={0.3} />
      </mesh>
    ))}
    {[-0.9, 0.1, 1.1, 2.1].map((z) => (
      <mesh key={`z${z}`} position={[0, 0.12, z]}>
        <boxGeometry args={[3, 0.008, 0.008]} />
        <meshStandardMaterial color="#F2E040" emissive="#5A5010" emissiveIntensity={0.3} />
      </mesh>
    ))}
    {[[-1.5, -0.9], [1.5, -0.9], [-1.5, 2.1], [1.5, 2.1]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.08, z]}>
        <cylinderGeometry args={[0.015, 0.015, 0.2, 6]} />
        <meshStandardMaterial color="#C8402F" />
      </mesh>
    ))}
    {[[2.4, 1.6, "#E8681E"], [2.8, 1.2, "#2E5E7A"]].map(([x, z, c], i) => (
      <mesh key={i} position={[x as number, 0.15, z as number]} castShadow>
        <cylinderGeometry args={[0.16, 0.13, 0.3, 16]} />
        <meshStandardMaterial color={c as string} roughness={0.6} />
      </mesh>
    ))}
    <mesh position={[-2.4, 0.04, 1.6]} castShadow>
      <boxGeometry args={[0.6, 0.08, 0.4]} />
      <meshStandardMaterial color="#E8E4DA" roughness={0.6} />
    </mesh>
    <mesh position={[2.2, 0.03, 0.4]} rotation={[0, 0.6, 0]}>
      <boxGeometry args={[0.12, 0.01, 0.07]} />
      <meshStandardMaterial color="#9AA0A8" metalness={0.8} roughness={0.3} />
    </mesh>
  </group>
);

/** museum vitrine with the kit on a plinth, spotlit in a dark gallery */
export const Museum: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const wall = useCanvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = "#1E2228"; ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = "#C8A060"; ctx.font = "bold 34px Georgia"; ctx.fillText("LÖTSCHENPASS", 40, 90);
    ctx.fillStyle = "#D8D4CC"; ctx.font = "22px Georgia"; ctx.fillText("2690 m · c. 2000 BC", 40, 130);
    ctx.fillStyle = "rgba(200,160,96,0.6)"; ctx.fillRect(40, 150, 300, 2);
  }, []);
  const label = useCanvasTexture(256, 96, (ctx) => {
    ctx.fillStyle = "#F2EEE4"; ctx.fillRect(0, 0, 256, 96);
    ctx.fillStyle = "#2A2420"; ctx.font = "bold 18px Georgia"; ctx.fillText("Wood-chip box", 14, 30);
    ctx.font = "14px Georgia"; ctx.fillText("with traces of flour", 14, 52); ctx.fillText("Bronze Age, c. 2000 BC", 14, 74);
  }, []);
  return (
    <>
      <color attach="background" args={["#0E1014"]} />
      <ambientLight intensity={0.25} />
      <spotLight position={[0.6, 4.2, 1.6]} angle={0.42} penumbra={0.6} intensity={60} distance={12} castShadow color="#FFF2DE" />
      <pointLight position={[-2, 2.5, 2]} intensity={4} color="#6A8ACC" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#2A2622" roughness={0.35} metalness={0.2} />
      </mesh>
      <mesh position={[0, 2.5, -2.4]}>
        <planeGeometry args={[8, 5]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 1.0, 0.9]} />
        <meshStandardMaterial color="#E6E2DA" roughness={0.7} />
      </mesh>
      <group position={[0, 1.0, 0]}>{children}</group>
      <mesh position={[0, 1.36, 0]} renderOrder={4}>
        <boxGeometry args={[1.36, 0.72, 0.86]} />
        <meshPhysicalMaterial color="#DDEEF4" transparent opacity={0.12} roughness={0.02} clearcoat={1} depthWrite={false} />
      </mesh>
      {[[-0.68, -0.43], [0.68, -0.43], [-0.68, 0.43], [0.68, 0.43]].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.36, z]}>
          <boxGeometry args={[0.012, 0.72, 0.012]} />
          <meshStandardMaterial color="#9AA0A8" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.42, 0.88, 0.452]} rotation={[-0.25, 0, 0]}>
        <planeGeometry args={[0.38, 0.14]} />
        <meshStandardMaterial map={label} roughness={0.6} />
      </mesh>
    </>
  );
};

/** merged pine silhouettes for the low valley */
export const ValleyPines: React.FC<{ n?: number }> = ({ n = 260 }) => {
  const { geo, items } = useMemo(() => {
    const cones = [0, 1, 2, 3].map((k) => { const g = new THREE.ConeGeometry(2.2 - k * 0.45, 3, 8); g.translate(0, 2.8 + k * 1.5, 0); return g; });
    const trunk = new THREE.CylinderGeometry(0.15, 0.25, 3, 6); trunk.translate(0, 1.5, 0);
    const geo = mergeGeometries([...cones, trunk])!;
    const r = rng(14);
    const items: { p: V3; s: number; ry: number }[] = [];
    let guard = 0;
    while (items.length < n && guard++ < n * 20) {
      const x = (r() - 0.5) * 300, z = 90 + r() * 260;
      const y = passY(x, z);
      if (y > -35) continue;
      items.push({ p: [x, y - 0.3, z], s: 0.8 + r() * 0.9, ry: r() * 6 });
    }
    return { geo, items };
  }, [n]);
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: "#2E4A2A", roughness: 0.95, flatShading: true }), items.length);
    const o = new THREE.Object3D();
    items.forEach((it, i) => { o.position.set(...it.p); o.rotation.set(0, it.ry, 0); o.scale.setScalar(it.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    return m;
  }, [geo, items]);
  return <primitive object={mesh} />;
};

/** footprints trail in the snow along a path */
export const Footprints: React.FC<{ pts: [number, number][]; upTo?: number }> = ({ pts, upTo = 1 }) => {
  const prints = useMemo(() => {
    const out: { p: V3; ry: number }[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      const l = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(l / 0.35);
      const ry = Math.atan2(x1 - x0, z1 - z0);
      for (let k = 0; k < n; k++) { const t = k / n; const sd = (out.length % 2 ? 1 : -1) * 0.12; const x = x0 + (x1 - x0) * t + Math.cos(ry) * sd, z = z0 + (z1 - z0) * t - Math.sin(ry) * sd; out.push({ p: [x, passY(x, z) + 0.015, z], ry }); }
    }
    return out;
  }, [pts]);
  return (
    <>
      {prints.slice(0, Math.floor(prints.length * upTo)).map((f, i) => (
        <mesh key={i} position={f.p} rotation={[-Math.PI / 2, 0, f.ry]}>
          <circleGeometry args={[0.09, 10]} />
          <meshStandardMaterial color="#B8C8DC" roughness={1} />
        </mesh>
      ))}
    </>
  );
};
