import React, { useMemo } from "react";
import * as THREE from "three";
import { rng, useCanvasTexture, V3 } from "../three/common";

/* ======================================================================== *
 *  Lötschen Pass terrain, v2.                                               *
 *  - a broad snow saddle at the origin (the route runs along z)             *
 *  - crags and rock walls rising to ±x, a ring of big peaks far away         *
 *  - the glacier filling the U-valley on the north (-z) side, with           *
 *    crevasses across the flow and dark medial moraines                      *
 *  - colour by slope / height: snow on gentle ground, rock strata on steep   *
 *    faces, scree fans at their feet, meadows far below                      *
 *  The grid is dense in the middle (≈0.5 m) and coarse far away (≈8 m).      *
 *  Faceted granite boulders: convex plane-clipped polyhedra with lichen and  *
 *  snow lying on their upward faces.                                         *
 * ======================================================================== */

const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number, o = 5) => { let f = 0, a = 0.5, fr = 1; for (let i = 0; i < o; i++) { f += a * vnoise(x * fr + i * 17.3, y * fr - i * 9.1); a *= 0.5; fr *= 2.03; } return f; };
const ridged = (x: number, y: number, o = 6) => { let f = 0, a = 0.55, fr = 1, w = 1; for (let i = 0; i < o; i++) { let n = 1 - Math.abs(vnoise(x * fr + i * 7.7, y * fr + i * 3.1) * 2 - 1); n *= n * w; w = Math.min(1, n * 1.6); f += a * n; a *= 0.5; fr *= 2.1; } return f; };

/** glacier centre-line (it meanders down the north valley) and half-width */
const glacierX = (z: number) => 18 * Math.sin(z * 0.012) - 6;
const glacierMask = (x: number, z: number) => sm(-35, -80, z) * sm(70, 38, Math.abs(x - glacierX(z)));

const rockY = (x: number, z: number) => {
  const ax = Math.abs(x), d = Math.hypot(x, z);
  const zz = Math.min(z * z, 220 * 220);
  let h = 0.0012 * Math.max(0, ax - 22) ** 2 - 0.0006 * zz;
  h += Math.pow(ridged(x * 0.0042 + 4, z * 0.0042 - 2), 1.8) * 420 * sm(60, 260, ax);
  h += 16 * (ridged(x * 0.045, z * 0.03 + 3, 5) - 0.35) * sm(26, 80, ax);
  h += 30 * (ridged(x * 0.012 + 2, z * 0.012, 4) - 0.4) * sm(40, 120, ax);
  h += 300 * sm(300, 620, Math.hypot(x * 0.85, z)) * (0.15 + 0.85 * Math.pow(ridged(x * 0.0036 + 11, z * 0.0036, 5), 2));
  h += 0.7 * (fbm(x * 0.12, z * 0.12, 4) - 0.5) * sm(6, 20, d);
  h += 0.18 * (fbm(x * 0.5, z * 0.5, 3) - 0.5) * sm(3, 9, d);
  return h;
};
/** the glacier surface: gently convex across the valley, falling with the valley */
const iceY = (x: number, z: number) => -0.0006 * Math.min(z * z, 220 * 220) + 4 - 0.0035 * (x - glacierX(z)) ** 2 + 0.5 * (fbm(x * 0.05, z * 0.05, 3) - 0.5);

/** height and whether that point lies on the glacier ice */
const surf = (x: number, z: number): [number, number] => {
  const r = rockY(x, z);
  const m = glacierMask(x, z);
  if (m <= 0) return [r, 0];
  const carved = r - 14 * m; // U-valley carved by the ice
  const ice = iceY(x, z) * m + carved * (1 - m);
  return ice > carved ? [ice, m] : [carved, 0];
};
export const passY = (x: number, z: number) => surf(x, z)[0];

/* ------------------------------- terrain mesh ------------------------------- */
const cache = new Map<number, THREE.BufferGeometry>();
const buildTerrain = (snow: number) => {
  const hit = cache.get(snow);
  if (hit) return hit;
  const N = 360, S = 950, P = 2.4;
  const map = (u: number) => Math.sign(u) * Math.pow(Math.abs(u), P) * S;
  const pos = new Float32Array((N + 1) * (N + 1) * 3), uv = new Float32Array((N + 1) * (N + 1) * 2);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = map((i / N) * 2 - 1), z = map((j / N) * 2 - 1), k = j * (N + 1) + i;
    pos[k * 3] = x; pos[k * 3 + 1] = passY(x, z); pos[k * 3 + 2] = z;
    uv[k * 2] = x / 5; uv[k * 2 + 1] = z / 5;
  }
  const idx: number[] = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const col = new Float32Array(pos.length);
  const c = new THREE.Color();
  const rockA = new THREE.Color("#4E4842"), rockB = new THREE.Color("#2E2A27"), rockC = new THREE.Color("#5E5044"), lichen = new THREE.Color("#6E6E44");
  const scree = new THREE.Color("#6E6860"), snowW = new THREE.Color("#F4F7FB"), snowB = new THREE.Color("#C6D4E8"), meadow = new THREE.Color("#6E8848");
  const ice = new THREE.Color("#CFE4F0"), iceDeep = new THREE.Color("#7FA8CC"), crev = new THREE.Color("#2E5478"), moraine = new THREE.Color("#5E5850");
  const sun = new THREE.Vector3(0.5, 0.6, 0.6).normalize();
  for (let k = 0; k < pos.length / 3; k++) {
    const x = pos[k * 3], y = pos[k * 3 + 1], z = pos[k * 3 + 2];
    const ny = n.getY(k), slope = 1 - ny;
    // rock with strata bands and lichen
    const band = fbm(y * 0.09 + x * 0.004, z * 0.004, 3);
    c.copy(rockA).lerp(rockB, sm(0.35, 0.7, band)).lerp(rockC, sm(0.62, 0.8, fbm(x * 0.02, z * 0.02 + 5, 3)) * 0.6);
    c.lerp(lichen, sm(0.7, 0.85, fbm(x * 0.3, z * 0.3, 2)) * 0.25);
    // scree fans on mid slopes
    c.lerp(scree, sm(0.5, 0.25, slope) * 0.7);
    // meadow far below
    c.lerp(meadow, sm(-50, -110, y) * sm(0.45, 0.15, slope));
    // snow: gentle ground and ledges, scoured on wind-exposed crests, less when melting
    const line = -40 + (1 - snow) * 70 + (fbm(x * 0.03, z * 0.03, 3) - 0.5) * 40;
    const lim = 0.12 + 0.1 * snow;
    let cover = sm(lim + 0.07, lim - 0.04, slope) * sm(line - 8, line + 8, y);
    cover *= 1 - 0.5 * sm(0.62, 0.75, fbm(x * 0.06 + 3, z * 0.06, 3)) * (1 - snow * 0.6);
    const shade = Math.max(0, n.getX(k) * sun.x + ny * sun.y + n.getZ(k) * sun.z);
    const sc = snowW.clone().lerp(snowB, (1 - shade) * 0.45);
    c.lerp(sc, Math.min(1, cover));
    // glacier: ice with crevasses across the flow and dark medial moraines
    const m = surf(x, z)[1];
    if (m > 0.05) {
      const across = x - glacierX(z);
      const cr = Math.pow(Math.max(0, Math.sin(z * 0.42 + Math.sin(across * 0.08) * 2 + fbm(x * 0.05, z * 0.05, 3) * 6)), 24) * sm(0.2, 0.7, fbm(x * 0.04 + 9, z * 0.04, 3));
      const gl = ice.clone().lerp(iceDeep, sm(0.4, 0.8, fbm(x * 0.08, z * 0.08, 3)) * 0.4).lerp(crev, cr * 0.85);
      gl.lerp(moraine, Math.exp(-(((across - 8) / 2.5) ** 2)) * 0.7 + sm(28, 36, Math.abs(across)) * 0.6);
      gl.lerp(snowW, snow * 0.55 * (1 - cr));
      c.lerp(gl, sm(0.05, 0.4, m));
    }
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  cache.set(snow, g);
  return g;
};

export const Mountains: React.FC<{ snow?: number }> = ({ snow = 1 }) => {
  const geo = useMemo(() => buildTerrain(snow), [snow]);
  const detail = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(6);
    ctx.fillStyle = "#EEEEEE"; ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 2) { // wind ripples (sastrugi)
      const v = 236 + Math.sin(y * 0.35 + Math.sin(y * 0.05) * 4) * 5;
      ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(0, y, 512, 2);
    }
    for (let i = 0; i < 7000; i++) { const v = 200 + r() * 55; ctx.fillStyle = `rgba(${v},${v},${v},0.8)`; ctx.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 900; i++) { const v = 130 + r() * 60; ctx.fillStyle = `rgba(${v},${v - 4},${v - 8},0.35)`; ctx.fillRect(r() * 512, r() * 512, 1, 1); }
  }, []);
  useMemo(() => { detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.needsUpdate = true; }, [detail]);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors map={detail} bumpMap={detail} bumpScale={1.2} roughness={0.82} />
    </mesh>
  );
};

/* --------------------------------- rocks --------------------------------- */
const rockCache = new Map<string, THREE.BufferGeometry>();
/** convex, plane-clipped granite block with chipped facets; vertex colours carry lichen, grime and snow */
export const rockGeo2 = (seed: number, snow: number) => {
  const key = `${seed}:${snow}`;
  const hit = rockCache.get(key);
  if (hit) return hit;
  const r = rng(seed * 7 + 3);
  const g = new THREE.IcosahedronGeometry(1, 5);
  const p = g.attributes.position;
  const planes = Array.from({ length: 14 + Math.floor(r() * 6) }, () => {
    const v = new THREE.Vector3(r() * 2 - 1, (r() * 2 - 1) * 0.8, r() * 2 - 1).normalize();
    return { n: v, h: 0.72 + r() * 0.26 };
  });
  planes.push({ n: new THREE.Vector3(0, -1, 0), h: 0.45 + r() * 0.15 }); // flat base
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    let t = 1.15;
    for (const pl of planes) { const k = d.dot(pl.n); if (k > 1e-3) t = Math.min(t, pl.h / k); }
    t *= 1 + 0.035 * (vnoise(d.x * 6 + seed, d.y * 6 + d.z * 4) - 0.5) + 0.012 * (vnoise(d.x * 22, d.z * 22 + d.y * 9) - 0.5);
    p.setXYZ(i, d.x * t, d.y * t, d.z * t);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color().setHSL(0.08 + r() * 0.04, 0.06 + r() * 0.05, 0.36 + r() * 0.1);
  const dark = base.clone().multiplyScalar(0.55), lich1 = new THREE.Color("#9A9A62"), lich2 = new THREE.Color("#C08A3A"), white = new THREE.Color("#F2F5FA");
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    c.copy(base).lerp(dark, sm(0.0, -0.5, y) * 0.6 + sm(0.55, 0.8, vnoise(x * 5 + seed, z * 5 + y * 3)) * 0.35);
    const up = n.getY(i);
    c.lerp(lich1, sm(0.72, 0.85, vnoise(x * 7 + 3, z * 7 - y * 2)) * 0.6 * sm(-0.2, 0.4, up));
    c.lerp(lich2, sm(0.82, 0.92, vnoise(x * 9 - 5, z * 9 + y * 4)) * 0.55);
    if (snow > 0) c.lerp(white, sm(0.55, 0.8, up) * sm(-0.1, 0.25, y) * snow);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  rockCache.set(key, g);
  return g;
};

const useGrain = () =>
  useCanvasTexture(512, 512, (ctx) => {
    const r = rng(77);
    ctx.fillStyle = "#D8D8D8"; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) { const v = 150 + r() * 105; ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(r() * 512, r() * 512, 1 + r() * 1.5, 1 + r() * 1.5); }
    for (let i = 0; i < 2500; i++) { const v = 60 + r() * 50; ctx.fillStyle = `rgba(${v},${v},${v},0.8)`; ctx.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  }, []);

export const Rock: React.FC<{ p: V3; s: V3; r?: V3; seed?: number; snowCap?: number }> = ({ p, s, r = [0, 0, 0], seed = 1, snowCap = 0 }) => {
  const geo = useMemo(() => rockGeo2(seed, snowCap > 0 ? 1 : 0), [seed, snowCap]);
  const grain = useGrain();
  useMemo(() => { grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 3); grain.needsUpdate = true; }, [grain]);
  return (
    <mesh geometry={geo} position={p} rotation={r} scale={s} castShadow receiveShadow>
      <meshStandardMaterial vertexColors map={grain} bumpMap={grain} bumpScale={1.5} roughness={0.88} />
    </mesh>
  );
};

/** scattered boulders around the pass, bedded into the ground */
export const Boulders: React.FC<{ n?: number; snow?: number; seed?: number; inner?: number; outer?: number }> = ({ n = 60, snow = 1, seed = 4, inner = 6, outer = 70 }) => {
  const items = useMemo(() => {
    const r = rng(seed);
    const out: { p: V3; s: V3; r: V3; seed: number }[] = [];
    let guard = 0;
    while (out.length < n && guard++ < n * 10) {
      const a = r() * Math.PI * 2, d = inner + Math.pow(r(), 0.7) * (outer - inner);
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (glacierMask(x, z) > 0.3) continue;
      const k = 0.3 + Math.pow(r(), 2.2) * 3.4;
      out.push({ p: [x, passY(x, z) - k * 0.18, z], s: [k * (1 + r() * 0.5), k * (0.55 + r() * 0.4), k * (0.9 + r() * 0.5)], r: [(r() - 0.5) * 0.3, r() * 6, (r() - 0.5) * 0.3], seed: Math.floor(r() * 12) });
    }
    return out;
  }, [n, seed, inner, outer]);
  return <>{items.map((b, i) => <Rock key={i} p={b.p} s={b.s} r={b.r} seed={b.seed} snowCap={snow > 0.5 ? 1 : 0} />)}</>;
};

/** the big rock with a sheltered hollow beneath it (opening toward +z); a snow drift at the mouth */
export const ShelterRock: React.FC<{ p?: V3; ry?: number; snow?: number }> = ({ p = [0, 0, 0], ry = 0, snow = 1 }) => {
  const s = snow > 0.5 ? 1 : 0;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Rock p={[0, 2.35, -0.5]} s={[3.6, 1.2, 2.6]} r={[0.04, 0.4, -0.03]} seed={21} snowCap={s} />
      <Rock p={[-2.55, 0.75, -0.5]} s={[1.3, 1.25, 2.0]} r={[0, 0.3, 0]} seed={22} snowCap={s} />
      <Rock p={[2.7, 0.7, -0.7]} s={[1.4, 1.2, 1.9]} r={[0, -0.4, 0]} seed={23} snowCap={s} />
      <Rock p={[0.2, 0.75, -2.3]} s={[2.6, 1.2, 1.0]} r={[0, 0.1, 0]} seed={24} snowCap={s} />
      <mesh position={[0, 0.03, -0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.0, 28]} />
        <meshStandardMaterial color="#4A443E" roughness={1} />
      </mesh>
      {snow > 0.5 ? (
        <mesh position={[2.2, 0.0, 0.6]} scale={[1.1, 0.28, 0.7]} receiveShadow>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#F2F5FA" roughness={0.8} />
        </mesh>
      ) : null}
    </group>
  );
};
