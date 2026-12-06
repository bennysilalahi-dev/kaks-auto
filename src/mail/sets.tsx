import React, { useMemo } from "react";
import { useCurrentFrame as _u } from "remotion";
import * as THREE from "three";
import { FONT, Lights, rng, shade, useCanvasTexture, V3 } from "../three/common";
import { Sky } from "../three/sea";
import { Beam, GlossFloor, useCarpet, useMarble, usePanels, useSpeckle, useText } from "./look";
import { Bench, Box, BRASS, Chair, Clock, GlassText, Pendant, Plant, Plaque, ParcelScale, Ropes, Town, Wall, Mountains } from "./props";

/* ------------------------------------------------------------------------ *
 *  POST OFFICE LOBBY — Grangeville, Idaho, February 1914, morning sun.      *
 *  Room: x -4.5..4.5, z -5..3, h 4.2. Counter along the back (z = -3.6).    *
 *  Sun enters through three tall windows in the right wall (x = 4.5).       *
 * ------------------------------------------------------------------------ */
export const SUN_LOBBY: V3 = [9, 4.1, 2.4];

const Emblem: React.FC<{ p: V3; r?: number }> = ({ p, r = 1.0 }) => {
  const tex = useCanvasTexture(
    1024,
    1024,
    (ctx) => {
      ctx.fillStyle = "#1F2C66";
      ctx.beginPath();
      ctx.arc(512, 512, 510, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#D9A63A";
      ctx.lineWidth = 26;
      ctx.beginPath();
      ctx.arc(512, 512, 470, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(512, 512, 330, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#D9A63A";
      ctx.font = `92px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const txt = "U.S. MAIL • PARCEL POST • ";
      const chars = (txt + txt).split("");
      chars.forEach((ch, i) => {
        const a = (i / chars.length) * Math.PI * 2;
        ctx.save();
        ctx.translate(512 + Math.sin(a) * 400, 512 - Math.cos(a) * 400);
        ctx.rotate(a);
        ctx.fillText(ch, 0, 0);
        ctx.restore();
      });
      // envelope icon
      ctx.fillStyle = "#F2E2B0";
      ctx.fillRect(352, 400, 320, 220);
      ctx.strokeStyle = "#1F2C66";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(352, 400);
      ctx.lineTo(512, 530);
      ctx.lineTo(672, 400);
      ctx.stroke();
    },
    [],
  );
  return (
    <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[r, 64]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
};

/** Brass post-office boxes: a grid of little numbered doors with glass windows. */
const POBoxes: React.FC<{ p: V3; ry?: number; cols?: number; rows?: number }> = ({ p, ry = 0, cols = 12, rows = 8 }) => {
  const door = useCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#C99A3E";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#8A6420";
      ctx.fillRect(0, 0, 256, 10);
      ctx.fillRect(0, 246, 256, 10);
      ctx.fillRect(0, 0, 10, 256);
      ctx.fillRect(246, 0, 10, 256);
      ctx.fillStyle = "#2A2A38";
      ctx.fillRect(60, 40, 136, 90);
      ctx.strokeStyle = "#E8C870";
      ctx.lineWidth = 6;
      ctx.strokeRect(60, 40, 136, 90);
      ctx.fillStyle = "#6E4E14";
      ctx.beginPath();
      ctx.arc(128, 190, 22, 0, Math.PI * 2);
      ctx.fill();
    },
    [],
  );
  const cw = 0.24, ch = 0.22;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Box p={[0, (rows * ch) / 2, -0.06]} s={[cols * cw + 0.16, rows * ch + 0.16, 0.12]} c="#5A2E16" rough={0.5} />
      <RepeatDoors tex={door} cols={cols} rows={rows} cw={cw} ch={ch} />
    </group>
  );
};
const RepeatDoors: React.FC<{ tex: THREE.Texture; cols: number; rows: number; cw: number; ch: number }> = ({ tex, cols, rows, cw, ch }) => {
  const t = useMemo(() => {
    const c = tex.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(cols, rows);
    c.needsUpdate = true;
    return c;
  }, [tex, cols, rows]);
  return (
    <mesh position={[0, (rows * ch) / 2, 0.008]}>
      <planeGeometry args={[cols * cw, rows * ch]} />
      <meshStandardMaterial map={t} roughness={0.28} metalness={0.8} color="#FFE6A8" />
    </mesh>
  );
};

/** Poster on the wall (printed sheet with a thin frame). */
const Poster: React.FC<{ lines: string[]; p: V3; r?: V3; w?: number; h?: number; bg?: string; fg?: string }> = ({ lines, p, r = [0, 0, 0], w = 0.8, h = 1.05, bg = "#EFE3C6", fg = "#7A1E1E" }) => {
  const tex = useText(lines, 512, Math.round((512 * h) / w), bg, fg, 74, { border: "#7A1E1E" });
  return (
    <group position={p} rotation={r}>
      <Box p={[0, 0, -0.012]} s={[w + 0.05, h + 0.05, 0.02]} c="#3A2010" cast={false} />
      <mesh>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.8} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={0.12} />
      </mesh>
    </group>
  );
};

/** The teller counter: panelled front, marble top, brass cage with three windows. */
const Counter: React.FC<{ x0: number; x1: number; z: number; windows: { x: number; label: string; n: string }[] }> = ({ x0, x1, z, windows }) => {
  const front = usePanels((x1 - x0) / 1.2, 1, "#6E3A1E");
  const L = x1 - x0, cx = (x0 + x1) / 2;
  const bars = useMemo(() => {
    const out: number[] = [];
    for (let x = x0 + 0.06; x < x1; x += 0.11) if (!windows.some((w) => Math.abs(w.x - x) < 0.36)) out.push(x);
    return out;
  }, [x0, x1, windows]);
  return (
    <group>
      <mesh position={[cx, 0.55, z]} castShadow receiveShadow>
        <boxGeometry args={[L, 1.1, 0.7]} />
        <meshStandardMaterial color="#6E3A1E" roughness={0.6} />
      </mesh>
      <mesh position={[cx, 0.55, z + 0.352]} receiveShadow>
        <planeGeometry args={[L, 1.1]} />
        <meshStandardMaterial map={front} roughness={0.5} />
      </mesh>
      <Box p={[cx, 1.13, z + 0.04]} s={[L + 0.08, 0.06, 0.82]} c="#E6DCCB" rough={0.18} />
      <Box p={[cx, 0.06, z + 0.36]} s={[L, 0.12, 0.04]} c="#3A1E0E" />
      {/* brass bars */}
      {bars.map((x) => (
        <mesh key={x} position={[x, 1.6, z]} castShadow>
          <cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
          <meshStandardMaterial {...BRASS} />
        </mesh>
      ))}
      <Box p={[cx, 1.18, z]} s={[L, 0.04, 0.05]} c={BRASS.color} metal={0.85} rough={0.28} />
      <Box p={[cx, 2.05, z]} s={[L, 0.05, 0.05]} c={BRASS.color} metal={0.85} rough={0.28} />
      {/* header beam with signs */}
      <Box p={[cx, 2.35, z]} s={[L + 0.1, 0.55, 0.16]} c="#5A2E16" rough={0.5} />
      {windows.map((w) => (
        <group key={w.x}>
          <Plaque lines={[w.label]} p={[w.x, 2.35, z + 0.09]} w={1.2} h={0.32} bg="#1F3A2E" fg="#F2D27A" frame={BRASS.color} />
          <Plaque lines={[w.n]} p={[w.x + 0.42, 1.9, z + 0.04]} w={0.16} h={0.2} bg="#F2E6C8" fg="#2B1E1A" frame="#2B1E1A" size={140} glow={0.2} />
          {/* arched window frame */}
          <mesh position={[w.x, 1.86, z]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.33, 0.02, 8, 24, Math.PI]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <Box p={[w.x, 1.17, z + 0.3]} s={[0.6, 0.02, 0.22]} c="#2E5A3A" rough={0.6} />
        </group>
      ))}
    </group>
  );
};

/** Street outside the right-hand windows (x > 4.5): sidewalk, road, houses, snow. */
const Outside: React.FC<{ x?: number }> = ({ x = 4.6 }) => {
  const walk = useSpeckle("#CFC6B8", ["#B8AE9E", "#E2DACE"], 4, 8, 4, 4);
  const snow = useSpeckle("#EEF3F7", ["#FFFFFF", "#D6E2EC"], 5, 20, 20);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x + 1.6, 0.0, -1]} receiveShadow>
        <planeGeometry args={[3.2, 40]} />
        <meshStandardMaterial map={walk} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x + 40, -0.02, -1]} receiveShadow>
        <planeGeometry args={[76, 120]} />
        <meshStandardMaterial map={snow} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x + 6.5, -0.01, -1]} receiveShadow>
        <planeGeometry args={[6, 120]} />
        <meshStandardMaterial color="#8A7A68" roughness={0.95} />
      </mesh>
      <Town p={[x + 16, 0, -2]} ry={-Math.PI / 2} />
      <Mountains p={[x + 120, 0, -10]} ry={-Math.PI / 2} />
    </group>
  );
};

export const Lobby: React.FC<{ shadowAt?: V3; dusk?: boolean; noShadowTest?: boolean }> = ({ shadowAt = [0.5, 0, -1], noShadowTest }) => {
  const marble = useMarble(4.5, 4);
  const carpet = useCarpet(4, 5);
  const ceil = usePanels(6, 4, "#5A2E16");
  const dir: V3 = [-SUN_LOBBY[0], -SUN_LOBBY[1], -SUN_LOBBY[2]];
  const wins = [-3.3, -1.0, 1.4];
  return (
    <>
      <Lights bg="#F2C9A0" sun={9.5} keyPos={SUN_LOBBY} keyColor="#FFC07A" hemi={0.55} sky="#FFE2C0" ground="#5A3420" shadowAt={noShadowTest ? undefined : shadowAt} shadowSize={7.5} />
      <Sky top="#7FA6D6" horizon="#FFD7A8" glow="#FFF0C8" glowX={0.25} clouds={0.4} cloudColor="#FFE6CC" />
      <pointLight position={[0, 2.6, 0.5]} color="#FFB878" intensity={1.2} distance={10} decay={1.2} />
      {/* floor */}
      <GlossFloor w={9} d={8} position={[0, 0, -1]} map={marble} gloss={0.25} roughness={0.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0.006, -0.9]} receiveShadow>
        <planeGeometry args={[2.6, 5.2]} />
        <meshStandardMaterial map={carpet} roughness={0.95} />
      </mesh>
      {[[-1.1, 0], [2.3, 0]].map(([x], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0.6 + (i ? 1.35 : -1.35), 0.007, -0.9]}>
          <planeGeometry args={[0.1, 5.2]} />
          <meshStandardMaterial color="#C99A3E" roughness={0.6} />
        </mesh>
      ))}
      <Emblem p={[0.6, 0.009, -0.6]} r={0.95} />
      {/* walls */}
      <Wall p={[0, 0, -5]} len={9} />
      <Wall p={[-4.5, 0, -1]} ry={Math.PI / 2} len={8} />
      <Wall p={[4.5, 0, -1]} ry={-Math.PI / 2} len={8} wins={wins.map((z) => ({ c: z + 1, w: 1.5 }))} />
      <Wall p={[0, 0, 3]} ry={Math.PI} len={9} wins={[{ c: -2.4, w: 1.6 }, { c: 2.4, w: 1.6 }]} />
      {/* ceiling + beams */}
      <mesh position={[0, 4.22, -1]} receiveShadow castShadow>
        <boxGeometry args={[9.4, 0.1, 8.4]} />
        <meshStandardMaterial map={ceil} roughness={0.8} />
      </mesh>
      {[-3.6, -1.2, 1.2].map((z) => (
        <Box key={z} p={[0, 4.05, z]} s={[9, 0.26, 0.22]} c="#4A2410" rough={0.6} />
      ))}
      {[[-2, -2.4], [1.6, -2.4], [-2, 0.4], [1.6, 0.4]].map(([x, z], i) => (
        <Pendant key={i} p={[x, 4.0, z]} drop={1.0} intensity={0.9} />
      ))}
      {/* counter + back wall dressing */}
      <Counter x0={-4.4} x1={2.6} z={-3.7} windows={[{ x: -3.0, label: "STAMPS", n: "1" }, { x: -1.05, label: "PARCEL POST", n: "2" }, { x: 0.9, label: "MONEY ORDERS", n: "3" }]} />
      <ParcelScale p={[-2.35, 1.16, -3.6]} lb={0} s={0.5} />
      <Clock p={[-1.05, 3.25, -4.84]} d={0.75} />
      <Plaque lines={["UNITED STATES POST OFFICE"]} p={[-1.05, 3.72, -4.78]} w={4.2} h={0.32} bg="#2B1E1A" fg="#E8B64A" frame={BRASS.color} />
      <POBoxes p={[-4.36, 0.15, -0.2]} ry={Math.PI / 2} cols={14} rows={9} />
      <Poster lines={["PARCEL", "POST", "UP TO", "50 LBS!"]} p={[-4.34, 2.2, -2.6]} r={[0, Math.PI / 2, 0]} w={0.95} h={1.25} />
      <Poster lines={["MAIL", "EARLY"]} p={[-4.34, 2.75, 2.0]} r={[0, Math.PI / 2, 0]} w={0.7} h={0.9} bg="#DDE6EE" fg="#1F3A6B" />
      {/* door at the right end of the back wall */}
      <group position={[3.6, 0, -4.86]}>
        <Box p={[0, 1.15, 0]} s={[1.1, 2.3, 0.06]} c="#5A2E16" rough={0.5} />
        <Box p={[0, 1.55, 0.04]} s={[0.8, 1.0, 0.02]} c="#E6C68A" rough={0.2} metal={0.3} emissive="#FFC880" ei={0.3} />
        <mesh position={[0.38, 1.1, 0.06]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshStandardMaterial {...BRASS} />
        </mesh>
      </group>
      {/* waiting chairs under the windows, bench, ropes, plants */}
      {[-2.3, -2.9, 0.0, 0.6].map((z, i) => (
        <Chair key={i} p={[3.95, 0, z]} ry={-Math.PI / 2} />
      ))}
      <Bench p={[-3.4, 0, 1.6]} ry={Math.PI / 2} len={1.6} />
      <Ropes posts={[[-0.2, -2.7], [-0.2, -1.6], [-0.2, -0.5]]} />
      <Ropes posts={[[1.9, -2.7], [1.9, -1.6]]} />
      <Plant p={[4.0, 0, -4.4]} s={1.3} />
      <Plant p={[-4.0, 0, -4.4]} s={1.1} />
      <Plant p={[4.0, 0, 2.4]} s={1.2} />
      {/* lettering on the middle window (reads from the street) */}
      <GlassText lines={["U.S. POST OFFICE"]} p={[4.48, 2.4, -1.0 + 1.0 * 0]} r={[0, -Math.PI / 2, 0]} w={1.35} h={0.32} mirror />
      {/* sun beams through the three windows */}
      {wins.map((z) => (
        <Beam key={z} from={[4.6, 2.2, z]} dir={dir} len={7.5} w={1.3} h={2.2} opacity={0.17} />
      ))}
      <Outside />
    </>
  );
};

export { rng, shade };
