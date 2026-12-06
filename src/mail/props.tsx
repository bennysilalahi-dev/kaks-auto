import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { FONT, rng, shade, useCanvasTexture, V3 } from "../three/common";
import { usePanels, usePlaster, useText } from "./look";

/* ---------------------------- small building blocks ---------------------- */
export const Box: React.FC<{ p: V3; s: V3; c: string; r?: V3; rough?: number; metal?: number; map?: THREE.Texture; cast?: boolean; emissive?: string; ei?: number }> = ({ p, s, c, r = [0, 0, 0], rough = 0.8, metal = 0, map, cast = true, emissive, ei = 0 }) => (
  <mesh position={p} rotation={r} castShadow={cast} receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} roughness={rough} metalness={metal} map={map} emissive={emissive ?? "#000000"} emissiveIntensity={ei} />
  </mesh>
);

export const BRASS = { color: "#D6A84A", metalness: 0.85, roughness: 0.28 };

/** A plaque with text: wood/brass frame + printed face. */
export const Plaque: React.FC<{ lines: string[]; p: V3; r?: V3; w: number; h: number; bg?: string; fg?: string; size?: number; frame?: string; glow?: number }> = ({ lines, p, r = [0, 0, 0], w, h, bg = "#1F3A2E", fg = "#F2E2B0", size, frame = "#5A3418", glow = 0.15 }) => {
  const W = 1024, H = Math.max(64, Math.round((1024 * h) / w));
  const tex = useText(lines, W, H, bg, fg, size ?? Math.min(H / (lines.length * 1.25), 150), { border: shade(bg, 0.3) });
  return (
    <group position={p} rotation={r}>
      <mesh position={[0, 0, -0.026]} castShadow>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.04]} />
        <meshStandardMaterial color={frame} roughness={0.6} metalness={frame === BRASS.color ? 0.8 : 0} />
      </mesh>
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.7} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={glow} />
      </mesh>
    </group>
  );
};

/** Lettering painted on glass (transparent background). mirror = seen from inside. */
export const GlassText: React.FC<{ lines: string[]; p: V3; r?: V3; w: number; h: number; color?: string; mirror?: boolean; size?: number }> = ({ lines, p, r = [0, 0, 0], w, h, color = "#E8B64A", mirror, size = 150 }) => {
  const tex = useText(lines, 1024, Math.round((1024 * h) / w), null, color, size);
  return (
    <mesh position={p} rotation={r} scale={[mirror ? -1 : 1, 1, 1]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} transparent metalness={0.6} roughness={0.3} emissive={color} emissiveMap={tex} emissiveIntensity={0.25} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
};

/* ------------------------------ wall builder ---------------------------- */
export type Win = { c: number; w: number; y0?: number; y1?: number };

/**
 * An interior wall with window openings. Local frame: x along the wall, y up,
 * +z faces the room. Wainscot panels below `rail`, plaster above.
 */
export const Wall: React.FC<{ p: V3; ry?: number; len: number; h?: number; t?: number; wins?: Win[]; plaster?: string; wood?: string; rail?: number; outside?: string }> = ({
  p,
  ry = 0,
  len,
  h = 4.2,
  t = 0.25,
  wins = [],
  plaster = "#B9693E",
  wood = "#7A4426",
  rail = 1.0,
  outside = "#C9B79A",
}) => {
  const pl = usePlaster(len / 3, h / 3, plaster);
  const wp = usePanels(len / 1.4, 1, wood);
  const segs: { x: number; y: number; w: number; h: number }[] = [];
  const sorted = [...wins].sort((a, b) => a.c - b.c);
  let cur = -len / 2;
  for (const wn of sorted) {
    const y0 = wn.y0 ?? 0.95, y1 = wn.y1 ?? 3.3;
    const a = wn.c - wn.w / 2, b = wn.c + wn.w / 2;
    if (a > cur) segs.push({ x: (cur + a) / 2, y: h / 2, w: a - cur, h });
    segs.push({ x: wn.c, y: y0 / 2, w: wn.w, h: y0 });
    segs.push({ x: wn.c, y: (y1 + h) / 2, w: wn.w, h: h - y1 });
    cur = b;
  }
  if (cur < len / 2) segs.push({ x: (cur + len / 2) / 2, y: h / 2, w: len / 2 - cur, h });
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {segs.map((s, i) => (
        <group key={i}>
          <mesh position={[s.x, s.y, 0]} castShadow receiveShadow>
            <boxGeometry args={[s.w, s.h, t]} />
            <meshStandardMaterial color={outside} roughness={0.9} />
          </mesh>
          {/* interior skin: plaster above the rail */}
          {s.y + s.h / 2 > rail ? (
            <mesh position={[s.x, Math.max(rail, s.y - s.h / 2) / 2 + (s.y + s.h / 2) / 2, t / 2 + 0.004]} receiveShadow>
              <planeGeometry args={[s.w, s.y + s.h / 2 - Math.max(rail, s.y - s.h / 2)]} />
              <meshStandardMaterial map={pl} roughness={0.85} />
            </mesh>
          ) : null}
        </group>
      ))}
      {/* wainscot strip + chair rail + skirting + crown */}
      <mesh position={[0, rail / 2, t / 2 + 0.008]} receiveShadow>
        <planeGeometry args={[len, rail]} />
        <meshStandardMaterial map={wp} roughness={0.55} />
      </mesh>
      <Box p={[0, rail, t / 2 + 0.03]} s={[len, 0.07, 0.06]} c={shade(wood, -0.15)} rough={0.5} />
      <Box p={[0, 0.06, t / 2 + 0.025]} s={[len, 0.12, 0.05]} c={shade(wood, -0.3)} rough={0.5} />
      <Box p={[0, h - 0.1, t / 2 + 0.05]} s={[len, 0.2, 0.1]} c={shade(wood, -0.1)} rough={0.5} />
      {/* window frames + mullions */}
      {sorted.map((wn, i) => {
        const y0 = wn.y0 ?? 0.95, y1 = wn.y1 ?? 3.3, hh = y1 - y0, fw = 0.09, fc = "#5A2E16";
        return (
          <group key={`f${i}`} position={[wn.c, (y0 + y1) / 2, 0]}>
            <Box p={[-wn.w / 2 + fw / 2, 0, 0]} s={[fw, hh, t + 0.06]} c={fc} rough={0.5} />
            <Box p={[wn.w / 2 - fw / 2, 0, 0]} s={[fw, hh, t + 0.06]} c={fc} rough={0.5} />
            <Box p={[0, hh / 2 - fw / 2, 0]} s={[wn.w, fw, t + 0.06]} c={fc} rough={0.5} />
            <Box p={[0, -hh / 2 + fw / 2, t / 2]} s={[wn.w + 0.12, fw * 1.2, t + 0.25]} c={fc} rough={0.5} />
            <Box p={[0, 0, 0]} s={[0.05, hh, 0.06]} c={fc} rough={0.5} />
            {[-0.18, 0.18].map((k) => (
              <Box key={k} p={[0, hh * k, 0]} s={[wn.w, 0.05, 0.06]} c={fc} rough={0.5} />
            ))}
          </group>
        );
      })}
    </group>
  );
};

/* -------------------------------- furniture ----------------------------- */
export const Chair: React.FC<{ p: V3; ry?: number; cushion?: string }> = ({ p, ry = 0, cushion = "#24356E" }) => {
  const wood = "#7A4526";
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {[[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]].map(([x, z], i) => (
        <Box key={i} p={[x, 0.24, z]} s={[0.05, 0.48, 0.05]} c={wood} />
      ))}
      <Box p={[0, 0.5, 0]} s={[0.52, 0.06, 0.48]} c={wood} />
      <Box p={[0, 0.56, 0.01]} s={[0.46, 0.07, 0.42]} c={cushion} rough={0.95} />
      {[-0.22, 0.22].map((x) => (
        <Box key={x} p={[x, 0.85, -0.21]} s={[0.05, 0.75, 0.05]} c={wood} />
      ))}
      <Box p={[0, 0.98, -0.22]} s={[0.46, 0.38, 0.05]} c={cushion} rough={0.95} />
      <Box p={[0, 1.2, -0.22]} s={[0.56, 0.06, 0.07]} c={wood} />
      {[-0.28, 0.28].map((x) => (
        <Box key={x} p={[x, 0.72, 0]} s={[0.06, 0.05, 0.46]} c={wood} />
      ))}
    </group>
  );
};

export const Bench: React.FC<{ p: V3; ry?: number; len?: number; cushion?: string }> = ({ p, ry = 0, len = 1.8, cushion = "#24356E" }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[-len / 2 + 0.1, len / 2 - 0.1].map((x) => (
      <Box key={x} p={[x, 0.24, 0]} s={[0.07, 0.48, 0.42]} c="#6B3A1E" />
    ))}
    <Box p={[0, 0.5, 0]} s={[len, 0.06, 0.46]} c="#7A4526" />
    <Box p={[0, 0.56, 0.02]} s={[len - 0.08, 0.07, 0.4]} c={cushion} rough={0.95} />
    <Box p={[0, 0.9, -0.21]} s={[len, 0.5, 0.05]} c="#7A4526" />
  </group>
);

/** Brass stanchion posts joined by sagging velvet ropes. */
export const Ropes: React.FC<{ posts: [number, number][]; y?: number; color?: string }> = ({ posts, y = 0, color = "#9E1E2A" }) => {
  const tubes = useMemo(
    () =>
      posts.slice(1).map((b, i) => {
        const a = posts[i];
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(a[0], y + 0.88, a[1]), new THREE.Vector3((a[0] + b[0]) / 2, y + 0.62, (a[1] + b[1]) / 2), new THREE.Vector3(b[0], y + 0.88, b[1]));
        return new THREE.TubeGeometry(curve, 20, 0.025, 8, false);
      }),
    [posts, y],
  );
  return (
    <group>
      {posts.map(([x, z], i) => (
        <group key={i} position={[x, y, z]}>
          <mesh position={[0, 0.02, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.18, 0.04, 20]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <mesh position={[0, 0.46, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.9, 12]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <mesh position={[0, 0.94, 0]} castShadow>
            <sphereGeometry args={[0.05, 14, 10]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
        </group>
      ))}
      {tubes.map((g, i) => (
        <mesh key={i} geometry={g} castShadow>
          <meshStandardMaterial color={color} roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
};

export const Plant: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const leaves = useMemo(() => {
    const r = rng(Math.round(p[0] * 13 + p[2] * 7));
    return Array.from({ length: 14 }, () => [(r() - 0.5) * 0.5, 0.55 + r() * 0.75, (r() - 0.5) * 0.5, 0.14 + r() * 0.12, r()] as const);
  }, [p]);
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.22, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.44, 18]} />
        <meshStandardMaterial color="#B8562E" roughness={0.7} />
      </mesh>
      {leaves.map(([x, y, z, k, c], i) => (
        <mesh key={i} position={[x, y, z]} scale={[1, 0.7, 1]} castShadow>
          <icosahedronGeometry args={[k, 0]} />
          <meshStandardMaterial color={c > 0.5 ? "#3F7A3A" : "#2F6A34"} roughness={0.8} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** Wall clock with real numerals; hands set to h:m. */
export const Clock: React.FC<{ p: V3; r?: V3; d?: number; h?: number; m?: number }> = ({ p, r = [0, 0, 0], d = 0.7, h = 7, m = 50 }) => {
  const face = useCanvasTexture(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#F6EEDC";
      ctx.beginPath();
      ctx.arc(256, 256, 250, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2B1E1A";
      ctx.font = `64px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 1; i <= 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.fillText(String(i), 256 + Math.sin(a) * 190, 256 - Math.cos(a) * 190);
      }
    },
    [],
  );
  const ha = -((h % 12) / 12 + m / 720) * Math.PI * 2, ma = -(m / 60) * Math.PI * 2;
  return (
    <group position={p} rotation={r}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[d / 2 + 0.04, d / 2 + 0.04, 0.08, 40]} />
        <meshStandardMaterial color="#3A2010" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.045]}>
        <circleGeometry args={[d / 2, 40]} />
        <meshStandardMaterial map={face} roughness={0.6} emissive="#FFFFFF" emissiveMap={face} emissiveIntensity={0.15} />
      </mesh>
      <mesh position={[0, 0, 0.06]} rotation={[0, 0, ha]}>
        <boxGeometry args={[0.025, d * 0.25, 0.01]} />
        <meshStandardMaterial color="#1A1210" />
        <group />
      </mesh>
      <mesh position={[Math.sin(-ha) * d * 0.1, Math.cos(ha) * d * 0.1, 0.06]} rotation={[0, 0, ha]}>
        <boxGeometry args={[0.03, d * 0.22, 0.01]} />
        <meshStandardMaterial color="#1A1210" />
      </mesh>
      <mesh position={[Math.sin(-ma) * d * 0.17, Math.cos(ma) * d * 0.17, 0.065]} rotation={[0, 0, ma]}>
        <boxGeometry args={[0.02, d * 0.36, 0.01]} />
        <meshStandardMaterial color="#1A1210" />
      </mesh>
    </group>
  );
};

/** Globe pendant lamp with a warm point light. */
export const Pendant: React.FC<{ p: V3; drop?: number; intensity?: number }> = ({ p, drop = 0.9, intensity = 1.6 }) => (
  <group position={p}>
    <mesh position={[0, -drop / 2, 0]}>
      <cylinderGeometry args={[0.008, 0.008, drop, 4]} />
      <meshStandardMaterial color="#2A1A10" />
    </mesh>
    <mesh position={[0, -drop, 0]}>
      <sphereGeometry args={[0.16, 20, 14]} />
      <meshStandardMaterial color="#FFF1D0" emissive="#FFD9A0" emissiveIntensity={2.2} />
    </mesh>
    <mesh position={[0, -drop + 0.13, 0]}>
      <cylinderGeometry args={[0.06, 0.1, 0.08, 14]} />
      <meshStandardMaterial {...BRASS} />
    </mesh>
    <pointLight position={[0, -drop - 0.1, 0]} color="#FFC890" intensity={intensity} distance={6} decay={1.5} />
  </group>
);

/** Platform parcel scale with a round dial (needle angle from weight 0..60 lb). */
export const ParcelScale: React.FC<{ p: V3; ry?: number; lb?: number; s?: number }> = ({ p, ry = 0, lb = 0, s = 1 }) => {
  const dial = useCanvasTexture(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = "#F7F0DE";
      ctx.beginPath();
      ctx.arc(256, 256, 250, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#2B1E1A";
      ctx.fillStyle = "#2B1E1A";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let v = 0; v <= 60; v += 2) {
        const a = -Math.PI * 0.75 + (v / 60) * Math.PI * 1.5;
        const big = v % 10 === 0;
        ctx.lineWidth = big ? 8 : 3;
        ctx.beginPath();
        ctx.moveTo(256 + Math.sin(a) * 225, 256 - Math.cos(a) * 225);
        ctx.lineTo(256 + Math.sin(a) * (big ? 185 : 205), 256 - Math.cos(a) * (big ? 185 : 205));
        ctx.stroke();
        if (big) {
          ctx.font = `46px ${FONT}`;
          ctx.fillText(String(v), 256 + Math.sin(a) * 145, 256 - Math.cos(a) * 145);
        }
      }
      // red zone above 50 lb
      ctx.strokeStyle = "#C0302A";
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.arc(256, 256, 236, -Math.PI / 2 - Math.PI * 0.75 + (50 / 60) * Math.PI * 1.5, -Math.PI / 2 + Math.PI * 0.75);
      ctx.stroke();
      ctx.font = `40px ${FONT}`;
      ctx.fillText("LBS", 256, 350);
    },
    [],
  );
  const a = -(-Math.PI * 0.75 + (Math.min(60, lb) / 60) * Math.PI * 1.5);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Box p={[0, 0.06, 0]} s={[0.7, 0.12, 0.55]} c="#2F3A4E" rough={0.4} metal={0.5} />
      <Box p={[0, 0.14, 0]} s={[0.62, 0.04, 0.48]} c="#B9BEC6" rough={0.3} metal={0.8} />
      <Box p={[0, 0.55, -0.22]} s={[0.1, 0.8, 0.08]} c="#2F3A4E" rough={0.4} metal={0.5} />
      <group position={[0, 1.05, -0.2]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.26, 0.08, 40]} />
          <meshStandardMaterial {...BRASS} />
        </mesh>
        <mesh position={[0, 0, 0.042]}>
          <circleGeometry args={[0.23, 40]} />
          <meshStandardMaterial map={dial} roughness={0.5} emissive="#FFFFFF" emissiveMap={dial} emissiveIntensity={0.18} />
        </mesh>
        <mesh position={[Math.sin(-a) * 0.08, Math.cos(a) * 0.08, 0.055]} rotation={[0, 0, a]}>
          <boxGeometry args={[0.012, 0.17, 0.006]} />
          <meshStandardMaterial color="#C0302A" />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------- outdoors ------------------------------ */
export const Tree: React.FC<{ p: V3; s?: number; c?: string; snow?: boolean; bare?: boolean }> = ({ p, s = 1, c = "#4E7A3A", snow, bare }) => {
  const blobs = useMemo(() => {
    const r = rng(Math.round(p[0] * 5 + p[2] * 11) + 3);
    return Array.from({ length: 6 }, () => [(r() - 0.5) * 1.4, 2.4 + r() * 1.3, (r() - 0.5) * 1.4, 0.7 + r() * 0.5] as const);
  }, [p]);
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 1.2, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.2, 2.4, 8]} />
        <meshStandardMaterial color="#5A3E2A" roughness={0.9} />
      </mesh>
      {bare
        ? [0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[Math.cos(i * 1.7) * 0.4, 2.6 + i * 0.25, Math.sin(i * 1.7) * 0.4]} rotation={[Math.sin(i) * 0.6, 0, Math.cos(i * 1.7) * 0.7]} castShadow>
              <cylinderGeometry args={[0.03, 0.06, 1.3, 6]} />
              <meshStandardMaterial color="#5A3E2A" roughness={0.9} />
            </mesh>
          ))
        : blobs.map(([x, y, z, k], i) => (
            <mesh key={i} position={[x, y, z]} castShadow>
              <icosahedronGeometry args={[k, 1]} />
              <meshStandardMaterial color={snow && y > 3 ? "#E9F0F4" : shade(c, (i % 3) * 0.06 - 0.06)} roughness={0.85} flatShading />
            </mesh>
          ))}
    </group>
  );
};

/** Clapboard house with gable roof, porch posts, windows. */
export const House: React.FC<{ p: V3; ry?: number; w?: number; d?: number; h?: number; c?: string; roof?: string; snow?: boolean; seed?: number }> = ({ p, ry = 0, w = 5, d = 4.5, h = 3.2, c = "#E8D8B0", roof = "#7A3A2A", snow, seed = 1 }) => {
  const r = rng(seed);
  const lit = [r() > 0.4, r() > 0.4, r() > 0.5];
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial color={c} roughness={0.9} />
      </mesh>
      {Array.from({ length: Math.floor(h / 0.22) }, (_, i) => (
        <mesh key={i} position={[0, 0.15 + i * 0.22, d / 2 + 0.01]}>
          <boxGeometry args={[w, 0.02, 0.02]} />
          <meshStandardMaterial color={shade(c, -0.15)} />
        </mesh>
      ))}
      <mesh position={[0, h + d * 0.28, 0]} rotation={[0, 0, 0]} scale={[1, 1, 1]} castShadow>
        <cylinderGeometry args={[d * 0.62, d * 0.62, w + 0.4, 3, 1]} />
        <meshStandardMaterial color={snow ? "#EEF3F6" : roof} roughness={0.85} flatShading />
      </mesh>
      {[-w / 3, w / 3].map((x, i) => (
        <group key={x} position={[x, h * 0.55, d / 2 + 0.02]}>
          <mesh>
            <planeGeometry args={[0.8, 1.1]} />
            <meshStandardMaterial color={lit[i] ? "#FFD08A" : "#3A4258"} emissive={lit[i] ? "#FFB860" : "#000"} emissiveIntensity={lit[i] ? 0.6 : 0} />
          </mesh>
          <Box p={[0, 0, 0.02]} s={[0.9, 0.06, 0.04]} c="#F4EEE2" cast={false} />
          <Box p={[0, 0, 0.02]} s={[0.06, 1.2, 0.04]} c="#F4EEE2" cast={false} />
        </group>
      ))}
      <Box p={[0, 0.9, d / 2 + 0.02]} s={[0.9, 1.8, 0.05]} c="#6B3A22" />
      <Box p={[0, h * 0.55 + 0.9, d / 2 + 0.9]} s={[w * 0.6, 0.08, 1.8]} c={shade(roof, 0.1)} />
      {[-w * 0.3, w * 0.3].map((x) => (
        <Box key={x} p={[x, (h * 0.55 + 0.9) / 2, d / 2 + 1.7]} s={[0.1, h * 0.55 + 0.9, 0.1]} c="#F4EEE2" />
      ))}
    </group>
  );
};

/** Ford Model T style motor car. */
export const MotorCar: React.FC<{ p: V3; ry?: number; c?: string }> = ({ p, ry = 0, c = "#1E2430" }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[[-0.9, -0.62], [0.9, -0.62], [-0.9, 0.62], [0.9, 0.62]].map(([x, z], i) => (
      <group key={i} position={[x, 0.36, z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.3, 0.05, 8, 20]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.6} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k} rotation={[0, 0, (k * Math.PI) / 6]}>
            <boxGeometry args={[0.03, 0.58, 0.03]} />
            <meshStandardMaterial color="#C8A060" />
          </mesh>
        ))}
      </group>
    ))}
    <Box p={[0, 0.72, 0]} s={[2.4, 0.3, 1.1]} c={c} rough={0.35} metal={0.3} />
    <Box p={[0.85, 0.95, 0]} s={[0.7, 0.35, 0.8]} c={c} rough={0.35} metal={0.3} />
    <Box p={[1.22, 0.92, 0]} s={[0.06, 0.4, 0.7]} c="#C8A060" metal={0.8} rough={0.3} />
    <Box p={[-0.35, 1.0, 0]} s={[0.9, 0.3, 1.0]} c={shade(c, 0.1)} rough={0.5} />
    <Box p={[-0.2, 1.55, 0]} s={[1.6, 0.05, 1.1]} c="#1A1A1A" />
    {[[0.55, -0.5], [0.55, 0.5], [-0.95, -0.5], [-0.95, 0.5]].map(([x, z], i) => (
      <Box key={i} p={[x, 1.28, z]} s={[0.04, 0.55, 0.04]} c="#1A1A1A" />
    ))}
    {[-0.3, 0.3].map((z) => (
      <mesh key={z} position={[1.28, 1.0, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.1, 0.1, 14]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
    ))}
  </group>
);

/** Small town seen through windows / behind exteriors: houses, trees, poles, car. */
export const Town: React.FC<{ p?: V3; ry?: number; snow?: boolean; seed?: number }> = ({ p = [0, 0, 0], ry = 0, snow = true, seed = 3 }) => {
  const r = rng(seed);
  const cols = ["#E8D8B0", "#D9E4E8", "#E6C9A8", "#C8D8C0", "#F0E6D6", "#D8B8A0"];
  const roofs = ["#7A3A2A", "#4A5A6E", "#6B4A3A", "#8A4A3A"];
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <House key={i} p={[-14 + i * 7 + r() * 1.2, 0, 0]} w={4.6 + r()} d={4.2} h={3 + r() * 0.8} c={cols[(i + seed) % cols.length]} roof={roofs[i % roofs.length]} snow={snow} seed={seed + i} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <Tree key={i} p={[-17 + i * 7 + r() * 2, 0, 3 + r() * 1.5]} s={0.8 + r() * 0.4} snow={snow} bare={snow && i % 2 === 0} />
      ))}
      {[-15, -3, 9].map((x) => (
        <group key={x} position={[x, 0, 5.2]}>
          <Box p={[0, 3, 0]} s={[0.14, 6, 0.14]} c="#5A3E2A" />
          <Box p={[0, 5.6, 0]} s={[1.4, 0.1, 0.1]} c="#5A3E2A" />
        </group>
      ))}
      {[5.62, 5.5].map((y, k) => (
        <mesh key={k} position={[-3, y, 5.2 + (k - 0.5) * 0.4]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.01, 0.01, 24, 4]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      ))}
    </group>
  );
};

/** Distant snowy mountains (Idaho). */
export const Mountains: React.FC<{ p?: V3; ry?: number; count?: number; snow?: boolean }> = ({ p = [0, 0, -120], ry = 0, count = 9, snow = true }) => {
  const r = rng(40);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {Array.from({ length: count }, (_, i) => {
        const h = 22 + r() * 26, w = 30 + r() * 26;
        return (
          <group key={i} position={[(i - count / 2) * 28 + r() * 10, 0, r() * 30]}>
            <mesh position={[0, h / 2, 0]}>
              <coneGeometry args={[w, h, 7]} />
              <meshStandardMaterial color={i % 2 ? "#6E7E96" : "#7C8AA0"} roughness={0.95} flatShading />
            </mesh>
            {snow ? (
              <mesh position={[0, h * 0.82, 0]}>
                <coneGeometry args={[w * 0.36, h * 0.36, 7]} />
                <meshStandardMaterial color="#F2F5F8" roughness={0.9} flatShading />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

/** Paper confetti / falling letters. Frame-driven, seeded. */
export const Confetti: React.FC<{ count?: number; area?: V3; center?: V3; colors?: string[]; size?: number; envelopes?: boolean }> = ({ count = 160, area = [6, 5, 3], center = [0, 2.5, 0], colors = ["#E8B64A", "#D9403A", "#3A7AD9", "#F4F0E6", "#4EA860"], size = 0.06, envelopes }) => {
  const f = useCurrentFrame();
  const items = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: count }, () => [r(), r(), r(), r() * 6.28, 0.5 + r() * 0.8, Math.floor(r() * 5)] as const);
  }, [count]);
  return (
    <group>
      {items.map(([a, b, c, ph, sp, ci], i) => {
        const y = (((b - f * 0.006 * sp) % 1) + 1) % 1;
        return (
          <mesh
            key={i}
            position={[center[0] + (a - 0.5) * area[0] + Math.sin(f * 0.05 + ph) * 0.2, center[1] + (y - 0.5) * area[1], center[2] + (c - 0.5) * area[2]]}
            rotation={[f * 0.08 * sp + ph, f * 0.05 + ph, ph]}
          >
            <planeGeometry args={envelopes ? [size * 2.2, size * 1.4] : [size, size * 0.6]} />
            <meshStandardMaterial color={envelopes ? "#F4EEDC" : colors[ci % colors.length]} side={THREE.DoubleSide} roughness={0.7} />
          </mesh>
        );
      })}
    </group>
  );
};
