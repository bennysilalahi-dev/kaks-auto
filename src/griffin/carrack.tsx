import React, { useLayoutEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng, useCanvasTexture, V3 } from "../three/common";
import { seaHeight } from "../three/sea";
import { Flag, GriffinHead } from "./sets";

/* ======================================================================== *
 *  Gribshunden as a real late-15th-century carvel carrack.                  *
 *  One continuous planked hull whose sides rise into the sterncastle, poop   *
 *  and overhanging triangular forecastle; tumblehome, raked stem and stern,  *
 *  wales, gunports with open lids and bronze guns, pavise shields, channels, *
 *  shrouds with ratlines, billowing animated sails, pennants.                *
 *  The ship rides the actual Ocean waves (heave / pitch / roll sampled from  *
 *  seaHeight) and pushes a foam collar, a wake and bow spray.                *
 * ======================================================================== */

const L = 32, B = 9, KEEL = -3;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const sm = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const stepUp = (d: number) => sm(-0.012, 0.012, d);
/** main sheer line (top of the waist bulwark), rising toward both ends */
const sheer = (u: number) => 3.0 + 1.7 * Math.pow(Math.abs(u - 0.52) * 2.08, 2.2);
/** extra height of the castles: sterncastle (u<0.30), poop (u<0.12), forecastle (u>0.80) */
const castle = (u: number) => 3.0 * stepUp(0.3 - u) + 2.5 * stepUp(0.12 - u) + 3.0 * stepUp(u - 0.8);
const top = (u: number) => sheer(u) + castle(u);
const keelY = (u: number) => KEEL + 0.5 * sm(0.22, 0, u) + 0.9 * Math.pow(sm(0.8, 1, u), 1.8);
const hb = (u: number) => {
  const stern = 0.62 + 0.38 * Math.sin((Math.min(1, u / 0.17) * Math.PI) / 2);
  const bow = u > 0.64 ? Math.pow(Math.max(0, Math.cos(((u - 0.64) / 0.36) * (Math.PI / 2))), 0.72) : 1;
  return (B / 2) * Math.min(stern, bow);
};
/** half-breadth of the hull at station u and height y (round bilge, strong tumblehome) */
const halfW = (u: number, y: number) => {
  const yk = keelY(u);
  const t = (y - yk) / (sheer(u) - yk);
  const bil = Math.pow(Math.sin((Math.min(1, Math.max(0, t) / 0.58) * Math.PI) / 2), 0.75);
  const tum = t < 0.6 ? 1 : Math.max(0.6, 1 - 0.26 * Math.min(1, (t - 0.6) / 0.4) - 0.07 * Math.max(0, t - 1));
  return hb(u) * bil * tum;
};
/** fore-aft position of station u at height y: raked stem and stern, overhanging forecastle */
const xAt = (u: number, y: number) => {
  const h = Math.max(0, (y - KEEL) / 12);
  return -L / 2 + u * L + 3.4 * Math.pow(h, 1.5) * sm(0.72, 1, u) - 1.4 * h * sm(0.22, 0, u) + 2.0 * sm(0.8, 0.92, u) * sm(sheer(u) - 0.2, sheer(u) + 0.9, y);
};
const uOfX = (x: number) => (x + L / 2) / L;

/* ------------------------------- textures ------------------------------- */
const drawHull = (ctx: CanvasRenderingContext2D, bump: boolean, charred: number) => {
  const W = 1024, H = 1024;
  const r = rng(12);
  const Y = (v: number) => (1 - v) * H;
  const g = (c: string, b: string) => (bump ? b : c);
  // below the waterline: tarred bottom
  ctx.fillStyle = g("#2A1F18", "#606060");
  ctx.fillRect(0, Y(0.245), W, H - Y(0.245));
  for (let y = Y(0.245); y < H; y += 18) { ctx.fillStyle = g("rgba(0,0,0,0.25)", "#404040"); ctx.fillRect(0, y, W, 1.5); }
  // carvel planking of the hull
  for (let y = Y(0.5); y < Y(0.245); y += 19) {
    const v = 104 + r() * 34;
    ctx.fillStyle = g(`rgb(${v + 18},${v - 12},${v - 44})`, "#888888");
    ctx.fillRect(0, y, W, 19);
    ctx.fillStyle = g("rgba(24,12,6,0.7)", "#3A3A3A");
    ctx.fillRect(0, y + 17.5, W, 1.5);
    for (let x = r() * 200; x < W; x += 170 + r() * 90) ctx.fillRect(x, y, 1.5, 18);
    if (!bump) for (let k = 0; k < 12; k++) { ctx.fillStyle = "rgba(40,22,10,0.35)"; ctx.beginPath(); ctx.arc(r() * W, y + 9, 1.4, 0, Math.PI * 2); ctx.fill(); }
  }
  // wales (thick rubbing strakes) with a highlight on top and shadow below
  for (const v of [0.3, 0.352, 0.404, 0.456]) {
    ctx.fillStyle = g("#3A2616", "#E0E0E0");
    ctx.fillRect(0, Y(v) - 6, W, 12);
    ctx.fillStyle = g("rgba(200,160,110,0.55)", "#FFFFFF");
    ctx.fillRect(0, Y(v) - 6, W, 1.5);
    ctx.fillStyle = g("rgba(0,0,0,0.55)", "#202020");
    ctx.fillRect(0, Y(v) + 6, W, 2.5);
  }
  // sheer rail band
  ctx.fillStyle = g("#2E1E12", "#C0C0C0");
  ctx.fillRect(0, Y(0.52), W, Y(0.5) - Y(0.52));
  // castle walls: lighter planks framed by vertical timbers, with a painted frieze
  for (let y = 0; y < Y(0.52); y += 17) {
    const v = 120 + r() * 30;
    ctx.fillStyle = g(`rgb(${v + 22},${v - 4},${v - 40})`, "#8A8A8A");
    ctx.fillRect(0, y, W, 17);
    ctx.fillStyle = g("rgba(30,16,8,0.6)", "#404040");
    ctx.fillRect(0, y + 15.5, W, 1.5);
  }
  for (let x = 0; x < W; x += 64) {
    ctx.fillStyle = g("#3E2816", "#D0D0D0");
    ctx.fillRect(x, 0, 7, Y(0.52));
    ctx.fillStyle = g("rgba(220,180,120,0.35)", "#FFFFFF");
    ctx.fillRect(x, 0, 1.5, Y(0.52));
  }
  ctx.fillStyle = g("#7E2A20", "#9A9A9A");
  ctx.fillRect(0, Y(0.615), W, 22);
  ctx.fillStyle = g("#D8B060", "#B0B0B0");
  for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, Y(0.615) + 11); ctx.lineTo(x + 8, Y(0.615) + 3); ctx.lineTo(x + 16, Y(0.615) + 11); ctx.lineTo(x + 8, Y(0.615) + 19); ctx.fill(); }
  if (charred > 0 && !bump) {
    for (let i = 0; i < 70 * charred; i++) {
      const x = r() * W, y = r() * Y(0.25), rr = 14 + r() * 50;
      const gr = ctx.createRadialGradient(x, y, 1, x, y, rr);
      gr.addColorStop(0, "rgba(8,5,3,0.95)"); gr.addColorStop(1, "rgba(8,5,3,0)");
      ctx.fillStyle = gr; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  }
};

const useSailTex = (cross: boolean) =>
  useCanvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = "#EEE4CC";
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0, k = 0; x < 512; x += 36, k++) {
      ctx.fillStyle = `rgba(150,120,80,${0.03 + (k % 2) * 0.035})`;
      ctx.fillRect(x, 0, 36, 512);
      ctx.fillStyle = "rgba(120,95,60,0.35)";
      ctx.fillRect(x, 0, 1.6, 512);
    }
    const gr = ctx.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, "rgba(110,90,60,0.05)"); gr.addColorStop(0.7, "rgba(110,90,60,0)"); gr.addColorStop(1, "rgba(100,80,50,0.2)");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "rgba(90,70,45,0.55)";
    for (let x = 10; x < 512; x += 18) { ctx.beginPath(); ctx.arc(x, 64, 2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(0, 63, 512, 1.2);
    if (cross) {
      ctx.fillStyle = "rgba(178,34,52,0.9)";
      ctx.fillRect(222, 36, 64, 444);
      ctx.fillRect(34, 196, 444, 60);
    }
    ctx.strokeStyle = "rgba(90,70,45,0.7)";
    ctx.lineWidth = 7;
    ctx.strokeRect(3, 3, 506, 506);
  }, [cross]);

const usePlanks = (base: string, seed: number, vertical = false) =>
  useCanvasTexture(512, 256, (ctx) => {
    const r = rng(seed);
    const c = new THREE.Color(base);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < (vertical ? 512 : 256); i += 16) {
      const k = 0.85 + r() * 0.3;
      ctx.fillStyle = `rgb(${Math.min(255, c.r * 255 * k)},${Math.min(255, c.g * 255 * k)},${Math.min(255, c.b * 255 * k)})`;
      if (vertical) ctx.fillRect(i, 0, 16, 256); else ctx.fillRect(0, i, 512, 16);
      ctx.fillStyle = "rgba(20,10,4,0.55)";
      if (vertical) ctx.fillRect(i + 15, 0, 1.2, 256); else ctx.fillRect(0, i + 15, 512, 1.2);
      ctx.fillStyle = "rgba(20,10,4,0.4)";
      if (!vertical) for (let x = r() * 160; x < 512; x += 140 + r() * 120) ctx.fillRect(x, i, 1.2, 15);
    }
  }, [base, seed, vertical]);

let puff: THREE.CanvasTexture | null = null;
const getPuff = () => {
  if (puff) return puff;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const r = rng(77);
  for (let i = 0; i < 16; i++) {
    const x = 30 + r() * 68, y = 30 + r() * 68, rr = 14 + r() * 30;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rr);
    g.addColorStop(0, "rgba(255,255,255,0.5)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  }
  puff = new THREE.CanvasTexture(c);
  return puff;
};

/* ------------------------------- geometry ------------------------------- */
/** texture v: waterline (y = 0) always at 0.245, main sheer at 0.5, castles above at 6 m per 0.5 */
const hullV = (y: number, yk: number, ys: number) => (y <= 0 ? (0.245 * (y - yk)) / -yk : y <= ys ? 0.245 + (0.255 * y) / ys : 0.5 + (0.5 * (y - ys)) / 6);

const buildHull = () => {
  const NX = 170, NS = 46;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const u = i / NX, yk = keelY(u), yt = top(u), ys = sheer(u);
    for (let j = 0; j <= NS; j++) {
      const y = yk + ((yt - yk) * j) / NS;
      pos.push(xAt(u, y), y, halfW(u, y));
      uv.push(xAt(u, y) / 8, hullV(y, yk, ys));
    }
  }
  const row = NS + 1;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const n = pos.length / 3, pos2 = pos.slice(), idx2 = idx.slice();
  for (let k = 0; k < n; k++) pos2.push(pos[k * 3], pos[k * 3 + 1], -pos[k * 3 + 2]);
  for (let k = 0; k < idx.length; k += 3) idx2.push(idx[k] + n, idx[k + 2] + n, idx[k + 1] + n);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos2, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.concat(uv), 2));
  g.setIndex(idx2);
  g.computeVertexNormals();
  return g;
};

const buildTransom = () => {
  const NS = 30, u = 0, yk = keelY(u), yt = top(u);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= NS; j++) {
    const y = yk + ((yt - yk) * j) / NS, x = xAt(u, y), w = halfW(u, y);
    pos.push(x, y, w, x, y, -w);
    uv.push(w / 4, y / 4, -w / 4, y / 4);
  }
  for (let j = 0; j < NS; j++) { const a = j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** flat deck at height y between stations uA..uB, following the inside of the hull */
const buildDeck = (y: number, uA: number, uB: number) => {
  const pts: THREE.Vector2[] = [];
  const N = 40;
  for (let i = 0; i <= N; i++) { const u = uA + ((uB - uA) * i) / N; pts.push(new THREE.Vector2(xAt(u, y), halfW(u, y) * 0.985)); }
  for (let i = N; i >= 0; i--) { const u = uA + ((uB - uA) * i) / N; pts.push(new THREE.Vector2(xAt(u, y), -halfW(u, y) * 0.985)); }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
};

/** transverse bulkhead (castle front/back) at station u from y0 up to y1 */
const buildBulkhead = (u: number, y0: number, y1: number) => {
  const pts: THREE.Vector2[] = [];
  const N = 10;
  for (let i = 0; i <= N; i++) { const y = y0 + ((y1 - y0) * i) / N; pts.push(new THREE.Vector2(halfW(u, y), y)); }
  for (let i = N; i >= 0; i--) { const y = y0 + ((y1 - y0) * i) / N; pts.push(new THREE.Vector2(-halfW(u, y), y)); }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  // shape X -> z, shape Y -> y, plane at x = xAt(u, mid)
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, xAt(u, y), y, z); }
  const uvA = g.attributes.uv;
  for (let i = 0; i < uvA.count; i++) uvA.setXY(i, p.getZ(i) / 3, p.getY(i) / 3);
  g.computeVertexNormals();
  return g;
};

const railCurve = (u0: number, u1: number, yOf: (u: number) => number, out: number, side: number) => {
  const pts: THREE.Vector3[] = [];
  const N = Math.max(8, Math.round((u1 - u0) * 120));
  for (let i = 0; i <= N; i++) { const u = u0 + ((u1 - u0) * i) / N, y = yOf(u); pts.push(new THREE.Vector3(xAt(u, y), y, side * (halfW(u, y) + out))); }
  return new THREE.CatmullRomCurve3(pts, false, "centripetal");
};

const ropes = (segs: [V3, V3, number][]) => {
  const up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const parts = segs.map(([a, b, r]) => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
    const d = Bv.clone().sub(A);
    const g = new THREE.CylinderGeometry(r, r, d.length(), 5, 1, true);
    g.applyMatrix4(new THREE.Matrix4().compose(A.clone().add(Bv).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), one));
    return g;
  });
  return mergeGeometries(parts)!;
};

/* -------------------------------- masts -------------------------------- */
const MAIN = { x: 1.2, base: 2.0, lower: 19.0, top: 25.2, r: 0.46, yard: 17.8, yardL: 15, tYard: 23.6, tYardL: 7.6, topR: 1.35 };
const FORE = { x: 9.8, base: 2.0, lower: 14.6, top: 18.8, r: 0.36, yard: 13.6, yardL: 11, tYard: 17.8, tYardL: 5.6, topR: 1.05 };
const MIZ = { x: -7.6, base: 5.7, lower: 13.6, top: 16.2, r: 0.28, topR: 0.8 };
const SPRIT = { base: [15.4, 6.2] as [number, number], ang: 0.42, len: 10 };

/** shroud lower/upper ends for a mast: lower ends on the rail/channel at height yOf(u) */
const shroudEnds = (xs: number[], yOf: (u: number) => number, out: number, head: V3, side: number): [V3, V3][] =>
  xs.map((x) => {
    const u = uOfX(x), y = yOf(u);
    return [[x, y, side * (halfW(u, y) + out)], [head[0], head[1], side * head[2]]];
  });

/* -------------------------------- sails -------------------------------- */
const SquareSail: React.FC<{ at: V3; wTop: number; wBot: number; h: number; bulge: number; tex: THREE.Texture; t: number; ph?: number }> = ({ at, wTop, wBot, h, bulge, tex, t, ph = 0 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 18, 14), []);
  useMemo(() => {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const U = uv.getX(i), V = 1 - uv.getY(i);
      const u = U * 2 - 1;
      const w = wTop + (wBot - wTop) * V;
      const belly = (1 - u * u) * (0.28 + 0.72 * Math.sin(Math.PI * (0.1 + 0.78 * V)));
      const breathe = 1 + 0.06 * Math.sin(t * 1.3 + ph);
      const rip = 0.045 * Math.sin(t * 2.3 + V * 4.2 + u * 1.4 + ph) * V + 0.02 * Math.sin(t * 5.4 + u * 5.2 + V * 3.1 + ph) * (0.3 + V);
      const luff = 0.07 * Math.sin(t * 7.3 + V * 8 + ph) * Math.pow(Math.abs(u), 6);
      pos.setXYZ(i, bulge * (belly * breathe + rip) + luff, -V * h + 0.12 * (1 - u * u) * V * V, (u * w) / 2);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, t, wTop, wBot, h, bulge, ph]);
  return (
    <mesh geometry={geo} position={at} castShadow>
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.92} emissive="#FFF4DC" emissiveIntensity={0.06} />
    </mesh>
  );
};

const LateenSail: React.FC<{ a: V3; b: V3; c: V3; bulge: number; tex: THREE.Texture; t: number }> = ({ a, b, c, bulge, tex, t }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 14, 12), []);
  useMemo(() => {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const U = uv.getX(i), V = 1 - uv.getY(i);
      const ex = a[0] + (b[0] - a[0]) * U, ey = a[1] + (b[1] - a[1]) * U;
      const x = ex + (c[0] - ex) * V, y = ey + (c[1] - ey) * V;
      const z = bulge * Math.sin(Math.PI * U) * Math.sin(Math.PI * Math.min(1, V * 1.1)) * (1 + 0.05 * Math.sin(t * 1.7)) + 0.04 * Math.sin(t * 3 + U * 5 + V * 3) * V;
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, t, a, b, c, bulge]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.92} emissive="#FFF4DC" emissiveIntensity={0.06} />
    </mesh>
  );
};

/** long tapering swallow-tail streamer at a masthead, streaming forward with the wind */
const Pennant: React.FC<{ p: V3; len: number; t: number }> = ({ p, len, t }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1, 24, 1), []);
  useMemo(() => {
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const U = uv.getX(i), V = uv.getY(i) - 0.5;
      const x = U * len, w = 0.55 * (1 - U * 0.85);
      pos.setXYZ(i, x, V * w - U * U * 0.6, Math.sin(U * 6 - t * 6) * 0.25 * U);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, t, len]);
  const tex = useCanvasTexture(128, 16, (ctx) => {
    ctx.fillStyle = "#C8102E"; ctx.fillRect(0, 0, 128, 8);
    ctx.fillStyle = "#F4F0E6"; ctx.fillRect(0, 8, 128, 8);
  }, []);
  return (
    <mesh geometry={geo} position={p}>
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
  );
};

/* -------------------------------- water --------------------------------- */
type Sea = [number, number]; // [rough, speed] — must match the Ocean in the scene

/** foam that sticks to the real wave surface: rebuilt every frame from seaHeight */
const SeaFoam: React.FC<{ base: Float32Array; uvs: Float32Array; index: number[]; toWorld: (x: number, z: number) => [number, number]; s: number; sea: Sea; t: number; map: THREE.Texture; alpha?: THREE.Texture; opacity: number }> = ({ base, uvs, index, toWorld, s, sea, t, map, alpha, opacity }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array((base.length / 2) * 3), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(index);
    return g;
  }, [base, uvs, index]);
  useMemo(() => {
    const P = geo.attributes.position.array as Float32Array;
    for (let k = 0; k < base.length / 2; k++) {
      const lx = base[k * 2], lz = base[k * 2 + 1];
      const [wx, wz] = toWorld(lx, lz);
      P[k * 3] = lx;
      P[k * 3 + 1] = (seaHeight(wx, wz, t, sea[0]) + 0.06) / s;
      P[k * 3 + 2] = lz;
    }
    geo.attributes.position.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, base, toWorld, s, sea, t]);
  return (
    <mesh geometry={geo} renderOrder={2}>
      <meshStandardMaterial map={map} alphaMap={alpha} transparent opacity={opacity} depthWrite={false} roughness={0.6} color="#FFFFFF" polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};

const useFoamTex = (seed: number, fade: boolean) =>
  useCanvasTexture(512, 256, (ctx) => {
    const r = rng(seed);
    ctx.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 900; i++) {
      const x = r() * 512, y = r() * 256;
      const k = fade ? Math.pow(y / 256, 1.6) : 0.7;
      const rr = 2 + r() * 9;
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, rr);
      g.addColorStop(0, `rgba(255,255,255,${0.65 * k})`); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0; i < 70; i++) { // streaks
      const y = r() * 256, k = fade ? Math.pow(y / 256, 1.4) : 0.6;
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * k})`;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath(); const x = r() * 512; ctx.moveTo(x, y); ctx.bezierCurveTo(x + 30, y + (r() - 0.5) * 8, x + 60, y + (r() - 0.5) * 8, x + 90 + r() * 60, y + (r() - 0.5) * 6); ctx.stroke();
    }
  }, [seed, fade]);

const useWakeFade = () =>
  useCanvasTexture(128, 256, (ctx) => {
    for (let y = 0; y < 256; y++) {
      const v = 1 - y / 256; // canvas top = far end of the wake (v = 1)
      for (let x = 0; x < 128; x += 2) {
        const u = Math.abs(x / 128 - 0.5) * 2; // 0 centre .. 1 edge
        const centre = Math.exp(-((u / (0.25 + v * 0.35)) ** 2)) * (1 - v) ** 1.2;
        const arm = Math.exp(-(((u - 0.9) / 0.08) ** 2)) * (1 - v) ** 0.8 * 0.8;
        const a = Math.min(1, centre + arm) * Math.min(1, v * 25 + 0.2);
        const c = Math.round(a * 255);
        ctx.fillStyle = `rgb(${c},${c},${c})`;
        ctx.fillRect(x, y, 2, 1);
      }
    }
  }, []);

/* ================================ the ship ================================ */
export type CarrackProps = {
  p?: V3; ry?: number; s?: number; lit?: number; sails?: boolean; charred?: number;
  pitch?: number; roll?: number; move?: number; sea?: Sea | null; wake?: boolean; broken?: boolean;
  livery?: "dk" | "fancy" | "mughal"; children?: React.ReactNode; flagTex?: THREE.Texture; mainGone?: boolean;
};

export const Carrack: React.FC<CarrackProps> = ({ p = [0, 0, 0], ry = 0, s = 1, lit = 0, sails = true, charred = 0, pitch = 0, roll = 0, move = 0, sea = [0.5, 1], wake = true, broken = false, livery = "dk", children, flagTex, mainGone = false }) => {
  const frame = useCurrentFrame();
  const tsec = frame / 30;
  const tSea = sea ? tsec * sea[1] : 0;
  const cos = Math.cos(ry), sin = Math.sin(ry);
  const wx = p[0] + cos * move * tsec, wz = p[2] - sin * move * tsec;
  const toWorld = useMemo(() => (lx: number, lz: number): [number, number] => [wx + s * (lx * cos + lz * sin), wz + s * (-lx * sin + lz * cos)], [wx, wz, s, cos, sin]);

  // ride the real waves
  let heave = 0, wPitch = 0, wRoll = 0;
  if (sea) {
    const H = (lx: number, lz: number) => { const [x, z] = toWorld(lx, lz); return seaHeight(x, z, tSea, sea[0]); };
    const hB = H(13, 0), hS = H(-13, 0), hP = H(0, 3.8), hSt = H(0, -3.8), hC = H(0, 0);
    heave = (hB + hS + hP + hSt + hC * 2) / 6;
    wPitch = Math.atan2(hB - hS, 26 * s) * 0.5;
    wRoll = -Math.atan2(hP - hSt, 7.6 * s) * 0.45;
  }

  /* ---- static geometry ---- */
  const hull = useMemo(buildHull, []);
  const transom = useMemo(buildTransom, []);
  const decks = useMemo(() => [buildDeck(2.0, 0.27, 0.83), buildDeck(5.7, 0.105, 0.31), buildDeck(8.2, 0.0, 0.125), buildDeck(5.6, 0.79, 0.985)], []);
  const bulk = useMemo(() => [buildBulkhead(0.288, 2.0, top(0.288)), buildBulkhead(0.105, 5.7, top(0.105)), buildBulkhead(0.814, 2.0, top(0.814))], []);
  const rails = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (const sd of [-1, 1]) {
      parts.push(new THREE.TubeGeometry(railCurve(0, 1, top, 0.03, sd), 360, 0.11, 6));
      parts.push(new THREE.TubeGeometry(railCurve(0, 0.3, (u) => sheer(u) + 0.08, 0.07, sd), 80, 0.09, 6));
      parts.push(new THREE.TubeGeometry(railCurve(0.8, 0.99, (u) => sheer(u) + 0.08, 0.07, sd), 60, 0.09, 6));
      parts.push(new THREE.TubeGeometry(railCurve(0, 0.12, (u) => sheer(u) + 3.0 + 0.08, 0.07, sd), 40, 0.08, 6));
    }
    return mergeGeometries(parts)!;
  }, []);

  /* ---- textures ---- */
  const hullTex = useCanvasTexture(1024, 1024, (ctx) => drawHull(ctx, false, charred), [charred]);
  const hullBump = useCanvasTexture(1024, 1024, (ctx) => drawHull(ctx, true, 0), []);
  useLayoutEffect(() => {
    for (const t of [hullTex, hullBump]) { t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; }
  }, [hullTex, hullBump]);
  const deckTex = usePlanks(charred > 0.5 ? "#3A2A1E" : "#9A7A52", 21);
  useLayoutEffect(() => { deckTex.wrapS = deckTex.wrapT = THREE.RepeatWrapping; deckTex.repeat.set(1 / 8, 1 / 4); deckTex.needsUpdate = true; }, [deckTex]);
  const bulkTex = usePlanks(charred > 0.5 ? "#3A2A1E" : "#8A6640", 22, true);
  useLayoutEffect(() => { bulkTex.wrapS = bulkTex.wrapT = THREE.RepeatWrapping; bulkTex.repeat.set(1.2, 1.2); bulkTex.needsUpdate = true; }, [bulkTex]);
  const crossSail = useSailTex(true);
  const plainSail = useSailTex(false);
  const mughalSail = useCanvasTexture(256, 256, (ctx) => { ctx.fillStyle = "#F2E8D0"; ctx.fillRect(0, 0, 256, 256); ctx.strokeStyle = "rgba(120,100,70,0.25)"; ctx.lineWidth = 2; for (let x = 0; x < 256; x += 21) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); } ctx.fillStyle = "#1E8A4A"; ctx.beginPath(); ctx.arc(128, 120, 54, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#E0B040"; ctx.lineWidth = 10; ctx.stroke(); ctx.fillStyle = "#E0B040"; ctx.beginPath(); ctx.arc(128, 120, 18, 0, Math.PI * 2); ctx.fill(); }, []);
  const mShieldA = useCanvasTexture(64, 80, (ctx) => { ctx.fillStyle = "#1E8A4A"; ctx.fillRect(0, 0, 64, 80); ctx.fillStyle = "#E0B040"; ctx.beginPath(); ctx.arc(32, 36, 14, 0, Math.PI * 2); ctx.fill(); }, []);
  const mShieldB = useCanvasTexture(64, 80, (ctx) => { ctx.fillStyle = "#E0B040"; ctx.fillRect(0, 0, 64, 80); ctx.fillStyle = "#A8202E"; ctx.fillRect(24, 0, 16, 80); }, []);
  const mTop = useCanvasTexture(256, 32, (ctx) => { for (let x = 0; x < 256; x += 16) { ctx.fillStyle = (x / 16) % 2 ? "#E0B040" : "#1E8A4A"; ctx.fillRect(x, 0, 16, 32); } }, []);
  const shieldA = useCanvasTexture(64, 80, (ctx) => { ctx.fillStyle = "#C8102E"; ctx.fillRect(0, 0, 64, 80); ctx.fillStyle = "#F4F0E6"; ctx.fillRect(22, 0, 12, 80); ctx.fillRect(0, 30, 64, 12); }, []);
  const shieldB = useCanvasTexture(64, 80, (ctx) => { ctx.fillStyle = "#E8C048"; ctx.fillRect(0, 0, 64, 80); ctx.fillStyle = "#1E3E8A"; for (const y of [12, 34, 56]) { ctx.beginPath(); ctx.ellipse(32, y + 6, 18, 7, 0, 0, Math.PI * 2); ctx.fill(); } }, []);
  const topTex = useCanvasTexture(256, 32, (ctx) => { for (let x = 0; x < 256; x += 16) { ctx.fillStyle = (x / 16) % 2 ? "#F0E8D8" : "#B8202E"; ctx.fillRect(x, 0, 16, 32); } }, []);
  const foamTex = useFoamTex(5, true);
  const wakeTex = useFoamTex(9, false);
  const wakeFade = useWakeFade();
  useLayoutEffect(() => { for (const t of [foamTex, wakeTex]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; } }, [foamTex, wakeTex]);

  const shieldGeo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-0.28, 0.3); sh.lineTo(0.28, 0.3); sh.lineTo(0.28, 0.0); sh.quadraticCurveTo(0.28, -0.25, 0, -0.42); sh.quadraticCurveTo(-0.28, -0.25, -0.28, 0.0); sh.closePath();
    const g = new THREE.ShapeGeometry(sh, 8);
    const pp = g.attributes.position, uvA = g.attributes.uv;
    for (let i = 0; i < pp.count; i++) uvA.setXY(i, (pp.getX(i) + 0.28) / 0.56, (pp.getY(i) + 0.42) / 0.72);
    return g;
  }, []);
  const shields = useMemo(() => {
    const out: { p: V3; yaw: number; k: number }[] = [];
    const add = (u0: number, u1: number, n: number, drop: number) => {
      for (let i = 0; i < n; i++) {
        const u = u0 + ((u1 - u0) * (i + 0.5)) / n, y = top(u) - drop;
        const d = 0.01, dw = (halfW(u + d, y) - halfW(u - d, y)) / (xAt(u + d, y) - xAt(u - d, y));
        out.push({ p: [xAt(u, y), y, halfW(u, y) + 0.05], yaw: -Math.atan(dw), k: i % 2 });
      }
    };
    add(0.135, 0.285, 8, 0.55);
    add(0.015, 0.1, 4, 0.6);
    add(0.83, 0.955, 6, 0.55);
    return out;
  }, []);
  const ports = useMemo(() => {
    const at = (u: number, y: number, big: boolean) => {
      const d = 0.01, dw = (halfW(u + d, y) - halfW(u - d, y)) / (xAt(u + d, y) - xAt(u - d, y));
      return { p: [xAt(u, y), y, halfW(u, y) + 0.015] as V3, yaw: -Math.atan(dw), big };
    };
    return [...[0.35, 0.43, 0.51, 0.59, 0.67, 0.75].map((u) => at(u, 1.56, true)), ...[0.16, 0.215, 0.27].map((u) => at(u, top(u) - 1.7, false)), ...[0.845, 0.9].map((u) => at(u, top(u) - 1.6, false))];
  }, []);

  /* ---- rigging ---- */
  const mainHead: V3 = [MAIN.x, MAIN.lower - 0.6, 0.4];
  const foreHead: V3 = [FORE.x, FORE.lower - 0.5, 0.3];
  const mizHead: V3 = [MIZ.x, MIZ.lower - 0.4, 0.25];
  const spritAt = (k: number): V3 => [SPRIT.base[0] + Math.cos(SPRIT.ang) * SPRIT.len * k, SPRIT.base[1] + Math.sin(SPRIT.ang) * SPRIT.len * k, 0];
  const shroudSets = useMemo(() => {
    const sets: [V3, V3][][] = [];
    for (const sd of [-1, 1]) {
      sets.push(shroudEnds([-1.6, -0.7, 0.2, 1.1, 2.0], () => 2.75, 0.62, mainHead, sd));
      sets.push(shroudEnds([8.7, 9.5, 10.3, 11.1], (u) => top(u) - 0.35, 0.45, foreHead, sd));
      sets.push(shroudEnds([-8.7, -7.9, -7.1], (u) => top(u) - 0.35, 0.4, mizHead, sd));
      sets.push([-0.6, 0, 0.6].map((dx) => [[MAIN.x + dx, MAIN.lower + 0.1, sd * MAIN.topR * 0.95], [MAIN.x, MAIN.top - 0.7, sd * 0.15]] as [V3, V3]));
      sets.push([-0.4, 0.4].map((dx) => [[FORE.x + dx, FORE.lower + 0.1, sd * FORE.topR * 0.95], [FORE.x, FORE.top - 0.6, sd * 0.12]] as [V3, V3]));
    }
    return sets;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const rigging = useMemo(() => {
    const segs: [V3, V3, number][] = [];
    for (const set of shroudSets) for (const [a, b] of set) segs.push([a, b, 0.045]);
    const st = 0.075;
    segs.push([[MAIN.x, MAIN.lower - 0.2, 0], [FORE.x - 0.45, 6.6, 0], st]); // main stay
    segs.push([[MAIN.x, MAIN.top - 0.4, 0], [FORE.x, FORE.top - 0.6, 0], 0.05]); // main topmast stay
    segs.push([[FORE.x, FORE.lower - 0.2, 0], spritAt(0.55), st]); // fore stay
    segs.push([[FORE.x, FORE.top - 0.4, 0], spritAt(0.95), 0.05]);
    segs.push([[MIZ.x, MIZ.top - 0.3, 0], [MAIN.x, 11.5, 0], 0.05]); // mizzen stay
    for (const sd of [-1, 1]) {
      // lifts and braces of the courses and topsails
      segs.push([[MAIN.x, MAIN.lower + 0.6, 0], [MAIN.x, MAIN.yard, sd * MAIN.yardL * 0.48], 0.035]);
      segs.push([[MAIN.x, MAIN.top - 0.2, 0], [MAIN.x, MAIN.tYard, sd * MAIN.tYardL * 0.48], 0.03]);
      segs.push([[FORE.x, FORE.lower + 0.5, 0], [FORE.x, FORE.yard, sd * FORE.yardL * 0.48], 0.035]);
      segs.push([[MAIN.x, MAIN.yard, sd * MAIN.yardL * 0.48], [-6.0, 7.0, sd * 3.7], 0.03]);
      segs.push([[FORE.x, FORE.yard, sd * FORE.yardL * 0.48], [2.6, 3.0, sd * 4.3], 0.03]);
      segs.push([[MAIN.x, MAIN.tYard, sd * MAIN.tYardL * 0.48], [MIZ.x, MIZ.lower, sd * 0.3], 0.025]);
    }
    return ropes(segs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shroudSets]);
  const ratlines = useMemo(() => {
    const v: number[] = [];
    for (const set of shroudSets) {
      for (let k = 0; k < set.length - 1; k++) {
        const [a0, b0] = set[k], [a1, b1] = set[k + 1];
        const len = Math.hypot(b0[0] - a0[0], b0[1] - a0[1], b0[2] - a0[2]);
        for (let f = 0.06; f < 0.88; f += 0.42 / len) {
          v.push(a0[0] + (b0[0] - a0[0]) * f, a0[1] + (b0[1] - a0[1]) * f, a0[2] + (b0[2] - a0[2]) * f);
          v.push(a1[0] + (b1[0] - a1[0]) * f, a1[1] + (b1[1] - a1[1]) * f, a1[2] + (b1[2] - a1[2]) * f);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, [shroudSets]);

  /* ---- water: foam collar + wake (in the yaw frame, glued to the waves) ---- */
  const collar = useMemo(() => {
    const N = 64, rings = [0.06, 0.7, 2.0];
    const base: number[] = [], uvs: number[] = [], index: number[] = [];
    let vi = 0;
    for (const sd of [1, -1]) {
      const pts: [number, number][] = [];
      for (let i = 0; i <= N; i++) { const u = 1 - i / N; pts.push([xAt(u, 0), sd * halfW(u, 0)]); }
      let arc = 0;
      const start = vi;
      for (let i = 0; i <= N; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)];
        let nx = -(b[1] - a[1]), nz = b[0] - a[0];
        const nl = Math.hypot(nx, nz) || 1;
        nx /= nl; nz /= nl;
        if (nz * sd < 0) { nx = -nx; nz = -nz; }
        if (i > 0) arc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        const u = 1 - i / N, bowK = 1 + 1.4 * sm(0.75, 1, u);
        rings.forEach((r, k) => {
          const d = k === 0 ? r : r * bowK;
          base.push(pts[i][0] + nx * d, pts[i][1] + nz * d);
          uvs.push(arc / 10, 1 - k / (rings.length - 1));
          vi++;
        });
      }
      const R = rings.length;
      for (let i = 0; i < N; i++) for (let k = 0; k < R - 1; k++) {
        const a = start + i * R + k, b = a + R;
        if (sd > 0) index.push(a, b, a + 1, a + 1, b, b + 1); else index.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    return { base: new Float32Array(base), uvs: new Float32Array(uvs), index };
  }, []);
  const wakeG = useMemo(() => {
    const NL = 30, NW = 10, len = 54, x0 = xAt(0, 0) - 0.2;
    const base: number[] = [], uvs: number[] = [], index: number[] = [];
    for (let i = 0; i <= NL; i++) {
      const d = (i / NL) * len, half = 2.2 + d * 0.36;
      for (let j = 0; j <= NW; j++) { const v = j / NW; base.push(x0 - d, (v * 2 - 1) * half); uvs.push(v, 1 - i / NL); }
    }
    for (let i = 0; i < NL; i++) for (let j = 0; j < NW; j++) { const a = i * (NW + 1) + j, b = a + NW + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    return { base: new Float32Array(base), uvs: new Float32Array(uvs), index };
  }, []);
  if (sea && wake) {
    foamTex.offset.set(-tsec * (0.2 + move * 0.12), 0);
    wakeTex.repeat.set(1, 3);
    wakeTex.offset.set(0, ((move * tsec) / s / 54) * 3);
  }
  const moving = move > 0.3;

  /* ---- materials ---- */
  const woodDark = charred > 0.5 ? "#1E140C" : "#3A2414";
  const woodMid = charred > 0.5 ? "#2A1C12" : "#6A4626";
  const showSails = sails && charred < 0.5;
  const sprayK = moving ? 1 : 0;
  const puffT = getPuff();

  return (
    <group position={[wx, 0, wz]} rotation={[0, ry, 0]} scale={s}>
      <group position={[0, (p[1] + heave) / s, 0]} rotation={[roll + wRoll, 0, pitch + wPitch]}>
        {/* ---------------- hull ---------------- */}
        <mesh geometry={hull} castShadow receiveShadow>
          <meshStandardMaterial map={hullTex} bumpMap={hullBump} bumpScale={2.2} roughness={0.78} side={THREE.DoubleSide} color={livery === "mughal" ? "#F0A890" : livery === "fancy" ? "#E8D0B8" : "#FFFFFF"} />
        </mesh>
        {children ? <group scale={1 / s}>{children}</group> : null}
        <mesh geometry={transom} castShadow receiveShadow>
          <meshStandardMaterial map={bulkTex} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={rails} castShadow>
          <meshStandardMaterial color={woodDark} roughness={0.6} />
        </mesh>
        {decks.map((g, i) => (
          <mesh key={i} geometry={g} receiveShadow>
            <meshStandardMaterial map={deckTex} roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {bulk.map((g, i) => (
          <mesh key={i} geometry={g} castShadow receiveShadow>
            <meshStandardMaterial map={bulkTex} roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {/* doors and windows in the castle fronts */}
        {[-1.4, 1.4].map((z) => (
          <group key={z}>
            <mesh position={[xAt(0.288, 3.1) + 0.03, 3.1, z]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.9, 1.9]} />
              <meshStandardMaterial color="#1A120C" roughness={0.9} />
            </mesh>
            <mesh position={[xAt(0.814, 3.1) - 0.03, 3.1, z * 0.8]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.8, 1.8]} />
              <meshStandardMaterial color="#1A120C" roughness={0.9} />
            </mesh>
          </group>
        ))}
        {/* transom: stern windows (lit at night), rudder, sternpost lantern */}
        {[[-1.7, 6.6], [0, 6.6], [1.7, 6.6], [-0.9, 9.2], [0.9, 9.2]].map(([z, y], i) => (
          <group key={i} position={[xAt(0, y) - 0.05, y, z]} rotation={[0, 0, 0.115]}>
            <mesh rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[1.0, 1.15]} />
              <meshStandardMaterial color={lit > 0 ? "#FFC878" : "#22201E"} emissive={lit > 0 ? "#FFA040" : "#000000"} emissiveIntensity={2.4 * lit} roughness={0.2} metalness={0.3} />
            </mesh>
            <mesh rotation={[0, -Math.PI / 2, 0]} position={[-0.01, 0, 0]}>
              <planeGeometry args={[0.07, 1.15]} />
              <meshStandardMaterial color={woodDark} />
            </mesh>
          </group>
        ))}
        <mesh position={[xAt(0, 0.5) - 0.55, 0.4, 0]} rotation={[0, 0, 0.11]} castShadow>
          <boxGeometry args={[1.25, 7.0, 0.32]} />
          <meshStandardMaterial color={woodDark} roughness={0.8} />
        </mesh>
        <group position={[xAt(0, top(0)) - 0.2, top(0) + 0.9, 0]}>
          <mesh>
            <cylinderGeometry args={[0.32, 0.4, 1.0, 8]} />
            <meshStandardMaterial color="#FFE6B0" emissive="#FFB050" emissiveIntensity={lit > 0 ? 3.5 : 0.25} transparent opacity={0.9} />
          </mesh>
          <mesh position={[0, 0.7, 0]}>
            <coneGeometry args={[0.45, 0.5, 8]} />
            <meshStandardMaterial color="#C8A04A" metalness={0.7} roughness={0.35} />
          </mesh>
          {lit > 0 ? <pointLight color="#FFB060" intensity={30 * lit} distance={26} decay={1.6} /> : null}
        </group>
        {/* gunports with open red lids and bronze guns */}
        {[1, -1].map((sd) => (
          <group key={sd} scale={[1, 1, sd]}>
            {ports.map(({ p: pp, yaw, big }, i) => {
              const w = big ? 0.62 : 0.36;
              return (
                <group key={i} position={pp} rotation={[0, yaw, 0]}>
                  <mesh position={[0, 0, 0.005]}>
                    <planeGeometry args={[w, w * 0.92]} />
                    <meshStandardMaterial color="#0E0A08" roughness={1} side={THREE.DoubleSide} />
                  </mesh>
                  {big ? (
                    <group position={[0, w * 0.46, 0.03]} rotation={[-1.15, 0, 0]}>
                      <mesh position={[0, -w * 0.46, 0]} castShadow>
                        <boxGeometry args={[w + 0.06, w * 0.95, 0.06]} />
                        <meshStandardMaterial color={charred > 0.5 ? "#2A1A12" : "#8A2A1E"} roughness={0.75} />
                      </mesh>
                    </group>
                  ) : null}
                  <mesh position={[0, -0.02, big ? 0.32 : 0.16]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                    <cylinderGeometry args={[big ? 0.12 : 0.06, big ? 0.15 : 0.08, big ? 0.9 : 0.45, 12]} />
                    <meshStandardMaterial color={charred > 0.5 ? "#3A3028" : "#9A7440"} metalness={0.8} roughness={0.35} />
                  </mesh>
                  {big ? (
                    <mesh position={[0, -0.02, 0.76]}>
                      <torusGeometry args={[0.14, 0.035, 6, 14]} />
                      <meshStandardMaterial color="#9A7440" metalness={0.8} roughness={0.35} />
                    </mesh>
                  ) : null}
                </group>
              );
            })}
            {/* pavise shields along the castle rails */}
            {shields.map(({ p: pp, yaw, k }, i) => (
              <mesh key={`s${i}`} geometry={shieldGeo} position={pp} rotation={[-0.22, yaw, 0]} castShadow>
                <meshStandardMaterial map={livery === "mughal" ? (k ? mShieldB : mShieldA) : k ? shieldB : shieldA} roughness={0.6} side={THREE.DoubleSide} />
              </mesh>
            ))}
            {/* channels (chainwales) for the shrouds, with deadeyes */}
            {[[MAIN.x + 0.2, 2.6, 4.6, 0.62], [FORE.x + 0.9, top(uOfX(FORE.x + 0.9)) - 0.45, 3.2, 0.45]].map(([x, y, len, out], i) => {
              const u = uOfX(x);
              return (
                <mesh key={`c${i}`} position={[x, y, halfW(u, y) + out / 2]} castShadow>
                  <boxGeometry args={[len, 0.12, out]} />
                  <meshStandardMaterial color={woodDark} roughness={0.7} />
                </mesh>
              );
            })}
            {/* anchor at the cathead */}
            <group position={[xAt(0.9, 4.4), 4.4, halfW(0.9, 4.4) + 0.4]}>
              <mesh position={[0, -1.1, 0]}>
                <cylinderGeometry args={[0.07, 0.07, 2.2, 8]} />
                <meshStandardMaterial color="#2A2826" metalness={0.6} roughness={0.5} />
              </mesh>
              <mesh position={[0, -2.05, 0]} rotation={[0, 0, Math.PI]}>
                <torusGeometry args={[0.55, 0.07, 6, 16, Math.PI]} />
                <meshStandardMaterial color="#2A2826" metalness={0.6} roughness={0.5} />
              </mesh>
              <mesh position={[0, -0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.06, 0.06, 1.4, 6]} />
                <meshStandardMaterial color={woodDark} />
              </mesh>
            </group>
          </group>
        ))}
        {/* the griffin-beast figurehead on the stem */}
        <group position={[xAt(1, 3.9) + 0.75, 3.9, 0]} rotation={[0, 0, 0.22]}>
          <GriffinHead s={1.25} wood={charred > 0.5 ? "#2A1A10" : "#8A5A30"} />
        </group>
        {/* bowsprit */}
        <mesh position={spritAt(0.5)} rotation={[0, 0, -(Math.PI / 2 - SPRIT.ang)]} castShadow>
          <cylinderGeometry args={[0.16, 0.3, SPRIT.len, 10]} />
          <meshStandardMaterial color={woodMid} roughness={0.7} />
        </mesh>
        {/* ---------------- masts, tops, yards ---------------- */}
        {[MAIN, FORE, MIZ].map((m, i) => {
          const lowerTop = broken && i < 2 ? m.lower - (i === 0 ? 7 : 4) : m.lower + 0.8;
          return (
            <group key={i}>
              <mesh position={[m.x, (m.base + lowerTop) / 2, 0]} castShadow>
                <cylinderGeometry args={[m.r * 0.78, m.r, lowerTop - m.base, 14]} />
                <meshStandardMaterial color={woodMid} roughness={0.7} />
              </mesh>
              {!broken ? (
                <>
                  <mesh position={[m.x, (m.lower - 0.6 + m.top) / 2, 0]} castShadow>
                    <cylinderGeometry args={[m.r * 0.38, m.r * 0.58, m.top - m.lower + 0.6, 10]} />
                    <meshStandardMaterial color={woodMid} roughness={0.7} />
                  </mesh>
                  <group position={[m.x, m.lower, 0]}>
                    <mesh position={[0, 0.45, 0]} castShadow>
                      <cylinderGeometry args={[m.topR, m.topR * 0.82, 0.95, 24, 1, true]} />
                      <meshStandardMaterial map={livery === "mughal" ? mTop : topTex} roughness={0.75} side={THREE.DoubleSide} color={charred > 0.5 ? "#3A2A20" : "#FFFFFF"} />
                    </mesh>
                    <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                      <circleGeometry args={[m.topR * 0.82, 24]} />
                      <meshStandardMaterial color={woodDark} side={THREE.DoubleSide} />
                    </mesh>
                    <mesh position={[0, 0.93, 0]} rotation={[Math.PI / 2, 0, 0]}>
                      <torusGeometry args={[m.topR, 0.06, 6, 28]} />
                      <meshStandardMaterial color={woodDark} />
                    </mesh>
                  </group>
                </>
              ) : null}
            </group>
          );
        })}
        {!broken ? (
          <>
            {[[MAIN.x + 0.35, MAIN.yard, MAIN.yardL, 0.18], [MAIN.x + 0.25, MAIN.tYard, MAIN.tYardL, 0.11], [FORE.x + 0.3, FORE.yard, FORE.yardL, 0.15], [FORE.x + 0.22, FORE.tYard, FORE.tYardL, 0.09]].map(([x, y, l, r], i) => (
              <mesh key={i} position={[x, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[r, r, l, 10]} />
                <meshStandardMaterial color={woodMid} roughness={0.7} />
              </mesh>
            ))}
            {/* mizzen lateen yard and the spritsail yard */}
            <mesh position={[(-3.6 - 12.8) / 2, (8.0 + 18.4) / 2, 0.35]} rotation={[0, 0, Math.atan2(18.4 - 8.0, -12.8 + 3.6) - Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.07, 0.13, Math.hypot(9.2, 10.4), 8]} />
              <meshStandardMaterial color={woodMid} roughness={0.7} />
            </mesh>
            <mesh position={[spritAt(0.78)[0], spritAt(0.78)[1] - 0.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 7, 8]} />
              <meshStandardMaterial color={woodMid} roughness={0.7} />
            </mesh>
            <mesh geometry={rigging}>
              <meshStandardMaterial color="#2A2018" roughness={0.9} />
            </mesh>
            <lineSegments geometry={ratlines}>
              <lineBasicMaterial color="#3A2C20" transparent opacity={0.8} />
            </lineSegments>
          </>
        ) : null}
        {/* ---------------- sails ---------------- */}
        {showSails && !broken ? (
          <>
            {!mainGone && <SquareSail at={[MAIN.x + 0.45, MAIN.yard - 0.2, 0]} wTop={14.0} wBot={15.2} h={9.0} bulge={1.9} tex={livery === "dk" ? crossSail : livery === "mughal" ? mughalSail : plainSail} t={tsec} />}
            {!mainGone && <SquareSail at={[MAIN.x + 0.3, MAIN.tYard - 0.15, 0]} wTop={7.0} wBot={7.6} h={3.4} bulge={0.85} tex={plainSail} t={tsec} ph={1.1} />}
            <SquareSail at={[FORE.x + 0.4, FORE.yard - 0.2, 0]} wTop={10.2} wBot={11.0} h={5.8} bulge={1.4} tex={plainSail} t={tsec} ph={2.3} />
            <SquareSail at={[FORE.x + 0.25, FORE.tYard - 0.15, 0]} wTop={5.0} wBot={5.6} h={2.6} bulge={0.55} tex={plainSail} t={tsec} ph={0.6} />
            <SquareSail at={[spritAt(0.78)[0] + 0.2, spritAt(0.78)[1] - 0.6, 0]} wTop={6.6} wBot={7.0} h={3.2} bulge={1.0} tex={plainSail} t={tsec} ph={3.1} />
            <LateenSail a={[-3.8, 8.3, 0.3]} b={[-12.6, 18.1, 0.3]} c={[-11.8, 10.6, 0.3]} bulge={0.9} tex={plainSail} t={tsec} />
          </>
        ) : sails && charred < 0.5 && !broken ? (
          <>
            {[[MAIN.x + 0.35, MAIN.yard - 0.35, MAIN.yardL * 0.86, 0.36], [MAIN.x + 0.25, MAIN.tYard - 0.25, MAIN.tYardL * 0.86, 0.22], [FORE.x + 0.3, FORE.yard - 0.32, FORE.yardL * 0.86, 0.3]].map(([x, y, l, r], i) => (
              <mesh key={i} position={[x, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[r, r * 0.8, l, 10]} />
                <meshStandardMaterial color="#E4D8BC" roughness={0.95} />
              </mesh>
            ))}
          </>
        ) : null}
        {/* ---------------- flags ---------------- */}
        {!broken ? (
          <>
            <Flag p={[MAIN.x, MAIN.top + 0.55, 0]} w={2.8} h={1.3} kind="dk" />
            <Pennant p={[FORE.x, FORE.top + 0.3, 0]} len={7} t={tsec} />
            <Pennant p={[MIZ.x, MIZ.top + 0.3, 0]} len={5.5} t={tsec + 0.7} />
          </>
        ) : null}
        {livery === "dk" && <Flag p={[xAt(0, top(0)) - 1.1, top(0) + 2.6, 0]} w={3.4} h={2.1} kind="dk" pole={3.4} />}
        {flagTex && <FlagTex p={[xAt(0, top(0)) - 1.1, top(0) + 2.6, 0]} w={3.4} h={2.1} tex={flagTex} t={tsec} />}
      </group>

      {/* ---------------- water around the hull ---------------- */}
      {sea && wake ? (
        <>
          <SeaFoam base={collar.base} uvs={collar.uvs} index={collar.index} toWorld={toWorld} s={s} sea={sea} t={tSea} map={foamTex} opacity={moving ? 0.95 : 0.45} />
          {moving ? <SeaFoam base={wakeG.base} uvs={wakeG.uvs} index={wakeG.index} toWorld={toWorld} s={s} sea={sea} t={tSea} map={wakeTex} alpha={wakeFade} opacity={0.85} /> : null}
          {Array.from({ length: 16 }).map((_, i) => {
            const ph = (tsec * 1.1 + i * 0.0625) % 1;
            const sd = i % 2 ? 1 : -1;
            const up = Math.max(0, Math.sin(Math.PI * ph));
            return (
              <sprite key={i} position={[16.6 - ph * 2.6, 0.15 + up * 1.1, sd * (0.5 + ph * 2.4)]} scale={[0.5 + ph * 1.5, 0.4 + ph * 1.0, 1]}>
                <spriteMaterial map={puffT} color="#FFFFFF" transparent opacity={0.4 * sprayK * (1 - ph)} depthWrite={false} />
              </sprite>
            );
          })}
        </>
      ) : null}
    </group>
  );
};

/** a waving flag with any texture on a short pole (for liveries other than the Danish one) */
const FlagTex: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; t: number }> = ({ p, w, h, tex, t }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 14, 4), [w, h]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = (i % 15) / 14, v = Math.floor(i / 15) / 4;
    pos.setXYZ(i, -u * w, h / 2 - v * h - u * u * 0.15, Math.sin(t * 5 - u * 5 + v) * 0.18 * u * w * 0.3);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={p}>
      <mesh position={[0, -1.7 + h / 2, 0]}><cylinderGeometry args={[0.05, 0.06, 3.4 + h, 8]} /><meshStandardMaterial color="#3A2414" /></mesh>
      <mesh geometry={geo} castShadow><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.9} /></mesh>
    </group>
  );
};

/** stern x (ship units) at height y, and the main deck height — for attaching things to the hull */
export const sternX = (y: number) => xAt(0, y);
export const CARRACK_DECK = 2.0;
