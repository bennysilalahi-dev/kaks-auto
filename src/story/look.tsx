import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import React, { forwardRef, useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../three/common";

/* ======================================================================== *
 *  "Painted cartoon 3D" look for the story engine (reference: Ricks Clips) *
 *  - InkEdges: depth-based ink outlines on every 3D object, fading with    *
 *    distance so far mountains stay soft                                    *
 *  - paintTex: hand-painted ground textures (snow, sand, soil, rock…)      *
 *  - Clutter: dense instanced ground detail around the action              *
 *  - Foreground: a framing object close to the lens (blurred by DOF)       *
 * ======================================================================== */

/* ------------------------------- ink outlines ------------------------------- */
const INK_FRAG = /* glsl */ `
uniform vec3 ink;
uniform float strength;
uniform float px;
uniform vec2 fade;
uniform vec2 nf;
// linear eye distance from the perspective depth buffer (story cameras: near 0.05, far 4000)
float vz(const in vec2 uv) { float d = readDepth(uv); return (nf.x * nf.y) / max(nf.y - (nf.y - nf.x) * d, 1e-6); }
void mainImage(const in vec4 inputColor, const in vec2 uv, const in float depth, out vec4 outputColor) {
  float c = vz(uv);
  vec2 o = texelSize * px;
  float l = vz(uv - vec2(o.x, 0.0)), r = vz(uv + vec2(o.x, 0.0));
  float d = vz(uv - vec2(0.0, o.y)), u = vz(uv + vec2(0.0, o.y));
  float nearZ = min(c, min(min(l, r), min(d, u)));
  float jump = max(max(abs(l - c), abs(r - c)), max(abs(d - c), abs(u - c)));
  float sil = smoothstep(0.035, 0.09, jump / max(nearZ, 1e-3));
  // creases: laplacian of inverse depth is zero on flat faces, so only folds draw
  float ic = 1.0 / max(c, 1e-3);
  float lap = abs(1.0 / max(l, 1e-3) + 1.0 / max(r, 1e-3) + 1.0 / max(d, 1e-3) + 1.0 / max(u, 1e-3) - 4.0 * ic) / ic;
  float crease = smoothstep(0.02, 0.06, lap) * 0.55;
  float e = max(sil, crease) * (1.0 - smoothstep(fade.x, fade.y, nearZ));
  outputColor = vec4(mix(inputColor.rgb, inputColor.rgb * ink, clamp(e * strength, 0.0, 1.0)), inputColor.a);
}`;

class InkFx extends Effect {
  constructor({ strength = 0.85, px = 1.6, near = 14, far = 70, color = "#2B1E1A" }: { strength?: number; px?: number; near?: number; far?: number; color?: string }) {
    const c = new THREE.Color(color);
    super("InkEdges", INK_FRAG, {
      blendFunction: BlendFunction.SRC,
      attributes: EffectAttribute.DEPTH,
      uniforms: new Map<string, THREE.Uniform>([
        ["ink", new THREE.Uniform(new THREE.Vector3(c.r * 0.35, c.g * 0.35, c.b * 0.35))],
        ["strength", new THREE.Uniform(strength)],
        ["px", new THREE.Uniform(px)],
        ["fade", new THREE.Uniform(new THREE.Vector2(near, far))],
        ["nf", new THREE.Uniform(new THREE.Vector2(0.05, 4000))],
      ]),
    });
  }
}
export const InkEdges = forwardRef<InkFx, { strength?: number; px?: number; near?: number; far?: number; color?: string }>(({ strength = 0.85, px = 1.6, near = 14, far = 70, color = "#2B1E1A" }, ref) => {
  const fx = useMemo(() => new InkFx({ strength, px, near, far, color }), [strength, px, near, far, color]);
  return <primitive ref={ref} object={fx} dispose={null} />;
});
InkEdges.displayName = "InkEdges";

/* ------------------------------- painted textures ------------------------------- */
const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };
export type Paint = "snow" | "sand" | "soil" | "rock" | "ice" | "grass" | "beach" | "wood";
const texCache = new Map<string, THREE.CanvasTexture>();
export const paintTex = (kind: Paint, repeat = 1): THREE.CanvasTexture => {
  const key = `${kind}:${repeat}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const N = 512, cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const x = cv.getContext("2d")!;
  const r = rng(kind.length * 97 + 7);
  const blot = (cx: number, cy: number, rad: number, col: string) => {
    for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { x.fillStyle = col; x.beginPath(); x.ellipse(cx + dx, cy + dy, rad, rad * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); x.fill(); }
  };
  const base: Record<Paint, string> = { snow: "#F2F5FA", sand: "#E4BC84", soil: "#7A6248", rock: "#7E7870", ice: "#BFDCEC", grass: "#6E9A48", beach: "#EAD3A2", wood: "#8A6440" };
  x.fillStyle = base[kind]; x.fillRect(0, 0, N, N);
  if (kind === "snow") {
    for (let i = 0; i < 140; i++) blot(r() * N, r() * N, 20 + r() * 60, `rgba(${180 + r() * 30},${196 + r() * 30},${225 + r() * 25},0.18)`); // blue hollows
    for (let y = 0; y < N; y += 3) { x.strokeStyle = `rgba(150,170,205,${0.05 + r() * 0.08})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= N; xx += 32) x.lineTo(xx, y + Math.sin(xx * 0.02 + y * 0.1) * 4); x.stroke(); }
    for (let i = 0; i < 1800; i++) { x.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`; x.fillRect(r() * N, r() * N, 1 + r() * 2, 1 + r() * 2); }
    for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(110,125,150,${0.25 + r() * 0.3})`; x.fillRect(r() * N, r() * N, 1 + r() * 2, 1); }
  } else if (kind === "sand" || kind === "beach") {
    for (let i = 0; i < 120; i++) blot(r() * N, r() * N, 16 + r() * 50, kind === "sand" ? `rgba(${170 + r() * 40},${110 + r() * 30},${60 + r() * 20},0.16)` : `rgba(${200 + r() * 30},${170 + r() * 30},${120 + r() * 20},0.16)`);
    for (let y = 0; y < N; y += 6) { x.strokeStyle = `rgba(120,70,30,${0.08 + r() * 0.08})`; x.lineWidth = 2; x.beginPath(); for (let xx = 0; xx <= N; xx += 16) { const yy = y + Math.sin(xx * 0.03 + y * 0.2) * 3; if (xx === 0) x.moveTo(xx, yy); else x.lineTo(xx, yy); } x.stroke(); x.strokeStyle = `rgba(255,240,210,0.12)`; x.lineWidth = 1; x.stroke(); }
    for (let i = 0; i < 2600; i++) { const v = r(); x.fillStyle = v < 0.5 ? `rgba(110,70,40,${0.3 + r() * 0.4})` : `rgba(255,245,225,${0.3 + r() * 0.4})`; x.fillRect(r() * N, r() * N, 1 + r() * 1.5, 1 + r() * 1.5); }
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${90 + r() * 60},${70 + r() * 40},${50 + r() * 30},0.85)`; x.beginPath(); x.ellipse(r() * N, r() * N, 2 + r() * 4, 1.5 + r() * 3, r() * 3, 0, 7); x.fill(); x.strokeStyle = "rgba(40,25,15,0.6)"; x.lineWidth = 1; x.stroke(); }
  } else if (kind === "soil" || kind === "grass") {
    for (let i = 0; i < 160; i++) blot(r() * N, r() * N, 14 + r() * 46, kind === "grass" ? `rgba(${60 + r() * 50},${100 + r() * 50},${30 + r() * 30},0.25)` : `rgba(${80 + r() * 40},${60 + r() * 30},${40 + r() * 20},0.25)`);
    for (let i = 0; i < 2200; i++) { const a = r() * 6.28, L = 3 + r() * 7; const px = r() * N, py = r() * N; x.strokeStyle = kind === "grass" ? `rgba(${40 + r() * 80},${90 + r() * 80},${20 + r() * 40},0.55)` : `rgba(${60 + r() * 50},${45 + r() * 30},${30 + r() * 20},0.45)`; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * L * 0.3, py - L); x.stroke(); }
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${110 + r() * 50},${100 + r() * 40},${85 + r() * 30},0.9)`; x.beginPath(); x.ellipse(r() * N, r() * N, 2 + r() * 4, 2 + r() * 3, 0, 0, 7); x.fill(); }
  } else if (kind === "rock") {
    for (let i = 0; i < 120; i++) blot(r() * N, r() * N, 20 + r() * 60, `rgba(${90 + r() * 60},${85 + r() * 55},${80 + r() * 50},0.25)`);
    for (let y = 0; y < N; y += 18 + r() * 20) { x.strokeStyle = "rgba(40,34,30,0.35)"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y); for (let xx = 0; xx <= N; xx += 24) x.lineTo(xx, y + (r() - 0.5) * 8); x.stroke(); }
    for (let i = 0; i < 40; i++) { let px = r() * N, py = r() * N; x.strokeStyle = "rgba(30,26,24,0.5)"; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 30; py += r() * 20; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 60; i++) blot(r() * N, r() * N, 3 + r() * 8, "rgba(140,150,80,0.35)");
  } else if (kind === "ice") {
    for (let i = 0; i < 80; i++) blot(r() * N, r() * N, 20 + r() * 70, `rgba(${120 + r() * 60},${180 + r() * 40},${220 + r() * 30},0.2)`);
    for (let i = 0; i < 60; i++) { let px = r() * N, py = r() * N; x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 50; py += (r() - 0.5) * 50; x.lineTo(px, py); } x.stroke(); }
    for (let i = 0; i < 300; i++) { x.fillStyle = "rgba(255,255,255,0.7)"; x.beginPath(); x.arc(r() * N, r() * N, 0.6 + r() * 1.6, 0, 7); x.fill(); }
  } else if (kind === "wood") {
    const w = N / 6;
    for (let b = 0; b < 6; b++) {
      x.fillStyle = `rgb(${120 + r() * 30},${85 + r() * 20},${50 + r() * 15})`; x.fillRect(b * w, 0, w, N);
      for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(60,36,20,${0.15 + r() * 0.25})`; x.lineWidth = 1 + r() * 1.5; x.beginPath(); const ox = b * w + r() * w; x.moveTo(ox, 0); for (let y = 0; y <= N; y += 32) x.lineTo(ox + Math.sin(y * 0.02 + k) * 4, y); x.stroke(); }
      x.fillStyle = "rgba(40,24,14,0.85)"; x.fillRect(b * w, 0, 3, N);
      for (let k = 0; k < 2; k++) { x.fillStyle = "#3A2A1A"; x.beginPath(); x.arc(b * w + w / 2, r() * N, 2.5, 0, 7); x.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(key, t);
  return t;
};

/** a painted ground patch that hugs the terrain around the action (high detail near the lens) */
export const PaintedPatch: React.FC<{ at: V3; ground: (x: number, z: number) => number; kind: Paint; size?: number; tile?: number; tint?: string; opacity?: number }> = ({ at, ground, kind, size = 30, tile = 3, tint = "#FFFFFF", opacity = 1 }) => {
  const geo = useMemo(() => {
    const seg = 60;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    const col: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i) + at[0], Z = p.getZ(i) + at[2];
      p.setXYZ(i, X, ground(X, Z) + 0.015, Z);
      uv.setXY(i, X / tile, Z / tile);
      const edge = Math.min(1, Math.max(0, (Math.hypot(X - at[0], Z - at[2]) / (size * 0.5) - 0.55) / 0.45));
      col.push(1, 1, 1 - edge);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [at, ground, size, tile]);
  const m = useMemo(() => {
    const mm = new THREE.MeshStandardMaterial({ map: paintTex(kind), color: tint, roughness: 0.95, transparent: true, opacity, depthWrite: true, polygonOffset: true, polygonOffsetFactor: -2 });
    // fade the patch out at its rim (vertex colour .b carries the rim fade)
    mm.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 color;\nvarying float vRim;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRim = color.b;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vRim;").replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(0.0, 0.6, vRim);");
    };
    return mm;
  }, [kind, tint, opacity]);
  return <mesh geometry={geo} material={m} receiveShadow renderOrder={0} />;
};

/* ------------------------------- ground clutter ------------------------------- */
export type Family = "snow" | "sand" | "forest" | "jungle" | "beach" | "rock";
type Item = { geo: THREE.BufferGeometry; color: string; n: number; s: [number, number]; flat?: number; tilt?: number; sink?: number; emissive?: string };
const lump = (seed: number, detail = 1, sharp = 0.3) => {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.attributes.position;
  const r = rng(seed);
  const off = Array.from({ length: 6 }, () => r() * 6);
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const k = 1 + sharp * (Math.sin(v.x * 2.1 + off[0]) * Math.sin(v.y * 1.7 + off[1]) * Math.sin(v.z * 2.3 + off[2]));
    v.multiplyScalar(k);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
const tuft = () => {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) { const c = new THREE.ConeGeometry(0.06, 1, 4, 1); c.translate(0, 0.5, 0); c.rotateZ((i - 3) * 0.16); c.rotateY(i * 0.9); parts.push(c); }
  return merge(parts);
};
const shrub = () => {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 9; i++) { const c = new THREE.CylinderGeometry(0.012, 0.025, 1, 4); c.translate(0, 0.5, 0); c.rotateZ(0.25 + (i % 3) * 0.2); c.rotateY(i * 0.7); parts.push(c); }
  return merge(parts);
};
const leaf = () => { const g = new THREE.SphereGeometry(1, 8, 4); g.scale(1, 0.08, 0.42); return g; };
const stick = () => { const g = new THREE.CylinderGeometry(0.03, 0.04, 1, 5); g.rotateZ(Math.PI / 2); g.translate(0, 0.03, 0); return g; };
const shard = () => { const g = new THREE.ConeGeometry(0.4, 1, 4); g.translate(0, 0.45, 0); return g; };
const merge = (parts: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nor: number[] = [];
  for (const p of parts) { const q = p.index ? p.toNonIndexed() : p; pos.push(...(q.attributes.position.array as Float32Array)); nor.push(...(q.attributes.normal.array as Float32Array)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
};
let GEO: Record<string, THREE.BufferGeometry> | null = null;
const geos = () => (GEO ??= { rock: lump(3, 1, 0.35), rock2: lump(9, 1, 0.45), lumpS: lump(5, 2, 0.15), tuft: tuft(), shrub: shrub(), leaf: leaf(), stick: stick(), shard: shard() });
const ITEMS = (fam: Family): Item[] => {
  const G = geos();
  switch (fam) {
    case "snow": return [
      { geo: G.lumpS, color: "#F4F7FC", n: 90, s: [0.08, 0.35], flat: 0.45, sink: 0.4 },
      { geo: G.rock, color: "#5A544E", n: 55, s: [0.05, 0.22], flat: 0.7, sink: 0.35 },
      { geo: G.rock2, color: "#6E665E", n: 14, s: [0.25, 0.6], flat: 0.6, sink: 0.4 },
      { geo: G.shard, color: "#CFE6F4", n: 26, s: [0.06, 0.18], tilt: 0.6, sink: 0.2 },
    ];
    case "sand": return [
      { geo: G.rock, color: "#8A6A4E", n: 70, s: [0.03, 0.12], flat: 0.6, sink: 0.4 },
      { geo: G.rock2, color: "#9A7A58", n: 12, s: [0.18, 0.5], flat: 0.65, sink: 0.45 },
      { geo: G.shrub, color: "#6A5032", n: 16, s: [0.25, 0.5], tilt: 0.2 },
      { geo: G.tuft, color: "#B89A58", n: 22, s: [0.12, 0.3], tilt: 0.2 },
      { geo: G.stick, color: "#D8CCB4", n: 8, s: [0.2, 0.45] },
    ];
    case "forest": return [
      { geo: G.tuft, color: "#5E8A3A", n: 120, s: [0.12, 0.32], tilt: 0.2 },
      { geo: G.rock, color: "#6A6660", n: 45, s: [0.05, 0.25], flat: 0.7, sink: 0.35 },
      { geo: G.stick, color: "#5A3E26", n: 30, s: [0.3, 0.8] },
      { geo: G.leaf, color: "#8A6A30", n: 40, s: [0.06, 0.12] },
      { geo: G.lumpS, color: "#3E6A2E", n: 25, s: [0.15, 0.35], flat: 0.5, sink: 0.3 },
    ];
    case "jungle": return [
      { geo: G.leaf, color: "#3E7A2E", n: 120, s: [0.15, 0.45] },
      { geo: G.leaf, color: "#8A8A2E", n: 50, s: [0.12, 0.3] },
      { geo: G.tuft, color: "#2E6A26", n: 70, s: [0.2, 0.5], tilt: 0.25 },
      { geo: G.stick, color: "#4A3420", n: 30, s: [0.4, 1.1] },
      { geo: G.rock, color: "#5A5A4E", n: 25, s: [0.06, 0.25], flat: 0.7, sink: 0.35 },
    ];
    case "beach": return [
      { geo: G.rock, color: "#B8A890", n: 60, s: [0.03, 0.1], flat: 0.6, sink: 0.4 },
      { geo: G.shard, color: "#F4E4D8", n: 40, s: [0.03, 0.07], tilt: 1.4, sink: 0.3 },
      { geo: G.leaf, color: "#3E5A2A", n: 30, s: [0.12, 0.3] },
      { geo: G.stick, color: "#C8B898", n: 18, s: [0.3, 1.0] },
    ];
    default: return [
      { geo: G.rock, color: "#6A6460", n: 90, s: [0.05, 0.25], flat: 0.7, sink: 0.35 },
      { geo: G.rock2, color: "#7A726A", n: 20, s: [0.25, 0.6], flat: 0.6, sink: 0.4 },
    ];
  }
};
export const Clutter: React.FC<{ fam: Family; at: V3; ground: (x: number, z: number) => number; avoid?: V3[]; r0?: number; r1?: number; seed?: number; k?: number }> = ({ fam, at, ground, avoid = [], r0 = 0.6, r1 = 9, seed = 1, k = 1 }) => {
  const items = useMemo(() => {
    const r = rng(seed * 131 + Math.round(at[0] * 7) * 17 + Math.round(at[2] * 7) * 29);
    return ITEMS(fam).map((it) => {
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
      const mats: THREE.Matrix4[] = [];
      let tries = 0;
      while (mats.length < Math.round(it.n * k) && tries++ < it.n * 8) {
        const rad = r0 + Math.pow(r(), 0.7) * (r1 - r0), a = r() * Math.PI * 2;
        const X = at[0] + Math.cos(a) * rad, Z = at[2] + Math.sin(a) * rad;
        if (avoid.some((v) => Math.hypot(v[0] - X, v[2] - Z) < 0.55)) continue;
        const s = it.s[0] + r() * (it.s[1] - it.s[0]);
        const y = ground(X, Z) - (it.sink ?? 0) * s * (it.flat ?? 1);
        e.set((r() - 0.5) * (it.tilt ?? 0.15), r() * Math.PI * 2, (r() - 0.5) * (it.tilt ?? 0.15));
        q.setFromEuler(e);
        m.compose(new THREE.Vector3(X, y, Z), q, new THREE.Vector3(s, s * (it.flat ?? 1), s));
        mats.push(m.clone());
      }
      const mesh = new THREE.InstancedMesh(it.geo, new THREE.MeshStandardMaterial({ color: it.color, roughness: 0.9, flatShading: true }), mats.length);
      mats.forEach((mm, i) => mesh.setMatrixAt(i, mm));
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      return mesh;
    });
  }, [fam, at, ground, avoid, r0, r1, seed, k]);
  return <>{items.map((m, i) => <primitive key={i} object={m} />)}</>;
};

/* ------------------------------- foreground framing ------------------------------- */
const mstd = (c: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true, ...o });
const FgPiece: React.FC<{ fam: Family; seed: number }> = ({ fam, seed }) => {
  const G = geos();
  const r = rng(seed);
  const rock = useMemo(() => mstd(fam === "sand" ? "#A07A56" : fam === "beach" ? "#8A7A68" : "#6A625A", { map: paintTex(fam === "sand" ? "sand" : "rock") }), [fam]);
  const snow = useMemo(() => mstd("#F4F8FC", { map: paintTex("snow") }), []);
  const green = useMemo(() => mstd(fam === "jungle" ? "#2E6A2A" : "#4E7A34"), [fam]);
  const dry = useMemo(() => mstd("#6A5032"), []);
  const wood = useMemo(() => mstd("#7A5A3A", { map: paintTex("wood") }), []);
  switch (fam) {
    case "snow": return <group scale={0.72}><mesh geometry={G.rock2} material={rock} scale={[0.75, 0.5, 0.6]} position={[0, 0.2, 0]} castShadow /><mesh geometry={G.lumpS} material={snow} scale={[0.72, 0.22, 0.58]} position={[0, 0.55, 0]} castShadow /><mesh geometry={G.lumpS} material={snow} scale={[0.5, 0.18, 0.45]} position={[0.5, 0.05, 0.2]} /></group>;
    case "sand": {
      const v = Math.floor(r() * 3);
      if (v === 1) return <group>{[0, 1, 2].map((i) => <mesh key={i} geometry={G.shrub} material={dry} scale={0.55 + i * 0.12} position={[(i - 1) * 0.28, 0, (i % 2) * 0.15]} rotation={[0, i * 1.3, 0]} castShadow />)}<mesh geometry={G.rock} material={rock} scale={[0.18, 0.1, 0.15]} position={[0.3, 0.03, 0.25]} /></group>;
      if (v === 2) return <group>{[0, 1, 2, 3].map((i) => <mesh key={i} geometry={G.rock} material={rock} scale={[0.22 + (i % 2) * 0.12, 0.12 + (i % 3) * 0.05, 0.2]} position={[(i - 1.5) * 0.3, 0.04, (i % 2) * 0.2]} castShadow />)}<mesh geometry={G.tuft} material={dry} scale={0.3} position={[0.1, 0, -0.1]} /></group>;
      return <group><mesh geometry={G.rock2} material={rock} scale={[0.6, 0.38, 0.5]} position={[0, 0.12, 0]} castShadow /><mesh geometry={G.shrub} material={dry} scale={0.6} position={[0.42, 0, 0.15]} castShadow /><mesh geometry={G.rock} material={rock} scale={[0.22, 0.13, 0.18]} position={[-0.45, 0.04, 0.3]} /></group>;
    }
    case "forest": return <group><mesh material={wood} position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.32, 0.4, 0.6, 9]} /></mesh><mesh geometry={G.tuft} material={green} scale={0.45} position={[0.4, 0, 0.2]} /><mesh geometry={G.leaf} material={green} scale={[0.5, 0.5, 0.5]} rotation={[0.4, 0.5, 0.3]} position={[-0.35, 0.15, 0.2]} /></group>;
    case "jungle": return <group>{Array.from({ length: 6 }, (_, i) => <mesh key={i} geometry={G.leaf} material={green} scale={[0.34, 0.34, 0.34]} position={[(i - 2.5) * 0.07, 0.12 + r() * 0.16, 0]} rotation={[0.9 + r() * 0.5, i * 1.05, 0.5 - r()]} castShadow />)}<mesh geometry={G.tuft} material={green} scale={0.35} position={[0.25, 0, 0.1]} /></group>;
    case "beach": return <group><mesh material={wood} position={[0, 0.12, 0]} rotation={[0, 0.6, Math.PI / 2 - 0.1]} castShadow><cylinderGeometry args={[0.1, 0.14, 1.6, 7]} /></mesh><mesh geometry={G.rock2} material={rock} scale={[0.4, 0.3, 0.35]} position={[0.5, 0.1, 0.2]} /></group>;
    default: return <group><mesh geometry={G.rock2} material={rock} scale={[0.8, 0.6, 0.6]} position={[0, 0.25, 0]} castShadow /></group>;
  }
};
/** one framing object near the lens, in a bottom corner of the frame */
export const Foreground: React.FC<{ fam: Family; cam: { p: V3; l: V3 }; ground: (x: number, z: number) => number; side: number; dist?: number; seed?: number; fov?: number }> = ({ fam, cam, ground, side, dist = 1.7, seed = 1, fov = 50 }) => {
  const fx = cam.l[0] - cam.p[0], fz = cam.l[2] - cam.p[2], n = Math.hypot(fx, fz) || 1;
  const ux = fx / n, uz = fz / n, rx = -uz, rz = ux;
  const X = cam.p[0] + ux * dist + rx * side * dist * 0.31, Z = cam.p[2] + uz * dist + rz * side * dist * 0.31;
  const y = ground(X, Z);
  // only when the lens is near the ground (not for drones / top-downs)
  if (cam.p[1] - y > 2.6) return null;
  // keep it a corner accent: its top must sit in the lower ~third of the frame (dunes and slopes can lift it into view)
  const below = (cam.p[1] - (y + 0.65)) / dist, half = Math.tan(((fov / 2) * Math.PI) / 180);
  const pitch = (cam.p[1] - cam.l[1]) / Math.max(0.5, n);
  if (below - pitch < half * 0.35) return null;
  return <group position={[X, y, Z]} rotation={[0, Math.atan2(ux, uz) + side * 0.4, 0]} userData={{ noOcclude: true }}><FgPiece fam={fam} seed={seed} /></group>;
};
