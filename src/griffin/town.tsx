import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng, V3 } from "../three/common";
import { useStone } from "../castle/stone";
import { Flag } from "./sets";

/* ======================================================================== *
 *  Copenhagen, 1495: a waterfront of brick, plastered and half-timbered      *
 *  houses with stepped gables and clay-tile roofs, framed leaded windows,    *
 *  shutters and doors; St Nicholas and Our Lady with copper spires, the      *
 *  castle on Slotsholmen, a stone quay with timber jetties, a treadwheel     *
 *  crane, moored cogs, chimney smoke and gulls.                              *
 * ======================================================================== */

const canvasTex = (w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

type Kind = "brick" | "plaster" | "timber";
type House = { x: number; w: number; he: number; gh: number; d: number; kind: Kind; wall: string; roof: string; shutter: string; stepped: boolean; seed: number; chimney: boolean; z: number };

const brick = (ctx: CanvasRenderingContext2D, W: number, H: number, base: string, r: () => number) => {
  ctx.fillStyle = "#6A5A4E";
  ctx.fillRect(0, 0, W, H);
  const c = new THREE.Color(base);
  const bh = 5, bw = 13;
  for (let y = 0, row = 0; y < H; y += bh, row++)
    for (let x = row % 2 ? -bw / 2 : 0; x < W; x += bw) {
      const k = 0.82 + r() * 0.32;
      ctx.fillStyle = `rgb(${Math.min(255, c.r * 255 * k)},${Math.min(255, c.g * 255 * k)},${Math.min(255, c.b * 255 * k)})`;
      ctx.fillRect(x + 0.6, y + 0.6, bw - 1.2, bh - 1.2);
    }
};

/** leaded casement window with frame, sill and optional shutters, drawn into the facade */
const windowAt = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, shutter: string | null, arch = false) => {
  if (shutter) {
    ctx.fillStyle = shutter;
    ctx.fillRect(x - w * 0.5, y, w * 0.48, h);
    ctx.fillRect(x + w * 1.02, y, w * 0.48, h);
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 1;
    for (const sx of [x - w * 0.5, x + w * 1.02]) for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(sx, y + (h * k) / 4); ctx.lineTo(sx + w * 0.48, y + (h * k) / 4); ctx.stroke(); }
  }
  ctx.fillStyle = "#E8E0CC";
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, "#5A6A78"); g.addColorStop(0.5, "#22303A"); g.addColorStop(1, "#141C24");
  ctx.fillStyle = g;
  if (arch) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.fill(); }
  else ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = "rgba(40,36,30,0.85)"; ctx.lineWidth = 0.8;
  for (let k = -h; k < w + h; k += 5) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + k + h, y + h); ctx.moveTo(x + k + h, y); ctx.lineTo(x + k, y + h); ctx.stroke(); }
  ctx.fillStyle = "#E8E0CC";
  ctx.fillRect(x + w / 2 - 1, y, 2, h);
  ctx.fillRect(x, y + h * 0.45, w, 2);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fillRect(x + 2, y + 2, w * 0.3, h * 0.2);
  ctx.fillStyle = "#BDB2A0";
  ctx.fillRect(x - 3, y + h + 2, w + 6, 3);
};

/** the whole front (wall + gable) of one house, painted into a 256 x 512 canvas */
const facadeTex = (h: House) =>
  canvasTex(256, 512, (ctx) => {
    const r = rng(h.seed);
    const W = 256, H = 512;
    const eave = H * (1 - h.he / (h.he + h.gh));
    if (h.kind === "brick") brick(ctx, W, H, h.wall, r);
    else {
      ctx.fillStyle = h.wall;
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.03 + r() * 0.04})`; ctx.fillRect(r() * W, r() * H, 2 + r() * 4, 2 + r() * 4); }
      const g = ctx.createLinearGradient(0, H * 0.75, 0, H);
      g.addColorStop(0, "rgba(60,50,40,0)"); g.addColorStop(1, "rgba(60,50,40,0.28)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    const floors = Math.max(2, Math.round(h.he / 3.1));
    const fh = (H - eave) / floors;
    if (h.kind === "timber") {
      ctx.fillStyle = "#3A2A1E";
      for (let k = 0; k <= floors; k++) ctx.fillRect(0, eave + k * fh - 5, W, 9);
      for (const x of [0, 62, 128, 194, 248]) ctx.fillRect(x, eave, 8, H - eave);
      ctx.lineWidth = 7; ctx.strokeStyle = "#3A2A1E";
      for (let k = 0; k < floors; k++) for (const [x0, x1] of [[8, 62], [194, 248]]) { ctx.beginPath(); ctx.moveTo(x0, eave + (k + 1) * fh - 5); ctx.lineTo(x1, eave + k * fh + 5); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(128, 0); ctx.lineTo(128, eave); ctx.stroke();
    }
    // floors: windows
    for (let k = 0; k < floors; k++) {
      const y = eave + k * fh + fh * 0.22;
      const ground = k === floors - 1;
      if (ground) {
        // arched door + a shop window
        const dx = r() < 0.5 ? 40 : 150;
        ctx.fillStyle = "#E0D6C2";
        ctx.beginPath(); ctx.moveTo(dx - 4, H); ctx.lineTo(dx - 4, H - fh * 0.62); ctx.arc(dx + 30, H - fh * 0.62, 34, Math.PI, 0); ctx.lineTo(dx + 64, H); ctx.fill();
        ctx.fillStyle = "#4A2E1C";
        ctx.beginPath(); ctx.moveTo(dx, H); ctx.lineTo(dx, H - fh * 0.62); ctx.arc(dx + 30, H - fh * 0.62, 30, Math.PI, 0); ctx.lineTo(dx + 60, H); ctx.fill();
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        for (let x = dx + 10; x < dx + 60; x += 12) ctx.fillRect(x, H - fh * 0.75, 1.5, fh * 0.75);
        ctx.fillStyle = "#C8A04A"; ctx.beginPath(); ctx.arc(dx + 46, H - fh * 0.35, 3, 0, Math.PI * 2); ctx.fill();
        windowAt(ctx, dx < 128 ? 150 : 40, y + fh * 0.05, 56, fh * 0.5, null);
      } else {
        const n = 3;
        for (let i = 0; i < n; i++) windowAt(ctx, 32 + i * 78, y, 36, fh * 0.52, h.kind === "brick" ? null : h.shutter, h.kind === "brick");
      }
    }
    // gable: small windows and a hoist door / beam
    windowAt(ctx, 104, eave * 0.55, 48, eave * 0.22, null, h.kind === "brick");
    windowAt(ctx, 116, eave * 0.24, 24, eave * 0.15, null);
    ctx.fillStyle = "#3A2A1E";
    ctx.fillRect(122, eave * 0.06, 12, 10);
    if (h.kind === "brick") {
      // blind arches and anchor plates of a Hanseatic brick gable
      ctx.strokeStyle = "rgba(240,230,210,0.55)"; ctx.lineWidth = 3;
      for (const x of [40, 216]) { ctx.beginPath(); ctx.moveTo(x - 14, eave * 0.95); ctx.lineTo(x - 14, eave * 0.65); ctx.arc(x, eave * 0.65, 14, Math.PI, 0); ctx.lineTo(x + 14, eave * 0.95); ctx.stroke(); }
      ctx.fillStyle = "#2A2420";
      for (let k = 0; k < floors; k++) for (const x of [16, 240]) { ctx.fillRect(x - 6, eave + k * fh + 4, 12, 4); ctx.fillRect(x - 1.5, eave + k * fh - 2, 3, 16); }
    }
    // weathering streaks
    for (let i = 0; i < 18; i++) { const x = r() * W; const g = ctx.createLinearGradient(0, eave, 0, H); g.addColorStop(0, "rgba(30,25,20,0.0)"); g.addColorStop(1, "rgba(30,25,20,0.12)"); ctx.fillStyle = g; ctx.fillRect(x, eave + r() * 100, 3 + r() * 6, H); }
  });

const roofTex = (base: string, seed: number) =>
  canvasTex(256, 256, (ctx) => {
    const r = rng(seed);
    const c = new THREE.Color(base);
    ctx.fillStyle = "#2A1E18";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0, row = 0; y < 256; y += 10, row++)
      for (let x = row % 2 ? -8 : 0; x < 256; x += 16) {
        const k = 0.75 + r() * 0.4;
        const g = ctx.createLinearGradient(0, y, 0, y + 10);
        g.addColorStop(0, `rgb(${c.r * 255 * k * 1.15},${c.g * 255 * k * 1.15},${c.b * 255 * k * 1.15})`);
        g.addColorStop(1, `rgb(${c.r * 255 * k * 0.6},${c.g * 255 * k * 0.6},${c.b * 255 * k * 0.6})`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x + 1, y); ctx.lineTo(x + 15, y); ctx.lineTo(x + 15, y + 8); ctx.quadraticCurveTo(x + 8, y + 11, x + 1, y + 8); ctx.fill();
      }
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(80,90,60,${0.08 + r() * 0.12})`; ctx.beginPath(); ctx.arc(r() * 256, r() * 256, 4 + r() * 14, 0, Math.PI * 2); ctx.fill(); }
  });

const facadeShape = (w: number, he: number, gh: number, stepped: boolean) => {
  const R: [number, number][] = [[w / 2, he]];
  if (stepped) {
    const n = 4, dx = w / 2 / (n + 0.6), dy = gh / (n + 0.5);
    let x = w / 2, y = he;
    for (let k = 0; k < n; k++) { y += dy; R.push([x, y]); x -= dx; R.push([x, y]); }
    R.push([x, he + gh]);
  } else R.push([0.35, he + gh]);
  const pts = [[-w / 2, 0], [w / 2, 0], ...R, ...R.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.Shape(pts);
};

const HouseMesh: React.FC<{ h: House; facade: THREE.Texture; roof: THREE.Texture; side: THREE.Material }> = ({ h, facade, roof, side }) => {
  const { fGeo, rGeo } = useMemo(() => {
    const fg = new THREE.ExtrudeGeometry(facadeShape(h.w, h.he, h.gh, h.stepped), { depth: 0.35, bevelEnabled: false });
    const p = fg.attributes.position, uv = fg.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + h.w / 2) / h.w, p.getY(i) / (h.he + h.gh));
    // roof: two slopes from the eaves to the ridge, running back from the gable
    const ov = 0.35, rise = h.gh * 0.92, run = h.w / 2 + ov;
    const slope = Math.hypot(run, rise);
    const rg = new THREE.PlaneGeometry(slope, h.d, 1, 1);
    return { fGeo: fg, rGeo: rg };
  }, [h]);
  const ov = 0.35, rise = h.gh * 0.92, run = h.w / 2 + ov;
  const ang = Math.atan2(rise, run);
  const roofMat = useMemo(() => {
    const t = roof.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.hypot(run, rise) / 2.2, h.d / 2.2);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, side: THREE.DoubleSide });
  }, [roof, h, run, rise]);
  return (
    <group position={[h.x, 0, h.z]}>
      <mesh geometry={fGeo} position={[0, 0, -0.3]} castShadow receiveShadow>
        <meshStandardMaterial map={facade} roughness={0.9} />
      </mesh>
      <mesh position={[0, h.he / 2, -h.d / 2]} material={side} castShadow receiveShadow>
        <boxGeometry args={[h.w - 0.02, h.he, h.d - 0.6]} />
      </mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[(sd * run) / 2, h.he + rise / 2 - 0.1, -h.d / 2 - 0.1]} rotation={[0, 0, -sd * ang]}>
          <mesh geometry={rGeo} material={roofMat} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow />
        </group>
      ))}
      {/* triangular back gable closing the roof */}
      <mesh position={[0, h.he, -h.d + 0.25]} rotation={[0, Math.PI, 0]} material={side}>
        <shapeGeometry args={[(() => { const s = new THREE.Shape(); s.moveTo(-h.w / 2, 0); s.lineTo(h.w / 2, 0); s.lineTo(0, rise); s.closePath(); return s; })()]} />
      </mesh>
      {h.chimney ? (
        <group position={[h.w * 0.22, h.he + rise * 0.6, -h.d * 0.55]}>
          <mesh castShadow>
            <boxGeometry args={[0.8, rise * 0.9, 0.8]} />
            <meshStandardMaterial color="#8A4A36" roughness={0.9} />
          </mesh>
          <mesh position={[0, rise * 0.47, 0]}>
            <boxGeometry args={[1.0, 0.18, 1.0]} />
            <meshStandardMaterial color="#5A3A2E" roughness={0.9} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
};

let smokeTex: THREE.CanvasTexture | null = null;
const getSmoke = () => {
  if (smokeTex) return smokeTex;
  smokeTex = canvasTex(128, 128, (ctx) => {
    const r = rng(3);
    for (let i = 0; i < 14; i++) {
      const x = 34 + r() * 60, y = 34 + r() * 60, rr = 16 + r() * 28;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rr);
      g.addColorStop(0, "rgba(255,255,255,0.42)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    }
  }, false);
  return smokeTex;
};

/** soft wood-smoke plume from a chimney or a campfire: billboard puffs that rise, grow and drift */
export const SoftSmoke: React.FC<{ p: V3; s?: number; n?: number; color?: string; drift?: number; rate?: number; opacity?: number }> = ({ p, s = 1, n = 10, color = "#D8D4CE", drift = 0.6, rate = 0.25, opacity = 0.55 }) => {
  const frame = useCurrentFrame();
  const tex = getSmoke();
  return (
    <group position={p} scale={s}>
      {Array.from({ length: n }).map((_, i) => {
        const t = ((frame / 30) * rate + i / n) % 1;
        return (
          <sprite key={i} position={[t * 4 * drift + Math.sin(i * 2.3 + t * 3) * 0.3, t * 6, Math.cos(i * 1.7) * 0.4]} scale={[0.8 + t * 3.2, 0.8 + t * 3.2, 1]}>
            <spriteMaterial map={tex} color={color} transparent opacity={opacity * Math.min(1, t * 6) * (1 - t)} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};

const Gulls: React.FC<{ n?: number; area: [number, number, number, number, number] }> = ({ n = 6, area }) => {
  const frame = useCurrentFrame();
  const g = useMemo(() => { const r = rng(17); return Array.from({ length: n }, () => [r(), r(), r(), 0.6 + r() * 0.6] as const); }, [n]);
  return (
    <>
      {g.map(([a, b, c, sp], i) => {
        const t = frame / 30;
        const ang = t * 0.25 * sp + a * 6;
        const x = area[0] + (area[1] - area[0]) * (0.5 + 0.45 * Math.cos(ang));
        const z = area[2] + (area[3] - area[2]) * (0.5 + 0.45 * Math.sin(ang * 1.3 + b));
        const y = area[4] + Math.sin(t * 0.9 + c * 6) * 2;
        const flap = Math.sin(t * 9 * sp + i) * 0.5;
        return (
          <group key={i} position={[x, y, z]} rotation={[0, -ang, 0]} scale={1.4}>
            {[-1, 1].map((sd) => (
              <mesh key={sd} position={[0, 0, sd * 0.32]} rotation={[sd * (0.25 + flap), 0, 0]}>
                <boxGeometry args={[0.18, 0.02, 0.62]} />
                <meshStandardMaterial color="#F2F2EE" roughness={0.8} />
              </mesh>
            ))}
            <mesh>
              <boxGeometry args={[0.36, 0.08, 0.1]} />
              <meshStandardMaterial color="#F6F6F2" />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

/** small single-masted cog moored at a jetty */
const Cog: React.FC<{ p: V3; ry?: number; s?: number; seed?: number }> = ({ p, ry = 0, s = 1, seed = 1 }) => {
  const frame = useCurrentFrame();
  const hull = useMemo(() => {
    const g = new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    g.scale(5.4, 1.9, 1.9);
    return g;
  }, []);
  const planks = useMemo(() => canvasTex(256, 128, (ctx) => {
    const r = rng(seed);
    for (let y = 0; y < 128; y += 9) { const v = 90 + r() * 40; ctx.fillStyle = `rgb(${v + 20},${v - 8},${v - 40})`; ctx.fillRect(0, y, 256, 9); ctx.fillStyle = "rgba(20,10,4,0.6)"; ctx.fillRect(0, y + 8, 256, 1); }
  }), [seed]);
  const bob = Math.sin(frame * 0.06 + seed) * 0.08;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[Math.sin(frame * 0.05 + seed) * 0.02, ry, 0]} scale={s}>
      <mesh geometry={hull} castShadow>
        <meshStandardMaterial map={planks} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9.6, 3.0]} />
        <meshStandardMaterial color="#7A5A3A" roughness={0.9} />
      </mesh>
      <mesh position={[-4.0, 0.7, 0]} castShadow>
        <boxGeometry args={[2.4, 1.6, 3.0]} />
        <meshStandardMaterial map={planks} roughness={0.85} />
      </mesh>
      <mesh position={[0.4, 5.5, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 11, 8]} />
        <meshStandardMaterial color="#5A3A22" />
      </mesh>
      <mesh position={[0.6, 9.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.26, 6.2, 10]} />
        <meshStandardMaterial color="#E2D6BA" roughness={0.95} />
      </mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b], i) => (
        <mesh key={i} position={[0.4 + a * 1.6, 4.6, b * 1.0]} rotation={[b * -0.2, 0, a * 0.32]}>
          <cylinderGeometry args={[0.02, 0.02, 9.4, 4]} />
          <meshStandardMaterial color="#2A2018" />
        </mesh>
      ))}
      <Flag p={[0.4, 11.4, 0]} w={1.2} h={0.6} kind="dk" />
    </group>
  );
};

/** treadwheel harbour crane */
const Crane: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, 3.5, 0]} castShadow>
        <boxGeometry args={[4.6, 7, 4.6]} />
        <meshStandardMaterial color="#6A4A30" roughness={0.9} />
      </mesh>
      <mesh position={[0, 8.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.8, 2.6, 4]} />
        <meshStandardMaterial color="#4A3E38" roughness={0.8} />
      </mesh>
      {[-1.6, 1.6].map((z) => (
        <mesh key={z} position={[0, 4.2, z]} rotation={[Math.PI / 2, frame * 0.02, 0]}>
          <torusGeometry args={[2.0, 0.12, 6, 24]} />
          <meshStandardMaterial color="#4A3020" />
        </mesh>
      ))}
      <mesh position={[3.6, 7.6, 0]} rotation={[0, 0, -1.1]} castShadow>
        <boxGeometry args={[0.35, 6.4, 0.35]} />
        <meshStandardMaterial color="#5A3A22" />
      </mesh>
      <mesh position={[6.4, 6.0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 5.4, 4]} />
        <meshStandardMaterial color="#2A2018" />
      </mesh>
      <mesh position={[6.4, 3.0, 0]}>
        <boxGeometry args={[0.9, 0.9, 0.9]} />
        <meshStandardMaterial color="#8A6A44" />
      </mesh>
    </group>
  );
};

/** brick gothic church: nave with tall pointed windows, west tower with a copper spire */
const Church: React.FC<{ p: V3; ry?: number; s?: number; seed?: number }> = ({ p, ry = 0, s = 1, seed = 1 }) => {
  const nave = useMemo(() => canvasTex(512, 256, (ctx) => {
    const r = rng(seed);
    brick(ctx, 512, 256, "#9A4A32", r);
    for (let x = 40; x < 512; x += 72) windowAt(ctx, x, 70, 26, 130, null, true);
    ctx.fillStyle = "rgba(240,230,210,0.5)"; ctx.fillRect(0, 34, 512, 5);
  }), [seed]);
  const tower = useMemo(() => canvasTex(256, 512, (ctx) => {
    const r = rng(seed + 5);
    brick(ctx, 256, 512, "#8E4430", r);
    for (const y of [60, 200, 330]) { windowAt(ctx, 82, y, 26, 70, null, true); windowAt(ctx, 148, y, 26, 70, null, true); }
    ctx.fillStyle = "rgba(240,230,210,0.5)"; for (const y of [150, 290, 430]) ctx.fillRect(0, y, 256, 5);
    ctx.fillStyle = "#3A2A20"; ctx.beginPath(); ctx.arc(128, 470, 22, Math.PI, 0); ctx.fill(); ctx.fillRect(106, 470, 44, 42);
  }), [seed]);
  const roof = useMemo(() => roofTex("#9A3A26", seed + 9), [seed]);
  useMemo(() => { roof.wrapS = roof.wrapT = THREE.RepeatWrapping; roof.repeat.set(6, 3); roof.needsUpdate = true; }, [roof]);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh position={[0, 7, 0]} castShadow receiveShadow>
        <boxGeometry args={[26, 14, 11]} />
        <meshStandardMaterial map={nave} roughness={0.9} />
      </mesh>
      <mesh position={[0, 14 + 3.6, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[6.4, 6.4, 26.2, 3, 1]} />
        <meshStandardMaterial map={roof} roughness={0.75} />
      </mesh>
      <group position={[-16.5, 0, 0]}>
        <mesh position={[0, 16, 0]} castShadow receiveShadow>
          <boxGeometry args={[8, 32, 8]} />
          <meshStandardMaterial map={tower} roughness={0.9} />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[Math.sin((k * Math.PI) / 2) * 4.0, 33.5, Math.cos((k * Math.PI) / 2) * 4.0]} rotation={[0, (k * Math.PI) / 2, 0]}>
            <shapeGeometry args={[(() => { const s = new THREE.Shape(); s.moveTo(-4, -1.5); s.lineTo(4, -1.5); s.lineTo(0, 3.5); s.closePath(); return s; })()]} />
            <meshStandardMaterial map={tower} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <mesh position={[0, 32 + 14, 0]} rotation={[0, Math.PI / 8, 0]} castShadow>
          <coneGeometry args={[4.2, 28, 8]} />
          <meshStandardMaterial color="#5E9080" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh position={[0, 32 + 28.6, 0]}>
          <sphereGeometry args={[0.45, 12, 10]} />
          <meshStandardMaterial color="#D8B050" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
};

/** Copenhagen waterfront. Local +z faces the harbour; the quay edge is at z = +10. */
export const Copenhagen: React.FC<{ p?: V3 }> = ({ p = [0, 0, -70] }) => {
  const quay = useStone({ base: "#8E877A", rows: 4, seed: 71, vary: 0.2 }, 1.6);
  const sideBrick = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8A4A36", roughness: 0.92 }), []);
  const sidePlaster = useMemo(() => new THREE.MeshStandardMaterial({ color: "#CBBFA6", roughness: 0.95 }), []);
  const houses = useMemo(() => {
    const r = rng(23);
    const walls: Record<Kind, string[]> = { brick: ["#9A4A32", "#A85A3A", "#8A3E2C"], plaster: ["#E2C98E", "#D8A878", "#EDE0C4", "#C98A6A", "#E8D2A6"], timber: ["#EDE4D0", "#E6D8B8"] };
    const out: House[] = [];
    for (const [z, x0, x1, hk] of [[0, -100, 100, 1], [-15, -96, 96, 1.25]] as const) {
      let x = x0;
      while (x < x1) {
        const w = 5.6 + r() * 2.6;
        const roll = r();
        const kind: Kind = roll < 0.4 ? "brick" : roll < 0.75 ? "plaster" : "timber";
        const he = (6 + r() * 4.5) * hk;
        out.push({ x: x + w / 2, w, he, gh: w * (0.85 + r() * 0.25), d: 9 + r() * 3, kind, wall: walls[kind][Math.floor(r() * walls[kind].length)], roof: r() < 0.7 ? "#A04A2E" : "#5A4E48", shutter: ["#2E5A3A", "#7A2A22", "#2A4A6A"][Math.floor(r() * 3)], stepped: kind === "brick" || r() < 0.5, seed: Math.floor(r() * 1000), chimney: r() < 0.55, z: z + (r() - 0.5) * 0.8 });
        x += w + 0.04;
      }
    }
    return out;
  }, []);
  const facades = useMemo(() => houses.map(facadeTex), [houses]);
  const roofs = useMemo(() => ({ "#A04A2E": roofTex("#A04A2E", 3), "#5A4E48": roofTex("#5A4E48", 4) }) as Record<string, THREE.Texture>, []);
  const cobble = useMemo(() => {
    const t = canvasTex(256, 256, (ctx) => {
      const r = rng(8);
      ctx.fillStyle = "#5A564E"; ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 11) for (let x = (y / 11) % 2 ? 6 : 0; x < 262; x += 12) { const v = 110 + r() * 50; ctx.fillStyle = `rgb(${v},${v - 4},${v - 12})`; ctx.beginPath(); ctx.ellipse(x, y, 5.5, 4.6, r() * 3, 0, Math.PI * 2); ctx.fill(); }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 4); return t;
  }, []);
  const jetties = [-44, -8, 28, 62];
  return (
    <group position={p}>
      {/* stone quay wall and cobbled street */}
      <mesh position={[0, -0.9, 6]} material={quay} castShadow receiveShadow>
        <boxGeometry args={[220, 4.4, 8]} />
      </mesh>
      <mesh position={[0, 1.31, 5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[220, 10]} />
        <meshStandardMaterial map={cobble} roughness={0.95} />
      </mesh>
      {/* timber jetties on piles */}
      {jetties.map((x, i) => (
        <group key={i} position={[x, 0, 10]}>
          <mesh position={[0, 1.1, 7]} castShadow receiveShadow>
            <boxGeometry args={[3.2, 0.25, 14]} />
            <meshStandardMaterial color="#6A5038" roughness={0.9} />
          </mesh>
          {Array.from({ length: 6 }).map((_, k) => [-1.5, 1.5].map((dx) => (
            <mesh key={`${k}${dx}`} position={[dx, -0.4, 1 + k * 2.6]}>
              <cylinderGeometry args={[0.16, 0.18, 3.2, 8]} />
              <meshStandardMaterial color="#3A2A1C" roughness={1} />
            </mesh>
          )))}
        </group>
      ))}
      <Cog p={[-36, 0.3, 21]} ry={0.05} s={0.9} seed={2} />
      <Cog p={[36, 0.3, 21]} ry={-0.08} s={1.0} seed={5} />
      <Cog p={[70, 0.3, 20]} ry={0.1} s={0.85} seed={8} />
      <Crane p={[10, 1.3, 6]} ry={-Math.PI / 2} />
      {/* barrels and crates on the quay */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} position={[-60 + i * 9.3 + (i % 3), 1.75, 7 + (i % 2) * 1.2]} castShadow>
          {i % 3 ? <cylinderGeometry args={[0.4, 0.36, 0.9, 12]} /> : <boxGeometry args={[0.9, 0.9, 0.9]} />}
          <meshStandardMaterial color={i % 3 ? "#7A5232" : "#8A6A44"} roughness={0.85} />
        </mesh>
      ))}
      {/* the houses */}
      <group position={[0, 1.3, 0]}>
        {houses.map((h, i) => (
          <HouseMesh key={i} h={h} facade={facades[i]} roof={roofs[h.roof]} side={h.kind === "brick" ? sideBrick : sidePlaster} />
        ))}
      </group>
      {houses.filter((h) => h.chimney && h.z > -5).slice(0, 9).map((h, i) => (
        <SoftSmoke key={i} p={[h.x + h.w * 0.22, 1.3 + h.he + h.gh * 0.92 + 0.6, h.z - h.d * 0.55]} s={0.8} n={8} rate={0.2 + (i % 3) * 0.05} opacity={0.4} />
      ))}
      {/* St Nicholas and Our Lady */}
      <Church p={[-18, 0, -40]} ry={0.05} seed={3} />
      <Church p={[42, 0, -58]} ry={-0.1} s={0.85} seed={7} />
      {/* the castle on Slotsholmen */}
      <group position={[86, 0, -18]}>
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[26, 10, 16]} />
          <meshStandardMaterial color="#B8AE98" roughness={0.9} />
        </mesh>
        <mesh position={[-9, 11, 4]} castShadow>
          <cylinderGeometry args={[3.6, 3.9, 22, 24]} />
          <meshStandardMaterial color="#B0A690" roughness={0.9} />
        </mesh>
        <mesh position={[-9, 25, 4]}>
          <coneGeometry args={[4.4, 8, 24]} />
          <meshStandardMaterial color="#3E5A8A" roughness={0.6} metalness={0.2} />
        </mesh>
        <Flag p={[-9, 30.6, 4]} w={2.6} h={1.6} kind="dk" pole={2.4} />
      </group>
      {/* trees among the back yards and wooded hills behind the town */}
      {Array.from({ length: 16 }).map((_, i) => {
        const r = rng(100 + i);
        return (
          <group key={i} position={[-90 + i * 12 + r() * 4, 0, -26 - r() * 8]}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.25, 0.35, 6, 6]} />
              <meshStandardMaterial color="#4A3A2A" />
            </mesh>
            {[0, 1, 2].map((k) => (
              <mesh key={k} position={[(r() - 0.5) * 2.4, 7 + r() * 2, (r() - 0.5) * 2.4]} castShadow>
                <icosahedronGeometry args={[2.4 + r() * 1.2, 1]} />
                <meshStandardMaterial color={["#4E6A34", "#5E7A3A", "#46602E"][k]} roughness={0.95} flatShading />
              </mesh>
            ))}
          </group>
        );
      })}
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh key={i} position={[-150 + i * 50, -6, -140 - (i % 2) * 20]} scale={[40, 18 + (i % 3) * 5, 22]}>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={["#56704A", "#5E7A50", "#4E6844"][i % 3]} roughness={1} />
        </mesh>
      ))}
      <Gulls n={7} area={[-40, 40, 0, 40, 14]} />
    </group>
  );
};
