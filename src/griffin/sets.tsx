import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Lights, rng, useCanvasTexture, V3 } from "../three/common";
import { Ocean, Sky } from "../three/sea";
import { Beam, useRepeat } from "../mail/look";
import { Box } from "../mail/props";
import { Stars } from "../violet/sets";
import { useStone } from "../castle/stone";

/* ======================================================================== *
 *  Gribshunden (1495): a Danish royal carrack, its great cabin and deck,     *
 *  Copenhagen, the Swedish shore at night, the explosion, Kalmar, the army,  *
 *  the wreck on the Baltic seabed, and the 2026 research boat.               *
 * ======================================================================== */

/* -------------------------------- moods -------------------------------- */
export type Mood = "day" | "night" | "dusk" | "summer";
export const BalticMood: React.FC<{ mood: Mood; shadowAt?: V3; shadowSize?: number; rough?: number }> = ({ mood, shadowAt, shadowSize = 40, rough }) => {
  if (mood === "night")
    return (
      <>
        <Lights bg="#070A14" fog={["#0C1220", 60, 600]} sun={1.1} keyPos={[-30, 40, -40]} keyColor="#AFC0FF" hemi={0.5} sky="#3A4A7A" ground="#06080C" shadowAt={shadowAt} shadowSize={shadowSize} />
        <Sky top="#04060E" horizon="#142038" radius={800} clouds={0.15} cloudColor="#1A2238" />
        <Stars />
        <mesh position={[-180, 140, -520]}>
          <circleGeometry args={[14, 32]} />
          <meshBasicMaterial color="#F4EED8" toneMapped={false} fog={false} />
        </mesh>
        <Ocean deep="#050A12" crest="#1E2C40" foam="#C8D4E8" rough={rough ?? 0.3} size={420} seg={220} gloss={0.95} speed={0.6} />
      </>
    );
  if (mood === "dusk")
    return (
      <>
        <Lights bg="#E8A07A" fog={["#D8A088", 90, 600]} sun={2.4} keyPos={[-40, 8, -60]} keyColor="#FFB078" hemi={0.8} sky="#B8B0FF" ground="#30283A" shadowAt={shadowAt} shadowSize={shadowSize} />
        <Sky top="#4A5A98" horizon="#FFB890" glow="#FFD8A8" glowX={0.42} radius={800} clouds={0.45} cloudColor="#F0B098" />
        <Ocean deep="#1E2A40" crest="#6A6070" foam="#FFE4D8" rough={rough ?? 0.4} size={420} seg={220} gloss={0.9} />
      </>
    );
  if (mood === "summer")
    return (
      <>
        <Lights bg="#C8DCEC" fog={["#C8D8E6", 110, 700]} sun={3.0} keyPos={[30, 45, 30]} keyColor="#FFF4E0" hemi={0.95} sky="#BFD8FF" ground="#2A3A44" shadowAt={shadowAt} shadowSize={shadowSize} />
        <Sky top="#3E76C0" horizon="#D8E8F2" glow="#FFFBEA" glowX={0.6} radius={800} clouds={0.4} cloudColor="#FFFFFF" />
        <Ocean deep="#0E3446" crest="#2E6A78" foam="#F0F6F8" rough={rough ?? 0.5} size={420} seg={220} gloss={0.9} />
      </>
    );
  return (
    <>
      <Lights bg="#B8C8D6" fog={["#B8C4D0", 100, 650]} sun={2.6} keyPos={[30, 35, 40]} keyColor="#FFF0D8" hemi={0.9} sky="#BFCCE0" ground="#2A3238" shadowAt={shadowAt} shadowSize={shadowSize} />
      <Sky top="#5A7EA8" horizon="#D0DAE2" glow="#FFF6E0" glowX={0.55} radius={800} clouds={0.7} cloudColor="#F4F4F2" />
      <Ocean deep="#123038" crest="#3A5E66" foam="#EEF2F2" rough={rough ?? 0.65} size={420} seg={220} gloss={0.86} />
    </>
  );
};

/* ------------------------------ flags + props ------------------------------ */
const useDannebrog = () =>
  useCanvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = "#C8102E";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(80, 0, 28, 160);
    ctx.fillRect(0, 66, 256, 28);
  }, []);
const useSwedish = () =>
  useCanvasTexture(256, 160, (ctx) => {
    ctx.fillStyle = "#1E5AA8";
    ctx.fillRect(0, 0, 256, 160);
    ctx.fillStyle = "#F2C232";
    ctx.fillRect(80, 0, 30, 160);
    ctx.fillRect(0, 65, 256, 30);
  }, []);

/** A flag that ripples (rows of quads displaced along a travelling sine). */
export const Flag: React.FC<{ p: V3; w?: number; h?: number; kind?: "dk" | "se"; ry?: number; pole?: number }> = ({ p, w = 1.6, h = 1.0, kind = "dk", ry = 0, pole = 0 }) => {
  const frame = useCurrentFrame();
  const dk = useDannebrog();
  const se = useSwedish();
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 16, 4), [w, h]);
  useMemo(() => {
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + w / 2;
      pos.setZ(i, Math.sin(x * 3 - frame * 0.25) * 0.08 * x);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, frame, w]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {pole > 0 ? (
        <mesh position={[0, -pole / 2 + h / 2, 0]}>
          <cylinderGeometry args={[0.04, 0.05, pole, 6]} />
          <meshStandardMaterial color="#5A3A22" />
        </mesh>
      ) : null}
      <mesh geometry={geo} position={[w / 2, 0, 0]}>
        <meshStandardMaterial map={kind === "dk" ? dk : se} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
    </group>
  );
};

/** A two-metre Baltic sturgeon (body lathe with bony scutes). */
export const Sturgeon: React.FC<{ s?: number; bones?: boolean }> = ({ s = 1, bones = false }) => {
  const body = useMemo(() => {
    const pts = [[0, 0], [0.05, 0.1], [0.12, 0.35], [0.15, 0.8], [0.13, 1.3], [0.08, 1.7], [0.04, 1.95], [0, 2.05]].map(([r, y]) => new THREE.Vector2(r, y));
    const g = new THREE.LatheGeometry(pts, 18);
    g.rotateZ(-Math.PI / 2);
    g.translate(-1.0, 0, 0);
    g.scale(1, 0.8, 1);
    return g;
  }, []);
  if (bones)
    return (
      <group scale={s}>
        <mesh position={[0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 1.8, 6]} />
          <meshStandardMaterial color="#D8CCB0" roughness={0.8} />
        </mesh>
        {Array.from({ length: 13 }).map((_, i) => (
          <mesh key={i} position={[-0.85 + i * 0.14, 0.06, 0]} rotation={[0, 0, 0.2]}>
            <coneGeometry args={[0.03, 0.09, 4]} />
            <meshStandardMaterial color="#E2D6B8" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0.95, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.1, 0.3, 8]} />
          <meshStandardMaterial color="#D8CCB0" roughness={0.8} />
        </mesh>
      </group>
    );
  return (
    <group scale={s}>
      <mesh geometry={body} castShadow>
        <meshStandardMaterial color="#5A5E58" roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh geometry={body} scale={[1, 0.6, 0.98]} position={[0, -0.03, 0]}>
        <meshStandardMaterial color="#D8D2C2" roughness={0.6} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={i} position={[-0.8 + i * 0.14, 0.12 - Math.abs(i - 5) * 0.004, 0]}>
          <coneGeometry args={[0.025, 0.06, 4]} />
          <meshStandardMaterial color="#C8C2B0" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[-1.1, 0.05, 0]} rotation={[0, 0, 0.4]} scale={[1, 1, 0.2]}>
        <coneGeometry args={[0.22, 0.4, 3]} />
        <meshStandardMaterial color="#4A4E48" roughness={0.5} />
      </mesh>
      <mesh position={[1.05, -0.02, 0]} rotation={[0, 0, -Math.PI / 2 - 0.1]}>
        <coneGeometry args={[0.07, 0.3, 10]} />
        <meshStandardMaterial color="#5A5E58" roughness={0.45} />
      </mesh>
      {[-0.05, 0.05].map((z) => (
        <mesh key={z} position={[0.88, 0.04, z]}>
          <sphereGeometry args={[0.018, 8, 6]} />
          <meshStandardMaterial color="#141414" />
        </mesh>
      ))}
    </group>
  );
};

/** The Gribshunden figurehead: a dog/dragon-like sea monster with lion ears and a crocodilian jaw. */
export const GriffinHead: React.FC<{ s?: number; wood?: string }> = ({ s = 1, wood = "#7A5030" }) => {
  const m = <meshStandardMaterial color={wood} roughness={0.75} />;
  return (
    <group scale={s}>
      <mesh scale={[1.3, 0.9, 0.85]}>
        <sphereGeometry args={[0.5, 20, 14]} />
        {m}
      </mesh>
      {/* long crocodilian snout, upper and lower jaw, teeth */}
      <mesh position={[0.75, 0.05, 0]} scale={[1.6, 0.32, 0.5]}>
        <sphereGeometry args={[0.4, 18, 12]} />
        {m}
      </mesh>
      <mesh position={[0.7, -0.25, 0]} rotation={[0, 0, -0.28]} scale={[1.5, 0.22, 0.45]}>
        <sphereGeometry args={[0.4, 18, 12]} />
        {m}
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => [-1, 1].map((sd) => (
        <mesh key={`${i}${sd}`} position={[0.4 + i * 0.12, -0.07, sd * 0.15]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.025, 0.08, 4]} />
          <meshStandardMaterial color="#E8DCC0" roughness={0.6} />
        </mesh>
      )))}
      {/* lion ears, brow ridges, deep eyes, mane curls */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[-0.15, 0.48, sd * 0.28]} rotation={[sd * 0.3, 0, -0.2]} scale={[0.6, 1, 0.35]}>
            <coneGeometry args={[0.16, 0.36, 10]} />
            {m}
          </mesh>
          <mesh position={[0.25, 0.25, sd * 0.24]} scale={[1.2, 0.5, 0.6]}>
            <sphereGeometry args={[0.13, 12, 10]} />
            {m}
          </mesh>
          <mesh position={[0.3, 0.2, sd * 0.33]}>
            <sphereGeometry args={[0.055, 10, 8]} />
            <meshStandardMaterial color="#1A120C" roughness={0.4} />
          </mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[-0.42 - k * 0.08, 0.15 - k * 0.18, sd * 0.32]}>
              <torusGeometry args={[0.1, 0.035, 6, 14]} />
              {m}
            </mesh>
          ))}
        </group>
      ))}
      {[0.82, 1.0].map((x) => [-1, 1].map((sd) => (
        <mesh key={`${x}${sd}`} position={[x + 0.2, 0.1, sd * 0.08]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshStandardMaterial color="#1A120C" />
        </mesh>
      )))}
    </group>
  );
};

let flameTex: THREE.CanvasTexture | null = null;
const getFlameTex = () => {
  if (flameTex) return flameTex;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 92, 2, 32, 80, 60);
  g.addColorStop(0, "rgba(255,255,220,1)");
  g.addColorStop(0.25, "rgba(255,200,90,0.9)");
  g.addColorStop(0.6, "rgba(255,110,30,0.45)");
  g.addColorStop(1, "rgba(200,40,10,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(32, 2); ctx.bezierCurveTo(58, 50, 64, 100, 32, 126); ctx.bezierCurveTo(0, 100, 6, 50, 32, 2);
  ctx.fill();
  flameTex = new THREE.CanvasTexture(c);
  return flameTex;
};

/** Fire: many additive, flickering flame sprites (always facing camera) + warm light. */
export const Flames: React.FC<{ p: V3; s?: number; n?: number; seed?: number }> = ({ p, s = 1, n = 14, seed = 1 }) => {
  const frame = useCurrentFrame();
  const tex = getFlameTex();
  const fl = useMemo(() => { const r = rng(seed); return Array.from({ length: n * 2 }, () => [(r() - 0.5) * 2.2, (r() - 0.5) * 1.4, 0.5 + r() * 0.9, r() * 6, r()] as const); }, [n, seed]);
  return (
    <group position={p} scale={s}>
      {fl.map(([x, z, h, ph, c], i) => {
        const life = ((frame / 30) * (1.2 + c) + ph) % 1;
        const k = 0.8 + 0.3 * Math.sin(frame * 0.7 + ph * 4);
        return (
          <sprite key={i} position={[x * (1 - life * 0.4), h * 0.4 + life * h * 1.2, z]} scale={[0.7 * h * k * (1 - life * 0.5), 1.4 * h * k * (1 - life * 0.3), 1]}>
            <spriteMaterial map={tex} color={c < 0.33 ? "#FFE6A0" : c < 0.66 ? "#FFB060" : "#FF7A30"} transparent opacity={0.9 * (1 - life)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        );
      })}
      <pointLight position={[0, 1, 0]} color="#FF8A30" intensity={60 * (0.85 + 0.15 * Math.sin(frame * 0.9))} distance={40} decay={1.4} />
    </group>
  );
};

export const Smoke: React.FC<{ p: V3; s?: number; n?: number; color?: string; drift?: number }> = ({ p, s = 1, n = 16, color = "#3A3634", drift = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <group position={p} scale={s}>
      {Array.from({ length: n }).map((_, i) => {
        const t = ((frame / 30) * 0.35 + i / n) % 1;
        return (
          <mesh key={i} position={[t * 6 * drift + Math.sin(i) * 0.6, t * 10, Math.cos(i * 1.7) * 0.8]}>
            <sphereGeometry args={[0.8 + t * 2.6, 10, 8]} />
            <meshStandardMaterial color={color} transparent opacity={0.5 * (1 - t)} depthWrite={false} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
};

let puffTex: THREE.CanvasTexture | null = null;
const getPuffTex = () => {
  if (puffTex) return puffTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const r = rng(2);
  for (let i = 0; i < 14; i++) {
    const x = 34 + r() * 60, y = 34 + r() * 60, rr = 20 + r() * 30;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rr);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  }
  puffTex = new THREE.CanvasTexture(c);
  return puffTex;
};

/** Explosion: flash, billowing fireball puffs that turn to smoke, flying burning planks. */
export const Explosion: React.FC<{ p: V3; at: number; s?: number }> = ({ p, at, s = 1 }) => {
  const frame = useCurrentFrame();
  const t = (frame - at) / 30;
  const deb = useMemo(() => { const r = rng(4); return Array.from({ length: 40 }, () => [(r() - 0.5) * 2, 0.5 + r() * 1.2, (r() - 0.5) * 2, r() * 6, 0.2 + r() * 0.6] as const); }, []);
  const puffs = useMemo(() => { const r = rng(8); return Array.from({ length: 26 }, () => [(r() - 0.5) * 2, r() * 1.4, (r() - 0.5) * 2, 1.6 + r() * 2.4, r()] as const); }, []);
  if (t < 0) return null;
  return (
    <group position={p} scale={s}>
      {t < 0.5 ? <pointLight position={[0, 4, 3]} color="#FFB060" intensity={800 * (1 - t / 0.5)} distance={160} /> : null}
      {puffs.map(([dx, dy, dz, sz, ph], i) => {
        const g = Math.min(1, t / (0.35 + ph * 0.3));
        const col = t < 0.2 ? "#FFF0B0" : t < 0.6 + ph * 0.4 ? (i % 2 ? "#FF9A30" : "#FF6A1A") : "#3A3230";
        const fire = t < 0.6 + ph * 0.4;
        return (
          <sprite key={i} position={[dx * g * 5, 3 + dy * g * 6 + t * 2, dz * g * 5]} scale={[sz * (0.6 + g * 2.2), sz * (0.6 + g * 2.2), 1]}>
            <spriteMaterial map={getPuffTex()} color={col} transparent opacity={Math.max(0, (fire ? 1.0 : 0.7) - t * 0.45)} blending={fire ? THREE.AdditiveBlending : THREE.NormalBlending} depthWrite={false} />
          </sprite>
        );
      })}
      {deb.map(([x, y, z, rot, sz], i) => (
        <mesh key={i} position={[x * t * 14, 3 + y * t * 20 - 9.8 * t * t * 1.4, z * t * 14]} rotation={[rot + t * 8, rot * 2 + t * 5, 0]}>
          <boxGeometry args={[sz, 0.08, sz * 0.25]} />
          <meshStandardMaterial color="#3A2416" emissive="#FF6A20" emissiveIntensity={Math.max(0, 1.5 - t)} />
        </mesh>
      ))}
      {t > 0.3 ? <Smoke p={[0, 5, 0]} s={1.6} n={18} /> : null}
    </group>
  );
};

/* ------------------------------ great cabin ------------------------------ */
const useMapSweden = () =>
  useCanvasTexture(768, 512, (ctx) => {
    ctx.fillStyle = "#E8D8B0";
    ctx.fillRect(0, 0, 768, 512);
    ctx.fillStyle = "#A8C0C8";
    ctx.fillRect(0, 0, 768, 512);
    ctx.fillStyle = "#D8C090";
    ctx.beginPath(); // Scandinavia, schematic
    ctx.moveTo(300, 40); ctx.bezierCurveTo(420, 60, 470, 200, 430, 300); ctx.bezierCurveTo(410, 380, 380, 450, 330, 470);
    ctx.bezierCurveTo(300, 420, 290, 360, 300, 300); ctx.bezierCurveTo(250, 250, 200, 160, 300, 40);
    ctx.fill();
    ctx.beginPath(); ctx.moveTo(220, 460); ctx.lineTo(270, 440); ctx.lineTo(290, 500); ctx.lineTo(210, 510); ctx.fill();
    ctx.strokeStyle = "#7A5A30"; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#5A3A1E";
    ctx.font = "bold 44px Georgia, serif";
    ctx.fillText("SVERIGE", 300, 240);
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText("DANMARK", 120, 480);
    ctx.fillText("Kalmar", 440, 420);
    ctx.fillStyle = "#C8102E";
    ctx.beginPath(); ctx.arc(420, 410, 9, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#C8102E"; ctx.setLineDash([10, 8]); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(260, 470); ctx.quadraticCurveTo(360, 500, 420, 410); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "#5A3A1E"; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 760, 504);
  }, []);

export const GreatCabin: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 1, 0] }) => {
  const frame = useCurrentFrame();
  const planks = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(3);
    for (let i = 0; i < 16; i++) { const v = 70 + r() * 30; ctx.fillStyle = `rgb(${v + 40},${v + 14},${v - 10})`; ctx.fillRect(0, i * 32, 512, 31); ctx.fillStyle = "rgba(20,10,4,0.6)"; ctx.fillRect(0, i * 32 + 31, 512, 1); }
  }, []);
  const pl = useRepeat(planks, 3, 2);
  const map = useMapSweden();
  return (
    <>
      <Lights bg="#1A120C" sun={1.0} keyPos={[-4, 3, 0]} keyColor="#FFD8A0" hemi={0.45} sky="#FFE0B0" ground="#2A1A10" shadowAt={shadowAt} shadowSize={4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial map={pl} roughness={0.8} />
      </mesh>
      {[[0, -3, 0], [-3, 0, Math.PI / 2], [3, 0, -Math.PI / 2]].map(([x, z, ry], i) => (
        <mesh key={i} position={[x, 1.4, z]} rotation={[0, ry, 0]} receiveShadow>
          <planeGeometry args={[6, 2.8]} />
          <meshStandardMaterial map={pl} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 2.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial map={pl} roughness={0.85} />
      </mesh>
      {/* deck beams overhead and knees */}
      {[-2, -0.7, 0.6, 1.9].map((z) => <Box key={z} p={[0, 2.68, z]} s={[6, 0.22, 0.26]} c="#4A2E18" rough={0.7} />)}
      {/* stern windows: leaded glass with the sea beyond */}
      {[-1.6, 0, 1.6].map((x) => (
        <group key={x} position={[x, 1.6, -2.98]}>
          <mesh>
            <planeGeometry args={[1.1, 1.0]} />
            <meshBasicMaterial color="#8AB0C8" toneMapped={false} />
          </mesh>
          {[-0.37, 0, 0.37].map((gx) => <Box key={gx} p={[gx, 0, 0.02]} s={[0.03, 1.0, 0.02]} c="#2A2A2A" />)}
          {[-0.25, 0.25].map((gy) => <Box key={gy} p={[0, gy, 0.02]} s={[1.1, 0.03, 0.02]} c="#2A2A2A" />)}
          <Box p={[0, 0, 0.03]} s={[1.2, 1.1, 0.04]} c="#3A2414" />
          <Beam from={[0, 0, 0.1]} dir={[0, -0.5, 1]} len={4} w={0.9} h={0.8} opacity={0.08} color="#FFF2D8" />
        </group>
      ))}
      {/* table: map of Sweden, the sturgeon on a platter, spices, candles, a purse of silver */}
      <group position={[0, 0, 0.2]}>
        <Box p={[0, 0.78, 0]} s={[2.6, 0.08, 1.4]} c="#5A3A1E" rough={0.5} />
        {[[-1.1, -0.55], [1.1, -0.55], [-1.1, 0.55], [1.1, 0.55]].map(([x, z], i) => <Box key={i} p={[x, 0.38, z]} s={[0.12, 0.76, 0.12]} c="#4A2E18" />)}
        <mesh position={[-0.5, 0.825, 0.1]} rotation={[-Math.PI / 2, 0, 0.08]}>
          <planeGeometry args={[1.2, 0.8]} />
          <meshStandardMaterial map={map} roughness={0.9} />
        </mesh>
        <group position={[0.65, 0.84, -0.05]}>
          <mesh scale={[1, 0.08, 0.5]}>
            <cylinderGeometry args={[0.6, 0.6, 0.2, 28]} />
            <meshStandardMaterial color="#C8CCD0" metalness={0.7} roughness={0.3} />
          </mesh>
          <group position={[0, 0.07, 0]} rotation={[0, 0.2, 0]}>
            <Sturgeon s={0.5} />
          </group>
        </group>
        {[[0.15, 0.45, "#E8A020"], [0.35, 0.5, "#5A2A14"], [0.55, 0.47, "#C83A1E"]].map(([x, z, c], i) => (
          <group key={i} position={[x as number, 0.82, z as number]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.06, 0.07, 0.12, 12]} />
              <meshStandardMaterial color="#E8E4DA" transparent opacity={0.55} roughness={0.1} />
            </mesh>
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.055, 0.06, 0.08, 12]} />
              <meshStandardMaterial color={c as string} roughness={0.9} />
            </mesh>
          </group>
        ))}
        {[-1.05, 1.05].map((x) => (
          <group key={x} position={[x, 0.82, -0.45]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 0.12, 10]} />
              <meshStandardMaterial color="#C9963E" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.025, 0.025, 0.18, 8]} />
              <meshStandardMaterial color="#F4EEDC" />
            </mesh>
            <mesh position={[0, 0.33 + Math.sin(frame * 0.5 + x) * 0.005, 0]} scale={[1, 1.6, 1]}>
              <sphereGeometry args={[0.022, 8, 6]} />
              <meshBasicMaterial color="#FFD070" />
            </mesh>
            <pointLight position={[0, 0.4, 0]} color="#FFB060" intensity={2.4} distance={4} />
          </group>
        ))}
        <mesh position={[-1.0, 0.88, 0.45]}>
          <sphereGeometry args={[0.1, 12, 10]} />
          <meshStandardMaterial color="#6A4A2E" roughness={0.8} />
        </mesh>
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} position={[-0.85 + i * 0.05, 0.825, 0.55 - (i % 2) * 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.025, 14]} />
            <meshStandardMaterial color="#D8D8DC" metalness={0.9} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* sea chest and a gun lashed by the wall */}
      <group position={[-2.3, 0, 1.4]} rotation={[0, 0.4, 0]}>
        <Box p={[0, 0.3, 0]} s={[1.0, 0.6, 0.6]} c="#5A3A22" rough={0.6} />
        <Box p={[0, 0.3, 0]} s={[1.02, 0.06, 0.62]} c="#2A2A2A" metal={0.6} />
      </group>
      <group position={[2.3, 0, -1.6]} rotation={[0, -Math.PI / 2, 0]}>
        <Box p={[0, 0.2, 0]} s={[0.5, 0.25, 1.2]} c="#4A2E18" />
        <mesh position={[0, 0.45, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.16, 1.4, 12]} />
          <meshStandardMaterial color="#2A2A2E" metalness={0.6} roughness={0.4} />
        </mesh>
      </group>
    </>
  );
};

/* sail used on the deck set */
const useSail = () =>
  useCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#EDE2C8";
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) { ctx.fillStyle = "rgba(120,100,70,0.18)"; ctx.fillRect(x, 0, 2, 256); }
    ctx.fillStyle = "#C8102E";
    ctx.fillRect(108, 30, 40, 196);
    ctx.fillRect(40, 100, 176, 40);
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(118, 40, 20, 176);
    ctx.fillRect(50, 110, 156, 20);
  }, []);
const Sail: React.FC<{ p: V3; w: number; h: number; tex: THREE.Texture; bow?: number }> = ({ p, w, h, tex, bow = 0.6 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 12, 10);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) / (w / 2), y = pos.getY(i) / (h / 2);
      pos.setZ(i, bow * (1 - x * x) * (1 - 0.6 * y * y));
    }
    g.computeVertexNormals();
    return g;
  }, [w, h, bow]);
  return (
    <mesh geometry={geo} position={p} castShadow>
      <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.9} />
    </mesh>
  );
};

/* ------------------------------ carrack deck ------------------------------ */
export const CarrackDeck: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 0, 0] }) => {
  const frame = useCurrentFrame();
  const planks = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(8);
    for (let i = 0; i < 16; i++) { const v = 150 + r() * 30; ctx.fillStyle = `rgb(${v},${v - 34},${v - 76})`; ctx.fillRect(0, i * 32, 512, 32); ctx.fillStyle = "#2A1E16"; ctx.fillRect(0, i * 32, 512, 3); ctx.fillRect((i * 197) % 512, i * 32, 3, 32); }
  }, []);
  const pl = useRepeat(planks, 4, 3);
  const sail = useSail();
  return (
    <>
      <BalticMood mood="summer" shadowAt={shadowAt} shadowSize={8} />
      <group position={[0, 4, 0]} rotation={[Math.sin(frame * 0.04) * 0.015, 0, Math.sin(frame * 0.05) * 0.02]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[14, 8]} />
          <meshStandardMaterial map={pl} roughness={0.8} />
        </mesh>
        <Box p={[0, -0.62, 0]} s={[14, 1.2, 8]} c="#3A2414" />
        {/* bulwarks */}
        {[-1, 1].map((sd) => <Box key={sd} p={[0, 0.5, sd * 3.9]} s={[14, 1.0, 0.2]} c="#6A4626" rough={0.8} />)}
        {/* guns on their wooden beds */}
        {[-4.5, -1.5, 1.5, 4.5].map((x) => (
          <group key={x} position={[x, 0, 3.0]}>
            <Box p={[0, 0.2, 0]} s={[0.5, 0.4, 1.6]} c="#5A3A1E" />
            <mesh position={[0, 0.5, 0.3]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.13, 0.18, 1.8, 12]} />
              <meshStandardMaterial color="#2A2A2E" metalness={0.6} roughness={0.4} />
            </mesh>
            {[-0.5, 0, 0.5].map((z) => (
              <mesh key={z} position={[0, 0.5, 0.3 + z]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.19, 0.03, 6, 14]} />
                <meshStandardMaterial color="#3A3A3E" metalness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
        {/* barrels, a cask of saffron, coiled rope, the mainmast */}
        {[[-5.5, -2.6], [-4.9, -2.9], [-5.2, -2.1], [5.6, -2.8]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.42, z]} castShadow>
            <cylinderGeometry args={[0.32, 0.28, 0.84, 14]} />
            <meshStandardMaterial color="#7A5030" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[3.4, 0.05, -2.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.4, 0.08, 8, 24]} />
          <meshStandardMaterial color="#B8925A" roughness={0.9} />
        </mesh>
        <mesh position={[0, 6, -1]} castShadow>
          <cylinderGeometry args={[0.3, 0.4, 12, 12]} />
          <meshStandardMaterial color="#6A4626" roughness={0.75} />
        </mesh>
        <Sail p={[0, 8.5, -0.6]} w={9} h={6} tex={sail} bow={1.0} />
        <Flag p={[0, 12.2, -1]} w={2.4} h={0.8} kind="dk" />
      </group>
    </>
  );
};

/* --------------------------- the Swedish shore at night --------------------------- */
export const Pine: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 1.5, 0]}>
      <cylinderGeometry args={[0.12, 0.2, 3, 6]} />
      <meshStandardMaterial color="#3A2A1E" roughness={0.9} />
    </mesh>
    {[0, 1, 2, 3].map((k) => (
      <mesh key={k} position={[0, 2.4 + k * 1.2, 0]} castShadow>
        <coneGeometry args={[1.6 - k * 0.32, 2.0, 8]} />
        <meshStandardMaterial color="#1E3A26" roughness={0.9} />
      </mesh>
    ))}
  </group>
);

export const Shore: React.FC<{ fire?: boolean }> = ({ fire = true }) => {
  const rocks = useMemo(() => { const r = rng(9); return Array.from({ length: 18 }, () => [(r() - 0.5) * 30, (r() - 0.3) * 6, 0.6 + r() * 1.8, r() * 6] as const); }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 10]} receiveShadow>
        <planeGeometry args={[80, 24]} />
        <meshStandardMaterial color="#3A3A30" roughness={1} />
      </mesh>
      {rocks.map(([x, z, s, r], i) => (
        <mesh key={i} position={[x, 0.2, z + 1]} scale={[s, s * 0.55, s * 0.8]} rotation={[0, r, 0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#5A5A54" roughness={0.95} flatShading />
        </mesh>
      ))}
      {Array.from({ length: 14 }).map((_, i) => <Pine key={i} p={[-24 + i * 3.6, 0.3, 14 + (i % 3) * 2]} s={1.2 + (i % 4) * 0.2} />)}
      {/* tents of the royal party */}
      {[[-6, 8], [5, 9]].map(([x, z], i) => (
        <group key={i} position={[x, 0.3, z]}>
          <mesh position={[0, 1.2, 0]}>
            <coneGeometry args={[1.8, 2.4, 10]} />
            <meshStandardMaterial color={i ? "#C8B48A" : "#B8282E"} roughness={0.9} />
          </mesh>
          <Flag p={[0, 2.8, 0]} w={0.8} h={0.5} kind="dk" />
        </group>
      ))}
      {fire ? (
        <group position={[0.5, 0.3, 5]}>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} position={[0, 0.08, 0]} rotation={[0, (k * Math.PI) / 5, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.06, 1.0, 6]} />
              <meshStandardMaterial color="#2A1A10" />
            </mesh>
          ))}
          <Flames p={[0, 0.05, 0]} s={0.45} n={10} seed={3} />
        </group>
      ) : null}
    </group>
  );
};

/* ------------------------------ barrels ------------------------------ */
const useStaves = (base: string, seed: number) =>
  useCanvasTexture(256, 256, (ctx) => {
    const r = rng(seed);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const n = 16;
    for (let i = 0; i < n; i++) {
      const x = (i * 256) / n;
      ctx.fillStyle = shadeHex(base, (r() - 0.5) * 0.22);
      ctx.fillRect(x, 0, 256 / n, 256);
      for (let k = 0; k < 7; k++) {
        ctx.strokeStyle = `rgba(30,18,8,${0.08 + r() * 0.12})`;
        ctx.lineWidth = 1;
        const gx = x + 2 + r() * (256 / n - 4);
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.bezierCurveTo(gx + 2, 80, gx - 2, 170, gx + 1, 256); ctx.stroke();
      }
      ctx.fillStyle = "rgba(20,12,6,0.55)";
      ctx.fillRect(x, 0, 1.6, 256);
    }
  }, [base, seed]);
const shadeHex = (hex: string, k: number) => {
  const c = new THREE.Color(hex);
  const t = k < 0 ? 0 : 1;
  c.lerp(new THREE.Color(t, t, t), Math.abs(k));
  return "#" + c.getHexString();
};
/** A coopered barrel: bulging staves (lathe), iron hoops, lids. `open` leaves the top end open. */
export const Barrel: React.FC<{ p: V3; r?: V3; s?: number; open?: boolean; wood?: string; iron?: string; seed?: number }> = ({ p, r = [0, 0, 0], s = 1, open = false, wood = "#8A5E36", iron = "#3A3634", seed = 3 }) => {
  const tex = useStaves(wood, seed);
  const H = 0.9, R = 0.34;
  const rad = (v: number) => R * (0.8 + 0.2 * Math.sin(Math.PI * v));
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) { const v = i / 16; pts.push(new THREE.Vector2(rad(v), (v - 0.5) * H)); }
    return new THREE.LatheGeometry(pts, 32);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={tex} roughness={0.8} side={open ? THREE.DoubleSide : THREE.FrontSide} />
      </mesh>
      {[0.07, 0.25, 0.75, 0.93].map((v, i) => (
        <mesh key={i} position={[0, (v - 0.5) * H, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[rad(v) + 0.006, 0.014, 6, 36]} />
          <meshStandardMaterial color={iron} roughness={0.55} metalness={0.6} />
        </mesh>
      ))}
      {[-1, open ? null : 1].filter((k) => k !== null).map((k) => (
        <mesh key={String(k)} position={[0, (k as number) * (H / 2 - 0.035), 0]} rotation={[(k as number) * -Math.PI / 2, 0, 0]}>
          <circleGeometry args={[rad(0) - 0.012, 28]} />
          <meshStandardMaterial map={tex} color="#B89070" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------ Kalmar castle ------------------------------ */
type Item = [number, number, number, number];
const Inst: React.FC<{ items: Item[]; size: V3; material: THREE.Material }> = ({ items, size, material }) => {
  const geo = useMemo(() => new THREE.BoxGeometry(...size), [size]);
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, material, items.length);
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    items.forEach(([x, y, z, ry], i) => { q.setFromAxisAngle(up, ry); mat.compose(new THREE.Vector3(x, y, z), q, one); m.setMatrixAt(i, mat); });
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [geo, material, items]);
  return <primitive object={mesh} />;
};
/** merlons along a straight wall top from (x0,z0) to (x1,z1), with the outward yaw ry */
const merlonRow = (x0: number, z0: number, x1: number, z1: number, y: number, step = 1.0): Item[] => {
  const L = Math.hypot(x1 - x0, z1 - z0);
  const n = Math.floor(L / step);
  const ry = Math.atan2(z1 - z0, x1 - x0);
  return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t, -ry] as Item; });
};
const KTower: React.FC<{ p: [number, number]; y0: number; R?: number; H?: number; wall: THREE.Material; copper: THREE.Material; face?: number }> = ({ p, y0, R = 2.5, H = 12, wall, copper, face = 0 }) => (
  <group position={[p[0], y0, p[1]]}>
    <mesh position={[0, H / 2, 0]} material={wall} castShadow receiveShadow>
      <cylinderGeometry args={[R, R * 1.08, H, 32]} />
    </mesh>
    {/* batter at the foot + corbelled parapet */}
    <mesh position={[0, 0.6, 0]} material={wall} castShadow>
      <cylinderGeometry args={[R * 1.1, R * 1.22, 1.2, 32]} />
    </mesh>
    <mesh position={[0, H - 0.2, 0]} material={wall} castShadow>
      <cylinderGeometry args={[R * 1.12, R * 1.0, 0.7, 32]} />
    </mesh>
    <mesh position={[0, H + 0.25, 0]} castShadow>
      <cylinderGeometry args={[R * 1.02, R * 1.02, 0.5, 32]} />
      <meshStandardMaterial color="#6A5E4E" roughness={0.9} />
    </mesh>
    <mesh position={[0, H + 0.5 + 3.6, 0]} material={copper} castShadow>
      <coneGeometry args={[R * 1.08, 7.2, 32]} />
    </mesh>
    <mesh position={[0, H + 8.4, 0]} material={copper}>
      <sphereGeometry args={[0.22, 12, 10]} />
    </mesh>
    <mesh position={[0, H + 9.0, 0]}>
      <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
      <meshStandardMaterial color="#C8A04A" metalness={0.8} roughness={0.3} />
    </mesh>
    {/* slit windows facing the harbour */}
    {[0.35, 0.6, 0.82].map((v, i) =>
      [-0.5, 0.15, 0.8].map((da, j) => {
        const a = face + da + i * 0.2;
        return (
          <mesh key={`${i}-${j}`} position={[Math.sin(a) * (R + 0.01), H * v, Math.cos(a) * (R + 0.01)]} rotation={[0, a, 0]}>
            <planeGeometry args={[0.32, 0.9]} />
            <meshStandardMaterial color="#1A140E" roughness={1} />
          </mesh>
        );
      }),
    )}
  </group>
);

/** Kalmar castle on its island (front faces +z), with a harbour quay in front where Hans's fleet should be. */
export const Kalmar: React.FC<{ p?: V3 }> = ({ p = [0, 0, -34] }) => {
  const wall = useStone({ base: "#C2B496", rows: 6, seed: 51, vary: 0.18 }, 2.2);
  const rock = useStone({ base: "#6E6A60", rows: 3, seed: 52, vary: 0.3 }, 3.0, 0.95);
  const copper = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5E9080", roughness: 0.55, metalness: 0.35 }), []);
  const slate = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3E4246", roughness: 0.7, metalness: 0.15 }), []);
  const plaster = useMemo(() => new THREE.MeshStandardMaterial({ color: "#E2D6BE", roughness: 0.9 }), []);
  const Y0 = 1.1, W = 11, D = 9, WH = 7;
  const merlons = useMemo(
    () => [
      ...merlonRow(-W + 2.4, D + 0.55, -3.0, D + 0.55, Y0 + WH + 0.35),
      ...merlonRow(3.0, D + 0.55, W - 2.4, D + 0.55, Y0 + WH + 0.35),
      ...merlonRow(W + 0.55, D - 2.4, W + 0.55, -D + 2.4, Y0 + WH + 0.35),
      ...merlonRow(-W - 0.55, D - 2.4, -W - 0.55, -D + 2.4, Y0 + WH + 0.35),
      ...merlonRow(-W + 2.4, -D - 0.55, W - 2.4, -D - 0.55, Y0 + WH + 0.35),
      ...merlonRow(-2.6, D + 2.75, 2.6, D + 2.75, Y0 + 13.35, 0.9),
    ],
    [],
  );
  const boulders = useMemo(() => { const r = rng(77); return Array.from({ length: 26 }, (_, i) => [-16 + (i / 25) * 32 + (r() - 0.5), 0.2, 13.4 + (r() - 0.5) * 1.6, 0.5 + r() * 0.9, r() * 6] as const); }, []);
  return (
    <group position={p}>
      {/* the island: rock plinth, boulders at the waterline, a grassy berm */}
      <mesh position={[0, -0.5, 0]} material={rock} receiveShadow castShadow>
        <boxGeometry args={[34, 3.2, 28]} />
      </mesh>
      <mesh position={[0, Y0 + 0.05, 0]} receiveShadow>
        <boxGeometry args={[33, 0.1, 27]} />
        <meshStandardMaterial color="#6E8A4A" roughness={1} />
      </mesh>
      {boulders.map(([x, y, z, s, rr], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[rr, rr * 0.7, 0]} scale={[s * 1.3, s * 0.7, s]} material={rock} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
      {/* curtain walls */}
      <mesh position={[0, Y0 + WH / 2, D]} material={wall} castShadow receiveShadow>
        <boxGeometry args={[2 * W, WH, 1.6]} />
      </mesh>
      <mesh position={[0, Y0 + WH / 2, -D]} material={wall} castShadow receiveShadow>
        <boxGeometry args={[2 * W, WH, 1.6]} />
      </mesh>
      {[-W, W].map((x) => (
        <mesh key={x} position={[x, Y0 + WH / 2, 0]} material={wall} castShadow receiveShadow>
          <boxGeometry args={[1.6, WH, 2 * D]} />
        </mesh>
      ))}
      {/* string course under the battlements */}
      <mesh position={[0, Y0 + WH - 0.15, D + 0.1]} material={wall}>
        <boxGeometry args={[2 * W, 0.35, 1.9]} />
      </mesh>
      <Inst items={merlons} size={[0.55, 0.7, 0.45]} material={wall} />
      {/* arrow slits in the front wall */}
      {[-8.5, -6.5, -4.5, 4.5, 6.5, 8.5].map((x) => (
        <mesh key={x} position={[x, Y0 + 4.6, D + 0.81]}>
          <planeGeometry args={[0.18, 1.0]} />
          <meshStandardMaterial color="#1A140E" />
        </mesh>
      ))}
      {/* inner ranges with steep roofs, seen over the walls */}
      <group position={[0, Y0, -5.2]}>
        <mesh position={[0, 5.5, 0]} material={plaster} castShadow receiveShadow>
          <boxGeometry args={[17, 11, 5.6]} />
        </mesh>
        <mesh position={[0, 11 + 1.65, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} material={slate} castShadow>
          <cylinderGeometry args={[3.3, 3.3, 17.2, 3, 1]} />
        </mesh>
        {[-6, -3, 0, 3, 6].map((x) =>
          [7.2, 9.4].map((y) => (
            <mesh key={`${x}-${y}`} position={[x, y, 2.81]}>
              <planeGeometry args={[0.8, 1.2]} />
              <meshStandardMaterial color="#2A2A30" roughness={0.3} metalness={0.4} />
            </mesh>
          )),
        )}
        {[-5, 0, 5].map((x) => (
          <group key={x} position={[x, 12.4, 2.2]}>
            <mesh rotation={[0, Math.PI / 4, 0]} material={slate}>
              <coneGeometry args={[0.9, 1.6, 4]} />
            </mesh>
          </group>
        ))}
      </group>
      <group position={[-7.4, Y0, 1]}>
        <mesh position={[0, 4.5, 0]} material={plaster} castShadow receiveShadow>
          <boxGeometry args={[4.6, 9, 11]} />
        </mesh>
        <mesh position={[0, 9 + 1.35, 0]} rotation={[-Math.PI / 2, 0, 0]} material={slate} castShadow>
          <cylinderGeometry args={[2.7, 2.7, 11.2, 3, 1]} />
        </mesh>
      </group>
      {/* corner towers with copper spires */}
      <KTower p={[-W, D]} y0={Y0} wall={wall} copper={copper} face={0.3} />
      <KTower p={[W, D]} y0={Y0} wall={wall} copper={copper} face={-0.3} />
      <KTower p={[-W, -D]} y0={Y0} R={2.3} H={13} wall={wall} copper={copper} />
      <KTower p={[W, -D]} y0={Y0} R={2.3} H={13} wall={wall} copper={copper} />
      {/* the gate tower */}
      <group position={[0, Y0, D + 1.4]}>
        <mesh position={[0, 6.5, 0]} material={wall} castShadow receiveShadow>
          <boxGeometry args={[5.2, 13, 3.2]} />
        </mesh>
        <mesh position={[0, 2.1, 1.61]}>
          <planeGeometry args={[2.4, 4.2]} />
          <meshStandardMaterial color="#1E160E" />
        </mesh>
        <mesh position={[0, 4.2, 1.61]}>
          <circleGeometry args={[1.2, 24, 0, Math.PI]} />
          <meshStandardMaterial color="#1E160E" />
        </mesh>
        <mesh position={[0, 4.35, 1.62]}>
          <ringGeometry args={[1.2, 1.55, 24, 1, 0, Math.PI]} />
          <meshStandardMaterial color="#9A8C72" roughness={0.9} />
        </mesh>
        {[[-1.2, 8.6], [1.2, 8.6], [0, 10.8]].map(([x, y], i) => (
          <mesh key={i} position={[x, y, 1.61]}>
            <planeGeometry args={[0.6, 1.1]} />
            <meshStandardMaterial color="#1A140E" />
          </mesh>
        ))}
        <mesh position={[0, 13 + 0.15, 0]} material={wall}>
          <boxGeometry args={[5.6, 0.3, 3.6]} />
        </mesh>
        <mesh position={[0, 13 + 3.2, -0.2]} rotation={[0, Math.PI / 4, 0]} material={copper} castShadow>
          <coneGeometry args={[2.6, 5.6, 4]} />
        </mesh>
        <mesh position={[0, 13 + 6.4, -0.2]} material={copper}>
          <cylinderGeometry args={[0.35, 0.5, 1.2, 8]} />
        </mesh>
        <Flag p={[0, 13 + 9.0, -0.2]} w={2.2} h={1.4} kind="se" pole={2.6} />
      </group>
      {/* the bridge from the gate to the quay */}
      <group position={[0, 0, D + 3.0]}>
        <mesh position={[0, Y0 - 0.25, 4.5]} rotation={[0.07, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.0, 0.25, 9.4]} />
          <meshStandardMaterial color="#6A4A2E" roughness={0.9} />
        </mesh>
        {[-1.45, 1.45].map((x) => (
          <group key={x}>
            <mesh position={[x, Y0 + 0.35, 4.5]} rotation={[0.07, 0, 0]}>
              <boxGeometry args={[0.1, 0.1, 9.4]} />
              <meshStandardMaterial color="#4A3220" />
            </mesh>
            {[0.5, 2.5, 4.5, 6.5, 8.5].map((z) => (
              <mesh key={z} position={[x, (Y0 - 0.6 * (z / 9)) / 2, z]}>
                <cylinderGeometry args={[0.1, 0.12, Y0 + 1.4, 8]} />
                <meshStandardMaterial color="#3E2A1A" roughness={1} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};

const useCobbles = () =>
  useCanvasTexture(512, 512, (ctx) => {
    const r = rng(19);
    ctx.fillStyle = "#4E4A42";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 22)
      for (let x = (y / 22) % 2 ? 11 : 0; x < 520; x += 24) {
        const v = 120 + r() * 60;
        const g = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 13);
        g.addColorStop(0, `rgb(${v + 30},${v + 26},${v + 18})`);
        g.addColorStop(1, `rgb(${v - 30},${v - 32},${v - 38})`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(x + (r() - 0.5) * 3, y + (r() - 0.5) * 3, 10.5 + r() * 1.5, 9 + r() * 1.5, r() * 3, 0, Math.PI * 2); ctx.fill();
      }
  }, []);

/** The stone harbour quay in front of Kalmar: cobbles, coping, bollards, barrels, crates, a moored rowboat. */
export const KalmarQuay: React.FC<{ q?: number }> = ({ q = 0.45 }) => {
  const cob = useCobbles();
  const cb = useRepeat(cob, 9, 10);
  const side = useStone({ base: "#8A8274", rows: 4, seed: 61, vary: 0.2 }, 1.6);
  return (
    <group>
      <mesh position={[0, q - 1.8, 5]} material={side} receiveShadow castShadow>
        <boxGeometry args={[40, 3.6, 34]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, q + 0.005, 5]} receiveShadow>
        <planeGeometry args={[40, 34]} />
        <meshStandardMaterial map={cb} roughness={0.9} />
      </mesh>
      <mesh position={[0, q + 0.1, -11.7]} material={side} receiveShadow castShadow>
        <boxGeometry args={[40, 0.2, 0.7]} />
      </mesh>
      {[-9, -4, 4.6, 10.5].map((x) => (
        <group key={x} position={[x, q, -11.1]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.26, 0.6, 14]} />
            <meshStandardMaterial color="#2E2C2A" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.3, 0.22, 0.1, 14]} />
            <meshStandardMaterial color="#2E2C2A" roughness={0.5} metalness={0.6} />
          </mesh>
        </group>
      ))}
      {/* an empty mooring rope lying where the king's flagship should be */}
      <mesh position={[4.6, q + 0.04, -10.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.45, 0.06, 8, 28]} />
        <meshStandardMaterial color="#B8925A" roughness={0.95} />
      </mesh>
      <Barrel p={[2.2, q + 0.45, -4.6]} seed={4} />
      <Barrel p={[2.95, q + 0.45, -4.2]} seed={5} wood="#7A5230" />
      <Barrel p={[2.5, q + 0.34, -3.3]} r={[Math.PI / 2, 0, 0.4]} seed={6} />
      <Barrel p={[11.4, q + 0.45, 2.4]} seed={7} />
      {[[10.2, -3.2, 0.2], [10.9, -2.2, -0.3], [10.5, -2.7, 0.1]].map(([x, z, ry], i) => (
        <Box key={i} p={[x, q + (i === 2 ? 0.95 : 0.35), z]} s={[0.8, 0.7, 0.8]} c={i % 2 ? "#8A6A44" : "#9A7A50"} r={[0, ry, 0]} />
      ))}
      {/* a rowboat tied up in the moat */}
      <group position={[6.5, 0.15, -14.4]} rotation={[0, 0.25, 0]}>
        <mesh scale={[1, 0.45, 2.6]} castShadow>
          <sphereGeometry args={[0.8, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#6A4A2E" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.3, 3.6]} />
          <meshStandardMaterial color="#4A3220" />
        </mesh>
      </group>
    </group>
  );
};

/* ------------------------------ the wreck ------------------------------ */
/** The Baltic seabed off Ronneby: silty sand, boulders, the carrack's ribs and keel, guns,
 *  barrels (one with the sturgeon), the figurehead, kelp, god rays, particles. */
export const Wreck: React.FC<{ torch?: boolean; mail?: number }> = ({ torch = true, mail = 0 }) => {
  const frame = useCurrentFrame();
  const sand = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(6);
    ctx.fillStyle = "#6E7A62";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) { const v = 90 + r() * 70; ctx.fillStyle = `rgba(${v},${v + 10},${v - 10},0.35)`; ctx.fillRect(r() * 512, r() * 512, 2, 2); }
    for (let y = 0; y < 512; y += 18) { ctx.fillStyle = "rgba(255,255,230,0.05)"; ctx.fillRect(0, y + Math.sin(y) * 4, 512, 6); }
  }, []);
  const sd = useRepeat(sand, 10, 10);
  const grad = useCanvasTexture(16, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#5A9A8A");
    g.addColorStop(0.5, "#2A5A58");
    g.addColorStop(1, "#0E2224");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
  }, []);
  const specks = useMemo(() => { const r = rng(31); return Array.from({ length: 140 }, () => [(r() - 0.5) * 24, r() * 10, (r() - 0.5) * 20, r()] as const); }, []);
  const mailTex = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(41);
    ctx.fillStyle = "#241A12";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 520; y += 11) for (let x = (y / 11) % 2 ? 5.5 : 0; x < 520; x += 11) {
      const t = r();
      ctx.strokeStyle = t < 0.15 ? "#6E6A52" : t < 0.55 ? "#8A5E34" : "#A8743E"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(x, y, 5.6, 5.0, (y / 11) % 2 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = "rgba(240,200,140,0.45)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x - 1, y - 1, 4.6, Math.PI * 1.1, Math.PI * 1.6); ctx.stroke();
    }
    for (let i = 0; i < 26; i++) { // concretion and silt blotches
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30 + r() * 40);
      g.addColorStop(0, "rgba(90,96,72,0.7)"); g.addColorStop(1, "rgba(90,96,72,0)");
      ctx.save(); ctx.translate(r() * 512, r() * 512); ctx.fillStyle = g; ctx.fillRect(-70, -70, 140, 140); ctx.restore();
    }
  }, []);
  const mailGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.64, 0.5, 30, 24);
    const pos = g.attributes.position;
    const r = rng(43);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      pos.setZ(i, 0.018 * Math.sin(x * 19) * Math.cos(y * 15) + 0.04 * Math.sin(x * 7 + y * 5 + 1) + 0.03 * Math.cos(y * 9 - x * 3) + (r() - 0.5) * 0.004);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <mesh>
        <sphereGeometry args={[70, 24, 16]} />
        <meshBasicMaterial map={grad} side={THREE.BackSide} fog={false} />
      </mesh>
      <fog attach="fog" args={["#24504E", 3, 30]} />
      <hemisphereLight args={["#9ADACC", "#1A2E28", 1.9]} />
      <directionalLight position={[2, 20, 4]} intensity={2.6} color="#CFF2E8" />
      <pointLight position={[0, 6, 6]} intensity={40} distance={26} color="#BFEFE4" />
      <pointLight position={[2.6, 1.6, 3.4]} intensity={8} distance={6} color="#F4F0E0" />
      <pointLight position={[10.6, 2.2, 2.6]} intensity={10} distance={7} color="#F4F0E0" />
      <pointLight position={[7.4, 1.4, 2.6]} intensity={8} distance={5} color="#F4F0E0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial map={sd} roughness={1} />
      </mesh>
      {/* keel and the ribs of the hull, half buried */}
      <mesh position={[0, 0.25, 0]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.5, 22, 0.6]} />
        <meshStandardMaterial color="#2E2216" roughness={0.9} />
      </mesh>
      {Array.from({ length: 20 }).map((_, i) => [-1, 1].map((s) => (
        <mesh key={`${i}${s}`} position={[-10 + i * 1.05, 0.9, s * 1.4]} rotation={[s * 0.55 + Math.sin(i) * 0.08, 0, 0]}>
          <boxGeometry args={[0.3, 2.4 - Math.abs(i - 10) * 0.07, 0.25]} />
          <meshStandardMaterial color="#3A2A1C" roughness={0.9} />
        </mesh>
      )))}
      {/* hull planking still attached on one side */}
      {Array.from({ length: 5 }).map((_, k) => (
        <mesh key={k} position={[-2, 0.4 + k * 0.32, -2.2 - k * 0.15]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[14 - k * 1.5, 0.08, 0.3]} />
          <meshStandardMaterial color="#4A3622" roughness={0.9} />
        </mesh>
      ))}
      {/* iron guns, encrusted */}
      {[[-6, 2.6, 0.3], [-3.5, 3.0, -0.5], [4, -2.8, 0.2]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.22, z]} rotation={[Math.PI / 2, 0, r]}>
          <cylinderGeometry args={[0.16, 0.22, 2.0, 12]} />
          <meshStandardMaterial color="#4A3A30" roughness={0.95} />
        </mesh>
      ))}
      {/* barrels, one broken open with the sturgeon's bones */}
      {[[2, 1.6], [4.6, -1.4], [6.5, -1.0]].map(([x, z], i) => (
        <Barrel key={i} p={[x, 0.32, z]} r={[Math.PI / 2, 0, i * 0.7]} open={i === 0} wood="#4E3A26" iron="#2A2A26" seed={10 + i} />
      ))}
      {/* silt drifted into the open barrel */}
      <mesh position={[2, 0.08, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.5, 0.8]} />
        <meshStandardMaterial color="#5E6A54" roughness={1} />
      </mesh>
      <group position={[2.0, 0.22, 1.95]} rotation={[0, Math.PI / 2 + 0.15, 0.05]}>
        <Sturgeon s={0.42} bones />
      </group>
      {/* the figurehead lying on the seabed */}
      <group position={[10.5, 0.55, 0.4]} rotation={[0.2, 0.6, -0.3]}>
        <GriffinHead s={0.9} wood="#3A2A1C" />
      </group>
      {/* the chain mail patch by the ammunition chest under the old forecastle */}
      <group position={[7.2, 0.16, 1.4]}>
        <Box p={[0, 0.2, 0]} s={[1.2, 0.4, 0.7]} c="#3A2A1C" />
        {[-0.42, 0.42].map((x) => <Box key={x} p={[x, 0.2, 0]} s={[0.06, 0.42, 0.72]} c="#2A2622" metal={0.5} rough={0.6} />)}
        {[-0.2, 0.0, 0.2].map((z) => <Box key={z} p={[0, 0.401, z]} s={[1.18, 0.004, 0.012]} c="#1E1610" cast={false} />)}
        <mesh geometry={mailGeo} position={[0.1, 0.43 + mail * 0.16, 0.0]} rotation={[-Math.PI / 2 + mail * 0.3, 0, 0.2]} castShadow>
          <meshStandardMaterial map={mailTex} bumpMap={mailTex} bumpScale={2.5} metalness={0.55} roughness={0.55} side={THREE.DoubleSide} emissive="#B07A44" emissiveIntensity={0.05 + mail * 0.2} />
        </mesh>
        {[[-0.32, 0.12], [-0.26, -0.18], [0.44, 0.2], [0.38, -0.22], [-0.1, 0.26]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.41, z]} rotation={[-Math.PI / 2 + 0.2, 0, i]}>
            <torusGeometry args={[0.016, 0.004, 6, 14]} />
            <meshStandardMaterial color="#8A5E34" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* sea grass */}
      {Array.from({ length: 40 }).map((_, i) => {
        const x = ((i * 37) % 30) - 15, z = ((i * 53) % 20) - 10;
        return (
          <mesh key={i} position={[x, 0.5, z]} rotation={[Math.sin(frame * 0.05 + i) * 0.15, i, 0]}>
            <planeGeometry args={[0.15, 1.0]} />
            <meshStandardMaterial color="#3A6A3A" side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        );
      })}
      {[-6, 0, 6].map((x, i) => <Beam key={i} from={[x, 12, i - 1]} dir={[0.1, -1, 0.05]} len={13} w={2} h={2} opacity={0.06} color="#E0FFF4" />)}
      {specks.map(([x, y, z, ph], i) => (
        <mesh key={`s${i}`} position={[x + Math.sin(frame * 0.02 + ph * 6) * 0.3, y + Math.sin(frame * 0.03 + ph * 3) * 0.2, z]}>
          <sphereGeometry args={[0.02, 4, 3]} />
          <meshBasicMaterial color="#DDF2E8" transparent opacity={0.5} />
        </mesh>
      ))}
      {torch ? <spotLight position={[-2, 4, 6]} angle={0.5} penumbra={0.6} intensity={120} distance={20} color="#F4F0E0" target-position={[2, 0, 1]} /> : null}
    </>
  );
};

/* --------------------------- the 2026 research boat --------------------------- */
/** A small white survey boat with an A-frame, dive ladder and Swedish flag, plus an Otter
 *  uncrewed surface vehicle (twin-hull drone with a sensor mast). */
export const ResearchBoat: React.FC<{ p?: V3; ry?: number; lift?: number }> = ({ p = [0, 0, 0], ry = 0, lift = 1 }) => {
  const frame = useCurrentFrame();
  const bob = Math.sin(frame * 0.07) * 0.06;
  const hull = useMemo(() => new RoundedBoxGeometry(9, 1.4, 3.4, 3, 0.5), []);
  const house = useMemo(() => new RoundedBoxGeometry(2.6, 1.8, 2.6, 2, 0.15), []);
  const deckTex = useCanvasTexture(256, 256, (ctx) => {
    const r = rng(9);
    ctx.fillStyle = "#8E989C"; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { const v = 120 + r() * 50; ctx.fillStyle = `rgba(${v},${v + 6},${v + 10},0.5)`; ctx.fillRect(r() * 256, r() * 256, 1.5, 1.5); }
    ctx.strokeStyle = "rgba(40,46,50,0.35)"; ctx.lineWidth = 2;
    for (let x = 0; x <= 256; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke(); }
  }, []);
  const deck = useRepeat(deckTex, 4, 1.5);
  const yb = -0.9 + lift * 2.5; // basket height
  const AX = -4.95, AY = 3.17;
  const rail = (x0: number, x1: number, z: number) => (
    <group key={`${x0}-${z}`}>
      {Array.from({ length: Math.round((x1 - x0) / 0.8) + 1 }, (_, i) => (
        <mesh key={i} position={[x0 + i * 0.8, 1.45, z]}>
          <cylinderGeometry args={[0.025, 0.025, 0.9, 6]} />
          <meshStandardMaterial color="#D8DCDE" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {[1.9, 1.5].map((y) => (
        <mesh key={y} position={[(x0 + x1) / 2, y, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.025, 0.025, x1 - x0, 6]} />
          <meshStandardMaterial color="#D8DCDE" metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[Math.sin(frame * 0.05) * 0.02, ry, Math.sin(frame * 0.06) * 0.02]}>
      {/* hull: white topsides, blue sheer stripe, navy boot-top, bow */}
      <mesh geometry={hull} position={[0, 0.3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#F2F2EE" roughness={0.35} />
      </mesh>
      <mesh position={[4.6, 0.35, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 1.6]}>
        <coneGeometry args={[1.05, 1.6, 4]} />
        <meshStandardMaterial color="#F2F2EE" roughness={0.35} />
      </mesh>
      <Box p={[0, 0.72, 0]} s={[9.02, 0.14, 3.42]} c="#1E4A8A" />
      <Box p={[0, -0.3, 0]} s={[9.2, 0.25, 3.5]} c="#1E2A4A" />
      <Box p={[0, 0.98, 0]} s={[9.06, 0.08, 3.46]} c="#DADAD4" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 1.03, 0]} receiveShadow>
        <planeGeometry args={[8.4, 3.0]} />
        <meshStandardMaterial map={deck} roughness={0.85} />
      </mesh>
      {/* railings: far side all along, near side forward of the wheelhouse, bow */}
      {rail(-4.1, 3.9, -1.6)}
      {rail(0.3, 3.9, 1.6)}
      {/* wheelhouse with windows, roof, mast, radar, antennas */}
      <mesh geometry={house} position={[1.6, 1.95, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#F6F6F2" roughness={0.35} />
      </mesh>
      <mesh position={[2.92, 2.3, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[2.2, 0.7]} />
        <meshStandardMaterial color="#1A2632" roughness={0.08} metalness={0.6} />
      </mesh>
      {[-1, 1].map((k) =>
        [0.85, 1.75, 2.55].map((x) => (
          <mesh key={`${k}-${x}`} position={[x, 2.3, k * 1.31]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[0.62, 0.62]} />
            <meshStandardMaterial color="#1A2632" roughness={0.08} metalness={0.6} />
          </mesh>
        )),
      )}
      <mesh position={[0.29, 1.75, 0.55]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.7, 1.4]} />
        <meshStandardMaterial color="#C8CCD0" roughness={0.4} />
      </mesh>
      <Box p={[1.6, 2.92, 0]} s={[2.9, 0.12, 2.9]} c="#E8E8E4" />
      <mesh position={[1.4, 3.6, 0]}>
        <cylinderGeometry args={[0.05, 0.06, 1.4, 8]} />
        <meshStandardMaterial color="#E8E8E4" metalness={0.4} />
      </mesh>
      <group position={[1.4, 4.0, 0]} rotation={[0, frame * 0.12, 0]}>
        <Box p={[0, 0, 0]} s={[1.3, 0.1, 0.16]} c="#F4F4F2" />
      </group>
      <mesh position={[2.3, 3.2, 0.7]}>
        <sphereGeometry args={[0.24, 16, 12]} />
        <meshStandardMaterial color="#F4F4F2" roughness={0.3} />
      </mesh>
      {[[2.4, -0.8], [0.7, 0.9]].map(([x, z], i) => (
        <mesh key={i} position={[x, 3.55, z]}>
          <cylinderGeometry args={[0.015, 0.02, 1.2, 6]} />
          <meshStandardMaterial color="#2A2E34" />
        </mesh>
      ))}
      {/* deck gear: dive cylinders, crates, hose coil, winch */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0.1, 1.45, -1.2 + i * 0.24]} castShadow>
          <capsuleGeometry args={[0.09, 0.6, 4, 12]} />
          <meshStandardMaterial color={i % 2 ? "#F2C232" : "#E8E8E4"} roughness={0.35} metalness={0.3} />
        </mesh>
      ))}
      <Box p={[-0.9, 1.25, -1.15]} s={[0.6, 0.42, 0.45]} c="#2E6EB8" rough={0.5} />
      <Box p={[-0.9, 1.68, -1.15]} s={[0.56, 0.42, 0.42]} c="#E86A1E" rough={0.5} />
      <mesh position={[-1.9, 1.08, -1.0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.32, 0.05, 8, 24]} />
        <meshStandardMaterial color="#F2C232" roughness={0.6} />
      </mesh>
      <group position={[-3.1, 1.35, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.28, 0.8, 18]} />
          <meshStandardMaterial color="#3A3E44" metalness={0.6} roughness={0.4} />
        </mesh>
        <Box p={[0, -0.2, 0]} s={[0.5, 0.25, 1.0]} c="#E86A1E" />
      </group>
      {/* the stern A-frame leaning out, its cable and the lifting basket */}
      {[-1.25, 1.25].map((z) => (
        <mesh key={z} position={[-4.2, 2.1, z]} rotation={[0, 0, 0.6]} castShadow>
          <cylinderGeometry args={[0.08, 0.08, 2.6, 10]} />
          <meshStandardMaterial color="#E86A1E" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[AX, AY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 2.66, 10]} />
        <meshStandardMaterial color="#E86A1E" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[AX, AY - 0.12, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.12, 12]} />
        <meshStandardMaterial color="#2A2E34" metalness={0.6} />
      </mesh>
      <mesh position={[AX, (AY + yb + 0.32) / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, Math.max(0.01, AY - yb - 0.32), 5]} />
        <meshStandardMaterial color="#1E1E1E" metalness={0.5} />
      </mesh>
      <group position={[AX, yb, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 0.6, 0.6]} />
          <meshStandardMaterial color="#C8CCD0" metalness={0.7} roughness={0.35} wireframe />
        </mesh>
        <Box p={[0, -0.29, 0]} s={[0.6, 0.03, 0.6]} c="#5A5E62" metal={0.5} />
        <group position={[0, -0.2, 0]} rotation={[-0.3, 0.4, 0]}>
          <ChainMail s={1.4} />
        </group>
        {lift > 0.4
          ? [0, 1, 2, 3, 4].map((i) => {
              const t = (frame * 0.06 + i * 0.37) % 1;
              return (
                <mesh key={i} position={[(i - 2) * 0.1, -0.32 - t * 1.0, ((i * 7) % 5 - 2) * 0.08]}>
                  <sphereGeometry args={[0.015, 6, 4]} />
                  <meshStandardMaterial color="#E8F4F8" transparent opacity={0.8 * (1 - t)} roughness={0.1} />
                </mesh>
              );
            })
          : null}
      </group>
      <Flag p={[-4.3, 2.3, -1.3]} w={0.9} h={0.56} kind="se" ry={Math.PI} pole={1.6} />
      {/* the yellow Otter survey drone floating off the far side */}
      <group position={[1.5, 0.05, -4.6]} rotation={[0, 0.3, 0]}>
        {[-0.5, 0.5].map((z) => (
          <mesh key={z} position={[0, 0.12, z]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.2, 1.6, 4, 12]} />
            <meshStandardMaterial color="#F2B42A" roughness={0.35} />
          </mesh>
        ))}
        <Box p={[0, 0.42, 0]} s={[1.1, 0.16, 1.1]} c="#E8E8E4" />
        <Box p={[0, 0.51, 0]} s={[0.8, 0.02, 0.8]} c="#1E2A3A" metal={0.5} rough={0.2} />
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.8, 6]} />
          <meshStandardMaterial color="#2A2E34" />
        </mesh>
        <mesh position={[0, 1.33, 0]}>
          <sphereGeometry args={[0.08, 10, 8]} />
          <meshStandardMaterial color="#F4F4F0" emissive="#88CCFF" emissiveIntensity={Math.sin(frame * 0.4) > 0 ? 1.5 : 0.2} />
        </mesh>
      </group>
    </group>
  );
};

/** Chain mail held up close: interlocking riveted rings (instanced torus grid) on a draped patch. */
export const ChainMail: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const rings = useMemo(() => {
    const out: [number, number, number, number][] = [];
    for (let j = 0; j < 9; j++) for (let i = 0; i < 12; i++) out.push([(i - 5.5) * 0.034 + (j % 2) * 0.017, -j * 0.03 - Math.pow(Math.abs(i - 5.5) / 6, 2) * 0.03, Math.sin(i * 0.6) * 0.01, (j % 2 ? 0.5 : -0.5)]);
    return out;
  }, []);
  return (
    <group scale={s}>
      {rings.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0.3, r, 0]}>
          <torusGeometry args={[0.019, 0.0045, 6, 14]} />
          <meshStandardMaterial color={i % 7 === 0 ? "#8A5A2A" : "#C8904A"} metalness={0.85} roughness={0.32} />
        </mesh>
      ))}
    </group>
  );
};
