import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { SPECS as SPEC2D, type Expr, type Who } from "../toon/Toon";

/* ======================================================================== *
 *  Toon3D: the Colonel Blood cast as real 3D characters, built to match the *
 *  2D designs: big white round head with a thick ink outline and a painted  *
 *  face (canvas texture: brows, dot eyes, mouth, moustache), a lathe-turned *
 *  robe with a painted costume texture, 3D hats and hair, black stick limbs *
 *  with 2-bone IK and round hands. Units are metres (about 1.5 m tall).     *
 * ======================================================================== */

export type V3 = [number, number, number];
export const INK3 = "#141012";
/** story-engine switches: heads and costumes take the scene light (less self-glow), survival gear, meme face extras */
export const RIG_FX = { lit: false };
const HEAD_R = 0.24, HEAD_Y = 1.08;
const SH_Y = 0.815, SH_X = 0.11, UPPER = 0.2, LOWER = 0.19;
const LIMB_R = 0.015;

/* ------------------------------- poses ------------------------------- */
export type Pose3 = { L: V3; R: V3 };
/** hand targets in body space: x right, y up (feet = 0), z forward */
export const P3: Record<string, Pose3> = {
  idle: { L: [-0.17, 0.47, 0.03], R: [0.17, 0.47, 0.03] },
  hips: { L: [-0.16, 0.6, -0.03], R: [0.16, 0.6, -0.03] },
  wave: { L: [-0.17, 0.47, 0.03], R: [0.3, 1.13, 0.06] },
  point: { L: [-0.17, 0.47, 0.03], R: [0.46, 0.93, 0.16] },
  pointFwd: { L: [-0.17, 0.47, 0.03], R: [0.14, 0.92, 0.48] },
  cheer: { L: [-0.26, 1.2, 0.04], R: [0.26, 1.2, 0.04] },
  carry: { L: [-0.07, 0.64, 0.24], R: [0.07, 0.64, 0.24] },
  present: { L: [-0.37, 0.88, 0.18], R: [0.37, 0.88, 0.18] },
  give: { L: [-0.17, 0.47, 0.03], R: [0.12, 0.8, 0.44] },
  grab: { L: [-0.09, 0.84, 0.42], R: [0.09, 0.84, 0.42] },
  shrug: { L: [-0.31, 0.9, 0.05], R: [0.31, 0.9, 0.05] },
  armsUp: { L: [-0.19, 1.25, 0.06], R: [0.19, 1.25, 0.06] },
  sneaky: { L: [-0.03, 0.72, 0.22], R: [0.03, 0.72, 0.22] },
  chin: { L: [-0.05, 0.66, 0.2], R: [0.03, 0.93, 0.22] },
  shout: { L: [-0.2, 0.5, 0.06], R: [0.24, 1.23, 0.1] },
  hammerUp: { L: [-0.06, 0.66, 0.22], R: [0.06, 1.28, -0.06] },
  hammerDown: { L: [-0.06, 0.66, 0.22], R: [0.14, 0.74, 0.42] },
  saw1: { L: [-0.04, 0.6, 0.32], R: [0.12, 0.6, 0.4] },
  saw2: { L: [-0.04, 0.6, 0.32], R: [0.12, 0.6, 0.16] },
  stuff: { L: [-0.05, 0.5, 0.17], R: [0.05, 0.5, 0.17] },
  bow: { L: [-0.18, 0.55, -0.16], R: [0.02, 0.72, 0.18] },
  handshake: { L: [-0.17, 0.47, 0.03], R: [0.08, 0.68, 0.38] },
  hold: { L: [-0.17, 0.47, 0.03], R: [0.2, 0.62, 0.12] },
  facepalm: { L: [-0.17, 0.47, 0.03], R: [0.02, 1.05, 0.25] },
  chained: { L: [-0.03, 0.6, 0.2], R: [0.03, 0.6, 0.2] },
  heart: { L: [-0.17, 0.47, 0.03], R: [-0.02, 0.74, 0.17] },
  stamp: { L: [-0.1, 0.6, 0.3], R: [0.12, 1.2, 0.3] },
  stampDown: { L: [-0.1, 0.6, 0.3], R: [0.12, 0.72, 0.42] },
  // survival / acting poses (names match the 2D rig)
  shade: { L: [-0.17, 0.47, 0.03], R: [0.06, 1.16, 0.24] },
  hug: { L: [0.1, 0.72, 0.16], R: [-0.1, 0.74, 0.17] },
  reach: { L: [-0.17, 0.5, 0.03], R: [0.2, 1.02, 0.44] },
  think: { L: [0.02, 0.68, 0.17], R: [0.04, 0.96, 0.21] },
  row: { L: [-0.13, 0.64, 0.4], R: [0.13, 0.64, 0.4] },
  drink: { L: [-0.17, 0.47, 0.03], R: [0.03, 1.0, 0.22] },
  pointUp: { L: [-0.17, 0.47, 0.03], R: [0.2, 1.32, 0.1] },
  hammer: { L: [-0.06, 0.66, 0.22], R: [0.06, 1.28, -0.06] },
  climbL: { L: [-0.17, 1.2, 0.22], R: [0.17, 0.95, 0.22] },
  climbR: { L: [-0.17, 0.95, 0.22], R: [0.17, 1.2, 0.22] },
  run: { L: [-0.15, 0.6, 0.12], R: [0.15, 0.6, 0.12] },
};
export const lerpP3 = (a: Pose3 | string, b: Pose3 | string, k: number): Pose3 => {
  const A = typeof a === "string" ? P3[a] : a, B = typeof b === "string" ? P3[b] : b;
  const m = (x: V3, y: V3): V3 => [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k, x[2] + (y[2] - x[2]) * k];
  return { L: m(A.L, B.L), R: m(A.R, B.R) };
};

const v3 = (a: V3) => new THREE.Vector3(...a);
/** 2-bone IK: elbow bends toward `hint` */
const solve = (S: V3, T: V3, hint: V3) => {
  const s = v3(S), t = v3(T);
  const dir = t.clone().sub(s);
  const d = Math.min(dir.length(), UPPER + LOWER - 1e-3);
  const n = dir.normalize();
  const h = v3(hint);
  const p = h.sub(n.clone().multiplyScalar(h.dot(n))).normalize();
  const ca = (UPPER * UPPER + d * d - LOWER * LOWER) / (2 * UPPER * d);
  const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const E = s.clone().add(n.clone().multiplyScalar(UPPER * ca)).add(p.multiplyScalar(UPPER * sa));
  const H = s.clone().add(n.clone().multiplyScalar(d));
  return { E: E.toArray() as V3, H: H.toArray() as V3, fore: H.clone().sub(E).normalize() };
};

/* ------------------------------- materials ------------------------------- */
const matCache = new Map<string, THREE.Material>();
export const mat = (color: string, o: { rough?: number; metal?: number; emissive?: string; ei?: number } = {}) => {
  const key = `${color}|${o.rough ?? 0.7}|${o.metal ?? 0}|${o.emissive ?? ""}|${o.ei ?? 0}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 0 });
    matCache.set(key, m);
  }
  return m;
};
/** same as mat() but for the cast: its own cache, flagged so the set's procedural surface never touches characters */
const castCache = new Map<string, THREE.MeshStandardMaterial>();
export const matCast = (color: string, o: { rough?: number; metal?: number; emissive?: string; ei?: number } = {}) => {
  const key = `${color}|${o.rough ?? 0.7}|${o.metal ?? 0}|${o.emissive ?? ""}|${o.ei ?? 0}`;
  let m = castCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.7, metalness: o.metal ?? 0, emissive: o.emissive ?? "#000000", emissiveIntensity: o.ei ?? 0 });
    m.userData.noSurface = true;
    castCache.set(key, m);
  }
  return m;
};
export const inkBack = new THREE.MeshBasicMaterial({ color: INK3, side: THREE.BackSide });

/* ------------------------------- the face ------------------------------- */
type Spec = (typeof SPEC2D)[Who];
const faceCache = new Map<string, THREE.CanvasTexture>();
const P = (ctx: CanvasRenderingContext2D, d: string, fill?: string | null, stroke?: string | null, lw = 4) => {
  const p = new Path2D(d);
  if (fill) { ctx.fillStyle = fill; ctx.fill(p); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.stroke(p); }
};
const ell = (ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, fill?: string | null, stroke?: string | null, lw = 4) => {
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
/** paints the 2D face (same coordinates as the SVG rig: head centre 0,-300, r 64) */
export const faceTexture = (who: Who, expr: Expr, mouthLvl: number, blink: boolean) => {
  const key = `${who}|${expr}|${mouthLvl}|${blink ? 1 : 0}`;
  const hit = faceCache.get(key);
  if (hit) return hit;
  const spec = SPEC2D[who];
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.setTransform(8, 0, 0, 8, 512, 512 + 2400);
  const INK = "#171314", HY = -300;
  const ey = HY - 6, ex = 21, browY = ey - 20;
  const talk = mouthLvl / 4;
  if (expr === "happy" || expr === "love" || expr === "shocked") { ctx.globalAlpha = 0.5; ell(ctx, -38, HY + 18, 11, 7, "#F28C8C"); ell(ctx, 38, HY + 18, 11, 7, "#F28C8C"); ctx.globalAlpha = 1; }
  for (const sx of [-1, 1]) {
    const x = sx * ex;
    if (expr === "dazed") P(ctx, `M ${x - 7} ${ey - 7} L ${x + 7} ${ey + 7} M ${x + 7} ${ey - 7} L ${x - 7} ${ey + 7}`, null, INK, 5);
    else if (expr === "happy" || expr === "love") P(ctx, `M ${x - 9} ${ey + 3} Q ${x} ${ey - 9} ${x + 9} ${ey + 3}`, null, INK, 5);
    else if (expr === "shocked") { ell(ctx, x, ey, 12, 14, "#FFFFFF", INK, 4); ell(ctx, x, ey + 1, 4.5, 4.5, INK); }
    else if (blink || (expr === "wink" && sx < 0)) P(ctx, expr === "wink" ? `M ${x - 9} ${ey + 2} Q ${x} ${ey - 7} ${x + 9} ${ey + 2}` : `M ${x - 8} ${ey} L ${x + 8} ${ey}`, null, INK, expr === "wink" ? 5 : 4.5);
    else if (expr === "sideeye") { ell(ctx, x, ey, 12, 9, "#FFFFFF", INK, 3); ell(ctx, x + 5, ey + 1, 4.5, 4.5, INK); P(ctx, `M ${x - 12} ${ey - 3} L ${x + 12} ${ey - 3}`, null, INK, 5); }
    else if (RIG_FX.lit && (expr === "sneaky" || expr === "smug")) {
      // half-lidded meme eye: white, low pupil, heavy upper lid
      ell(ctx, x, ey + 1, 13, 10, "#FFFFFF", INK, 3.5); ell(ctx, x + 3, ey + 5, 4.4, 4.4, INK);
      P(ctx, `M ${x - 15} ${ey + 1} Q ${x} ${ey - 13} ${x + 15} ${ey + 1} Q ${x} ${ey - 2} ${x - 15} ${ey + 1} Z`, spec.skin ?? "#F4EFE6", INK, 3);
      P(ctx, `M ${x - 15} ${ey + 1} Q ${x} ${ey - 3} ${x + 15} ${ey + 1}`, null, INK, 5.5);
    }
    else { const ry = expr === "sneaky" || expr === "smug" ? 5 : 9; if (spec.skin) ell(ctx, x, ey, 11, ry + 4, "#FFFFFF", INK, 2); ell(ctx, x, ey, 7, ry, INK); ell(ctx, x - 2, ey - ry * 0.4, 2, 2, "#FFFFFF"); }
    // brow
    const inner = sx * 8, outer = sx * 32;
    let yi = browY, yo = browY;
    if (expr === "angry" || expr === "determined" || expr === "shout") { yi = browY + 9; yo = browY - 6; }
    if (expr === "sneaky" || expr === "smug") { yi = browY + (sx > 0 ? 6 : 1); yo = browY - (sx > 0 ? 4 : 0) + 3; }
    if (expr === "worried") { yi = browY - 7; yo = browY + 5; }
    if (expr === "sideeye") { yi = browY + 5; yo = browY + 2; }
    if (expr === "grin" || expr === "wink") { yi = browY - 3; yo = browY - 6; }
    if (expr === "shocked") { yi = browY - 10; yo = browY - 8; }
    if (expr === "happy" || expr === "love") { yi = browY - 4; yo = browY - 4; }
    if (expr === "dazed") { yi = browY - 4; yo = browY + 2; }
    const bc = spec.hair === "bald" || spec.hair === "none" ? spec.facial ?? INK : spec.hairColor ?? INK;
    P(ctx, `M ${outer} ${yo} Q ${(inner + outer) / 2} ${Math.min(yi, yo) - 4} ${inner} ${yi}`, null, bc === "#EDEAE4" ? "#9A948C" : INK, 8);
  }
  const fc = spec.facial ?? INK;
  if (RIG_FX.lit && (expr === "angry" || expr === "shout")) { ctx.save(); ctx.translate(34, HY - 40); P(ctx, "M -9 -3 Q -3 -3 -3 -9 M 3 -9 Q 3 -3 9 -3 M 9 3 Q 3 3 3 9 M -3 9 Q -3 3 -9 3", null, "#D8202E", 4.5); ctx.restore(); }
  if (RIG_FX.lit && (expr === "worried" || expr === "shocked")) P(ctx, `M -50 ${HY - 30} q -9 14 0 20 q 9 -6 0 -20 Z`, "#BFE4FF", INK, 3);
  if (spec.beard === "full") P(ctx, `M -44 ${HY + 10} Q -46 ${HY + 62} 0 ${HY + 74} Q 46 ${HY + 62} 44 ${HY + 10} Q 30 ${HY + 44} 0 ${HY + 46} Q -30 ${HY + 44} -44 ${HY + 10} Z`, fc, INK, 4);
  if (spec.beard === "goatee") P(ctx, `M -10 ${HY + 44} Q 0 ${HY + 70} 10 ${HY + 44} Z`, fc, INK, 3);
  const my = HY + 32;
  const open = Math.max(talk, expr === "shocked" ? 0.8 : expr === "shout" ? 1 : 0);
  if (open > 0.08) { ell(ctx, 0, my + 2, 10 + 6 * open, 4 + 13 * open, "#5A1A1E", INK, 4); ell(ctx, 0, my + 6 + 9 * open, 6 + 3 * open, 2 + 4 * open, "#E06A6A"); }
  else if (expr === "happy" || expr === "love") P(ctx, `M -16 ${my - 4} Q 0 ${my + 18} 16 ${my - 4} Z`, "#5A1A1E", INK, 4);
  else if (expr === "grin" || expr === "wink") { P(ctx, `M -24 ${my - 6} Q 0 ${my + 20} 24 ${my - 6} Q 0 ${my + 2} -24 ${my - 6} Z`, "#FFFFFF", INK, 4); P(ctx, `M -12 ${my - 3} L -12 ${my + 6} M 0 ${my - 2} L 0 ${my + 8} M 12 ${my - 3} L 12 ${my + 6}`, null, INK, 2.5); }
  else if (expr === "sideeye") P(ctx, `M -12 ${my + 4} L 13 ${my}`, null, INK, 5);
  else if (expr === "smug" || expr === "sneaky") P(ctx, `M -14 ${my + 2} Q 4 ${my + 6} 16 ${my - 6}`, null, INK, 5);
  else if (expr === "angry" || expr === "determined") P(ctx, `M -13 ${my + 5} Q 0 ${my - 3} 13 ${my + 5}`, null, INK, 5);
  else if (expr === "worried") P(ctx, `M -12 ${my + 4} Q -4 ${my - 2} 2 ${my + 3} Q 8 ${my + 7} 13 ${my + 1}`, null, INK, 4.5);
  else if (expr === "dazed") P(ctx, `M -12 ${my} Q -6 ${my + 6} 0 ${my} Q 6 ${my - 6} 12 ${my}`, null, INK, 4.5);
  else P(ctx, `M -10 ${my} Q 0 ${my + 6} 10 ${my}`, null, INK, 4.5);
  if (spec.stubble) { ctx.fillStyle = fc; ctx.globalAlpha = 0.35; for (let i = 0; i < 26; i++) { ctx.beginPath(); ctx.arc(-34 + (i % 9) * 8.5, HY + 26 + Math.floor(i / 9) * 9 + (i % 2) * 3, 1.8, 0, Math.PI * 2); ctx.fill(); } ctx.globalAlpha = 1; }
  if (spec.eyepatch) { P(ctx, `M -58 ${ey - 40} L 52 ${ey + 18}`, null, INK, 4); ell(ctx, -ex, ey, 16, 14, INK); }
  if (spec.specs && expr !== "dazed") {
    ctx.globalAlpha = 0.3; ell(ctx, -ex, ey, 15, 15, "#DDEEF8"); ell(ctx, ex, ey, 15, 15, "#DDEEF8"); ctx.globalAlpha = 1;
    ell(ctx, -ex, ey, 15, 15, null, INK, 3.5); ell(ctx, ex, ey, 15, 15, null, INK, 3.5);
    P(ctx, `M ${-ex + 15} ${ey} Q 0 ${ey - 6} ${ex - 15} ${ey} M ${-ex - 15} ${ey - 2} L -62 ${ey - 8} M ${ex + 15} ${ey - 2} L 62 ${ey - 8}`, null, INK, 3.5);
  }
  if (spec.stache === "handlebar") P(ctx, `M 0 ${my - 10} C -12 ${my - 18} -26 ${my - 10} -30 ${my - 2} C -34 ${my + 4} -40 ${my - 2} -38 ${my - 10} M 0 ${my - 10} C 12 ${my - 18} 26 ${my - 10} 30 ${my - 2} C 34 ${my + 4} 40 ${my - 2} 38 ${my - 10}`, null, fc, 7);
  if (spec.stache === "thin") P(ctx, `M -18 ${my - 6} Q 0 ${my - 14} 18 ${my - 6}`, null, fc, 5);
  if (spec.stache === "bushy") P(ctx, `M -24 ${my - 2} Q -12 ${my - 18} 0 ${my - 10} Q 12 ${my - 18} 24 ${my - 2} Q 12 ${my - 6} 0 ${my - 4} Q -12 ${my - 6} -24 ${my - 2} Z`, fc, INK, 3);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  faceCache.set(key, t);
  return t;
};
let faceGeoC: THREE.SphereGeometry | null = null;
const faceGeo = () => {
  if (faceGeoC) return faceGeoC;
  const g = new THREE.SphereGeometry(HEAD_R * 1.004, 48, 32, 0, Math.PI);
  const p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * HEAD_R), 0.5 + p.getY(i) / (2 * HEAD_R));
  uv.needsUpdate = true;
  faceGeoC = g;
  return g;
};

/* ------------------------------- the robe ------------------------------- */
const N_ROBE = 14;
const robeDims = (spec: Spec) => (spec.long ? { hem: 0.22, top: 0.857, rHem: 0.23, rTop: 0.115 } : { hem: 0.42, top: 0.857, rHem: 0.18, rTop: 0.115 });
const robeR = (spec: Spec, y: number, bulge = 0) => {
  const d = robeDims(spec);
  const k = (y - d.hem) / (d.top - d.hem); // 0 hem .. 1 top
  const base = d.rTop + (d.rHem - d.rTop) * Math.pow(1 - k, 1.6);
  const belly = bulge * 0.09 * Math.exp(-Math.pow((y - 0.5) / 0.08, 2));
  return base + belly;
};
const robeGeoCache = new Map<string, THREE.LatheGeometry>();
const robeGeo = (spec: Spec, bulge: number) => {
  const key = `${spec.long ? 1 : 0}|${bulge.toFixed(2)}`;
  let g = robeGeoCache.get(key);
  if (g) return g;
  const d = robeDims(spec);
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.001, d.hem)];
  for (let k = 0; k <= N_ROBE; k++) { const y = d.hem + ((d.top - d.hem) * k) / N_ROBE; pts.push(new THREE.Vector2(robeR(spec, y, bulge), y)); }
  pts.push(new THREE.Vector2(d.rTop * 0.75, d.top + 0.014), new THREE.Vector2(d.rTop * 0.4, d.top + 0.022), new THREE.Vector2(0.001, d.top + 0.024));
  g = new THREE.LatheGeometry(pts, 48, -Math.PI, Math.PI * 2);
  robeGeoCache.set(key, g);
  return g;
};
const robeTexCache = new Map<Who, THREE.CanvasTexture>();
const robeTexture = (who: Who) => {
  const hit = robeTexCache.get(who);
  if (hit) return hit;
  const spec = SPEC2D[who];
  const d = robeDims(spec);
  const W = 1024, H = 512;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const x = c.getContext("2d")!;
  const NP = N_ROBE + 5; // rows of the lathe profile
  const vy = (y: number) => H * (1 - (1 + (N_ROBE * (y - d.hem)) / (d.top - d.hem)) / (NP - 1));
  const yTop = vy(d.top), yHem = vy(d.hem);
  x.fillStyle = spec.robe; x.fillRect(0, 0, W, H);
  // soft folds
  x.globalAlpha = 0.12; x.strokeStyle = spec.robeDark; x.lineWidth = 14;
  for (let i = 0; i < 12; i++) { const u = (i + 0.5) * (W / 12); x.beginPath(); x.moveTo(u, yTop + 40); x.lineTo(u + 6, yHem); x.stroke(); }
  x.globalAlpha = 1;
  const cx = W / 2; // front centre
  if (spec.stripes) { x.fillStyle = spec.stripes; for (let k = 0; k < 6; k++) { const y0 = yTop + 22 + k * ((yHem - yTop - 30) / 6); x.fillRect(0, y0, W, (yHem - yTop) / 13); } }
  if (spec.ermine) {
    x.fillStyle = "#FBF8F0"; x.fillRect(cx - 34, yTop, 68, yHem - yTop); x.fillRect(0, yHem - 26, W, 26);
    x.fillStyle = "#171314";
    for (let k = 0; k < 14; k++) { const yy = yTop + 30 + k * 26; x.beginPath(); x.moveTo(cx - 12 + (k % 2) * 22, yy); x.lineTo(cx - 6 + (k % 2) * 22, yy + 12); x.lineTo(cx - 18 + (k % 2) * 22, yy + 12); x.fill(); }
    for (let k = 0; k < 30; k++) { const uu = k * (W / 30) + 10; x.beginPath(); x.moveTo(uu, yHem - 20); x.lineTo(uu + 5, yHem - 8); x.lineTo(uu - 5, yHem - 8); x.fill(); }
  }
  if (spec.apron) { x.fillStyle = spec.apron; x.beginPath(); x.moveTo(cx - 70, vy(0.62)); x.lineTo(cx + 70, vy(0.62)); x.lineTo(cx + 110, yHem); x.lineTo(cx - 110, yHem); x.closePath(); x.fill(); x.strokeStyle = "#171314"; x.lineWidth = 5; x.stroke(); }
  if (spec.trim && !spec.ermine) { x.fillStyle = spec.trim; x.fillRect(0, yHem - 34, W, 16); x.fillRect(cx - 8, yTop, 16, yHem - yTop); }
  if (spec.emblem) { x.font = "bold 70px Georgia"; x.textAlign = "center"; x.fillStyle = "#E8C048"; x.strokeStyle = "#171314"; x.lineWidth = 4; x.strokeText("CR", cx, vy(0.66)); x.fillText("CR", cx, vy(0.66)); }
  if (spec.sash) { x.fillStyle = spec.sash; x.beginPath(); x.moveTo(cx - 120, yTop + 20); x.lineTo(cx + 110, vy(0.5)); x.lineTo(cx + 110, vy(0.5) + 40); x.lineTo(cx - 120, yTop + 60); x.closePath(); x.fill(); x.strokeStyle = "#171314"; x.lineWidth = 4; x.stroke(); }
  if (spec.belt) { const by = vy(spec.long ? 0.55 : 0.5); x.fillStyle = spec.belt; x.fillRect(0, by - 12, W, 24); x.strokeStyle = "#171314"; x.lineWidth = 3; x.strokeRect(-4, by - 12, W + 8, 24); x.fillStyle = "#C8A040"; x.fillRect(cx - 16, by - 14, 32, 28); }
  if (spec.saltire) { const y0 = vy(0.8), y1 = vy(0.5); x.lineCap = "round"; for (const [w, col] of [[44, "#171314"], [28, spec.saltire]] as const) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(cx - 80, y0); x.lineTo(cx + 80, y1); x.moveTo(cx + 80, y0); x.lineTo(cx - 80, y1); x.stroke(); } }
  if (spec.badge) { const by = vy(0.66); x.fillStyle = spec.badge; x.strokeStyle = "#171314"; x.lineWidth = 6; x.beginPath(); x.arc(cx, by, 40, 0, Math.PI * 2); x.fill(); x.stroke(); x.fillStyle = "#B8282E"; x.beginPath(); x.moveTo(cx - 18, by + 12); x.lineTo(cx - 18, by - 8); x.lineTo(cx - 8, by - 18); x.lineTo(cx + 4, by - 8); x.lineTo(cx + 16, by - 18); x.lineTo(cx + 16, by + 12); x.closePath(); x.fill(); }
  if (spec.buttons) { x.fillStyle = spec.buttons; x.strokeStyle = "#171314"; x.lineWidth = 2.5; for (let k = 0; k < 4; k++) { const by = yTop + 36 + k * 40; x.beginPath(); x.arc(cx, by, 9, 0, Math.PI * 2); x.fill(); x.stroke(); } }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  robeTexCache.set(who, t);
  return t;
};

/* ------------------------------- hats, hair ------------------------------- */
const Sph: React.FC<{ p?: V3; r: number; s?: V3; c: string; phi?: [number, number]; theta?: [number, number]; rough?: number; metal?: number; outline?: boolean; side?: THREE.Side }> = ({ p = [0, 0, 0], r, s = [1, 1, 1], c, phi = [0, Math.PI * 2], theta = [0, Math.PI], rough, metal, outline, side }) => (
  <group position={p} scale={s}>
    <mesh castShadow material={side ? Object.assign(new THREE.MeshStandardMaterial({ color: c, roughness: rough ?? 0.8, side }), { userData: { noSurface: true } }) : matCast(c, { rough, metal })}>
      <sphereGeometry args={[r, 32, 20, phi[0], phi[1], theta[0], theta[1]]} />
    </mesh>
    {outline && (
      <mesh scale={1.06} material={inkBack}>
        <sphereGeometry args={[r, 24, 14, phi[0], phi[1], theta[0], theta[1]]} />
      </mesh>
    )}
  </group>
);
const Cyl: React.FC<{ p?: V3; r: number; r2?: number; h: number; c: string; rot?: V3; open?: boolean; outline?: boolean; rough?: number; metal?: number; seg?: number }> = ({ p = [0, 0, 0], r, r2, h, c, rot = [0, 0, 0], open, outline, rough, metal, seg = 32 }) => (
  <group position={p} rotation={rot}>
    <mesh castShadow material={matCast(c, { rough, metal })}>
      <cylinderGeometry args={[r, r2 ?? r, h, seg, 1, open]} />
    </mesh>
    {outline && (
      <mesh scale={[1.05, 1.18, 1.05]} material={inkBack}>
        <cylinderGeometry args={[r, r2 ?? r, h, seg, 1, open]} />
      </mesh>
    )}
  </group>
);

const Hat3D: React.FC<{ spec: Spec; f: number }> = ({ spec, f }) => {
  const R = HEAD_R, c = spec.hatColor ?? INK3;
  switch (spec.hat) {
    case "parson":
      return (
        <group position={[0, R * 0.68, 0]} rotation={[-0.06, 0, 0]}>
          <Cyl r={R * 1.5} h={0.022} c={c} outline />
          <Cyl p={[0, 0.07, 0]} r={R * 0.7} r2={R * 0.74} h={0.13} c={c} outline />
          <Cyl p={[0, 0.03, 0]} r={R * 0.745} h={0.03} c="#3A3A46" />
        </group>
      );
    case "plume":
      return (
        <group position={[0, R * 0.68, 0]} rotation={[-0.08, 0, 0.06]}>
          <Cyl r={R * 1.42} h={0.022} c={c} outline />
          <Sph p={[0, 0.0, 0]} r={R * 0.72} s={[1, 0.85, 1]} c={c} theta={[0, Math.PI / 2]} outline />
          <Cyl p={[0, 0.03, 0]} r={R * 0.73} h={0.035} c="#C8A040" />
          {[0, 1, 2].map((i) => <Sph key={i} p={[R * 0.5 + i * 0.05, 0.1 + i * 0.04, -0.06 - i * 0.07]} r={0.09} s={[0.4, 0.5, 1.4 - i * 0.2]} c="#F4F0E6" />)}
        </group>
      );
    case "crown":
      return (
        <group position={[0, R * 0.62, 0]}>
          <Sph p={[0, 0.03, 0]} r={R * 0.68} s={[1, 0.7, 1]} c="#A8141E" theta={[0, Math.PI / 2]} />
          <Cyl p={[0, 0.04, 0]} r={R * 0.74} h={0.08} c="#E8B830" open metal={0.8} rough={0.3} outline />
          {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <group key={i} position={[Math.sin(a) * R * 0.74, 0.1, Math.cos(a) * R * 0.74]}><mesh material={matCast("#E8B830", { metal: 0.8, rough: 0.3 })} castShadow><coneGeometry args={[0.03, i % 2 ? 0.06 : 0.1, 8]} /></mesh><mesh position={[0, i % 2 ? 0.035 : 0.058, 0]} material={matCast("#FBF6EC", { rough: 0.3 })}><sphereGeometry args={[0.013, 10, 8]} /></mesh></group>; })}
          {[0, 1, 2, 3].map((i) => { const a = (i / 4) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * R * 0.75, 0.04, Math.cos(a) * R * 0.75]} material={matCast(["#D8202E", "#2E62C8", "#2E9A52", "#D8202E"][i], { rough: 0.15, emissive: ["#5A0010", "#081A5A", "#04300E", "#5A0010"][i], ei: 0.6 })}><sphereGeometry args={[0.017, 10, 8]} /></mesh>; })}
          <group position={[0, 0.16, 0]}><mesh material={matCast("#E8B830", { metal: 0.8, rough: 0.3 })}><boxGeometry args={[0.014, 0.06, 0.014]} /></mesh><mesh position={[0, 0.01, 0]} material={matCast("#E8B830", { metal: 0.8, rough: 0.3 })}><boxGeometry args={[0.04, 0.014, 0.014]} /></mesh></group>
        </group>
      );
    case "bandana":
      return (
        <group>
          <Sph r={R * 1.045} c={c} theta={[0, Math.PI * (RIG_FX.lit ? 0.33 : 0.42)]} outline />
          {Array.from({ length: 14 }, (_, i) => { const a = i * 2.4, t = 0.25 + (i % 4) * 0.08; return <mesh key={i} position={[Math.sin(a) * Math.sin(t) * R * 1.065, Math.cos(t) * R * 1.065, Math.cos(a) * Math.sin(t) * R * 1.065]} material={matCast("#FBF6EC")}><sphereGeometry args={[0.013, 8, 6]} /></mesh>; })}
          <group position={[0.06, R * 0.55, -R * 0.92]} rotation={[0.3, 0, 0]}>
            {[-1, 1].map((s) => <mesh key={s} position={[s * 0.05, -0.04, -0.03]} rotation={[0.5, 0, s * 0.8]} material={matCast(c)}><coneGeometry args={[0.035, 0.12, 4]} /></mesh>)}
          </group>
        </group>
      );
    case "cap":
      return (
        <group rotation={[-0.12, 0, 0]}>
          <Sph r={R * 1.04} c={c} theta={[0, Math.PI * 0.38]} outline />
          <mesh position={[0, R * 0.62, R * 0.72]} rotation={[0.45, 0, 0]} scale={[1, 0.12, 0.6]} material={matCast(c)} castShadow><cylinderGeometry args={[R * 0.7, R * 0.7, 0.1, 24, 1, false, -Math.PI / 2, Math.PI]} /></mesh>
        </group>
      );
    case "bonnet":
      return (
        <group>
          <Sph r={R * 1.12} c={c} phi={[Math.PI * 0.95, Math.PI * 1.1]} theta={[0, Math.PI * 0.62]} side={THREE.DoubleSide} />
          <Sph r={R * 1.13} c={c} theta={[0, Math.PI * 0.3]} outline />
          <mesh position={[0, -R * 0.2, R * 0.0]} rotation={[0, 0, 0]} material={matCast("#F0C4D4")}><torusGeometry args={[R * 1.1, 0.012, 8, 40, Math.PI]} /></mesh>
        </group>
      );
    case "tricorn":
      return (
        <group position={[0, R * 0.66, 0]} rotation={[-0.08, 0, 0]}>
          {[0, 1, 2].map((k) => (
            <group key={k} rotation={[0, (k * Math.PI * 2) / 3 + Math.PI, 0]}>
              <mesh position={[0, 0.07, R * 0.95]} rotation={[-0.5, 0, 0]} material={matCast(c, { rough: 0.85 })} castShadow><boxGeometry args={[R * 1.55, 0.15, 0.03]} /></mesh>
              <mesh position={[0, 0.07, R * 0.95]} rotation={[-0.5, 0, 0]} material={inkBack} scale={[1.04, 1.12, 1.6]}><boxGeometry args={[R * 1.55, 0.15, 0.03]} /></mesh>
              <mesh position={[0, 0.145, R * 1.02]} rotation={[-0.5, 0, 0]} material={matCast("#E0B040", { metal: 0.6, rough: 0.35 })}><boxGeometry args={[R * 1.5, 0.018, 0.035]} /></mesh>
            </group>
          ))}
          <Sph p={[0, 0.02, 0]} r={R * 0.84} s={[1, 0.62, 1]} c={c} theta={[0, Math.PI / 2]} outline />
          <mesh position={[R * 0.55, 0.12, R * 0.62]} material={matCast("#E0B040", { metal: 0.6, rough: 0.35 })}><sphereGeometry args={[0.025, 10, 8]} /></mesh>
        </group>
      );
    case "nightcap":
      return (
        <group rotation={[-0.15, 0, -0.25]}>
          <Sph r={R * 1.05} c={c} theta={[0, Math.PI * 0.36]} outline />
          <mesh position={[0.1, R * 1.1, -0.02]} rotation={[0, 0, -1.0]} material={matCast(c)} castShadow><coneGeometry args={[R * 0.62, R * 1.3, 18]} /></mesh>
          <Sph p={[0.42, R * 1.05, -0.02]} r={0.05} c="#FBF6EC" />
          <mesh position={[0, R * 0.62, 0]} rotation={[Math.PI / 2, 0, 0]} material={matCast("#FBF6EC")}><torusGeometry args={[R * 0.82, 0.03, 8, 28]} /></mesh>
        </group>
      );
    case "turban":
      return (
        <group position={[0, R * 0.32, 0]}>
          {[0, 1, 2].map((k) => <mesh key={k} position={[0, k * 0.07, 0]} rotation={[Math.PI / 2 + (k - 1) * 0.15, 0, 0]} material={matCast(c, { rough: 0.9 })} castShadow><torusGeometry args={[R * (0.95 - k * 0.12), 0.06, 10, 28]} /></mesh>)}
          <Sph p={[0, 0.1, 0]} r={R * 0.85} s={[1, 0.75, 1]} c={c} theta={[0, Math.PI / 2]} outline />
          <mesh position={[0, 0.13, R * 0.92]} material={matCast("#D8202E", { rough: 0.15, emissive: "#5A0010", ei: 0.5 })}><sphereGeometry args={[0.035, 12, 10]} /></mesh>
          <mesh position={[0, 0.24, R * 0.86]} rotation={[0.3, 0, 0]} scale={[0.35, 1, 0.2]} material={matCast("#FBF6EC")}><sphereGeometry args={[0.08, 10, 8]} /></mesh>
        </group>
      );
    case "beanie":
      return (
        <group position={[0, R * 0.28, 0]}>
          <Sph r={R * 1.04} s={[1, 0.95, 1]} c={c} theta={[0, Math.PI * 0.5]} outline />
          <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={matCast(c, { rough: 0.95 })} castShadow><torusGeometry args={[R * 1.0, 0.035, 10, 32]} /></mesh>
        </group>
      );
    case "helm":
      return (
        <group position={[0, R * 0.12, 0]}>
          <Sph r={R * 1.08} c={c} theta={[0, Math.PI * 0.5]} metal={0.75} rough={0.3} outline />
          <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={matCast("#7A828E", { metal: 0.7, rough: 0.35 })}><torusGeometry args={[R * 1.07, 0.022, 8, 32]} /></mesh>
          <mesh position={[0, -R * 0.42, R * 1.02]} material={matCast("#8A929E", { metal: 0.7, rough: 0.35 })} castShadow><boxGeometry args={[0.035, R * 0.9, 0.03]} /></mesh>
          {spec.plume && <group position={[0, R * 1.0, -0.02]} rotation={[-0.5, 0, 0]}>{[0, 1, 2].map((k) => <mesh key={k} position={[0, k * 0.06, -k * 0.05]} rotation={[-0.4 * k, 0, 0]} scale={[0.5, 1.4, 0.7]} material={matCast(spec.plume!, { rough: 0.8 })} castShadow><sphereGeometry args={[0.06, 10, 8]} /></mesh>)}</group>}
        </group>
      );
    case "kettle":
      return (
        <group position={[0, R * 0.2, 0]}>
          <Sph r={R * 1.0} c={c} theta={[0, Math.PI * 0.5]} metal={0.75} rough={0.32} outline />
          <Cyl p={[0, 0.0, 0]} r={R * 1.0} r2={R * 1.55} h={0.07} c={c} metal={0.75} rough={0.32} open outline />
        </group>
      );
    case "leather":
      return (
        <group position={[0, R * 0.3, 0]}>
          <Sph r={R * 1.0} s={[1, 0.85, 1]} c={c} theta={[0, Math.PI * 0.5]} outline />
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * R * 0.92, -R * 0.35, 0]} scale={[0.3, 1, 0.8]} material={matCast(c)}><sphereGeometry args={[0.07, 10, 8]} /></mesh>)}
        </group>
      );
    case "kerchief":
      return (
        <group position={[0, R * 0.25, -0.01]} rotation={[-0.15, 0, 0]}>
          <Sph r={R * 1.03} c={c} theta={[0, Math.PI * 0.55]} outline />
          <mesh position={[0, -R * 0.2, -R * 0.95]} rotation={[0.5, 0, Math.PI / 4]} material={matCast(c)} castShadow><boxGeometry args={[0.08, 0.08, 0.02]} /></mesh>
        </group>
      );
    case "kufi":
      return (
        <group position={[0, R * 0.45, 0]}>
          <Sph p={[0, 0.0, 0]} r={R * 0.86} s={[1, 0.72, 1]} c={c} theta={[0, Math.PI / 2]} outline />
          <Cyl p={[0, 0.02, 0]} r={R * 0.87} h={0.05} c="#E8B830" open metal={0.6} rough={0.35} />
        </group>
      );
    case "wrap":
      return (
        <group position={[0, R * 0.32, 0]}>
          {[0, 1, 2].map((k) => <mesh key={k} position={[0, k * 0.065, 0]} rotation={[Math.PI / 2 + (k - 1) * 0.15, 0, 0]} material={matCast(c, { rough: 0.9 })} castShadow><torusGeometry args={[R * (0.95 - k * 0.12), 0.06, 10, 28]} /></mesh>)}
          <Sph p={[0, 0.09, 0]} r={R * 0.84} s={[1, 0.7, 1]} c={c} theta={[0, Math.PI / 2]} outline />
          <mesh position={[R * 0.7, -0.08, -R * 0.55]} rotation={[0.3, 0, -0.4]} scale={[0.5, 1.3, 0.25]} material={matCast(c, { rough: 0.9 })}><sphereGeometry args={[0.09, 10, 8]} /></mesh>
        </group>
      );
    case "tudor":
      return (
        <group position={[0, R * 0.72, 0]} rotation={[-0.06, 0, 0.05]}>
          <Cyl r={R * 1.2} r2={R * 1.25} h={0.035} c={c} outline />
          <Sph p={[0, 0.03, 0]} r={R * 1.0} s={[1, 0.28, 1]} c={c} theta={[0, Math.PI / 2]} />
          <Cyl p={[0, 0.03, 0]} r={R * 1.0} h={0.018} c="#C8202A" open />
          <Cyl p={[0, 0.052, 0]} r={R * 0.92} h={0.012} c="#2E4A9A" open />
        </group>
      );
    default:
      return null;
  }
};
const COVER = new Set(["bandana", "kerchief", "beanie", "helm", "wrap", "turban", "kufi", "leather", "nightcap", "bonnet"]);
const Hair3D: React.FC<{ spec: Spec }> = ({ spec }) => {
  const R = HEAD_R, c = spec.hairColor ?? INK3;
  // a cap-like hat sits over the hair: messy/short tufts would poke through it
  if (RIG_FX.lit && COVER.has(spec.hat) && (spec.hair === "messy" || spec.hair === "short")) return null;
  switch (spec.hair) {
    case "wig":
      return (
        <group>
          <Sph r={R * 1.06} c={c} theta={[0, Math.PI * 0.42]} outline />
          {[-1, 1].map((sd) => [0, 1, 2, 3, 4].map((k) => <Sph key={`${sd}${k}`} p={[sd * (R * 0.95 + (k % 2) * 0.02), R * 0.35 - k * 0.075, -0.05 - (k % 2) * 0.03]} r={0.07} c={c} outline />))}
          {[0, 1, 2].map((k) => <Sph key={k} p={[(k - 1) * 0.09, R * 0.1 - k * 0.05, -R * 0.9]} r={0.085} c={c} />)}
        </group>
      );
    case "short":
      return <Sph r={R * 1.04} c={c} theta={[0, Math.PI * 0.4]} outline />;
    case "messy":
      return (
        <group>
          <Sph r={R * 1.04} c={c} theta={[0, Math.PI * 0.38]} outline />
          {[[-0.08, 0.2], [0.02, 0.27], [0.1, 0.22], [-0.02, 0.24]].map(([xx, yy], i) => <mesh key={i} position={[xx, yy + 0.02, 0.06]} rotation={[0.4, 0, xx * 4]} material={matCast(c)}><coneGeometry args={[0.035, 0.09, 6]} /></mesh>)}
        </group>
      );
    case "bun":
      return (
        <group>
          <Sph r={R * 1.04} c={c} theta={[0, Math.PI * 0.4]} outline />
          <Sph p={[0, R * 0.8, -R * 0.5]} r={0.075} c={c} outline />
        </group>
      );
    case "bald":
      return <group>{[-1, 1].map((sd) => <Sph key={sd} p={[sd * R * 0.93, R * 0.05, -0.04]} r={0.06} s={[0.7, 1.2, 1]} c={c} outline />)}</group>;
    default:
      return null;
  }
};

/* ------------------------------- the actor ------------------------------- */
export type T3Props = {
  who: Who; p: V3; yaw?: number | "camera"; yawOffset?: number; s?: number;
  expr?: Expr; talk?: number; pose?: Pose3 | string; walk?: number | null; run?: boolean;
  lean?: number; tilt?: number; bob?: number; squash?: number; sit?: boolean; bulge?: number; blink?: boolean;
  holdR?: React.ReactNode; holdRRot?: V3; holdL?: React.ReactNode; holdLRot?: V3; fixR?: React.ReactNode;
  lying?: number; // rotate onto the floor (radians around z)
  /** world point the head turns toward (clamped neck), e.g. the person talking */
  lookAt?: V3;
  /** distance walked (in body units): planted-foot gait instead of the swing walk */
  gait?: number;
  /** climbing progress in holds (0.4 body units each): hands and feet grip fixed holds while the body moves */
  climb?: number;
  /** subtle idle life: weight shift + sway (default on when standing) */
  idle?: boolean;
};
/** two-bone IK with free bone lengths */
const solve2 = (S: V3, T: V3, hint: V3, a: number, b: number) => {
  const s0 = v3(S), t = v3(T);
  const dir = t.clone().sub(s0);
  const d = Math.min(Math.max(dir.length(), Math.abs(a - b) + 1e-3), a + b - 1e-3);
  const n = dir.normalize();
  const h = v3(hint);
  const pp = h.sub(n.clone().multiplyScalar(h.dot(n))).normalize();
  const ca = (a * a + d * d - b * b) / (2 * a * d);
  const sa = Math.sqrt(Math.max(0, 1 - ca * ca));
  const E = s0.clone().add(n.clone().multiplyScalar(a * ca)).add(pp.multiplyScalar(a * sa));
  const H = s0.clone().add(n.clone().multiplyScalar(d));
  return { E: E.toArray() as V3, H: H.toArray() as V3 };
};
const ss01 = (x: number) => x * x * (3 - 2 * x);
/** hold index of a limb that moves on cycles of the given parity (climbing gait) */
const holdIx = (c: number, parity: number) => { const k = Math.floor(c), fr = c - k; return ((k % 2) + 2) % 2 === parity ? k - 1 + 2 * ss01(fr) : k; };
const Stick3: React.FC<{ a: V3; b: V3; r?: number }> = ({ a, b, r = LIMB_R }) => {
  const va = v3(a), vb = v3(b);
  const dir = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return (
    <mesh position={va.add(vb).multiplyScalar(0.5)} quaternion={q} castShadow material={matCast(INK3, { rough: 0.5 })}>
      <cylinderGeometry args={[r, r, dir.length(), 8]} />
    </mesh>
  );
};
const Dot: React.FC<{ p: V3; r: number; c?: string; s?: V3 }> = ({ p, r, c = INK3, s = [1, 1, 1] }) => (
  <mesh position={p} scale={s} castShadow material={matCast(c, { rough: 0.5 })}>
    <sphereGeometry args={[r, 14, 10]} />
  </mesh>
);

export const Toon3D: React.FC<T3Props> = ({ who, p, yaw = "camera", yawOffset = 0, s = 1, expr = "neutral", talk = 0, pose = "idle", walk = null, run = false, lean: lean0 = 0, tilt = 0, bob = 0, squash = 1, sit = false, bulge = 0, blink, holdR, holdRRot, holdL, holdLRot, fixR, lying = 0, lookAt, gait, climb, idle }) => {
  const f = useCurrentFrame();
  const camera = useThree((st) => st.camera);
  const root = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const spec = SPEC2D[who];
  const seed = who.length * 1.7 + p[0] * 3.1 + p[2] * 1.3;
  useLayoutEffect(() => {
    if (!root.current) return;
    const camYaw = Math.atan2(camera.position.x - p[0], camera.position.z - p[2]);
    const by = (yaw === "camera" ? camYaw : yaw) + yawOffset;
    root.current.rotation.y = by;
    if (headRef.current) {
      let hy = 0, hp = 0;
      if (lookAt) {
        let d = Math.atan2(lookAt[0] - p[0], lookAt[2] - p[2]) - by;
        while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
        hy = Math.max(-0.85, Math.min(0.85, d));
        const dist = Math.hypot(lookAt[0] - p[0], lookAt[2] - p[2]) || 1;
        hp = Math.max(-0.35, Math.min(0.35, -Math.atan2(lookAt[1] - (p[1] + HEAD_Y * s), dist) * 0.6));
      }
      // small idle glances so nobody looks frozen
      if (walk === null && climb === undefined) hy += Math.sin(f * 0.035 + seed) * 0.08;
      headRef.current.rotation.set(hp, hy, tilt);
    }
  });
  const moving = walk !== null || gait !== undefined;
  const standing = !moving && climb === undefined && !sit && lying === 0;
  const lean = lean0 + (gait !== undefined ? (run ? 0.24 : 0.07) : 0) + (standing && idle !== false ? Math.sin(f * 0.045 + seed) * 0.022 : 0) + (climb !== undefined ? 0.12 : 0);
  const bl = blink ?? (f + who.length * 17) % 97 < 4;
  const face = faceTexture(who, expr, Math.round(Math.min(1, talk) * 4), bl);
  const robe = useMemo(() => Object.assign(new THREE.MeshStandardMaterial({ map: robeTexture(who), roughness: 0.85 }), { userData: { noSurface: true } }), [who]);
  const head = useMemo(() => Object.assign(spec.skin
    ? new THREE.MeshStandardMaterial({ color: spec.skin, roughness: 0.6, emissive: spec.skin, emissiveIntensity: RIG_FX.lit ? 0.12 : 0.32 })
    : RIG_FX.lit
      ? new THREE.MeshStandardMaterial({ color: "#EFE9E0", roughness: 0.66, emissive: "#B8ACA0", emissiveIntensity: 0.08 })
      : new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.55, emissive: "#B8B0A8", emissiveIntensity: 0.5 }), { userData: { noSurface: true } }), [spec.skin]);

  const B = Math.round(bulge * 10) / 10;
  const dims = robeDims(spec);
  const hipY = spec.long ? 0.24 : 0.4;
  const STRIDE = run ? 0.5 : 0.32;
  const ph = gait !== undefined ? (gait / STRIDE) * Math.PI : climb !== undefined ? climb * Math.PI : walk ?? 0;
  const amp = walk === null ? 0 : run ? 0.75 : 0.42;
  const stepBob = gait !== undefined ? Math.abs(Math.cos(ph)) * (run ? 0.05 : 0.022) : walk === null ? 0 : Math.abs(Math.cos(ph)) * (run ? 0.05 : 0.025);
  const breath = Math.sin(f * 0.13 + seed) * (moving ? 0.004 : 0.009);
  const drop = sit ? (spec.long ? 0.08 : 0.16) : 0;
  let P0 = typeof pose === "string" ? P3[pose] ?? P3.idle : pose;
  if (climb !== undefined) {
    const hR = 1.1 + 0.4 * (holdIx(climb, 0) - climb), hL = 1.1 + 0.4 * (holdIx(climb, 1) - climb);
    P0 = { L: [-0.17, hL, 0.22], R: [0.17, hR, 0.22] };
  }
  const sw = moving && climb === undefined ? Math.sin(ph) * (run ? 0.22 : 0.12) : 0;
  const tL: V3 = [P0.L[0], P0.L[1], P0.L[2] - sw];
  const tR: V3 = [P0.R[0], P0.R[1], P0.R[2] + sw];
  const L = solve([-SH_X, SH_Y, 0], tL, [-1, -0.4, -0.5]);
  const Rr = solve([SH_X, SH_Y, 0], tR, [1, -0.4, -0.5]);
  const rotFrom = (fore: THREE.Vector3) => new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), fore));

  const leg = (sd: number, a: number) => {
    if ((gait !== undefined || climb !== undefined) && !sit) {
      // planted-foot IK: stance feet stay put on the ground / holds
      const l1 = hipY * 0.52, l2 = hipY * 0.5;
      let F: V3;
      if (climb !== undefined) {
        const fy = 0.25 + 0.4 * (holdIx(climb, sd > 0 ? 1 : 0) - climb);
        F = [sd * 0.1, fy, 0.16];
      } else {
        const q = ph + (sd > 0 ? 0 : Math.PI);
        const u = (((q / (2 * Math.PI)) % 1) + 1) % 1;
        const lift = run ? 0.14 : 0.08;
        const z = u < 0.5 ? STRIDE * (0.5 - 2 * u) : STRIDE * (-0.5 + 2 * (u - 0.5));
        const y = u < 0.5 ? 0 : Math.sin((u - 0.5) * 2 * Math.PI) * lift;
        F = [sd * 0.06, y - stepBob - bob + 0.03, z * 0.5 + 0.02];
      }
      const hip: V3 = [sd * 0.055, hipY, 0];
      const j = solve2(hip, F, [0, 0.2, 1], l1, l2);
      return (
        <group key={sd}>
          <Stick3 a={hip} b={j.E} />
          <Dot p={j.E} r={LIMB_R * 1.05} />
          <Stick3 a={j.E} b={j.H} />
          <Dot p={[j.H[0], j.H[1] - 0.005, j.H[2] + 0.035]} r={0.05} c="#2A1E1A" s={[0.8, 0.5, 1.3]} />
        </group>
      );
    }
    if (sit) {
      const hy = hipY + drop * 0 + 0.0;
      return (
        <group key={sd}>
          <Stick3 a={[sd * 0.055, hy, 0.02]} b={[sd * 0.08, hy + 0.0, 0.26]} />
          <Stick3 a={[sd * 0.08, hy, 0.26]} b={[sd * 0.085, 0.04, 0.28]} />
          <Dot p={[sd * 0.085, 0.03, 0.31]} r={0.05} c="#2A1E1A" s={[0.8, 0.5, 1.3]} />
        </group>
      );
    }
    const knee = run ? Math.max(0, -a) * 1.2 + 0.3 : Math.max(0, -a) * 0.6;
    const l1 = hipY * 0.52, l2 = hipY * 0.5;
    return (
      <group key={sd} position={[sd * 0.055, hipY, 0]} rotation={[a, 0, 0]}>
        <Stick3 a={[0, 0, 0]} b={[0, -l1, 0]} />
        <group position={[0, -l1, 0]} rotation={[-knee, 0, 0]}>
          <Dot p={[0, 0, 0]} r={LIMB_R * 1.05} />
          <Stick3 a={[0, 0, 0]} b={[0, -l2 + 0.02, 0]} />
          <Dot p={[0, -l2 + 0.025, 0.035]} r={0.05} c="#2A1E1A" s={[0.8, 0.5, 1.3]} />
        </group>
      </group>
    );
  };
  return (
    <group position={p} scale={s} rotation={[0, 0, 0]} userData={{ noOcclude: true, noSurface: true }}>
      {lying === 0 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} scale={[0.3, 0.24, 1]}>
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color="#120A10" transparent opacity={0.25} depthWrite={false} />
        </mesh>
      )}
      <group ref={root}>
        <group rotation={[0, 0, lying]} position={lying ? [0, 0.18, 0] : [0, 0, 0]}>
          <group position={[0, stepBob + bob, 0]} scale={[1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash)]}>
            {leg(-1, Math.sin(ph + Math.PI) * amp)}
            {leg(1, Math.sin(ph) * amp)}
            <group position={[0, hipY, 0]} rotation={[lean, 0, 0]}>
              <group position={[0, -hipY - drop + breath, 0]}>
                {/* robe + ink outline */}
                <mesh geometry={robeGeo(spec, B)} material={robe} castShadow receiveShadow />
                <mesh geometry={robeGeo(spec, B)} material={inkBack} scale={[1.055, 1.012, 1.055]} position={[0, -0.004, 0]} />
                {spec.ermine && (
                  <group position={[0, dims.top - 0.025, 0]}>
                    <Cyl r={0.075} r2={0.17} h={0.12} c="#FBF8F0" outline seg={48} />
                    {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.14, -0.02, Math.cos(a) * 0.14]} material={matCast(INK3)}><sphereGeometry args={[0.009, 6, 4]} /></mesh>; })}
                  </group>
                )}
                {spec.collar === "bands" && <group position={[0, dims.top - 0.04, robeR(spec, dims.top - 0.04) + 0.004]}><mesh material={matCast("#FBFBF8")}><boxGeometry args={[0.06, 0.08, 0.01]} /></mesh></group>}
                {spec.collar === "ruff" && <mesh position={[0, dims.top + 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} material={matCast("#FBFBF8")} castShadow><torusGeometry args={[0.085, 0.032, 10, 28]} /></mesh>}
                {spec.collar === "lace" && <Cyl p={[0, dims.top - 0.005, 0]} r={0.06} r2={0.13} h={0.05} c="#FBFBF8" open />}
                {spec.rope && <mesh position={[0.02, 0.66, 0.04]} rotation={[0.1, 0, -0.5]} material={matCast("#8A5A2A", { rough: 0.9 })} castShadow><torusGeometry args={[0.15, 0.022, 8, 28]} /></mesh>}
                {spec.keys && <group position={[robeR(spec, 0.48) * 0.7, 0.47, robeR(spec, 0.48) * 0.72]}><mesh rotation={[Math.PI / 2, 0, 0]} material={matCast("#C8A040", { metal: 0.7, rough: 0.35 })}><torusGeometry args={[0.025, 0.006, 6, 16]} /></mesh>{[-0.4, 0.2, 0.7].map((a) => <mesh key={a} position={[Math.sin(a) * 0.04, -0.04, 0.005]} rotation={[0, 0, a]} material={matCast("#C8A040", { metal: 0.7, rough: 0.35 })}><boxGeometry args={[0.008, 0.06, 0.004]} /></mesh>)}</group>}
                {/* survival gear: backpack with bedroll, scarf */}
                {spec.pack && (
                  <group position={[0, 0.62, -robeR(spec, 0.62) - 0.055]}>
                    <mesh material={matCast(spec.pack, { rough: 0.9 })} castShadow><boxGeometry args={[0.2, 0.3, 0.11]} /></mesh>
                    <mesh material={inkBack} scale={[1.07, 1.05, 1.12]}><boxGeometry args={[0.2, 0.3, 0.11]} /></mesh>
                    <mesh position={[0, -0.04, -0.062]} material={matCast(spec.pack, { rough: 0.9 })} castShadow><boxGeometry args={[0.14, 0.12, 0.03]} /></mesh>
                    <mesh position={[0, 0.17, -0.005]} rotation={[0, 0, Math.PI / 2]} material={matCast("#5A6A3A", { rough: 0.95 })} castShadow><cylinderGeometry args={[0.045, 0.045, 0.26, 12]} /></mesh>
                    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.07, 0.04, 0.075]} rotation={[0.15, 0, 0]} material={matCast("#2A2A22")}><boxGeometry args={[0.022, 0.3, 0.012]} /></mesh>)}
                  </group>
                )}
                {spec.scarf && (
                  <group position={[0, dims.top - 0.01, 0]}>
                    <mesh rotation={[Math.PI / 2, 0, 0]} material={matCast(spec.scarf, { rough: 0.95 })} castShadow><torusGeometry args={[0.095, 0.032, 10, 24]} /></mesh>
                    <mesh position={[0.05, -0.09, robeR(spec, dims.top - 0.1) + 0.01]} rotation={[0.1, 0, -0.12]} material={matCast(spec.scarf, { rough: 0.95 })} castShadow><boxGeometry args={[0.05, 0.16, 0.02]} /></mesh>
                  </group>
                )}
                {/* head */}
                <group ref={headRef} position={[0, HEAD_Y + breath * 0.6, 0]} rotation={[0, 0, tilt]}>
                  <mesh material={head} castShadow receiveShadow>
                    <sphereGeometry args={[HEAD_R, 48, 32]} />
                  </mesh>
                  <mesh material={inkBack} scale={1.075}>
                    <sphereGeometry args={[HEAD_R, 32, 24]} />
                  </mesh>
                  <mesh geometry={faceGeo()}>
                    {RIG_FX.lit
                      ? <meshStandardMaterial map={face} transparent alphaTest={0.4} roughness={0.62} emissive="#B8ACA0" emissiveMap={face} emissiveIntensity={0.08} polygonOffset polygonOffsetFactor={-2} />
                      : <meshBasicMaterial map={face} transparent alphaTest={0.4} toneMapped={false} />}
                  </mesh>
                  <Hair3D spec={spec} />
                  {spec.beard === "full" && RIG_FX.lit && <Sph p={[0, -HEAD_R * 0.8, HEAD_R * 0.45]} r={HEAD_R * 0.5} s={[1.08, 0.64, 0.56]} c={spec.facial ?? "#EDEAE4"} outline />}
                  {spec.beard === "full" && !RIG_FX.lit && <Sph p={[0, -HEAD_R * 0.62, HEAD_R * 0.58]} r={HEAD_R * 0.62} s={[1, 0.62, 0.45]} c={spec.facial ?? "#EDEAE4"} outline />}
                  {spec.bandage && <group rotation={[0.35, 0, 0.15]}><mesh position={[0, HEAD_R * 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={matCast("#FBF8F0")} castShadow><torusGeometry args={[HEAD_R * 0.86, 0.035, 10, 32]} /></mesh><mesh position={[0.1, HEAD_R * 0.62, HEAD_R * 0.62]} material={matCast("#D83838")}><sphereGeometry args={[0.022, 8, 6]} /></mesh></group>}
                  <Hat3D spec={spec} f={f} />
                </group>
                {/* arms */}
                {[L, Rr].map((arm, i) => {
                  const S: V3 = [i ? SH_X : -SH_X, SH_Y, 0];
                  return (
                    <group key={i}>
                      <Stick3 a={S} b={arm.E} />
                      <Dot p={arm.E} r={LIMB_R * 1.05} />
                      <Stick3 a={arm.E} b={arm.H} />
                      <Dot p={arm.H} r={0.03} />
                    </group>
                  );
                })}
                {holdR && <group position={Rr.H} rotation={holdRRot ?? rotFrom(Rr.fore).toArray().slice(0, 3) as unknown as V3}>{holdR}</group>}
                {fixR && <group position={Rr.H}>{fixR}</group>}
                {holdL && <group position={L.H} rotation={holdLRot ?? rotFrom(L.fore).toArray().slice(0, 3) as unknown as V3}>{holdL}</group>}
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
