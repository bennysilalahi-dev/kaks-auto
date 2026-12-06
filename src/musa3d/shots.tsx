import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Sparkles3 } from "../blood3d/props3d";
import { P3, Toon3D, V3 } from "../blood3d/rig";
import { CamPath } from "../blood3d/shots3d";
import { Captions } from "../Captions";
import envData from "../data/musa_env.json";
import timeline from "../data/musa_timeline.json";
import { BarStack, CoinRain3, TreasureChest, useGold } from "../every3d/gold";
import { Grade } from "../every3d/grade";
import { FONT } from "../three/common";
import { Stage } from "../three/Stage";
import { boing, clamp01, ease, rng, Scene, Word } from "../toon/lib";
import { NameTag, Sunburst } from "../toon/shots";
import { INK } from "../toon/Toon";
import {
  Balance3, Camel3, CAMEL_SEAT, CaravanLine, Cairo3, DesertSky, Dunes3, duneY, Giza3, GoldBar3, GoldHill3, IOU3, MaliCourt3, Nugget3,
  Parasol3, PriceBoard3, Sack3, Stall3, Staff3, SultanHall3, YearCal3,
} from "./sets";

/* ======================================================================== *
 *  Mansa Musa in 3D: 27 shots — drone dives over the mud palace, a gold    *
 *  mountain reveal, tracking shots beside the walking caravan, a drone     *
 *  over sixty thousand pilgrims, the pyramids at sunset, the Sultan's hall, *
 *  Cairo flooded with gold, and the long ride home in debt.                *
 * ======================================================================== */

type TShot = { dur: number; from: number };
const FPS = 30, LEAD = 2;
const msF = (ms: number) => Math.round((ms / 1000) * FPS);
const at = (ms: number, from: number) => msF(ms) - from + LEAD;
const ENV = envData as number[];
const LINES = timeline.lines;
const speak = (g: number, i: number) => {
  const a = msF(LINES[i].startMs), b = msF(LINES[i].endMs);
  if (g < a || g > b + 1) return 0;
  return clamp01((((ENV[g - 1] ?? 0) + 2 * (ENV[g] ?? 0) + (ENV[g + 1] ?? 0)) / 4) * 1.15);
};
const capMs = (text: string, line: number) => {
  const l0 = LINES[line].startMs;
  return timeline.captions.find((c) => c.startMs >= l0 && c.text.includes(text))?.startMs ?? l0;
};
const Over: React.FC<{ children: React.ReactNode }> = ({ children }) => <Scene vignette={0}>{children}</Scene>;
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const orbit = (c: V3, r: number, a: number, y: number): V3 => [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];

/* ------------------------------ small 3D bits ------------------------------ */
const Dinar3: React.FC<{ p: V3; spin: number; s?: number }> = ({ p, spin, s = 1 }) => {
  const gold = useGold({ coin: true });
  return <mesh position={p} rotation={[Math.PI / 2 + spin * 0.7, spin, spin * 0.3]} scale={s} material={gold} castShadow><cylinderGeometry args={[0.055, 0.055, 0.012, 20]} /></mesh>;
};
/** coins flung from a point in arcs */
const Toss3: React.FC<{ f: number; o: V3; dir: number; n?: number; from?: number; every?: number; spread?: number }> = ({ f, o, dir, n = 16, from = 0, every = 2, spread = 1 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => {
      const t0 = from + i * every, t = (f - t0) / 30;
      if (t < 0 || t > 1.2) return null;
      const g = rng(i + 7);
      const a = dir + (g() - 0.5) * 1.6 * spread;
      const v = 2.2 + g() * 1.6, vy = 2.6 + g() * 1.4;
      const y = o[1] + vy * t - 4.9 * t * t;
      if (y < 0.02) return null;
      return <Dinar3 key={i} p={[o[0] + Math.sin(a) * v * t, y, o[2] + Math.cos(a) * v * t]} spin={f * 0.4 + i} />;
    })}
  </group>
);
const Moth3: React.FC<{ p: V3; t: number }> = ({ p, t }) => {
  const f = useCurrentFrame();
  if (t <= 0 || t > 1.4) return null;
  const fl = Math.sin(f * 1.3) * 0.9;
  return (
    <group position={[p[0] + Math.sin(t * 7) * 0.15 + t * 0.2, p[1] + t * 0.9, p[2] + t * 0.15]}>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.035, 0, 0]} rotation={[0, 0, sd * fl]}><planeGeometry args={[0.07, 0.06]} /><meshStandardMaterial color="#A8A094" side={THREE.DoubleSide} /></mesh>)}
    </group>
  );
};
const Quill3: React.FC = () => (
  <group>
    <mesh position={[0, 0.12, 0]} rotation={[0, 0, 0.1]}><planeGeometry args={[0.05, 0.26]} /><meshStandardMaterial color="#F4F4F0" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, -0.02, 0]}><cylinderGeometry args={[0.004, 0.002, 0.08, 6]} /><meshStandardMaterial color="#2A2420" /></mesh>
  </group>
);
const Broom3: React.FC = () => (
  <group>
    <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.015, 0.015, 1.2, 8]} /><meshStandardMaterial color="#8A5A30" /></mesh>
    <mesh position={[0, 0.9, 0]}><coneGeometry args={[0.12, 0.3, 10]} /><meshStandardMaterial color="#D8B060" roughness={1} /></mesh>
  </group>
);
/** Musa riding a camel: camel at p facing ry */
const Rider: React.FC<{ p: V3; ry: number; s?: number; walk?: number | null; load?: "gold" | "empty" | "none"; expr?: "smug" | "happy" | "worried" | "neutral" | "determined"; pose?: string | { L: V3; R: V3 }; camelExpr?: "smug" | "neutral" | "tired"; turn?: number; fixR?: React.ReactNode }> = ({ p, ry, s = 1, walk = null, load = "gold", expr = "smug", pose = "idle", camelExpr = "neutral", turn = 0, fixR }) => {
  const bob = walk === null ? 0 : Math.abs(Math.sin(walk)) * 0.035 * s;
  const sx = CAMEL_SEAT[0] * s, sz = CAMEL_SEAT[2] * s;
  const seat: V3 = [p[0] + Math.cos(ry) * sx + Math.sin(ry) * sz, p[1] + CAMEL_SEAT[1] * s - 0.15 + bob, p[2] - Math.sin(ry) * sx + Math.cos(ry) * sz];
  return (
    <group>
      <Camel3 p={p} ry={ry} s={s} walk={walk} load={load} expr={camelExpr} />
      <Toon3D who="musa" p={seat} yaw={ry + turn} s={s} sit expr={expr} pose={pose} fixR={fixR} />
    </group>
  );
};

/* ------------------------------ overlays ------------------------------ */
const Plaque: React.FC<{ f: number; at: number; big: string; small: string; y?: number }> = ({ f, at: a, big, small, y = 470 }) => (f > a - 2 ? (
  <g transform={`translate(540 ${y}) scale(${boing(f, a, 12)}) rotate(-3)`}>
    <rect x={-320} y={-90} width={640} height={180} rx={20} fill="url(#gold)" stroke={INK} strokeWidth={8} />
    <rect x={-304} y={-74} width={608} height={148} rx={14} fill="none" stroke="#FFF4C0" strokeWidth={4} />
    <text x={0} y={-4} textAnchor="middle" fontFamily={FONT} fontSize={88} fill="#FFF" stroke={INK} strokeWidth={10} paintOrder="stroke">{big}</text>
    <text x={0} y={62} textAnchor="middle" fontFamily={FONT} fontSize={40} fill="#5A3A0A">{small}</text>
  </g>
) : null);
const Sign: React.FC<{ text: string; sub?: string; f: number; at?: number; y?: number }> = ({ text, sub, f, at: a = 4, y = 330 }) => {
  const k = boing(f, a, 12);
  if (k <= 0) return null;
  return (
    <g transform={`translate(540 ${y}) scale(${k}) rotate(-3)`}>
      <rect x={-300} y={-70} width={600} height={sub ? 150 : 120} rx={10} fill="#8A5A30" stroke={INK} strokeWidth={8} />
      <text x={0} y={sub ? -4 : 10} textAnchor="middle" fontFamily={FONT} fontSize={62} fill="#FBF0D0">{text}</text>
      {sub && <text x={0} y={52} textAnchor="middle" fontFamily={FONT} fontSize={34} fill="#F2C440">{sub}</text>}
    </g>
  );
};

/* ======================================================================== */
/* 01 — hook: DRONE dive over the mud palace down to the king tossing gold   */
/* ======================================================================== */
const S01: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const M: V3 = [0, 0.4, -4.8];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [34, 46, 46], l: [0, 4, -10], fov: 40 },
          { f: dur * 0.55, p: [9, 8, 9], l: [0, 2.2, -5], fov: 42 },
          { f: dur, p: [1.6, 1.85, -1.2], l: [0, 1.4, -4.8], fov: 44 },
        ]} />
        <MaliCourt3 />
        <Parasol3 p={[1.25, 0.4, -5.4]} s={0.9} />
        <Toon3D who="musa" p={M} expr="happy" pose={{ L: P3.hips.L, R: [0.2, 1.05 + Math.abs(Math.sin(f * 0.35)) * 0.15, 0.2] }} />
        <Toon3D who="maliherald" p={[-1.7, 0, -3.6]} expr="happy" pose={{ L: P3.idle.L, R: [0.22, 0.6, 0.1] }} holdR={<Staff3 />} />
        <Toon3D who="malisoldier" p={[2.6, 0, -3.4]} expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.4)) * 0.06} />
        <Toss3 f={f} o={[0.2, 1.6, -4.6]} dir={0} n={36} every={2} spread={1.4} />
        <Sparkles3 at={[0, 1.6, -4.4]} r={0.8} n={10} size={0.1} />
        <Grade look="desert" />
      </Stage>
      <Over><Word x={540} y={340} text="1324" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Over>
    </AbsoluteFill>
  );
};

/* 02 — "he crashed the price of gold in an entire country." — the board plunges */
const S02: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const drop = ease(f, 6, 20, 0, 1, Easing.in(Easing.quad));
  const price = drop < 0.5 ? 25 : drop < 0.85 ? 24 : 22;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.4, 1.8, 7.4], l: [0, 1.9, -1.4], fov: 44 }, { f: dur, p: [0.2, 1.8, 5.8], l: [0, 1.85, -1.4], fov: 44 }]} shake={f > 18 && f < 27 ? 0.04 : 0} />
        <Cairo3 stalls={false} />
        <PriceBoard3 p={[0, 2.35, -1.5]} s={1.35} price={price} trend={-drop} />
        <Toon3D who="merchant" p={[-0.95, 0, -0.3]} expr={f > 16 ? "shocked" : "neutral"} pose={f > 16 ? "armsUp" : "hips"} />
        <Toon3D who="cairene1" p={[1.0, 0, -0.2]} expr={f > 18 ? "shocked" : "neutral"} pose={f > 18 ? "facepalm" : "idle"} />
        <Grade look="desert" />
      </Stage>
      <Over><Word x={540} y={330} text="CRASH!" t={(f - 18) / 6} s={1.1} rot={-6} color="#FF5A3A" /></Over>
    </AbsoluteFill>
  );
};

/* 03 — "You see, Mansa Musa rules the Mali Empire," — orbit around the king */
const S03: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const M: V3 = [0, 0.4, -4.8];
  const a = ease(f, 0, dur, 0.7, -0.35, Easing.inOut(Easing.sin));
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: orbit(M, 3.0, a, 1.9), l: [M[0], 1.45, M[2]], fov: 44 }]} />
        <MaliCourt3 />
        <Parasol3 p={[1.0, 0.4, -5.6]} s={0.9} />
        <Toon3D who="musa" p={M} expr="smug" pose={{ L: P3.hips.L, R: [0.2, 0.86, 0.25] }} fixR={<group position={[0, 0.04, 0.02]}><Nugget3 s={1.1} /></group>} />
        <Grade look="desert" />
      </Stage>
      <Over><NameTag text="MANSA MUSA" sub="Emperor of Mali" f={f} at={4} y={330} /></Over>
    </AbsoluteFill>
  );
};

/* 04 — "and Mali is sitting on mountains of gold." — crane up & back off a gold mountain */
const S04: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const top: V3 = [0, 3.28, -2];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [1.6, 4.3, 0.4], l: [0, 4.0, -2], fov: 42 },
          { f: dur, p: [15, 13, 22], l: [0, 2.4, -2], fov: 42 },
        ]} />
        <GoldHill3 />
        <Toon3D who="musa" p={top} sit expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.3)) * 0.04} />
        <Toon3D who="malisoldier" p={[-5.2, 0, 3.0]} expr="love" pose="carry" fixR={<GoldBar3 p={[-0.03, -0.02, 0.06]} />} />
        <Toon3D who="maliherald" p={[5.0, 0, 3.4]} expr="happy" pose="cheer" />
        <Sparkles3 at={[0, 3.2, -1]} r={3} n={16} size={0.18} />
        <Grade look="gold" bloom={0.55} threshold={0.9} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 05 — "So he heads to Mecca" — tracking shot beside the royal caravan */
const S05: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = -3 + (f / 30) * 1.3;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x + 1.4, 1.7, 6.2], l: [x + 0.6, 1.8, 0], fov: 44 }, { f: dur, p: [x + 1.0, 2.1, 5.6], l: [x + 0.6, 1.85, 0], fov: 44 }]} />
        <DesertSky mood="day" shadowAt={[x, 0, 0]} shadowSize={12} />
        <Dunes3 />
        <Rider p={[x, 0, 0]} ry={Math.PI / 2} walk={f * 0.28} load="gold" expr="happy" pose="wave" turn={-0.9} />
        <Toon3D who="maliherald" p={[x + 2.6, 0, 0.8]} yaw={Math.PI / 2 - 0.5} expr="determined" walk={f * 0.33} pose={{ L: P3.idle.L, R: [0.2, 0.62, 0.12] }} holdR={<Staff3 />} />
        <Camel3 p={[x - 3.6, 0, -0.4]} ry={Math.PI / 2} walk={f * 0.28 + 1.4} load="gold" />
        <CaravanLine path={(t) => [t, 0, -5]} n={10} t0={x - 7} spacing={5} />
        <Grade look="desert" />
      </Stage>
      <Over><Sign text="TO MECCA →" f={f} at={6} y={330} /></Over>
    </AbsoluteFill>
  );
};

/* 06 — "sixty thousand people" — high DRONE over a caravan stretching to the horizon */
const S06: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const n = Math.round(ease(f, 0, 18, 0, 60000, Easing.out(Easing.cubic)));
  const path = useMemo(() => (t: number): [number, number, number] => [t, 0, Math.sin(t * 0.012) * 2.5], []);
  const head = 20 + (f / 30) * 1.3;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [40, 26, 30], l: [-40, 6, -10], fov: 46 }, { f: dur, p: [34, 29, 27], l: [-50, 6, -10], fov: 46 }]} />
        <DesertSky mood="day" shadowAt={[0, 0, 0]} shadowSize={40} />
        <Dunes3 road={4} />
        <CaravanLine path={path} n={90} t0={head} spacing={4.2} people={3} />
        <Grade look="desert" />
      </Stage>
      <Over><Plaque f={f} at={2} big={n.toLocaleString("en-US")} small="PEOPLE IN THE CARAVAN" y={430} /></Over>
    </AbsoluteFill>
  );
};

/* 07 — "and camels loaded with gold." — low hero angle on a smug camel; a bar slips off */
const S07: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = (f / 30) * 1.1;
  const fall = clamp01((f - 14) / 12);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x + 2.6, 0.55, 2.6], l: [x + 0.4, 1.7, 0], fov: 46 }, { f: dur, p: [x + 2.2, 0.6, 2.2], l: [x + 0.4, 1.75, 0], fov: 46 }]} />
        <DesertSky mood="day" shadowAt={[x, 0, 0]} shadowSize={8} />
        <Dunes3 />
        <Camel3 p={[x, 0, 0]} ry={Math.PI / 2} walk={f * 0.25} load="gold" expr="smug" chew={Math.abs(Math.sin(f * 0.4))} necklace />
        <GoldBar3 p={[x - 0.1 - fall * 0.4, Math.max(0.05, 1.55 - fall * fall * 1.6), 0.6]} r={[fall * 2, 0.3, fall]} s={1.2} />
        <Sparkles3 at={[x, 1.9, 0]} r={0.7} n={10} size={0.1} />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 08 — "On the way, he stops in Cairo" — DRONE rise over the camp to the pyramids at sunset */
const S08: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1, 1.6, 8], l: [0, 2.2, -20], fov: 44 }, { f: dur, p: [0, 9, 13], l: [0, 10, -110], fov: 44 }]} />
        <Giza3 mood="sunset" />
        <Camel3 p={[-3.2, 0, -2.5]} ry={0.6} load="gold" expr="tired" />
        <Camel3 p={[3.6, 0, -4]} ry={-0.9} load="gold" />
        <Toon3D who="malisoldier" p={[-0.8, 0, 1.4]} expr="happy" pose="point" yaw={Math.PI + 0.3} />
        <Toon3D who="maliherald" p={[1.2, 0, 0.8]} expr="happy" pose="wave" yaw={Math.PI - 0.3} />
        <Grade look="dusk" />
      </Stage>
      <Over><Sign text="CAIRO, EGYPT" sub="JULY 1324" f={f} at={4} y={330} /></Over>
    </AbsoluteFill>
  );
};

/* 09 — "to meet the Sultan of Egypt." — slow dolly up the carpet to the dais */
const S09: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 1.7, 3.6], l: [0, 1.6, -6.4], fov: 44 }, { f: dur, p: [0, 1.6, 0.2], l: [0, 1.5, -6.4], fov: 44 }]} />
        <SultanHall3 />
        <Toon3D who="sultan" p={[0, 0.55, -6.6]} sit expr="smug" pose="hips" />
        <Toon3D who="emir" p={[-2.0, 0, -4.4]} expr="neutral" pose="present" />
        <Grade look="palace" />
      </Stage>
      <Over><NameTag text="SULTAN AL-NASIR" sub="Mamluk ruler of Egypt" f={f} at={4} y={230} /></Over>
    </AbsoluteFill>
  );
};

/* 10 — the official: "Kiss the ground before the Sultan!" — low angle, handheld */
const S10: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const E: V3 = [-0.6, 0, -3.0];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.9, 0.75, -0.4], l: [-0.5, 1.2, -3.4], fov: 44 }, { f: dur, p: [0.75, 0.8, -0.8], l: [-0.5, 1.2, -3.4], fov: 42 }]} shake={0.012} />
        <SultanHall3 />
        <Toon3D who="sultan" p={[0, 0.55, -6.6]} sit expr="smug" pose="hips" />
        <Toon3D who="emir" p={E} expr="shout" talk={speak(g, 4)} pose={{ L: P3.hips.L, R: [0.3, 0.5 + Math.sin(f * 0.5) * 0.05, 0.4] }} />
        <Grade look="palace" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 11 — Musa: "I bow only to God, who created me." — hero low angle, pointing up */
const S11: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const M: V3 = [0.3, 0, -2.8];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-0.5, 0.8, -0.2], l: [0.2, 1.35, -3.4], fov: 44 }, { f: dur, p: [-0.35, 0.78, -0.7], l: [0.2, 1.4, -3.4], fov: 42 }]} />
        <SultanHall3 />
        <Toon3D who="sultan" p={[0.6, 0.55, -6.6]} sit expr={f > 12 ? "shocked" : "smug"} pose="hips" />
        <Toon3D who="emir" p={[-1.6, 0, -4.2]} expr="shocked" pose="armsUp" />
        <Toon3D who="musa" p={M} expr="determined" talk={speak(g, 5)} pose={f > 10 ? { L: P3.hips.L, R: [0.22, 1.42, 0.08] } : "hips"} tilt={-0.05} />
        {f > 10 && <pointLight position={[0.5, 3, -2.4]} color="#FFF2C8" intensity={6 * clamp01((f - 10) / 8)} distance={6} />}
        <Grade look="palace" bloom={0.9} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 12 — "Then he starts handing out gold" — orbit: the chest opens, gold flies */
const S12: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const C: V3 = [0, 0, 0.5];
  const a = ease(f, 0, dur, -0.55, 0.35);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: orbit(C, 5.2, a, 1.9), l: [0, 1.25, 0.2], fov: 44 }]} />
        <Cairo3 />
        <TreasureChest p={[-0.9, 0, 0.4]} ry={0.5} s={1.2} open={ease(f, 0, 8, 0, 1)} />
        <Toon3D who="musa" p={[0, 0, 0.2]} expr="happy" pose={{ L: [-0.2, 0.7, 0.2], R: [0.22, 1.0 + Math.abs(Math.sin(f * 0.4)) * 0.2, 0.25] }} />
        <Toss3 f={f} o={[0.2, 1.6, 0.4]} dir={0.2} n={32} every={2} />
        <Toon3D who="cairene1" p={[1.6, 0, 1.4]} expr="love" pose="cheer" bob={Math.abs(Math.sin(f * 0.4)) * 0.08} />
        <Toon3D who="cairene2" p={[-1.9, 0, 1.8]} expr="love" pose="cheer" bob={Math.abs(Math.sin(f * 0.4 + 1)) * 0.08} />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 13 — "to officials, merchants," — gifts pop into their arms */
const S13: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const a1 = at(capMs("officials", 6), from), a2 = at(capMs("merchants", 6), from);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-0.6, 1.5, 4.8], l: [0, 1.2, 0], fov: 44 }, { f: dur, p: [0.6, 1.5, 4.6], l: [0, 1.2, 0], fov: 44 }]} />
        <Cairo3 />
        <Toon3D who="emir" p={[-0.58, 0, 0]} expr={f >= a1 ? "love" : "neutral"} pose="carry" fixR={f >= a1 ? <group position={[-0.05, -0.12, 0.08]} scale={boing(f, a1, 10)}><Sack3 p={[0, 0, 0]} s={0.7} spill /></group> : undefined} />
        <Toon3D who="merchant" p={[0.58, 0, 0]} expr={f >= a2 ? "love" : "neutral"} pose="carry" fixR={f >= a2 ? <group position={[-0.06, 0.0, 0.08]} scale={boing(f, a2, 10)}><GoldBar3 p={[0, 0, 0]} s={0.9} /><GoldBar3 p={[0, 0.07, 0]} s={0.85} /></group> : undefined} />
        <Grade look="desert" />
      </Stage>
      <Over>
        <Word x={300} y={560} text="OFFICIALS" t={(f - a1) / 6} s={0.62} rot={-6} color="#FFE680" />
        <Word x={780} y={500} text="MERCHANTS" t={(f - a2) / 6} s={0.62} rot={6} color="#FFE680" />
      </Over>
    </AbsoluteFill>
  );
};

/* 14 — "almost everyone." — top-down DRONE: the whole street cheers under a gold rain */
const S14: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 6.5, 3.4], l: [0, 0.4, 0.6], fov: 50, roll: 0.25 }, { f: dur, p: [0, 8.5, 3.8], l: [0, 0.4, 0.6], fov: 50, roll: 0.4 }]} />
        <Cairo3 gold={0.5} />
        {([["cairene1", -1.6, 0.4], ["cairene2", -0.4, 1.2], ["merchant", 0.8, 0.2], ["emir", 2.0, 1.1], ["cairene1", -2.6, 1.8], ["cairene2", 2.6, -0.4]] as const).map(([w, x, z], i) => <Toon3D key={i} who={w} p={[x, 0, z]} expr="love" pose="cheer" bob={Math.abs(Math.sin(f * 0.4 + i)) * 0.1} />)}
        <Camel3 p={[3.6, 0, 2.2]} ry={-0.8} expr="smug" necklace chew={Math.abs(Math.sin(f * 0.4))} />
        <CoinRain3 c={[0, 0, 0.8]} from={0} n={60} area={6} height={6} speed={0.8} />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 15 — "Soon there's so much gold in Cairo," — macro dolly over gold-carpeted street */
const S15: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur, -2.4, 0.8, Easing.linear);
  const sw = Math.sin(f * 0.3) * 0.18;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x, 0.32, 2.4], l: [x + 0.8, 0.75, -0.2], fov: 42 }]} />
        <Cairo3 gold={1.6} />
        <Toon3D who="merchant" p={[0.2, 0, -0.1]} yaw={0.6} expr="worried" pose={{ L: [-0.05, 0.62, 0.24], R: [0.16 + sw * 0.4, 0.55, 0.32] }} holdR={<group rotation={[Math.PI, 0, 0]}><Broom3 /></group>} />
        <Toss3 f={f} o={[0.6, 0.15, 0.4]} dir={0.9} n={10} every={4} spread={0.6} />
        <Grade look="desert" focus={[0.4, 0.4, 0.4]} bokeh={2.5} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 16 — "it isn't worth as much anymore." — the money-changer's board drops 25 → 22 */
const S16: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = ease(f, 4, 26, 0, 1);
  const price = Math.round(25 - 3 * k);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-0.4, 1.75, 6.4], l: [0, 1.75, -1.4], fov: 44 }, { f: dur, p: [-0.2, 1.75, 5.4], l: [0, 1.75, -1.4], fov: 44 }]} />
        <Cairo3 stalls={false} gold={0.4} />
        <PriceBoard3 p={[0.2, 2.35, -1.5]} s={1.3} price={price} trend={-k} />
        <Balance3 p={[-0.85, 0.0, 0.3]} s={1.15} tip={-0.3 * k} />
        <Toon3D who="merchant" p={[0.95, 0, 0.2]} expr="dazed" pose="shrug" />
        <Grade look="desert" />
      </Stage>
      <Over><Word x={830} y={880} text="MEH." t={(f - 22) / 6} s={0.8} rot={-8} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 17 — "Twelve years later," — the calendar flips 1324 → 1336 */
const S17: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = ease(f, 0, dur - 4, 0, 12, Easing.inOut(Easing.quad));
  const yr = 1324 + Math.floor(t);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.3, 2.25, 4.2], l: [0, 2.2, -1.2], fov: 42 }, { f: dur, p: [0.2, 2.25, 3.7], l: [0, 2.2, -1.2], fov: 42 }]} />
        <Cairo3 stalls={false} />
        <YearCal3 p={[0, 2.2, -1.2]} s={1.6} year={yr} flip={t % 1} />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 18 — "the price still hasn't recovered." — cobwebs on the board, an old man leans on a stick */
const S18: React.FC<TShot> = ({ dur }) => {
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.8, 1.75, 6.4], l: [0, 1.75, -1.4], fov: 44 }, { f: dur, p: [0.4, 1.75, 5.5], l: [0, 1.75, -1.4], fov: 44 }]} />
        <Cairo3 stalls={false} />
        <PriceBoard3 p={[0.2, 2.35, -1.5]} s={1.3} price={22} title="STILL..." cobweb />
        <Toon3D who="cairene2" p={[-0.95, 0, 0.2]} expr="dazed" lean={0.12} pose={{ L: P3.idle.L, R: [0.22, 0.62, 0.2] }} holdR={<mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.015, 0.015, 1.1, 8]} /><meshStandardMaterial color="#8A5A30" /></mesh>} />
        <Toon3D who="merchant" p={[0.95, 0, 0.2]} expr="worried" pose="hips" />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 19 — "And the twist?" — crash zoom onto the king at the sunset camp */
const S19: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 3.0, 12], l: [0, 1.3, 0], fov: 44 }, { f: 6, p: [0, 1.45, 2.4], l: [0, 1.2, 0], fov: 44 }, { f: dur, p: [0, 1.4, 2.1], l: [0, 1.2, 0], fov: 44 }]} shake={f > 4 && f < 9 ? 0.03 : 0} />
        <Giza3 mood="sunset" />
        <Toon3D who="musa" p={[0, 0, 0]} expr="smug" pose="hips" />
        <Grade look="dusk" />
      </Stage>
      <Over>
        <g opacity={0.35}><Sunburst x={540} y={900} o={clamp01(f / 4)} f={f} c1="#8A5AC8" c2="#5A2E9A" /></g>
        <Word x={540} y={470} text="THE TWIST?" t={(f - 2) / 8} s={1.05} rot={-5} color="#FFE680" />
      </Over>
    </AbsoluteFill>
  );
};

/* 20 — "He gives away so much," — over the shoulder into the chest... a moth */
const S20: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const C: V3 = [0.2, 0, -0.35];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.7, 2.25, 2.6], l: [0.1, 0.75, -0.5], fov: 44 }, { f: dur, p: [0.6, 2.2, 2.2], l: [0.1, 0.75, -0.5], fov: 44 }]} />
        <Giza3 mood="sunset" />
        <Toon3D who="musa" p={[-0.15, 0, -1.05]} yaw={yawTo([-0.15, 0, -1.05], C) - 0.35} expr={f > 14 ? "shocked" : "neutral"} pose={{ L: P3.idle.L, R: [0.15, 0.55, 0.45] }} lean={0.1} />
        <TreasureChest p={C} ry={0.15} s={0.85} open={1} fill={false} />
        <pointLight position={[0.7, 1.7, 1.3]} intensity={5} distance={5} color="#FFD8A8" />
        <Moth3 p={[0.2, 0.55, -0.35]} t={(f - 6) / 26} />
        <Grade look="dusk" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 21 — "he runs out of money." — orbit: empty sacks, the court shrugs */
const S21: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const a = ease(f, 0, dur, 0.4, -0.3);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: orbit([0, 0, 0], 4.4, a, 1.8), l: [0, 1.15, 0], fov: 44 }]} />
        <Giza3 mood="sunset" />
        <Camel3 p={[-2.2, 0, -1.4]} ry={0.9} load="empty" expr="tired" />
        <Toon3D who="musa" p={[0, 0, 0]} expr="worried" pose={{ L: [-0.3, 0.78, 0.2], R: [0.3, 0.78, 0.2] }} fixR={<Sack3 p={[0, -0.2, 0.03]} s={0.8} empty />} />
        <Toon3D who="maliherald" p={[1.5, 0, -0.4]} expr="worried" pose="shrug" />
        <Grade look="dusk" />
      </Stage>
      <Over><Plaque f={f} at={8} big="$0" small="THE ROYAL BUDGET" y={420} /></Over>
    </AbsoluteFill>
  );
};

/* 22 — "So the richest king on Earth" — he tiptoes up to a merchant's stall */
const S22: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur * 0.75, -3.6, -1.2);
  const walking = f < dur * 0.75;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x + 0.6, 1.5, 5.2], l: [x + 0.5, 1.2, 0], fov: 44 }, { f: dur, p: [x + 0.8, 1.5, 4.8], l: [x + 0.9, 1.2, 0], fov: 44 }]} />
        <Cairo3 />
        <Toon3D who="musa" p={[x, 0, 0.2]} yaw={walking ? Math.PI / 2 : 0.6} expr="worried" pose="sneaky" walk={walking ? f * 0.3 : null} />
        <Toon3D who="merchant" p={[0.2, 0, -0.6]} yaw={-0.8} expr="smug" pose="hips" />
        <Stall3 p={[0.9, 0, -2.2]} c="#2E6A9A" goods="gold" />
        <Grade look="desert" />
      </Stage>
      <Over>
        {f > 6 && <g transform={`translate(450 560) scale(${boing(f, 6, 10)})`}><rect x={-230} y={-60} width={460} height={110} rx={18} fill="#FFE680" stroke={INK} strokeWidth={6} /><text x={0} y={16} textAnchor="middle" fontFamily={FONT} fontSize={52} fill={INK}>RICHEST KING</text><path d="M 0 50 L -20 90 L 20 90 Z" fill="#FFE680" stroke={INK} strokeWidth={6} /></g>}
      </Over>
    </AbsoluteFill>
  );
};

/* 23 — "has to borrow" — the I.O.U. unrolls between them; the king signs */
const S23: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.1, 1.4, 3.7], l: [0, 1.15, -0.2], fov: 44 }, { f: dur, p: [0.05, 1.35, 3.3], l: [0, 1.15, -0.2], fov: 44 }]} />
        <Cairo3 />
        <Toon3D who="musa" p={[-0.6, 0, -0.1]} yaw={0.7} expr="worried" pose={{ L: P3.idle.L, R: [0.16, 0.86, 0.36] }} holdR={<Quill3 />} />
        <Toon3D who="merchant" p={[0.6, 0, -0.1]} yaw={-0.7} expr="smug" pose="present" />
        <IOU3 p={[0, 1.2, 0.3]} s={0.8} open={ease(f, 0, 10, 0, 1)} signed={ease(f, 14, 30, 0, 1)} />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 24 — "from the merchants he just made rich." — crane past the stall piled with Mali gold */
const S24: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [2.6, 1.7, 0.6], l: [1.4, 1.05, -2.0], fov: 44 }, { f: dur, p: [1.0, 2.4, 3.4], l: [0.5, 1.15, -1.0], fov: 44 }]} />
        <Cairo3 gold={0.6} />
        <Stall3 p={[1.4, 0, -2.0]} c="#2E6A9A" goods="gold" />
        <BarStack p={[0.9, 1.0, -2.1]} ry={0.2} rows={2} cols={3} />
        <Sack3 p={[2.2, 1.0, -2.0]} s={0.9} spill />
        <Sparkles3 at={[1.4, 1.4, -2.0]} r={0.9} n={12} size={0.1} />
        <Toon3D who="merchant" p={[1.3, 0, -0.9]} expr="smug" pose={{ L: P3.hips.L, R: [0.2, 0.86, 0.25] }} fixR={<Dinar3 p={[0, 0.03, 0.03]} spin={f * 0.3} s={1.4} />} />
        <Toon3D who="musa" p={[-0.6, 0, -0.2]} expr="dazed" />
        <Grade look="gold" bloom={0.85} threshold={0.84} />
      </Stage>
      <Over><Word x={760} y={470} text="MALI GOLD" t={(f - 6) / 6} s={0.7} rot={6} color="#FFE680" /></Over>
    </AbsoluteFill>
  );
};

/* 25 — merchant: "Pleasure doing business, Your Majesty!" — close-up, waving the I.O.U. */
const S25: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const a = ease(f, 0, dur, -0.25, 0.2);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: orbit([0, 0, 0], 2.3, a, 1.35), l: [0, 1.2, 0], fov: 42 }]} />
        <Cairo3 />
        <Toon3D who="merchant" p={[0, 0, 0]} expr="happy" talk={speak(g, 11)} pose={{ L: P3.hips.L, R: [0.28, 1.0 + Math.sin(f * 0.5) * 0.04, 0.2] }} fixR={<IOU3 p={[0.05, 0.2, 0.02]} s={0.55} signed={1} />} />
        <Grade look="desert" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 26 — "He crashed the price of gold," — DRONE: the caravan heads home at sunset, sacks empty */
const S26: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = 4 - (f / 30) * 1.1;
  const path = useMemo(() => (t: number): [number, number, number] => [-t, 0, 0], []);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x - 9, 9, 12], l: [x, 1.4, 0], fov: 44 }, { f: dur, p: [x - 7, 7, 10], l: [x, 1.4, 0], fov: 44 }]} />
        <DesertSky mood="sunset" shadowAt={[x, 0, 0]} shadowSize={16} />
        <Dunes3 color="#D89A62" />
        <Rider p={[x, 0, 0]} ry={-Math.PI / 2} walk={f * 0.22} load="empty" expr="worried" camelExpr="tired" />
        <Camel3 p={[x + 3.6, 0, 0.3]} ry={-Math.PI / 2} walk={f * 0.22 + 1.3} load="empty" expr="tired" />
        <CaravanLine path={path} n={12} t0={-(x + 8)} spacing={4.5} />
        <Grade look="dusk" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 27 — "and still went home in debt." — close on the facepalm, the I.O.U. flaps; pull out wide */
const S27: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const debt = at(capMs("debt.", 12), from);
  const x = 2 - (f / 30) * 1.0;
  const seatY = 2.0;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [x - 2.2, 2.3, 2.6], l: [x, 2.3, 0], fov: 44 },
          { f: debt, p: [x - 2.6, 2.5, 3.2], l: [x, 2.2, 0], fov: 44 },
          { f: dur, p: [x - 10, 7, 12], l: [x, 1.6, 0], fov: 44 },
        ]} />
        <DesertSky mood="dusk" shadowAt={[x, 0, 0]} shadowSize={12} />
        <Dunes3 color="#A8705E" dusk />
        <Rider p={[x, 0, 0]} ry={-Math.PI / 2} walk={f * 0.2} load="empty" expr="worried" camelExpr="tired" turn={0.9} pose={f > 8 ? "facepalm" : "idle"} />
        <IOU3 p={[x + 0.55, seatY - 0.45, 0.55]} r={[0, -0.5, Math.sin(f * 0.4) * 0.15]} s={0.6} signed={1} />
        <Grade look="dusk" />
      </Stage>
      <Over><Word x={540} y={300} text="IN DEBT" t={(f - debt) / 6} s={1.05} rot={-5} color="#FF7A6A" /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
type Def = { id: string; line: number; cue?: string; C: React.FC<TShot> };
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S01 }, { id: "02-crash", line: 0, cue: "he crashed", C: S02 },
  { id: "03-musa", line: 1, C: S03 }, { id: "04-mountains", line: 1, cue: "and Mali", C: S04 },
  { id: "05-caravan", line: 2, C: S05 }, { id: "06-sixty", line: 2, cue: "sixty", C: S06 }, { id: "07-camels", line: 2, cue: "camels", C: S07 },
  { id: "08-cairo", line: 3, C: S08 }, { id: "09-sultan", line: 3, cue: "meet the", C: S09 },
  { id: "10-kiss", line: 4, C: S10 }, { id: "11-bow", line: 5, C: S11 },
  { id: "12-handout", line: 6, C: S12 }, { id: "13-officials", line: 6, cue: "officials", C: S13 }, { id: "14-everyone", line: 6, cue: "almost", C: S14 },
  { id: "15-flood", line: 7, C: S15 }, { id: "16-worth", line: 7, cue: "it isn't", C: S16 },
  { id: "17-years", line: 8, C: S17 }, { id: "18-still", line: 8, cue: "the price", C: S18 },
  { id: "19-twist", line: 9, C: S19 }, { id: "20-empty", line: 9, cue: "He gives", C: S20 }, { id: "21-broke", line: 9, cue: "he runs", C: S21 },
  { id: "22-richest", line: 10, C: S22 }, { id: "23-borrow", line: 10, cue: "to borrow", C: S23 }, { id: "24-made-rich", line: 10, cue: "merchants he", C: S24 },
  { id: "25-pleasure", line: 11, C: S25 },
  { id: "26-home", line: 12, C: S26 }, { id: "27-debt", line: 12, cue: "and still", C: S27 },
];
export const MUSA3D_FRAMES = msF(timeline.durationMs) + 20;
const shotStart = (s: Def) => {
  const l0 = timeline.lines[s.line].startMs;
  if (!s.cue) return msF(l0);
  const c = timeline.captions.find((c) => c.startMs >= l0 && c.text.includes(s.cue!));
  return c ? msF(c.startMs) : msF(l0);
};
const SH = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? MUSA3D_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  return { ...s, from, dur: to - from };
});
const Body: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ backgroundColor: "#1A1214" }}>
    {SH.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    {audio && <Audio src={staticFile("musa/mix.wav")} />}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
export const Musa3DShort: React.FC = () => <Body audio />;
export const Musa3DSilent: React.FC = () => <Body audio={false} />;
export const _u = { duneY };
