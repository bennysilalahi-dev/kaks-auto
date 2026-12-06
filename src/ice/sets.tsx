import React, { useLayoutEffect, useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { IceBlock } from "../sets/ice";
import { Dust, FONT, INK, Lights, rng, shade, useCanvasTexture, usePlanks, V3 } from "../three/common";
import { Ocean, seaHeight, Ship, Sky } from "../three/sea";

/* ------------------------------------------------------------------------ *
 *  Sets for "The Ice King" (Frederic Tudor).                                *
 *  Wharf (winter Boston), Pond (ice harvest), TropicSea, Hold, TropicDock   *
 *  (Martinique / Calcutta), Cell, Workshop, Desk inserts, IceHouses.        *
 * ------------------------------------------------------------------------ */

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/* ------------------------------ textures -------------------------------- */
const useRepeat = (tex: THREE.Texture, rx: number, ry: number) => {
  useLayoutEffect(() => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.needsUpdate = true;
  }, [tex, rx, ry]);
  return tex;
};

/** Speckled noise ground (snow, sand, dirt). */
const useGround = (base: string, specks: string[], seed: number, rx: number, ry: number, blades = 0) => {
  const t = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(seed);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 90; i++) {
        const g = ctx.createRadialGradient(r() * 512, r() * 512, 2, r() * 512, r() * 512, 40 + r() * 80);
        g.addColorStop(0, specks[i % specks.length] + "55");
        g.addColorStop(1, specks[i % specks.length] + "00");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
      }
      for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = specks[Math.floor(r() * specks.length)];
        ctx.globalAlpha = 0.25 + r() * 0.4;
        const s = 1 + r() * 2.2;
        ctx.fillRect(r() * 512, r() * 512, s, s);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < blades; i++) {
        ctx.strokeStyle = specks[Math.floor(r() * specks.length)];
        ctx.lineWidth = 1.5;
        const x = r() * 512, y = r() * 512;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (r() - 0.5) * 8, y - 6 - r() * 10);
        ctx.stroke();
      }
    },
    [],
  );
  return useRepeat(t, rx, ry);
};

/** Stone blocks for prison walls. */
const useStone = (tone: string, rx: number, ry: number) => {
  const t = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(77);
      ctx.fillStyle = shade(tone, -0.18);
      ctx.fillRect(0, 0, 512, 512);
      const rows = 6;
      for (let y = 0; y < rows; y++) {
        let x = (y % 2) * -60;
        while (x < 512) {
          const w = 110 + r() * 70;
          ctx.fillStyle = shade(tone, (r() - 0.5) * 0.12);
          ctx.beginPath();
          ctx.roundRect(x + 4, y * (512 / rows) + 4, w - 8, 512 / rows - 8, 10);
          ctx.fill();
          ctx.globalAlpha = 0.25;
          for (let i = 0; i < 60; i++) {
            ctx.fillStyle = r() > 0.5 ? "#000000" : "#FFFFFF";
            ctx.fillRect(x + r() * w, y * (512 / rows) + r() * (512 / rows), 3, 3);
          }
          ctx.globalAlpha = 1;
          x += w;
        }
      }
    },
    [tone],
  );
  return useRepeat(t, rx, ry);
};

let dot: THREE.Texture | null = null;
const softDot = () => {
  if (dot) return dot;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.5, "rgba(255,255,255,0.7)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  dot = new THREE.CanvasTexture(c);
  return dot;
};

/* ------------------------------ particles ------------------------------- */
/** Falling snow (or water drips with color + fast speed). Seeded, frame-driven. */
export const Snow: React.FC<{ count?: number; area?: V3; center?: V3; speed?: number; size?: number; color?: string; opacity?: number }> = ({
  count = 700,
  area = [24, 12, 24],
  center = [0, 5, 0],
  speed = 0.012,
  size = 0.07,
  color = "#FFFFFF",
  opacity = 0.9,
}) => {
  const frame = useCurrentFrame();
  const base = useMemo(() => {
    const r = rng(5);
    return new Array(count).fill(0).map(() => [r(), r(), r(), r() * 6.28, 0.6 + r() * 0.8] as const);
  }, [count]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    const pos = new Float32Array(count * 3);
    base.forEach((b, i) => {
      const y = (((b[1] - frame * speed * b[4]) % 1) + 1) % 1;
      pos[i * 3] = center[0] + (b[0] - 0.5) * area[0] + Math.sin(frame * 0.03 + b[3]) * 0.25;
      pos[i * 3 + 1] = center[1] + (y - 0.5) * area[1];
      pos[i * 3 + 2] = center[2] + (b[2] - 0.5) * area[2];
    });
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  }, [frame, base, geo, count, area, center, speed]);
  return (
    <points geometry={geo}>
      <pointsMaterial color={color} size={size} map={softDot()} transparent opacity={opacity} depthWrite={false} />
    </points>
  );
};

/* -------------------------------- props --------------------------------- */
export const Pine: React.FC<{ position: V3; s?: number }> = ({ position, s = 1 }) => (
  <group position={position} scale={s}>
    <mesh position={[0, 0.5, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.16, 1, 8]} />
      <meshStandardMaterial color="#4A3020" roughness={0.9} />
    </mesh>
    {[0, 1, 2].map((i) => (
      <group key={i}>
        <mesh position={[0, 1.4 + i * 0.95, 0]} castShadow>
          <coneGeometry args={[1.25 - i * 0.32, 1.6, 9]} />
          <meshStandardMaterial color={i % 2 ? "#2E4A3A" : "#284235"} roughness={0.9} flatShading />
        </mesh>
        <mesh position={[0, 1.62 + i * 0.95, 0]}>
          <coneGeometry args={[0.9 - i * 0.25, 1.05, 9]} />
          <meshStandardMaterial color="#F3F6FA" roughness={0.8} flatShading />
        </mesh>
      </group>
    ))}
  </group>
);

export const Palm: React.FC<{ position: V3; s?: number; lean?: number; seed?: number }> = ({ position, s = 1, lean = 0.18, seed = 1 }) => {
  const frame = useCurrentFrame();
  const segs = 7;
  return (
    <group position={position} scale={s} rotation={[0, seed * 1.7, 0]}>
      {Array.from({ length: segs }, (_, i) => {
        const t = i / segs;
        return (
          <mesh key={i} position={[Math.pow(t, 1.6) * lean * 6, 0.45 + i * 0.85, 0]} rotation={[0, 0, -lean * (0.5 + t)]} castShadow>
            <cylinderGeometry args={[0.16 - t * 0.05, 0.19 - t * 0.05, 0.9, 9]} />
            <meshStandardMaterial color={i % 2 ? "#8A6A48" : "#7A5C3E"} roughness={0.95} flatShading />
          </mesh>
        );
      })}
      <group position={[lean * 6, 0.45 + segs * 0.85, 0]}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2;
          const sway = Math.sin(frame * 0.05 + i + seed) * 0.05;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh position={[0.95, -0.25, 0]} rotation={[0, 0, -0.45 + sway]} scale={[1, 0.16, 0.36]} castShadow>
                <sphereGeometry args={[1.1, 10, 6]} />
                <meshStandardMaterial color={i % 2 ? "#3F7A3A" : "#4E8A40"} roughness={0.8} flatShading />
              </mesh>
            </group>
          );
        })}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[Math.cos(i * 2.1) * 0.18, -0.25, Math.sin(i * 2.1) * 0.18]}>
            <sphereGeometry args={[0.13, 10, 8]} />
            <meshStandardMaterial color="#5A3E22" roughness={0.7} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

export const Crate: React.FC<{ position: V3; size?: V3; color?: string; rot?: number; label?: string }> = ({ position, size = [0.7, 0.55, 0.55], color = "#A8743F", rot = 0 }) => (
  <group position={position} rotation={[0, rot, 0]}>
    <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.9} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[0, size[1] / 2, (s * size[2]) / 2 + s * 0.006]} rotation={[0, 0, 0.62]}>
        <boxGeometry args={[size[0] * 1.08, 0.06, 0.012]} />
        <meshStandardMaterial color={shade(color, -0.15)} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const Barrel: React.FC<{ position: V3 }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, 0.4, 0]} castShadow>
      <cylinderGeometry args={[0.3, 0.3, 0.8, 16]} />
      <meshStandardMaterial color="#7A4E2A" roughness={0.9} />
    </mesh>
    {[0.15, 0.65].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[0.315, 0.315, 0.05, 16]} />
        <meshStandardMaterial color="#3A3A3E" roughness={0.6} metalness={0.4} />
      </mesh>
    ))}
  </group>
);

/** Gable-roofed brick warehouse with lit windows. */
const Warehouse: React.FC<{ position: V3; size: V3; color: string; rot?: number; snow?: boolean; seed?: number }> = ({ position, size, color, rot = 0, snow, seed = 1 }) => {
  const r = rng(seed);
  const wins: V3[] = [];
  for (let y = 0; y < Math.floor(size[1] / 2.2); y++) for (let x = 0; x < Math.floor(size[0] / 2); x++) wins.push([-size[0] / 2 + 1.1 + x * 2, 1.4 + y * 2.2, r()]);
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <mesh position={[0, size[1] / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={size} />
        <meshStandardMaterial color={color} roughness={0.95} />
      </mesh>
      <mesh position={[0, size[1] + 0.9, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]} castShadow>
        <cylinderGeometry args={[size[2] * 0.62, size[2] * 0.62, size[0] + 0.3, 3, 1]} />
        <meshStandardMaterial color={snow ? "#EEF2F6" : "#7A3A2A"} roughness={0.9} flatShading />
      </mesh>
      {wins.map(([x, y, k], i) => (
        <mesh key={i} position={[x, y, size[2] / 2 + 0.01]}>
          <planeGeometry args={[0.7, 1.0]} />
          <meshBasicMaterial color={k > 0.45 ? "#FFC978" : "#3A3440"} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/** Snow-covered wooden pier, along z. Deck top at y = 0. */
const Pier: React.FC<{ x0: number; x1: number; z0: number; z1: number; snow?: boolean; water?: number }> = ({ x0, x1, z0, z1, snow, water = -1.2 }) => {
  const deck = usePlanks(snow ? "#9C8670" : "#A8814F", snow ? "#5E4A38" : "#5A3E22", 10, [(z1 - z0) / 2, (x1 - x0) / 2]);
  const piles: V3[] = [];
  for (let z = z0; z <= z1; z += 2.5) piles.push([x0, 0, z], [x1, 0, z]);
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, -0.1, (z0 + z1) / 2]} receiveShadow castShadow>
        <boxGeometry args={[x1 - x0, 0.2, z1 - z0]} />
        <meshStandardMaterial color={snow ? "#8E7A66" : "#9A7448"} roughness={0.9} />
      </mesh>
      <mesh position={[(x0 + x1) / 2, 0.002, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[z1 - z0, x1 - x0]} />
        <meshStandardMaterial map={deck} roughness={0.9} />
      </mesh>
      {piles.map((p, i) => (
        <mesh key={i} position={[p[0], (water - 1.5) / 2, p[2]]} castShadow>
          <cylinderGeometry args={[0.16, 0.18, 1.5 - water, 8]} />
          <meshStandardMaterial color="#4A3424" roughness={0.95} />
        </mesh>
      ))}
      {piles.filter((_, i) => i % 3 === 0).map((p, i) => (
        <mesh key={`b${i}`} position={[p[0], 0.25, p[2]]} castShadow>
          <cylinderGeometry args={[0.12, 0.14, 0.5, 10]} />
          <meshStandardMaterial color="#2E2A2A" roughness={0.6} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

/** A stack of ice blocks (pyramid), base at y = 0. */
export const IceStack: React.FC<{ position: V3; cols?: number; rows?: number; block?: V3; rot?: number }> = ({ position, cols = 4, rows = 3, block = [0.5, 0.36, 0.42], rot = 0 }) => {
  const items: V3[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols - r; c++) items.push([(c - (cols - r - 1) / 2) * (block[0] + 0.03), block[1] / 2 + r * (block[1] + 0.01), (r % 2) * 0.03]);
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {items.map((p, i) => (
        <group key={i}>
          <IceBlock position={p} size={block} />
          <IceBlock position={[p[0], p[1], p[2] - block[2] - 0.03]} size={block} />
        </group>
      ))}
    </group>
  );
};

/** Name board (painted sign). */
export const Sign: React.FC<{ text: string; position: V3; rot?: V3; w?: number; h?: number; bg?: string; fg?: string; size?: number }> = ({ text, position, rot = [0, 0, 0], w = 2.4, h = 0.6, bg = "#2E4A6B", fg = "#F2E6C8", size = 92 }) => {
  const tex = useCanvasTexture(
    1024,
    Math.round((1024 * h) / w),
    (ctx) => {
      const H = Math.round((1024 * h) / w);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1024, H);
      ctx.strokeStyle = shade(bg, 0.25);
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 1004, H - 20);
      ctx.fillStyle = fg;
      ctx.font = `${size}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, 512, H / 2 + 4);
    },
    [text, bg, fg, size],
  );
  return (
    <group position={position} rotation={rot}>
      <mesh position={[0, 0, -0.03]} castShadow>
        <boxGeometry args={[w + 0.08, h + 0.08, 0.05]} />
        <meshStandardMaterial color="#3A2616" roughness={0.9} />
      </mesh>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.8} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
};

/** Ship with ice crates on deck. */
export const IceShip: React.FC<{ position: V3; rot?: V3; scale?: number; sails?: string; name?: string; cargo?: boolean }> = ({ position, rot = [0, 0, 0], scale = 1, sails, name, cargo = true }) => (
  <group position={position} rotation={rot} scale={scale}>
    <Ship position={[0, 0, 0]} sails={sails} />
    {cargo ? (
      <>
        <IceStack position={[0.2, 1.42, 0.55]} cols={3} rows={2} block={[0.6, 0.42, 0.5]} />
        <IceStack position={[2.8, 1.42, 0.5]} cols={2} rows={2} block={[0.6, 0.42, 0.5]} />
      </>
    ) : null}
    {name ? <Sign text={name} position={[-3.2, 0.9, 1.32]} w={1.8} h={0.42} bg="#1F2A3A" fg="#E2B23C" size={100} /> : null}
  </group>
);

/* --------------------------------- sets --------------------------------- */
/** Boston harbour in winter: snowy pier, ice ship moored, brick warehouses, falling snow. */
export const Wharf: React.FC<{ shadowAt?: V3; shadowSize?: number; shipName?: string; tons?: boolean; snow?: number; empty?: boolean }> = ({ shadowAt = [0, 0, 0], shadowSize = 5, shipName, tons, snow = 700, empty }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const shipY = seaHeight(-4.8, -2, t, 0.25) - 1.2 - 0.5;
  return (
    <>
      <Lights bg="#B9C3CC" fog={["#B4BEC8", 22, 120]} sun={1.9} keyPos={[-20, 14, 12]} keyColor="#FFE6CC" hemi={1.05} sky="#D2DEEE" ground="#6A6870" shadowAt={shadowAt} shadowSize={shadowSize} />
      <Sky top="#8396AB" horizon="#D9DDE0" glow="#FFF1DC" glowX={0.3} clouds={0.85} cloudColor="#EEF0F2" />
      <Ocean deep="#132E3C" crest="#3E6873" foam="#DCE4E8" rough={0.22} size={170} seg={160} center={[0, -1.2, -10]} gloss={0.85} />
      <Pier x0={-3} x1={3} z0={-16} z1={8} snow />
      {/* snow drifts along the pier edges */}
      {[-2.6, 2.6].map((x) =>
        [-12, -7, -2, 3].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.02, z]} scale={[0.5, 0.12, 1.6]} receiveShadow>
            <sphereGeometry args={[1, 16, 8]} />
            <meshStandardMaterial color="#F4F7FB" roughness={0.85} />
          </mesh>
        )),
      )}
      <group position={[-4.8, shipY, -2]} rotation={[Math.sin(frame * 0.04) * 0.012, Math.PI / 2, 0]}>
        <IceShip position={[0, 0, 0]} name={shipName} cargo={!empty} />
      </group>
      {/* gangplank */}
      <mesh position={[-3.4, 0.05, 0.6]} rotation={[0, 0, -0.08]}>
        <boxGeometry args={[1.6, 0.06, 0.7]} />
        <meshStandardMaterial color="#8A6440" roughness={0.9} />
      </mesh>
      {empty ? null : <IceStack position={[1.5, 0, -1.4]} cols={4} rows={3} rot={0.1} />}
      {empty ? null : <IceStack position={[1.7, 0, 2.6]} cols={3} rows={2} rot={-0.2} />}
      <Crate position={[-1.9, 0, -5.2]} />
      <Crate position={[-1.6, 0.55, -5.1]} size={[0.6, 0.45, 0.5]} rot={0.3} />
      <Barrel position={[2.2, 0, -4.4]} />
      <Barrel position={[2.5, 0, -3.7]} />
      {tons ? <Sign text="180 TONS" position={[1.5, 1.6, -0.9]} w={1.6} h={0.5} bg="#2B2420" fg="#F4F1EA" size={120} /> : null}
      {/* far shore: warehouses */}
      <Warehouse position={[9, 0, -8]} size={[6, 7, 5]} color="#8A4A36" rot={-0.25} snow seed={2} />
      <Warehouse position={[10, 0, -18]} size={[7, 9, 6]} color="#7A4434" rot={-0.15} snow seed={3} />
      <Warehouse position={[14, 0, -32]} size={[9, 8, 6]} color="#6E3E30" rot={-0.1} snow seed={4} />
      <Warehouse position={[-30, 0, -52]} size={[12, 9, 7]} color="#76503E" snow seed={5} />
      <mesh position={[22, -0.2, -20]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[30, 80]} />
        <meshStandardMaterial color="#EDF1F5" roughness={0.9} />
      </mesh>
      <Snow count={snow} area={[26, 14, 30]} center={[0, 6, -2]} />
    </>
  );
};

/** Frozen family pond: snowy field, cut ice grid, block stacks, pines. */
export const Pond: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 0, 0] }) => {
  const snow = useGround("#EEF3F8", ["#FFFFFF", "#D6E2EE", "#C9D7E6"], 3, 30, 30);
  const ice = useCanvasTexture(
    1024,
    1024,
    (ctx) => {
      const r = rng(9);
      ctx.fillStyle = "#A9CFE0";
      ctx.fillRect(0, 0, 1024, 1024);
      for (let i = 0; i < 120; i++) {
        const g = ctx.createRadialGradient(r() * 1024, r() * 1024, 2, r() * 1024, r() * 1024, 60 + r() * 140);
        g.addColorStop(0, r() > 0.5 ? "#E6F4FBAA" : "#6E9EB866");
        g.addColorStop(1, "#A9CFE000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 1024, 1024);
      }
      ctx.strokeStyle = "#FFFFFF";
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 60; i++) {
        ctx.lineWidth = 1 + r() * 2;
        ctx.beginPath();
        let x = r() * 1024, y = r() * 1024;
        ctx.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          x += (r() - 0.5) * 120;
          y += (r() - 0.5) * 120;
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      // the cut grid (where blocks are sawn)
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = "#3E6E88";
      ctx.lineWidth = 5;
      for (let i = 0; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(300 + i * 56, 380);
        ctx.lineTo(300 + i * 56, 780);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(300, 380 + i * 50);
        ctx.lineTo(748, 380 + i * 50);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    [],
  );
  const trees = useMemo(() => {
    const r = rng(14);
    const out: [V3, number][] = [];
    for (let i = 0; i < 40; i++) {
      const a = r() * Math.PI * 2;
      const d = 17 + r() * 16;
      if (Math.sin(a) > 0.55 && d < 24) continue; // keep the camera side open
      out.push([[Math.cos(a) * d, 0, Math.sin(a) * d - 4], 0.9 + r() * 0.9]);
    }
    return out;
  }, []);
  return (
    <>
      <Lights bg="#C9D6E4" fog={["#D2DCE6", 18, 80]} sun={2.4} keyPos={[-14, 10, 8]} keyColor="#FFEEDC" hemi={1.0} sky="#CFE0F5" ground="#8C96A8" shadowAt={shadowAt} shadowSize={5} />
      <Sky top="#6F95C2" horizon="#E3ECF4" glow="#FFF4E0" glowX={0.25} clouds={0.45} cloudColor="#F4F6F8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={snow} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -4]} receiveShadow>
        <circleGeometry args={[14, 64]} />
        <meshPhysicalMaterial map={ice} roughness={0.12} clearcoat={1} clearcoatRoughness={0.05} metalness={0} />
      </mesh>
      {/* open water channel where blocks were lifted */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-2.2, 0.012, -2.6]}>
        <planeGeometry args={[3.2, 1.0]} />
        <meshStandardMaterial color="#0F2A38" roughness={0.05} metalness={0.2} />
      </mesh>
      {[-3.4, -2.6, -1.8, -1.0].map((x, i) => (
        <IceBlock key={i} position={[x, 0.06, -2.6 + (i % 2) * 0.06]} size={[0.7, 0.2, 0.7]} rotation={[0, (i - 1.5) * 0.08, 0]} />
      ))}
      <IceStack position={[2.4, 0.01, -1.2]} cols={4} rows={3} block={[0.55, 0.4, 0.45]} rot={-0.4} />
      <IceStack position={[3.8, 0.01, -3.6]} cols={3} rows={2} block={[0.55, 0.4, 0.45]} rot={-0.6} />
      {/* sled */}
      <group position={[1.4, 0, 1.2]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.18, 0]} castShadow>
          <boxGeometry args={[1.4, 0.08, 0.7]} />
          <meshStandardMaterial color="#8A5A36" roughness={0.9} />
        </mesh>
        <IceBlock position={[-0.3, 0.42, 0]} size={[0.55, 0.4, 0.5]} />
        <IceBlock position={[0.32, 0.42, 0]} size={[0.55, 0.4, 0.5]} />
      </group>
      {trees.map(([p, s], i) => (
        <Pine key={i} position={p} s={s} />
      ))}
      {/* farmhouse */}
      <Warehouse position={[-12, 0, -26]} size={[7, 4, 5]} color="#9A3A2E" snow seed={8} />
      <Snow count={400} area={[24, 12, 24]} center={[0, 6, -2]} speed={0.008} size={0.06} />
    </>
  );
};

/** Hot tropical sea, the ice ship under a blazing sun. */
export const TropicSea: React.FC<{ sunset?: boolean; shipX?: number }> = ({ sunset, shipX = 0 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const x = shipX + frame * 0.04;
  const h = seaHeight(x, 0, t, 0.8);
  const hF = seaHeight(x + 3, 0, t, 0.8), hB = seaHeight(x - 3, 0, t, 0.8);
  return (
    <>
      {sunset ? (
        <>
          <Lights bg="#F0A060" fog={["#E8946A", 60, 260]} sun={3.0} keyPos={[-60, 10, -80]} keyColor="#FFB070" hemi={0.7} sky="#F2B48A" ground="#3A2A40" />
          <Sky top="#3E4E8A" horizon="#FFB37A" glow="#FFE2A0" glowX={0.62} clouds={0.5} cloudColor="#F7A880" />
          <Ocean deep="#1A2240" crest="#7A5A6E" foam="#FFE0C8" rough={0.9} size={190} seg={200} gloss={0.95} />
        </>
      ) : (
        <>
          <Lights bg="#BFE6F2" fog={["#BFE3EE", 70, 300]} sun={3.4} keyPos={[-40, 50, -60]} keyColor="#FFF2D8" hemi={1.0} sky="#BFE3FF" ground="#1E5A6A" />
          <Sky top="#2F78C8" horizon="#CBEFF7" glow="#FFFBEA" glowX={0.6} clouds={0.32} cloudColor="#FFFFFF" />
          <Ocean deep="#0A4D6A" crest="#18A6B8" foam="#F2FBFF" rough={0.8} size={190} seg={200} gloss={0.9} />
        </>
      )}
      <group position={[x, h - 0.5, 0]} rotation={[0, 0.4, Math.atan2(hF - hB, 6)]}>
        <IceShip position={[0, 0, 0]} />
        {/* meltwater pouring off the deck */}
        {sunset ? null : <Snow count={160} area={[6, 1.6, 2.8]} center={[1, 0.9, 0]} speed={0.09} size={0.06} color="#BFEFFF" opacity={0.8} />}
      </group>
    </>
  );
};

/** Inside the ship's hold: wet planks, shrinking ice, rising meltwater, swinging lantern. */
export const Hold: React.FC<{ melt?: number; shadowAt?: V3 }> = ({ melt = 0, shadowAt = [0, 0, -0.4] }) => {
  const frame = useCurrentFrame();
  const planks = usePlanks("#7A5232", "#3A2414", 9, [3, 2]);
  const water = 0.04 + melt * 0.22;
  const sw = Math.sin(frame * 0.07) * 0.25;
  const blocks: V3[] = [[-1.4, 0, -1.6], [-0.7, 0, -1.7], [0.6, 0, -1.6], [1.3, 0, -1.5], [-1.0, 0, -2.4], [0.9, 0, -2.4], [1.9, 0, -2.1]];
  return (
    <>
      <Lights bg="#20160F" fog={["#2A1E14", 4, 12]} sun={1.2} keyPos={[1, 6, 1]} keyColor="#FFE2B0" hemi={0.55} sky="#C8B8A0" ground="#2A1A10" shadowAt={shadowAt} shadowSize={3} />
      <group rotation={[0, 0, Math.sin(frame * 0.05) * 0.02]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[8, 8]} />
          <meshStandardMaterial map={planks} roughness={0.5} />
        </mesh>
        {[[0, 1.5, -3.2, 0], [-3.2, 1.5, 0, Math.PI / 2], [3.2, 1.5, 0, -Math.PI / 2]].map(([x, y, z, ry], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0, ry, 0]} receiveShadow>
            <planeGeometry args={[7, 3.4]} />
            <meshStandardMaterial map={planks} roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
        ))}
        {[-2.4, -0.8, 0.8, 2.4].map((x) => (
          <mesh key={x} position={[x, 1.5, -3.1]}>
            <boxGeometry args={[0.18, 3.4, 0.18]} />
            <meshStandardMaterial color="#3A2414" roughness={0.9} />
          </mesh>
        ))}
        <mesh position={[0, 3.1, -1]}>
          <boxGeometry args={[7, 0.2, 0.25]} />
          <meshStandardMaterial color="#3A2414" roughness={0.9} />
        </mesh>
        {blocks.map((b, i) => {
          const s = 1 - melt * (0.45 + (i % 3) * 0.08);
          return <IceBlock key={i} position={[b[0], 0.32 * s, b[2]]} size={[0.62 * s, 0.64 * s, 0.55 * s]} rotation={[0, i * 0.3, 0]} />;
        })}
        {/* meltwater */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, water, 0]}>
          <planeGeometry args={[8, 8]} />
          <meshPhysicalMaterial color="#3C6E7A" roughness={0.05} transparent opacity={0.72} metalness={0.1} clearcoat={1} />
        </mesh>
        {/* hatch light shaft */}
        <mesh position={[0.4, 2.0, -0.8]} rotation={[0.25, 0, 0.15]}>
          <cylinderGeometry args={[0.45, 1.1, 4, 16, 1, true]} />
          <meshBasicMaterial color="#FFE6B0" transparent opacity={0.1} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
        <group position={[-1.6, 2.7, -0.6]} rotation={[0, 0, sw]}>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.01, 0.01, 0.6, 4]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, -0.65, 0]}>
            <sphereGeometry args={[0.1, 12, 8]} />
            <meshBasicMaterial color="#FFD27A" toneMapped={false} />
          </mesh>
          <pointLight position={[0, -0.65, 0]} color="#FFB86B" intensity={5} distance={7} decay={1.4} />
        </group>
      </group>
      <Snow count={90} area={[5, 2.6, 2]} center={[0, 1.6, -1.8]} speed={0.07} size={0.035} color="#BFEFFF" opacity={0.7} />
    </>
  );
};

/** Tropical dock: sand, pier, palms, houses (Martinique) or domes and haze (Calcutta). */
export const TropicDock: React.FC<{ calcutta?: boolean; shadowAt?: V3; melt?: number; ice?: boolean }> = ({ calcutta, shadowAt = [0, 0, 0], melt = 0, ice = true }) => {
  const sand = useGround(calcutta ? "#C9A877" : "#E2CE9C", calcutta ? ["#B08E5E", "#D9BE8E", "#9E7E52"] : ["#CDB582", "#F0E2BC", "#BFA06C"], 6, 40, 40);
  const houses = calcutta
    ? ["#EDE3CF", "#E6D2B0", "#F2E8D8", "#D9C4A0"]
    : ["#E8B85A", "#5AA8B8", "#E07A5A", "#F2E6C8", "#7FB86A"];
  const s = 1 - melt * 0.5;
  return (
    <>
      {calcutta ? (
        <>
          <Lights bg="#EBC79A" fog={["#E6C39A", 18, 110]} sun={3.0} keyPos={[18, 22, 10]} keyColor="#FFD9A8" hemi={0.95} sky="#F5D8B0" ground="#7A5A3A" shadowAt={shadowAt} shadowSize={5} />
          <Sky top="#7FA8C8" horizon="#F2D2A8" glow="#FFF0C8" glowX={0.35} clouds={0.25} cloudColor="#FFF0DC" />
        </>
      ) : (
        <>
          <Lights bg="#BEE8F2" fog={["#CBEAF0", 30, 160]} sun={3.3} keyPos={[16, 26, 12]} keyColor="#FFF0D0" hemi={1.0} sky="#BFE3FF" ground="#8A7A52" shadowAt={shadowAt} shadowSize={5} />
          <Sky top="#2F7AC8" horizon="#D2F0F6" glow="#FFFBE8" glowX={0.35} clouds={0.3} cloudColor="#FFFFFF" />
        </>
      )}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial map={sand} roughness={0.95} />
      </mesh>
      <Ocean deep={calcutta ? "#3A5A50" : "#0B5A70"} crest={calcutta ? "#6E8A6A" : "#22B5C0"} foam="#F4FBFA" rough={0.35} size={170} seg={170} center={[0, -0.3, -46]} gloss={0.85} />
      <Pier x0={-1.2} x1={1.2} z0={-34} z1={-5} water={-0.3} />
      <IceShip position={[-3.4, -0.8, -24]} rot={[0, Math.PI / 2, 0]} cargo={false} sails={calcutta ? "#EFE6D6" : undefined} />
      {/* houses / buildings along the shore */}
      {houses.map((c, i) => {
        const x = 5 + i * 5.2, z = -8 - (i % 2) * 4;
        return calcutta ? (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[4.2, 5, 4]} />
              <meshStandardMaterial color={c} roughness={0.95} />
            </mesh>
            <mesh position={[0, 5.0, 0]} scale={[1, 0.8, 1]} castShadow>
              <sphereGeometry args={[1.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={i % 2 ? "#E2C08A" : "#F4EEE2"} roughness={0.8} />
            </mesh>
            {[-1.3, 0, 1.3].map((wx) => (
              <mesh key={wx} position={[wx, 2.4, 2.01]}>
                <planeGeometry args={[0.6, 1.3]} />
                <meshStandardMaterial color="#6B4A2E" roughness={0.9} />
              </mesh>
            ))}
          </group>
        ) : (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
              <boxGeometry args={[4, 3.2, 3.6]} />
              <meshStandardMaterial color={c} roughness={0.95} />
            </mesh>
            <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[3.2, 1.6, 4]} />
              <meshStandardMaterial color="#B8482E" roughness={0.9} flatShading />
            </mesh>
            {[-1, 1].map((wx) => (
              <mesh key={wx} position={[wx, 1.7, 1.81]}>
                <planeGeometry args={[0.7, 1.0]} />
                <meshStandardMaterial color="#2E6E5A" roughness={0.9} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* market stall with a striped awning */}
      <group position={[-4.5, 0, -3.5]} rotation={[0, 0.5, 0]}>
        {[[-1, -0.6], [1, -0.6], [-1, 0.6], [1, 0.6]].map(([x, z], i) => (
          <mesh key={i} position={[x, 1.1, z]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 2.2, 6]} />
            <meshStandardMaterial color="#6B4A2E" />
          </mesh>
        ))}
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[2.1, 0.9, 1.2]} />
          <meshStandardMaterial color="#9A6A3E" roughness={0.9} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k} position={[-0.875 + k * 0.35, 2.3, 0]} rotation={[0.3, 0, 0]} castShadow>
            <boxGeometry args={[0.35, 0.03, 1.6]} />
            <meshStandardMaterial color={k % 2 ? "#F2E6C8" : calcutta ? "#C8642E" : "#D9403A"} roughness={0.9} />
          </mesh>
        ))}
        {[-0.6, 0, 0.6].map((x, i) => (
          <mesh key={x} position={[x, 1.05, 0.2]}>
            <sphereGeometry args={[0.16, 12, 8]} />
            <meshStandardMaterial color={["#E8B83A", "#D9532F", "#7FB86A"][i]} roughness={0.7} />
          </mesh>
        ))}
      </group>
      {(calcutta ? [[-7, -9, 1.1], [9, 3, 0.9], [-11, -2, 1.2], [26, -14, 1.2]] : [[-7, -9, 1.2], [8, 3, 1.0], [-10, -1, 1.3], [-3, 6, 1.1], [24, -15, 1.3], [12, -16, 1.1]]).map(([x, z, k], i) => (
        <Palm key={i} position={[x, 0, z]} s={k} seed={i + 1} lean={0.12 + (i % 3) * 0.06} />
      ))}
      {ice ? (
        <group position={[0.9, 0, 0.2]}>
          <IceBlock position={[0, 0.25 * s, 0]} size={[0.6 * s, 0.5 * s, 0.5 * s]} rotation={[0, 0.3, 0]} />
          <IceBlock position={[0.75, 0.22 * s, -0.4]} size={[0.55 * s, 0.44 * s, 0.5 * s]} rotation={[0, -0.2, 0]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.01, -0.1]} scale={[1 + melt * 1.4, 0.8 + melt, 1]}>
            <circleGeometry args={[0.7, 32]} />
            <meshPhysicalMaterial color="#7FA8B0" roughness={0.05} transparent opacity={0.55} clearcoat={1} />
          </mesh>
        </group>
      ) : null}
      <Dust count={160} area={[14, 4, 14]} center={[0, 1.6, -2]} color={calcutta ? "#FFE6B8" : "#FFFFFF"} size={0.02} />
    </>
  );
};

/** Debtors' prison cell: stone, bars, moonlit window, candle stub. */
export const Cell: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 0, -0.6] }) => {
  const frame = useCurrentFrame();
  const stone = useStone("#6E6A70", 2, 1.2);
  const floorT = useStone("#5A565C", 3, 3);
  const flick = 1 + Math.sin(frame * 0.6) * 0.08 + Math.sin(frame * 1.7) * 0.05;
  return (
    <>
      <Lights bg="#0E1018" fog={["#14161F", 4, 13]} sun={1.6} keyPos={[-2, 4, -6]} keyColor="#9FB8FF" hemi={0.35} sky="#5A6A9A" ground="#1A1418" shadowAt={shadowAt} shadowSize={3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={floorT} roughness={0.95} />
      </mesh>
      {[[0, 2, -2.2, 0], [-2.2, 2, 0, Math.PI / 2], [2.2, 2, 0, -Math.PI / 2]].map(([x, y, z, ry], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, ry, 0]} receiveShadow>
          <planeGeometry args={[6, 4]} />
          <meshStandardMaterial map={stone} roughness={0.95} />
        </mesh>
      ))}
      {/* barred window, high on the back wall */}
      <group position={[-0.6, 2.6, -2.18]}>
        <mesh>
          <planeGeometry args={[0.8, 0.6]} />
          <meshBasicMaterial color="#9FB8E8" toneMapped={false} />
        </mesh>
        {[-0.24, -0.08, 0.08, 0.24].map((x) => (
          <mesh key={x} position={[x, 0, 0.03]}>
            <cylinderGeometry args={[0.018, 0.018, 0.62, 6]} />
            <meshStandardMaterial color="#1E1E22" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
      </group>
      <mesh position={[-0.4, 1.4, -1.2]} rotation={[-0.75, 0, 0.12]}>
        <cylinderGeometry args={[0.35, 0.9, 2.8, 4, 1, true]} />
        <meshBasicMaterial color="#AFC4F0" transparent opacity={0.07} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      {/* bench + straw + bucket */}
      <mesh position={[1.4, 0.3, -1.6]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.12, 0.6]} />
        <meshStandardMaterial color="#5A3E28" roughness={0.9} />
      </mesh>
      {[0.8, 2.0].map((x) => (
        <mesh key={x} position={[x, 0.12, -1.6]}>
          <boxGeometry args={[0.1, 0.24, 0.5]} />
          <meshStandardMaterial color="#4A3020" />
        </mesh>
      ))}
      <mesh position={[1.4, 0.02, -0.6]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.6, 1]}>
        <circleGeometry args={[0.9, 24]} />
        <meshStandardMaterial color="#B8984E" roughness={1} />
      </mesh>
      <mesh position={[-1.5, 0.2, -1.4]} castShadow>
        <cylinderGeometry args={[0.2, 0.17, 0.4, 14]} />
        <meshStandardMaterial color="#6B5A48" roughness={0.8} />
      </mesh>
      {/* candle stub */}
      <group position={[1.75, 0.36, -1.6]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.12, 10]} />
          <meshStandardMaterial color="#EFE6D0" />
        </mesh>
        <mesh position={[0, 0.15, 0]} scale={[1, 1.7 * flick, 1]}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshBasicMaterial color="#FFD27A" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.2, 0.1]} color="#FFB060" intensity={3.2 * flick} distance={5} decay={1.4} />
      </group>
      {/* bars in the foreground */}
      {[-1.6, -1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2, 1.6].map((x) => (
        <mesh key={x} position={[x, 1.6, 1.6]} castShadow>
          <cylinderGeometry args={[0.03, 0.03, 3.4, 8]} />
          <meshStandardMaterial color="#2A2A30" metalness={0.7} roughness={0.45} />
        </mesh>
      ))}
      {[0.4, 2.6].map((y) => (
        <mesh key={y} position={[0, y, 1.6]}>
          <boxGeometry args={[3.6, 0.08, 0.06]} />
          <meshStandardMaterial color="#2A2A30" metalness={0.7} roughness={0.45} />
        </mesh>
      ))}
      <Dust count={70} area={[2, 2, 2]} center={[-0.4, 1.5, -1]} color="#C8D6FF" />
    </>
  );
};

/** Barn workshop: three test crates (straw, shavings, sawdust) with ice in each. */
export const Workshop: React.FC<{ shadowAt?: V3; p?: number }> = ({ shadowAt = [0, 0, -0.5], p = 0 }) => {
  const planks = usePlanks("#8A6040", "#4A3020", 7, [3, 2]);
  const floor = usePlanks("#6B4A30", "#3A2414", 8, [3, 3]);
  const straw = useGround("#D9B85A", ["#B8943A", "#F0D880", "#A88430"], 11, 1, 1, 900);
  const shav = useGround("#E8CFA0", ["#C9A878", "#F6E6C6", "#B8946A"], 12, 1, 1, 600);
  const saw = useGround("#C9A06A", ["#B08452", "#DDBA86", "#9E7444"], 13, 1, 1);
  const fills = [straw, shav, saw];
  const labels = ["STRAW", "SHAVINGS", "SAWDUST"];
  const melt = [0.55, 0.4, 0.05].map((m) => m * p);
  return (
    <>
      <Lights bg="#2A1E16" fog={["#3A2A1E", 5, 16]} sun={1.9} keyPos={[-4, 5, 3]} keyColor="#FFD8A8" hemi={0.7} sky="#C8B8A0" ground="#3A2A1E" shadowAt={shadowAt} shadowSize={3.5} />
      <pointLight position={[0.4, 2.3, 0.8]} color="#FFD0A0" intensity={3} distance={7} decay={1.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial map={floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2, -2.4]} receiveShadow>
        <planeGeometry args={[10, 4]} />
        <meshStandardMaterial map={planks} roughness={0.9} />
      </mesh>
      <mesh position={[-3.2, 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial map={planks} roughness={0.9} />
      </mesh>
      {/* window with daylight */}
      <mesh position={[-3.18, 2.2, -0.8]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.1, 1.0]} />
        <meshBasicMaterial color="#FFF0D0" toneMapped={false} />
      </mesh>
      <mesh position={[-1.8, 1.4, -0.6]} rotation={[0, Math.PI / 2, -0.7]}>
        <planeGeometry args={[1.2, 4]} />
        <meshBasicMaterial color="#FFE6B8" transparent opacity={0.08} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* tools on the wall */}
      {[[-1.6, 2.4], [-1.1, 2.3], [1.6, 2.5]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -2.37]} rotation={[0, 0, 0.2 * (i - 1)]}>
          <boxGeometry args={[0.08, 0.9, 0.04]} />
          <meshStandardMaterial color={i === 2 ? "#8A8A90" : "#6B4A2E"} metalness={i === 2 ? 0.6 : 0} />
        </mesh>
      ))}
      {/* long bench */}
      <mesh position={[0.2, 0.42, -1.1]} castShadow receiveShadow>
        <boxGeometry args={[3.4, 0.08, 0.9]} />
        <meshStandardMaterial color="#7A4E2E" roughness={0.85} />
      </mesh>
      {[-1.3, 1.7].map((x) => (
        <mesh key={x} position={[x, 0.2, -1.1]}>
          <boxGeometry args={[0.1, 0.4, 0.8]} />
          <meshStandardMaterial color="#5A3820" />
        </mesh>
      ))}
      {labels.map((l, i) => {
        const x = -0.9 + i * 1.1;
        const m = melt[i];
        return (
          <group key={l} position={[x, 0.46, -1.1]}>
            {/* open box: 4 walls */}
            {[[0, 0.42], [0, -0.42]].map(([dx, dz], k) => (
              <mesh key={k} position={[dx, 0.22, dz / 2]} castShadow>
                <boxGeometry args={[0.9, 0.44, 0.04]} />
                <meshStandardMaterial color="#B07A45" roughness={0.9} />
              </mesh>
            ))}
            {[-0.45, 0.45].map((dx) => (
              <mesh key={dx} position={[dx, 0.22, 0]} castShadow>
                <boxGeometry args={[0.04, 0.44, 0.84]} />
                <meshStandardMaterial color="#A06E3E" roughness={0.9} />
              </mesh>
            ))}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.34, 0]}>
              <planeGeometry args={[0.86, 0.8]} />
              <meshStandardMaterial map={fills[i]} roughness={1} />
            </mesh>
            <IceBlock position={[0, 0.36 + 0.06 * (1 - m), 0]} size={[0.42 * (1 - m * 0.5), 0.22 * (1 - m * 0.6), 0.36 * (1 - m * 0.5)]} rotation={[0, 0.2, 0]} />
            {/* puddle on the bench under leaky boxes */}
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.15, -0.0 + 0.002, 0.46]} scale={[0.2 + m * 0.9, 0.1 + m * 0.4, 1]}>
              <circleGeometry args={[0.6, 24]} />
              <meshPhysicalMaterial color="#5A8A98" roughness={0.05} transparent opacity={m > 0.02 ? 0.65 : 0} clearcoat={1} />
            </mesh>
            <Sign text={l} position={[0, 0.22, 0.44]} w={0.82} h={0.22} bg={i === 2 ? "#2E5A3A" : "#5A3A22"} fg="#F4ECD8" size={150} />
          </group>
        );
      })}
      {/* sawdust sacks */}
      {[[2.4, -1.4], [2.7, -0.8]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.35, z]} scale={[1, 1.3, 0.9]} castShadow>
          <sphereGeometry args={[0.32, 14, 10]} />
          <meshStandardMaterial color="#C9B48A" roughness={1} />
        </mesh>
      ))}
      <group position={[1.9, 0.46, -1.35]}>
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 0.3, 10]} />
          <meshStandardMaterial color="#3A3A40" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0.34, 0]}>
          <sphereGeometry args={[0.07, 12, 8]} />
          <meshBasicMaterial color="#FFD27A" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.4, 0.2]} color="#FFB86B" intensity={2.5} distance={4} decay={1.4} />
      </group>
      <Dust count={160} area={[4, 2.5, 3]} center={[0, 1.4, -0.8]} />
    </>
  );
};

/** Candle-lit desk insert: the Gazette (mockery) or the ledger (the loss). */
export const Desk: React.FC<{ kind: "gazette" | "ledger"; p?: number }> = ({ kind, p = 1 }) => {
  const frame = useCurrentFrame();
  const top = usePlanks("#6B4228", "#3A2214", 6, [2, 1]);
  const wall = useStone("#7A6A5E", 2, 1);
  const flick = 1 + Math.sin(frame * 0.55) * 0.07 + Math.sin(frame * 1.9) * 0.04;
  const paper = useCanvasTexture(
    1024,
    1280,
    (ctx) => {
      const r = rng(4);
      ctx.fillStyle = "#EADFC4";
      ctx.fillRect(0, 0, 1024, 1280);
      ctx.globalAlpha = 0.15;
      for (let i = 0; i < 3000; i++) {
        ctx.fillStyle = r() > 0.5 ? "#8A7450" : "#FFFFFF";
        ctx.fillRect(r() * 1024, r() * 1280, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#1E1814";
      ctx.textAlign = "center";
      if (kind === "gazette") {
        ctx.font = `120px ${FONT}`;
        ctx.fillText("BOSTON GAZETTE", 512, 150);
        ctx.fillRect(60, 180, 904, 8);
        ctx.fillRect(60, 196, 904, 3);
        ctx.font = `44px ${FONT}`;
        ctx.fillText("FEBRUARY 1806", 512, 250);
        ctx.font = `150px ${FONT}`;
        ctx.fillText("NO JOKE.", 512, 420);
        ctx.font = `58px ${FONT}`;
        ctx.fillText("A VESSEL HAS CLEARED", 512, 510);
        ctx.fillText("FOR MARTINIQUE", 512, 575);
        ctx.fillText("WITH A CARGO OF ICE.", 512, 640);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 680, 1024 * Math.min(1, p * 1.2), 330);
        ctx.clip();
        ctx.fillStyle = "#9E2A22";
        ctx.font = `70px ${FONT}`;
        ctx.fillText("“WE HOPE THIS WON'T", 512, 770);
        ctx.fillText("PROVE A SLIPPERY", 512, 860);
        ctx.fillText("SPECULATION.”", 512, 950);
        ctx.restore();
        ctx.globalAlpha = 0.35;
        for (let y = 1060; y < 1250; y += 26) ctx.fillRect(70 + (y % 3) * 10, y, 880 - (y % 5) * 30, 10);
        ctx.globalAlpha = 1;
      } else {
        ctx.textAlign = "left";
        ctx.strokeStyle = "#9AB0C8";
        ctx.lineWidth = 3;
        for (let y = 200; y < 1280; y += 80) {
          ctx.beginPath();
          ctx.moveTo(40, y);
          ctx.lineTo(984, y);
          ctx.stroke();
        }
        ctx.strokeStyle = "#C86A6A";
        ctx.beginPath();
        ctx.moveTo(700, 120);
        ctx.lineTo(700, 1280);
        ctx.stroke();
        ctx.font = `90px ${FONT}`;
        ctx.fillStyle = "#3A2A1E";
        ctx.fillText("LEDGER 1806", 60, 130);
        ctx.font = `62px ${FONT}`;
        const rows: [string, string][] = [["ICE, 130 TONS", "$4,000"], ["SHIP HIRE", "$2,500"], ["SALES", "$2,000"]];
        rows.forEach(([a, b], i) => {
          ctx.fillText(a, 60, 270 + i * 160);
          ctx.fillText(b, 730, 270 + i * 160);
        });
        if (p > 0.3) {
          ctx.fillStyle = "#B01E1E";
          ctx.font = `120px ${FONT}`;
          ctx.globalAlpha = Math.min(1, (p - 0.3) * 4);
          ctx.fillText("LOSS", 60, 900);
          ctx.fillText("-$4,500", 520, 900);
          ctx.lineWidth = 10;
          ctx.strokeStyle = "#B01E1E";
          ctx.beginPath();
          ctx.moveTo(500, 940);
          ctx.lineTo(1000, 930);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    },
    [kind, Math.round(p * 40)],
  );
  return (
    <>
      <Lights bg="#1A1410" fog={["#1E1812", 3, 9]} sun={0.9} keyPos={[-3, 5, 2]} keyColor="#C8D4FF" hemi={0.4} sky="#7F8CC0" ground="#2A1E16" shadowAt={[0, 0.9, -0.6]} shadowSize={1.6} />
      <pointLight position={[0.7, 1.25, -0.5]} color="#FFB868" intensity={3.4 * flick} distance={5} decay={1.4} castShadow />
      <mesh position={[0, 0.88, -0.6]} receiveShadow>
        <boxGeometry args={[3, 0.06, 1.6]} />
        <meshStandardMaterial map={top} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.4, -0.6]}>
        <boxGeometry args={[2.8, 0.9, 1.4]} />
        <meshStandardMaterial color="#3A2214" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.8, -1.6]} receiveShadow>
        <planeGeometry args={[6, 3]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <group position={[0, 0.915, -0.55]} rotation={[-Math.PI / 2, 0, kind === "gazette" ? 0.06 : -0.04]}>
        <mesh receiveShadow>
          <planeGeometry args={[0.8, 1.0]} />
          <meshStandardMaterial map={paper} roughness={0.9} emissive="#FFFFFF" emissiveMap={paper} emissiveIntensity={0.18} />
        </mesh>
        {kind === "ledger" ? (
          <mesh position={[0, 0, -0.025]}>
            <boxGeometry args={[0.86, 1.06, 0.04]} />
            <meshStandardMaterial color="#5A1E1E" roughness={0.7} />
          </mesh>
        ) : null}
      </group>
      {/* candle */}
      <group position={[0.7, 0.91, -0.75]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.045, 0.24, 12]} />
          <meshStandardMaterial color="#F0E6D0" />
        </mesh>
        <mesh position={[0, 0.28, 0]} scale={[1, 1.8 * flick, 1]}>
          <sphereGeometry args={[0.02, 10, 8]} />
          <meshBasicMaterial color="#FFD890" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.09, 0.1, 0.02, 16]} />
          <meshStandardMaterial color="#8A6A3A" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
      {/* inkwell + quill */}
      <mesh position={[-0.65, 0.95, -0.85]} castShadow>
        <cylinderGeometry args={[0.06, 0.07, 0.1, 14]} />
        <meshStandardMaterial color="#1E2430" roughness={0.2} />
      </mesh>
      <mesh position={[-0.6, 1.08, -0.82]} rotation={[0.2, 0, -0.5]}>
        <coneGeometry args={[0.03, 0.4, 6]} />
        <meshStandardMaterial color="#F2EEE6" roughness={0.9} />
      </mesh>
      {kind === "ledger" ? (
        <>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[-0.75 + i * 0.07, 0.93, -0.25]} rotation={[-Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.012, 16]} />
              <meshStandardMaterial color="#B88A3A" metalness={0.8} roughness={0.35} />
            </mesh>
          ))}
        </>
      ) : null}
      <Dust count={60} area={[2, 1, 1.5]} center={[0, 1.3, -0.6]} />
    </>
  );
};

/** Tudor ice houses across India: round, colonnaded, domed. */
export const IceHouses: React.FC = () => {
  const ground = useGround("#C9A877", ["#B08E5E", "#D9BE8E", "#9E7E52"], 15, 50, 50);
  const towns = ["CALCUTTA", "BOMBAY", "MADRAS"];
  return (
    <>
      <Lights bg="#EBC79A" fog={["#E6C39A", 30, 150]} sun={3.0} keyPos={[20, 26, 18]} keyColor="#FFD9A8" hemi={0.95} sky="#F5D8B0" ground="#7A5A3A" shadowAt={[0, 0, -4]} shadowSize={26} />
      <Sky top="#7FA8C8" horizon="#F2D2A8" glow="#FFF0C8" glowX={0.4} clouds={0.25} cloudColor="#FFF0DC" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial map={ground} roughness={0.95} />
      </mesh>
      {towns.map((t, i) => {
        const x = (i - 1) * 11.5, z = -6 - Math.abs(i - 1) * 3;
        return (
          <group key={t} position={[x, 0, z]}>
            <mesh position={[0, 0.25, 0]} receiveShadow castShadow>
              <cylinderGeometry args={[5.4, 5.6, 0.5, 40]} />
              <meshStandardMaterial color="#D8C8A8" roughness={0.95} />
            </mesh>
            <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[4, 4, 5, 40]} />
              <meshStandardMaterial color="#F2EAD8" roughness={0.9} />
            </mesh>
            {Array.from({ length: 16 }, (_, k) => {
              const a = (k / 16) * Math.PI * 2;
              return (
                <mesh key={k} position={[Math.sin(a) * 4.8, 2.9, Math.cos(a) * 4.8]} castShadow>
                  <cylinderGeometry args={[0.2, 0.24, 4.8, 10]} />
                  <meshStandardMaterial color="#FBF6EA" roughness={0.85} />
                </mesh>
              );
            })}
            <mesh position={[0, 5.45, 0]} castShadow>
              <cylinderGeometry args={[5.2, 5.2, 0.4, 40]} />
              <meshStandardMaterial color="#E6D8BC" roughness={0.9} />
            </mesh>
            <mesh position={[0, 5.6, 0]} scale={[1, 0.55, 1]} castShadow>
              <sphereGeometry args={[4.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={i === 1 ? "#E2C08A" : "#F4EEE2"} roughness={0.8} />
            </mesh>
            <mesh position={[0, 2, 4.02]}>
              <planeGeometry args={[1.4, 2.6]} />
              <meshStandardMaterial color="#5A3A22" roughness={0.9} />
            </mesh>
            <Sign text="ICE HOUSE" position={[0, 4.4, 5.05]} w={3.4} h={0.7} bg="#1F3F6B" fg="#F4ECD8" size={130} />
            <Sign text={t} position={[0, 1.1, 6.6]} rot={[-0.15, 0, 0]} w={3.2} h={0.8} bg="#7A2E22" fg="#FFE8B8" size={140} />
            {[-1.5, 1.5].map((dx) => (
              <IceStack key={dx} position={[dx + 1.2, 0.5, 5.6]} cols={2} rows={2} block={[0.5, 0.36, 0.42]} />
            ))}
            <Palm position={[6.5, 0, 2]} s={1.2} seed={i + 3} />
            <Palm position={[-6.8, 0, 1]} s={1.0} seed={i + 7} />
          </group>
        );
      })}
      <Dust count={220} area={[40, 8, 20]} center={[0, 3, -2]} color="#FFE6B8" size={0.04} />
    </>
  );
};

export { ramp, INK };
