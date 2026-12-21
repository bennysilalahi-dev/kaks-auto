import { useFrame, useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useDelayRender } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import { inkBack, matCast } from "../blood3d/rig";
import type { V3 } from "../three/common";
import { INK } from "../toon/Toon";

/* ======================================================================== *
 *  Critters: flat ink-outlined 2D animals (goat, cat, rat) drawn in the    *
 *  same cartoon style as the characters and stood up in the 3D set as      *
 *  camera-facing cards with a walk/run cycle and a real cast shadow.       *
 *  Units inside the drawings: centimetres, origin between the feet.        *
 * ======================================================================== */

export type CritterKind = "goat" | "goatBrown" | "cat" | "rat";
type Box = { x0: number; y0: number; w: number; h: number };
/** drawing -> metres: a goat ~0.7 m at the shoulder next to a ~1.5 m character */
const SCALE: Record<CritterKind, number> = { goat: 0.66, goatBrown: 0.66, cat: 0.72, rat: 0.55 };
const BOX: Record<CritterKind, Box> = {
  goat: { x0: -80, y0: -128, w: 160, h: 134 },
  goatBrown: { x0: -80, y0: -128, w: 160, h: 134 },
  cat: { x0: -48, y0: -70, w: 96, h: 74 },
  rat: { x0: -40, y0: -22, w: 80, h: 26 },
};
const leg = (hx: number, hy: number, len: number, a: number, w: number, foot: string, k = 0) => {
  const kx = hx + Math.sin(a) * len * 0.5, ky = hy + Math.cos(a) * len * 0.5;
  const fx = kx + Math.sin(a - k) * len * 0.5, fy = ky + Math.cos(a - k) * len * 0.5;
  return `<path d="M ${hx} ${hy} L ${kx} ${ky} L ${fx} ${fy}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="${fx + 1.5}" cy="${fy}" rx="${w * 0.9}" ry="${w * 0.55}" fill="${foot}" stroke="${INK}" stroke-width="1.2"/>`;
};
const goatSvg = (ph: number, run: number, brown: boolean, mood: string) => {
  const c = brown ? "#9C6A3E" : "#EFE8DC", d = brown ? "#6E4626" : "#C8BCAA";
  const A = 0.18 + run * 0.32, s1 = Math.sin(ph) * A, s2 = Math.sin(ph + Math.PI) * A;
  const bob = Math.abs(Math.cos(ph)) * (2 + run * 4);
  const head = mood === "graze" ? 14 : 0;
  return `<g transform="translate(0 ${-bob})">
    ${leg(-36, -56, 54, s2, 5, "#2A2420", 0.3)}${leg(30, -56, 54, s1, 5, "#2A2420", -0.2)}
    <path d="M -50 -74 l -9 -12 l 4 15 Z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-68" rx="50" ry="23" fill="${c}" stroke="${INK}" stroke-width="3.6"/>
    <path d="M -46 -60 Q 0 -38 46 -60 Q 40 -48 0 -46 Q -40 -48 -46 -60 Z" fill="${d}" opacity="0.75"/>
    ${brown ? "" : `<ellipse cx="-14" cy="-74" rx="13" ry="8" fill="${d}" opacity="0.6"/>`}
    <g transform="translate(0 ${head}) rotate(${head * 1.6} 40 -78)">
      <path d="M 34 -80 Q 46 -104 56 -108 L 64 -94 Q 50 -84 46 -64 Z" fill="${c}" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
      <ellipse cx="62" cy="-104" rx="15" ry="11" transform="rotate(28 62 -104)" fill="${c}" stroke="${INK}" stroke-width="3.2"/>
      <path d="M 57 -114 Q 46 -128 34 -122 Q 44 -120 50 -110 Z" fill="#7A7064" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M 52 -106 Q 40 -104 38 -96 Q 46 -98 54 -102 Z" fill="${d}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="64" cy="-108" r="2.6" fill="${INK}"/>
      <path d="M 70 -92 Q 70 -84 66 -80 Q 64 -86 66 -92 Z" fill="${d}" stroke="${INK}" stroke-width="1.8"/>
      <circle cx="74" cy="-98" r="1.4" fill="${INK}"/>
    </g>
    ${leg(-26, -56, 54, s1 * 0.9, 5.6, "#2A2420", 0.3)}${leg(40, -56, 54, s2 * 0.9, 5.6, "#2A2420", -0.2)}
  </g>`;
};
const catSvg = (ph: number, run: number) => {
  const c = "#E08A3A", d = "#A85A1E";
  const A = 0.22 + run * 0.45, s1 = Math.sin(ph) * A, s2 = Math.sin(ph + Math.PI) * A;
  const bob = Math.abs(Math.cos(ph)) * (1 + run * 3);
  return `<g transform="translate(0 ${-bob})">
    ${leg(-20, -24, 24, s2, 3.4, "#2A2420", 0.2)}${leg(18, -24, 24, s1, 3.4, "#2A2420", -0.2)}
    <path d="M -26 -32 Q -44 -40 -42 -60 Q -36 -66 -34 -58 Q -36 -44 -22 -36" fill="${c}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <ellipse cx="0" cy="-30" rx="29" ry="12" fill="${c}" stroke="${INK}" stroke-width="2.8"/>
    ${[-14, -4, 6].map((x) => `<path d="M ${x} -41 q 3 6 0 11" stroke="${d}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join("")}
    <circle cx="30" cy="-42" r="12" fill="${c}" stroke="${INK}" stroke-width="2.8"/>
    <path d="M 22 -50 l 2 -12 l 8 8 Z M 34 -52 l 6 -10 l 3 12 Z" fill="${c}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <ellipse cx="35" cy="-44" rx="2.2" ry="3" fill="${INK}"/><ellipse cx="28" cy="-44" rx="2" ry="2.8" fill="${INK}"/>
    <path d="M 33 -37 q 2 2 4 0" stroke="${INK}" stroke-width="1.4" fill="none"/>
    <path d="M 38 -39 l 10 -2 M 38 -37 l 10 2" stroke="${INK}" stroke-width="1"/>
    ${leg(-14, -24, 24, s1 * 0.9, 3.8, "#2A2420", 0.2)}${leg(24, -24, 24, s2 * 0.9, 3.8, "#2A2420", -0.2)}
  </g>`;
};
const ratSvg = (ph: number) => {
  const s1 = Math.sin(ph) * 0.6, s2 = Math.sin(ph + Math.PI) * 0.6;
  const w = Math.sin(ph * 0.5) * 3;
  return `<g>
    <path d="M -12 -8 Q -24 ${-4 + w} -30 -2 Q -36 ${0 - w} -39 -1" fill="none" stroke="#C8848A" stroke-width="2" stroke-linecap="round"/>
    ${leg(-6, -5, 6, s2, 1.8, "#C8848A")}${leg(7, -5, 6, s1, 1.8, "#C8848A")}
    <path d="M -14 -8 Q -12 -17 0 -16 Q 12 -16 16 -11 L 24 -7 Q 14 -2 0 -2 Q -13 -2 -14 -8 Z" fill="#8A827A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="9" cy="-15" r="3.6" fill="#E8A0A8" stroke="${INK}" stroke-width="1.3"/>
    <circle cx="17" cy="-10" r="1.3" fill="${INK}"/><circle cx="24" cy="-7" r="1.2" fill="#E07A84"/>
    ${leg(-2, -5, 6, s1, 1.8, "#C8848A")}${leg(10, -5, 6, s2, 1.8, "#C8848A")}
  </g>`;
};
export const critterSvg = (kind: CritterKind, ph: number, run: number, flip: boolean, mood = "", res = 512) => {
  const b = BOX[kind];
  const body = kind === "goat" || kind === "goatBrown" ? goatSvg(ph, run, kind === "goatBrown", mood) : kind === "cat" ? catSvg(ph, run) : ratSvg(ph);
  const side = Math.max(b.w, b.h);
  // square canvas, drawing bottom-centred
  const vx = -side / 2, vy = b.y0 + b.h - side;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${res}" height="${res}" viewBox="${vx} ${vy} ${side} ${side}"><g transform="scale(${flip ? -1 : 1} 1)">${body}</g></svg>`, side: (side / 100) * SCALE[kind], base: ((b.y0 + b.h) / 100) * SCALE[kind] };
};

/* ------------------------------- the card ------------------------------- */
const cache = new Map<string, Promise<HTMLImageElement>>();
const load = (svg: string) => {
  const hit = cache.get(svg);
  if (hit) return hit;
  const p = new Promise<HTMLImageElement>((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error("critter svg failed")); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); });
  cache.set(svg, p);
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  return p;
};
export const CritterCard: React.FC<{ kind: CritterKind; p: V3; ph: number; run: number; flip: boolean; mood?: string; tint?: string; res?: number }> = ({ kind, p, ph, run, flip, mood = "", tint = "#FFFFFF", res = 384 }) => {
  const { svg, side, base } = critterSvg(kind, ph, run, flip, mood, res);
  const { canvas, tex } = useMemo(() => { const c = document.createElement("canvas"); c.width = c.height = res; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { canvas: c, tex: t }; }, [res]);
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide, toneMapped: false }), [tex]);
  const dm = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), [tex]);
  useLayoutEffect(() => { m.color.set(tint); }, [m, tint]);
  const { advance, camera } = useThree();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const drawn = useRef("");
  useLayoutEffect(() => {
    if (drawn.current === svg) return;
    const h = delayRender("critter card");
    let alive = true;
    load(svg).then((img) => {
      if (alive) { const ctx = canvas.getContext("2d")!; ctx.clearRect(0, 0, res, res); ctx.drawImage(img, 0, 0, res, res); tex.needsUpdate = true; drawn.current = svg; advance(performance.now()); }
      continueRender(h);
    }).catch((e) => cancelRender(e));
    return () => { alive = false; };
  }, [svg, canvas, tex, res, advance, delayRender, continueRender, cancelRender]);
  const g = useRef<THREE.Group>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    const host = o.parent;
    if (host) { host.updateWorldMatrix(true, false); tmp.copy(camera.position); host.worldToLocal(tmp); o.rotation.set(0, Math.atan2(tmp.x - p[0], tmp.z - p[2]), 0); }
  });
  return (
    <group position={p}>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[side * 0.7, side * 0.25]} />
        <meshBasicMaterial map={softTex()} color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <group ref={g}>
        <mesh position={[0, side / 2 - base, 0]} material={m} castShadow customDepthMaterial={dm} renderOrder={2}>
          <planeGeometry args={[side, side]} />
        </mesh>
      </group>
    </group>
  );
};

/* ======================================================================== *
 *  3D critters for the 3D cast: toon-lit bodies with ink hulls and the     *
 *  same black stick legs as the characters, a trot/gallop cycle.           *
 * ======================================================================== */
const INK3C = "#141012";
const Blob: React.FC<{ p: V3; s: V3; c: string; r?: number; rough?: number; ink?: boolean; rot?: V3 }> = ({ p, s, c, r = 1, rough = 0.85, ink = true, rot = [0, 0, 0] }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh material={matCast(c, { rough })} castShadow receiveShadow><sphereGeometry args={[r, 20, 14]} /></mesh>
    {ink && <mesh material={inkBack} scale={1.07}><sphereGeometry args={[r, 16, 10]} /></mesh>}
  </group>
);
const LegS: React.FC<{ hip: V3; len: number; a: number; r: number; hoof?: string }> = ({ hip, len, a, r, hoof = "#2A2420" }) => (
  <group position={hip} rotation={[a, 0, 0]}>
    <mesh position={[0, -len / 2, 0]} material={matCast(INK3C, { rough: 0.5 })} castShadow><cylinderGeometry args={[r, r, len, 6]} /></mesh>
    <mesh position={[0, -len, 0.012]} scale={[1, 0.6, 1.4]} material={matCast(hoof, { rough: 0.6 })} castShadow><sphereGeometry args={[r * 2.1, 8, 6]} /></mesh>
  </group>
);
/** kind, position on the ground, facing yaw, gait phase, run 0/1, mood (graze lowers the head) */
export const Critter3D: React.FC<{ kind: CritterKind; p: V3; yaw: number; ph: number; run: number; mood?: string }> = ({ kind, p, yaw, ph, run, mood = "" }) => {
  const A = (0.25 + run * 0.4), s1 = Math.sin(ph) * A, s2 = Math.sin(ph + Math.PI) * A;
  const bob = Math.abs(Math.cos(ph)) * (0.008 + run * 0.02);
  if (kind === "goat" || kind === "goatBrown") {
    const c = kind === "goatBrown" ? "#9C6A3E" : "#EFE8DC", d = kind === "goatBrown" ? "#6E4626" : "#CFC4B2";
    const head = mood === "graze" ? -0.5 : 0;
    return (
      <group position={p} rotation={[0, yaw, 0]} userData={{ noOcclude: true, noSurface: true }}>
        <group position={[0, bob, 0]}>
          {[[-0.07, 0.17], [0.07, -0.17]].map(([x, z], i) => <LegS key={i} hip={[x, 0.36, z]} len={0.34} a={i ? s1 : s2} r={0.012} />)}
          {[[0.07, 0.17], [-0.07, -0.17]].map(([x, z], i) => <LegS key={`b${i}`} hip={[x, 0.36, z]} len={0.34} a={i ? s2 : s1} r={0.012} />)}
          <Blob p={[0, 0.43, 0]} s={[0.15, 0.13, 0.28]} c={c} />
          <Blob p={[0, 0.38, 0.02]} s={[0.12, 0.07, 0.22]} c={d} ink={false} />
          <Blob p={[0, 0.5, -0.27]} s={[0.025, 0.05, 0.03]} c={c} rot={[-0.6, 0, 0]} />
          <group position={[0, 0.52, 0.24]} rotation={[head, 0, 0]}>
            <Blob p={[0, 0.06, 0.04]} s={[0.055, 0.08, 0.06]} c={c} rot={[0.5, 0, 0]} />
            <Blob p={[0, 0.12, 0.11]} s={[0.06, 0.055, 0.09]} c={c} rot={[0.35, 0, 0]} />
            <Blob p={[0, 0.09, 0.19]} s={[0.04, 0.035, 0.04]} c={d} />
            {[-1, 1].map((sd) => (
              <group key={sd}>
                <mesh position={[sd * 0.032, 0.2, 0.07]} rotation={[-0.9, 0, sd * 0.25]} material={matCast("#7A7064", { rough: 0.7 })} castShadow><coneGeometry args={[0.014, 0.11, 6]} /></mesh>
                <mesh position={[sd * 0.065, 0.15, 0.08]} rotation={[0, 0, sd * 1.2]} scale={[1, 1, 0.4]} material={matCast(d)} castShadow><coneGeometry args={[0.02, 0.07, 6]} /></mesh>
                <mesh position={[sd * 0.04, 0.15, 0.17]} material={matCast(INK3C)}><sphereGeometry args={[0.009, 8, 6]} /></mesh>
              </group>
            ))}
            <mesh position={[0, 0.03, 0.16]} rotation={[0.3, 0, 0]} material={matCast(d)} castShadow><coneGeometry args={[0.016, 0.07, 6]} /></mesh>
          </group>
        </group>
      </group>
    );
  }
  if (kind === "cat") {
    return (
      <group position={p} rotation={[0, yaw, 0]} userData={{ noOcclude: true, noSurface: true }}>
        <group position={[0, bob, 0]}>
          {[[-0.035, 0.09, s2], [0.035, 0.09, s1], [0.035, -0.09, s2], [-0.035, -0.09, s1]].map(([x, z, a], i) => <LegS key={i} hip={[x, 0.15, z]} len={0.14} a={a} r={0.007} />)}
          <Blob p={[0, 0.18, 0]} s={[0.065, 0.06, 0.14]} c="#E08A3A" />
          {[-0.05, 0, 0.05].map((z) => <mesh key={z} position={[0, 0.235, z]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.5]} material={matCast("#A85A1E")}><torusGeometry args={[0.05, 0.007, 4, 12, Math.PI]} /></mesh>)}
          <group position={[0, 0.25, 0.13]}>
            <Blob p={[0, 0, 0]} s={[0.06, 0.055, 0.055]} c="#E08A3A" />
            {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.035, 0.055, 0]} rotation={[0, 0, -sd * 0.3]} material={matCast("#E08A3A")} castShadow><coneGeometry args={[0.018, 0.04, 4]} /></mesh>)}
            {[-1, 1].map((sd) => <mesh key={`e${sd}`} position={[sd * 0.022, 0.01, 0.05]} scale={[0.8, 1.2, 0.6]} material={matCast("#1A3A1A")}><sphereGeometry args={[0.01, 8, 6]} /></mesh>)}
          </group>
          <group position={[0, 0.2, -0.13]} rotation={[0.9 + Math.sin(ph * 0.5) * 0.15, 0, 0]}>
            <mesh position={[0, 0.08, 0]} material={matCast("#E08A3A")} castShadow><cylinderGeometry args={[0.012, 0.016, 0.17, 6]} /></mesh>
          </group>
        </group>
      </group>
    );
  }
  // rat (cartoon-sized so it reads on screen)
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={1.9} userData={{ noOcclude: true, noSurface: true }}>
      <group position={[0, bob * 0.5, 0]}>
        {[[-0.02, 0.04, s2], [0.02, 0.04, s1], [0.02, -0.04, s2], [-0.02, -0.04, s1]].map(([x, z, a], i) => <LegS key={i} hip={[x, 0.03, z]} len={0.028} a={a} r={0.004} hoof="#C8848A" />)}
        <Blob p={[0, 0.045, 0]} s={[0.035, 0.032, 0.065]} c="#8A827A" />
        <Blob p={[0, 0.05, 0.07]} s={[0.022, 0.022, 0.035]} c="#8A827A" rot={[0.2, 0, 0]} />
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.018, 0.075, 0.06]} material={matCast("#E8A0A8")}><sphereGeometry args={[0.011, 8, 6]} /></mesh>)}
        <mesh position={[0, 0.05, 0.105]} material={matCast("#E07A84")}><sphereGeometry args={[0.005, 6, 4]} /></mesh>
        <mesh position={[0, 0.03, -0.12]} rotation={[Math.PI / 2 - 0.15, Math.sin(ph * 0.5) * 0.3, 0]} material={matCast("#C8848A")} castShadow><cylinderGeometry args={[0.002, 0.005, 0.13, 5]} /></mesh>
      </group>
    </group>
  );
};
