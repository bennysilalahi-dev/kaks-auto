import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CamPath } from "../blood3d/shots3d";
import { Captions } from "../Captions";
import envData from "../data/edin_env.json";
import timeline from "../data/edin_timeline.json";
import { Grade } from "../every3d/grade";
import { FONT, V3 } from "../three/common";
import { Stage } from "../three/Stage";
import { boing, clamp01, ease, Scene, Sweat, Word } from "../toon/lib";
import { NameTag } from "../toon/shots";
import { INK } from "../toon/Toon";
import { Apple3, Card, Flower3, Is3D, Lantern3, Rock3, Sword3, registerProp } from "./actor";
import {
  BASE_Y, CastleRock3, climbZ, ledgeZ, rockClimbZ, SILL_Y, WIN, Courtyard3, DayLights, faceZ, GAP, LEDGE_Y, NightLights, NightSky, NorthFace3, PARA_Y, Pebbles, Stone3, SWEET_WIN, TownLane3, WALK_Y, WALK_Z, WALL_Z,
} from "./sets";

/* ======================================================================== *
 *  "Edinburgh 1314" — 2D cartoon characters in 3D sets (reference style):  *
 *  27 shots: drone dives over Castle Rock, the climb up the north face,    *
 *  the joking sentry, the rope ladder, and the flashback twist.            *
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
const Over: React.FC<{ children: React.ReactNode }> = ({ children }) => <Scene vignette={0}>{children}</Scene>;
const NIGHT = "#D2DAF2", TORCH = "#FFE6CC", WARM = "#FFE4C0";
const S = 1.15; // character size
const onFace = (x: number, y: number): V3 => [x, y, climbZ(x, y)];
const climb = (f: number, k = 0) => (Math.sin(f * 0.22 + k) > 0 ? { L: [150, 25] as [number, number], R: [115, -35] as [number, number] } : { L: [115, -35] as [number, number], R: [150, 25] as [number, number] });

/* ------------------------------- SVG hand props ------------------------------- */
const Apple = () => <g><circle cx={0} cy={6} r={16} fill="#D8282E" stroke={INK} strokeWidth={4} /><path d="M 0 -8 q 4 -10 10 -12" stroke="#5A3A1C" strokeWidth={4} fill="none" /><ellipse cx={-6} cy={0} rx={5} ry={3} fill="#FFFFFF" opacity={0.5} /></g>;
const Rock2 = () => <path d="M -16 4 L -10 -12 L 8 -14 L 18 0 L 10 14 L -8 14 Z" fill="#6A6870" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
const Flower = () => <g><path d="M 0 30 Q 4 0 0 -26" stroke="#3E8A3A" strokeWidth={5} fill="none" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={Math.cos((i / 5) * Math.PI * 2) * 10} cy={-30 + Math.sin((i / 5) * Math.PI * 2) * 10} r={8} fill="#F07AA0" stroke={INK} strokeWidth={2.5} />)}<circle cx={0} cy={-30} r={6} fill="#F2C440" stroke={INK} strokeWidth={2} /></g>;
const Sword = () => <g><rect x={-5} y={-150} width={10} height={140} fill="#C8D0D8" stroke={INK} strokeWidth={3} /><rect x={-22} y={-14} width={44} height={9} fill="#8A6A3A" stroke={INK} strokeWidth={3} /><rect x={-5} y={-5} width={10} height={26} fill="#5A3A1C" stroke={INK} strokeWidth={3} /></g>;
const Lantern = () => <g><rect x={-14} y={-10} width={28} height={36} rx={4} fill="#FFD27A" stroke={INK} strokeWidth={4} /><path d="M -14 -10 L 0 -24 L 14 -10" fill="#3A3030" stroke={INK} strokeWidth={4} /></g>;

registerProp(Apple, Apple3); registerProp(Rock2, Rock3); registerProp(Sword, Sword3); registerProp(Lantern, Lantern3); registerProp(Flower, Flower3);

/* ------------------------------- overlays ------------------------------- */
const Plaque: React.FC<{ f: number; at: number; big: string; small: string; y?: number }> = ({ f, at: a, big, small, y = 430 }) => (f > a - 2 ? (
  <g transform={`translate(540 ${y}) scale(${boing(f, a, 12)}) rotate(-3)`}>
    <rect x={-300} y={-86} width={600} height={172} rx={18} fill="#8A5A30" stroke={INK} strokeWidth={8} />
    <text x={0} y={-2} textAnchor="middle" fontFamily={FONT} fontSize={86} fill="#FBF0D0" stroke={INK} strokeWidth={8} paintOrder="stroke">{big}</text>
    <text x={0} y={58} textAnchor="middle" fontFamily={FONT} fontSize={38} fill="#F2C440">{small}</text>
  </g>
) : null);
/** explainer label with an arrow pointing at (ax, ay) */
const Label: React.FC<{ f: number; at: number; text: string; x: number; y: number; ax: number; ay: number; color?: string }> = ({ f, at: a, text, x, y, ax, ay, color = "#FFE680" }) => {
  const k = clamp01((f - a) / 8);
  if (k <= 0) return null;
  const mx = x + (ax - x) * k, my = y + (ay - y) * k;
  return (
    <g opacity={Math.min(1, k * 1.5)}>
      <path d={`M ${x} ${y + 40} Q ${(x + mx) / 2 + 60} ${(y + my) / 2} ${mx} ${my}`} stroke={INK} strokeWidth={14} fill="none" strokeLinecap="round" />
      <path d={`M ${x} ${y + 40} Q ${(x + mx) / 2 + 60} ${(y + my) / 2} ${mx} ${my}`} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" />
      <g transform={`translate(${x} ${y}) scale(${boing(f, a, 10)})`}>
        <rect x={-230} y={-50} width={460} height={92} rx={16} fill={color} stroke={INK} strokeWidth={7} />
        <text x={0} y={18} textAnchor="middle" fontFamily={FONT} fontSize={54} fill={INK}>{text}</text>
      </g>
    </g>
  );
};

/* ------------------------------- camera helper ------------------------------- */
/** camera position at distance d from target t; yaw 0 = from +z (outside), PI = from the castle side; pitch up */
const cam = (t: V3, d: number, yaw: number, pitch = 0): V3 => [t[0] + d * Math.sin(yaw) * Math.cos(pitch), t[1] + d * Math.sin(pitch), t[2] + d * Math.cos(yaw) * Math.cos(pitch)];
const IN = Math.PI; // looking out from the wall-walk
const WALL_LIGHT = { shadowAt: [0, WALK_Y, -5] as V3, shadowSize: 8, keyPos: [-20, 40, -30] as V3, key: 1.6 };
const Hearts: React.FC<{ f: number; x: number; y: number }> = ({ f, x, y }) => (
  <g>{[0, 1, 2, 3].map((i) => { const t = ((f + i * 10) % 40) / 40; return <path key={i} transform={`translate(${x + i * 55 - 80 + Math.sin(t * 6 + i) * 22} ${y - t * 260}) scale(${1.2 - t * 0.4})`} d="M0 12 C -24 -12 -36 16 0 40 C 36 16 24 -12 0 12 Z" fill="#FF5A86" stroke={INK} strokeWidth={5} opacity={1 - t} />; })}</g>
);

/* ======================================================================== */
/* 01 — "In 1314, thirty soldiers climbed a cliff..." DRONE dive from the moon */
/* ======================================================================== */
const CLIMBERS: [number, number][] = [[-3.2, 15], [-1.6, 18], [0, 20.5], [1.5, 17], [3, 14.5], [-0.6, 23]];
const S01: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const fz = faceZ(0, 19);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [10, 70, 170], l: [-20, 110, -300], fov: 44 },
          { f: dur * 0.55, p: [12, 40, 90], l: [0, 22, fz], fov: 44 },
          { f: dur, p: [3, 21, fz + 13], l: [0, 19, fz], fov: 40 },
        ]} />
        <NightLights shadowAt={[0, 30, 10]} shadowSize={60} fog={[60, 700]} keyPos={[-40, 50, 60]} />
        <NightSky />
        <CastleRock3 />
        {CLIMBERS.map(([x, y], i) => <Card key={i} who={i === 2 ? "francis" : i === 1 ? "randolph" : "scot"} p={[x, y + f * 0.006, rockClimbZ(x, y + f * 0.006)]} size={S} pose={climb(f, i)} climbing={f * 0.3 + i * 1.3} expr="determined" tint={NIGHT} frame={f + i * 7} shadow={false} res={512} />)}
        <Grade look="night" tone="neutral" threshold={1.0} bloom={0.7} />
      </Stage>
      <Over><Word x={540} y={330} text="1314" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Over>
    </AbsoluteFill>
  );
};

/* 02 — "...cliff in the dark that everyone said was impossible." looking up the face */
const S02: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const up = ease(f, 0, dur, 0, 0.6, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.7, -12.9, 3.2], l: [0.05, -6.2, -1.3], fov: 56 }, { f: dur, p: [0.6, -12.5, 3.0], l: [0.05, -5.7, -1.3], fov: 56 }]} />
        <NightLights shadowAt={[0, -8, 0]} shadowSize={10} />
        <NightSky />
        <NorthFace3 />
        <Card who="francis" p={onFace(0.25, -7.2 + up)} size={S} pose={climb(f)} climbing={f * 0.3} expr="grin" tint={NIGHT} frame={f} res={768} />
        <Card who="randolph" p={onFace(-0.55, -9.3 + up)} size={S} pose={climb(f, 1.5)} climbing={f * 0.3 + 1.5} expr="worried" tint={NIGHT} frame={f + 5} res={1024} />
        <Card who="scot" p={onFace(0.6, -11.3 + up)} size={S} pose={climb(f, 3)} climbing={f * 0.3 + 3} expr="worried" tint={NIGHT} frame={f + 9} res={1024} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 03 — "Above them sat Edinburgh Castle," — by day, English banners */
const S03: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [110, 38, 150], l: [-2, 42, 0], fov: 40 }, { f: dur, p: [92, 36, 128], l: [-2, 44, 0], fov: 40 }]} />
        <DayLights shadowAt={[0, 40, 0]} shadowSize={70} />
        <CastleRock3 night={false} mist={false} />
        <Grade look="gold" tone="neutral" threshold={1.0} bloom={0.4} />
      </Stage>
      <Over><NameTag text="EDINBURGH CASTLE" sub="Scotland" f={f} at={4} y={300} /></Over>
    </AbsoluteFill>
  );
};

/* 04 — "held by the English for eighteen years." — the bored English sentry on the wall */
const S04: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t: V3 = [0, WALK_Y + 0.95, WALK_Z];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 3.3, IN + 0.18, 0.05), l: t, fov: 42 }, { f: dur, p: cam(t, 2.8, IN + 0.12, 0.04), l: t, fov: 42 }]} />
        <DayLights shadowAt={[0, WALK_Y, -5]} shadowSize={10} keyPos={[40, 60, -50]} />
        <NorthFace3 night={false} />
        <Card who="sentry" p={[0, WALK_Y, WALK_Z]} size={S} expr={f % 40 < 20 ? "sideeye" : "neutral"} pose={{ L: [8, 6], R: [30, -120] }} holdR={<Apple />} talk={Math.abs(Math.sin(f * 0.5)) * 0.3} frame={f} res={1024} />
        <Grade look="gold" tone="neutral" threshold={1.0} bloom={0.4} />
      </Stage>
      <Over><Plaque f={f} at={4} big="18 YEARS" small="UNDER ENGLISH CONTROL" y={420} /></Over>
    </AbsoluteFill>
  );
};

/* 05 — "You see, the castle sits on an old volcanic rock," — DRONE orbit */
const S05: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const a = ease(f, 0, dur, 0.55, 0.05, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [Math.sin(a) * 170, 64, Math.cos(a) * 170], l: [0, 24, 0], fov: 42 }]} />
        <NightLights shadowAt={[0, 30, 0]} shadowSize={70} fog={[80, 800]} keyPos={[-40, 50, 60]} />
        <NightSky />
        <CastleRock3 />
        <Grade look="night" tone="neutral" threshold={1.0} bloom={0.7} />
      </Stage>
      <Over><Label f={f} at={10} text="VOLCANIC ROCK" x={540} y={1180} ax={560} ay={960} /></Over>
    </AbsoluteFill>
  );
};

/* 06 — "and the north side is almost a straight drop." — top-down vertigo */
const S06: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.5, 24.2, 1.3], l: [0.3, BASE_Y, 3.4], fov: 60, roll: 0 }, { f: dur, p: [0.5, 25.6, 1.4], l: [0.3, BASE_Y, 3.4], fov: 60, roll: 0.5 }]} />
        <NightLights shadowAt={[0, 0, 0]} shadowSize={30} />
        <NightSky stars={false} />
        <NorthFace3 />
        <Card who="francis" p={onFace(-0.6, 9 + f * 0.008)} size={S} pose={climb(f)} climbing={f * 0.3} turn={0} expr="worried" tint={NIGHT} frame={f} res={512} shadow={false} />
        <Card who="randolph" p={onFace(0.7, 5.6 + f * 0.008)} size={S} pose={climb(f, 2)} climbing={f * 0.3 + 2} turn={0} expr="worried" tint={NIGHT} frame={f + 4} res={512} shadow={false} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><Label f={f} at={8} text="STRAIGHT DROP" x={540} y={420} ax={520} ay={1040} color="#FF9A6A" /></Over>
    </AbsoluteFill>
  );
};

/* 07 — "Their commander, Thomas Randolph," — at the foot of the rock */
const S07: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t: V3 = [0.05, BASE_Y + 0.95, 2.4];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 4.3, 0.18, 0.1), l: t, fov: 42 }, { f: dur, p: cam(t, 3.7, 0.12, 0.1), l: t, fov: 42 }]} />
        <NightLights shadowAt={[0, BASE_Y, 3]} shadowSize={10} />
        <NightSky />
        <NorthFace3 />
        <Card who="scot" p={[-0.85, BASE_Y, 1.5]} size={S} expr="determined" tint={NIGHT} frame={f + 6} />
        <Card who="scot" p={[0.9, BASE_Y, 1.6]} size={S} expr="worried" tint={NIGHT} frame={f + 12} />
        <Card who="randolph" p={[0, BASE_Y, 2.6]} size={S} expr="sideeye" pose={{ L: [42, -115], R: [20, -30] }} holdR={<Sword />} tint={NIGHT} frame={f} res={1024} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><NameTag text="THOMAS RANDOLPH" sub="Robert the Bruce's nephew" f={f} at={4} y={300} /></Over>
    </AbsoluteFill>
  );
};

/* 08 — "a guide named William Francis, who swears he knows a secret path." */
const FR: V3 = [0.5, BASE_Y, 2.6];
const S08: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t: V3 = [FR[0], FR[1] + 1.0, FR[2]];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 2.6, -0.14, 0.04), l: t, fov: 40 }, { f: dur, p: cam(t, 2.2, -0.08, 0.04), l: t, fov: 40 }]} />
        <NightLights shadowAt={[0, BASE_Y, 3]} shadowSize={10} />
        <NightSky />
        <NorthFace3 />
        <Card who="francis" p={FR} size={S} expr={f > 10 ? "wink" : "grin"} pose={{ L: [42, -115], R: [95, -60] }} tint={NIGHT} frame={f} res={1536} />
        <Grade look="night" tone="neutral" threshold={1.0} focus={[FR[0], FR[1] + 1.1, FR[2]]} bokeh={2.5} />
      </Stage>
      <Over><NameTag text="WILLIAM FRANCIS" sub="the guide" f={f} at={4} y={300} /></Over>
    </AbsoluteFill>
  );
};

/* 09 — Randolph: "Up there? In the dark?" — low angle, the cliff towering behind */
const S09: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.35, BASE_Y + 0.45, 4.9], l: [-0.25, BASE_Y + 1.7, 2.3], fov: 50 }, { f: dur, p: [0.3, BASE_Y + 0.45, 4.6], l: [-0.25, BASE_Y + 1.75, 2.3], fov: 50 }]} />
        <NightLights shadowAt={[0, BASE_Y, 3]} shadowSize={10} />
        <NightSky />
        <NorthFace3 />
        <Card who="randolph" p={[-0.2, BASE_Y, 2.8]} size={S} expr="sideeye" talk={speak(g, 4)} pose={{ L: [8, 6], R: [160, 0] }} tint={NIGHT} frame={f} res={1536} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 10 — Francis: "Just follow my feet." */
const S10: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const t: V3 = [FR[0], FR[1] + 1.05, FR[2]];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 2.0, -0.2, 0.03), l: t, fov: 40 }, { f: dur, p: cam(t, 1.85, -0.17, 0.03), l: t, fov: 40 }]} />
        <NightLights shadowAt={[0, BASE_Y, 3]} shadowSize={10} />
        <NightSky />
        <NorthFace3 />
        <Card who="francis" p={FR} size={S} expr="grin" talk={speak(g, 5)} pose={{ L: [42, -115], R: [75, 20] }} tint={NIGHT} frame={f} res={1536} />
        <Grade look="night" tone="neutral" threshold={1.0} focus={[FR[0], FR[1] + 1.1, FR[2]]} bokeh={2.5} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 11 — "Halfway up, they stop on a narrow ledge." — Francis hauls himself up beside the ledge */
const S11: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const X = 5.65, y0 = -2.6, y1 = -0.75;
  const y = ease(f, 0, dur, y0, y1, Easing.out(Easing.quad));
  const tg = (yy: number): V3 => [X - 0.25, yy + 1.0, climbZ(X, yy) + 0.15];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(tg(y0), 3.4, 1.05, 0.1), l: tg(y0), fov: 46 }, { f: dur, p: cam(tg(y1), 3.3, 1.0, 0.12), l: tg(y1), fov: 46 }]} />
        <NightLights shadowAt={[4, -1, -1]} shadowSize={8} />
        <NightSky />
        <NorthFace3 />
        <Card who="scot" p={[3.3, LEDGE_Y, ledgeZ(3.3)]} size={S} expr="worried" pose={{ L: [30, 0], R: [30, 0] }} tint={NIGHT} frame={f + 6} res={768} />
        <Card who="randolph" p={[4.0, LEDGE_Y, ledgeZ(4.0)]} size={S} expr="determined" pose={{ L: [8, 6], R: [70, -20] }} tint={NIGHT} frame={f + 3} res={1024} />
        <Card who="francis" p={onFace(X, y)} size={S} pose={climb(f)} climbing={f * 0.3} turn={-0.6} expr="determined" tint={NIGHT} frame={f} res={1024} shadow={false} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 12 — "Right above them, a guard is walking the wall." — crane from the ledge up to the sentry */
const LEDGE_CAST: [number, "scot" | "randolph" | "francis"][] = [[-1.0, "scot"], [-0.2, "randolph"], [0.6, "francis"], [1.4, "scot"]];
const S12: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const sx = ease(f, 0, dur, -1.4, 0, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.5, 1.5, 3.0], l: [0.2, 1.9, -1.5], fov: 50 }, { f: dur * 0.34, p: [0.5, 1.6, 2.9], l: [0.2, 2.6, -1.5], fov: 50 }, { f: dur * 0.62, p: [1.0, 20.9, 3.0], l: [0, 22.5, WALK_Z + 0.1], fov: 50 }, { f: dur, p: [0.6, 21.15, 0.2], l: [0, 22.45, WALK_Z + 0.1], fov: 48 }]} />
        <NightLights shadowAt={[0, 10, -2]} shadowSize={26} />
        <NightSky />
        <NorthFace3 />
        {LEDGE_CAST.map(([x, w], i) => <Card key={i} who={w} p={[x, LEDGE_Y, ledgeZ(x)]} size={S} expr="worried" pose={{ L: [30, 0], R: [30, 0] }} tint={NIGHT} frame={f + i * 5} res={768} />)}
        <Card who="sentry" p={[sx, WALK_Y, WALK_Z + 0.1]} size={S} expr="sideeye" walk={f * 0.3} holdR={<Lantern />} pose={{ L: [8, 6], R: [30, -40] }} tint={TORCH} frame={f} res={768} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 13 — the sentry: "Away! I see you!" — from below, over the drop */
const SEN: V3 = [0, WALK_Y, WALK_Z + 0.1];
const S13: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.35, 21.05, -0.9], l: [0, 22.55, SEN[2]], fov: 46 }, { f: dur, p: [0.3, 21.0, -1.25], l: [0, 22.55, SEN[2]], fov: 46 }]} shake={0.006} />
        <NightLights shadowAt={[0, WALK_Y, -4]} shadowSize={8} />
        <NightSky />
        <NorthFace3 />
        <Card who="sentry" p={SEN} size={S} expr="shout" talk={speak(g, 7)} pose={{ L: [8, 6], R: [175, 20] }} holdR={<Rock2 />} tint={TORCH} frame={f} res={1536} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 14 — "He throws a stone." — the stone leaves his hand and drops past the camera */
const S14: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const thrown = f >= 6;
  const t = Math.max(0, (f - 6) / 30);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.7, 21.2, -1.1], l: [0.1, 22.4, SEN[2]], fov: 48 }, { f: dur, p: [0.7, 21.0, -0.8], l: [0.15, 22.1, SEN[2]], fov: 48 }]} />
        <NightLights shadowAt={[0, WALK_Y, -4]} shadowSize={8} />
        <NightSky />
        <NorthFace3 />
        <Card who="sentry" p={SEN} size={S} expr="grin" pose={thrown ? { L: [8, 6], R: [100, 10] } : { L: [8, 6], R: [175, 20] }} holdR={thrown ? undefined : <Rock2 />} tint={TORCH} frame={f} res={1024} />
        {thrown && <Stone3 p={[0.45 + t * 0.4, 23.0 + t * 1.2 - t * t * 4.9, SEN[2] + 0.3 + t * 3.2]} />}
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 15 — "It smashes down right next to them." — impact on the ledge */
const S15: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 9;
  const fall = clamp01(f / hit);
  const imp: V3 = [1.2, 0.35, ledgeZ(1.2) - 0.1];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1.6, 1.5, 3.2], l: [0.15, 1.0, -1.5], fov: 46 }, { f: dur, p: [1.45, 1.45, 2.9], l: [0.15, 1.0, -1.5], fov: 46 }]} shake={f >= hit && f < hit + 8 ? 0.05 : 0} />
        <NightLights shadowAt={[0, 0, -1]} shadowSize={6} />
        <NightSky />
        <NorthFace3 />
        {f < hit && <Stone3 p={[imp[0], imp[1] + (1 - fall) * 8, imp[2]]} />}
        <Pebbles at={imp} t={(f - hit) / 18} />
        {([[-1.0, "scot"], [-0.2, "randolph"], [0.55, "francis"]] as const).map(([x, w], i) => <Card key={i} who={w} p={[x, LEDGE_Y, ledgeZ(x)]} size={S} expr={f >= hit ? "shocked" : "worried"} pose={f >= hit ? "armsUp" : "idle"} squash={f >= hit && f < hit + 4 ? 0.92 : 1} tint={NIGHT} frame={f + i * 4} res={1024} />)}
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><Word x={760} y={560} text="CRACK!" t={(f - hit) / 6} s={1.0} rot={8} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 16 — "Nobody moves." — close-up on Randolph, frozen */
const S16: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const R: V3 = [-0.2, LEDGE_Y, ledgeZ(-0.2)];
  const t: V3 = [R[0], R[1] + 1.12, R[2]];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 1.5, 0.05, 0.02), l: t, fov: 40 }, { f: dur, p: cam(t, 1.35, 0.04, 0.02), l: t, fov: 40 }]} />
        <NightLights shadowAt={[0, 0, -1]} shadowSize={6} />
        <NightSky />
        <NorthFace3 />
        <Card who="randolph" p={R} size={S} expr="shocked" tint={NIGHT} frame={f} res={2048} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><Sweat x={740} y={640} t={(f % 24) / 24} /></Over>
    </AbsoluteFill>
  );
};

/* 17 — "Nobody breathes." — wide: everyone pressed flat against the rock */
const S17: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 1.2, 6.6], l: [0, 0.9, -1.6], fov: 50 }, { f: dur, p: [0, 1.2, 6.2], l: [0, 0.9, -1.6], fov: 50 }]} />
        <NightLights shadowAt={[0, 0, -1]} shadowSize={8} />
        <NightSky />
        <NorthFace3 />
        {([[-1.5, "scot"], [-0.7, "scot"], [0.05, "randolph"], [0.8, "francis"], [1.55, "scot"]] as const).map(([x, w], i) => <Card key={i} who={w} p={[x, LEDGE_Y, ledgeZ(x) - 0.12]} size={S} expr="worried" pose={{ L: [30, 0], R: [30, 0] }} blink={1} tint={NIGHT} frame={f} res={768} />)}
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 18 — "But the guard can't see a thing." — he laughs and wanders off with his apple */
const S18: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 6, dur, 0, -1.9, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.35, 22.6, -7.5], l: [0, 22.45, WALK_Z], fov: 44 }, { f: dur, p: [-1.2, 22.6, -7.7], l: [-1.7, 22.45, WALK_Z], fov: 44 }]} />
        <NightLights {...WALL_LIGHT} />
        <NightSky />
        <NorthFace3 />
        <Card who="sentry" p={[x, WALK_Y, WALK_Z]} size={S} expr="happy" talk={Math.abs(Math.sin(f * 0.6)) * 0.5} walk={f > 6 ? f * 0.3 : null} pose={{ L: [8, 6], R: [30, -120] }} holdR={<Apple />} tint={TORCH} frame={f} res={1024} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><Word x={760} y={520} text="HA HA!" t={(f - 2) / 6} s={0.8} rot={8} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 19 — "He was just fooling around." — relief on the ledge */
const S19: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t: V3 = [0.05, 1.1, ledgeZ(0.05)];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 3.3, 0.1, 0.06), l: t, fov: 40 }, { f: dur, p: cam(t, 3.0, 0.08, 0.06), l: t, fov: 40 }]} />
        <NightLights shadowAt={[0, 0, -1]} shadowSize={6} />
        <NightSky />
        <NorthFace3 />
        <Card who="randolph" p={[-0.35, LEDGE_Y, ledgeZ(-0.35)]} size={S} expr="happy" pose={{ L: [8, 6], R: [25, -160] }} tint={NIGHT} frame={f} res={1024} />
        <Card who="francis" p={[0.45, LEDGE_Y, ledgeZ(0.45)]} size={S} expr="wink" pose={{ L: [8, 6], R: [120, -60] }} tint={NIGHT} frame={f + 3} res={1024} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 20 — "Then they hook a rope ladder over the wall" — the hook bites the parapet, a Scot climbs rung by rung */
const S20: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const len = ease(f, 0, 9, 3, 24, Easing.out(Easing.quad));
  const cyc = Math.min(5, Math.max(0, (f - 12) / 11));
  const k = Math.floor(cyc), fr = cyc - k;
  const feet = PARA_Y - 2.6 + 0.4 * (k + fr * fr * (3 - 2 * fr));
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [GAP + 2.0, 23.4, -0.7], l: [GAP, 21.2, WALL_Z + 0.2], fov: 46 }, { f: dur, p: [GAP + 2.2, 23.6, -0.9], l: [GAP, 21.7, WALL_Z + 0.1], fov: 46 }]} shake={f > 7 && f < 11 ? 0.02 : 0} />
        <NightLights shadowAt={[2, WALK_Y, -3]} shadowSize={6} />
        <NightSky />
        <NorthFace3 ladder={len} />
        <Card who="scot" p={[GAP, feet, WALL_Z + 0.36]} size={S} expr="determined" pose={climb(f)} climbing={cyc * Math.PI} grip="ladder" turn={0.35} tint={NIGHT} frame={f} res={1024} shadow={false} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><Word x={760} y={540} text="CLINK!" t={(f - 8) / 6} s={0.8} rot={8} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 21 — "and take the castle by surprise." — courtyard chaos, the saltire rises */
const S21: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const run = ease(f, 0, dur * 0.8, 0, 1, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [2.4, 1.7, 5.2], l: [0.3, 1.3, -2.5], fov: 48 }, { f: dur, p: [4.2, 4.8, 8.6], l: [0.6, 2.0, -3.4], fov: 48 }]} />
        <NightLights shadowAt={[0, 0, -3]} shadowSize={12} keyPos={[-20, 40, 20]} key={1.4} />
        <NightSky />
        <Courtyard3 flag={ease(f, 4, dur, 0, 1)} />
        <Card who="constable" p={[-1.4, 0, -3.0]} size={S} expr="shocked" pose="armsUp" tint={TORCH} frame={f} res={1024} />
        {[0, 1].map((i) => <Card key={i} who="sentry" p={[-3.2 + i * 1.0, 0, -4.4 - i * 0.5]} size={S} sit={f < 12} expr={f < 12 ? "dazed" : "shocked"} pose={f < 12 ? "idle" : "armsUp"} tint={TORCH} frame={f + i * 7} res={768} />)}
        {[0, 1, 2].map((i) => <Card key={`s${i}`} who={i === 1 ? "randolph" : "scot"} p={[3.0 - run * 2.4 + i * 0.9, 0, 1.6 - run * 3.0 + i * 0.5]} size={S} expr="determined" walk={f * 0.45 + i} run pose="run" holdR={<Sword />} tint={TORCH} frame={f} res={768} />)}
        <Grade look="night" tone="neutral" threshold={1.0} bloom={0.8} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 22 — "So how did Francis know a path up a cliff..." — on the wall, too relaxed */
const FW: V3 = [-0.05, WALK_Y, WALK_Z], RW: V3 = [0.8, WALK_Y, WALK_Z - 0.45];
const S22: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.25, 22.65, -8.6], l: [0.38, 22.35, -4.8], fov: 42 }, { f: dur, p: [0.3, 22.6, -9.0], l: [0.38, 22.35, -4.8], fov: 42 }]} />
        <NightLights {...WALL_LIGHT} />
        <NightSky />
        <NorthFace3 ladder={23} />
        <Card who="francis" p={FW} size={S} expr="grin" pose="hips" lean={-6} tint={TORCH} frame={f} res={1024} />
        <Card who="randolph" p={RW} size={S} expr="sideeye" pose={{ L: [8, 6], R: [20, -30] }} holdR={<Sword />} tint={TORCH} frame={f + 4} res={1024} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
      <Over><Word x={540} y={430} text="SO HOW?" t={(f - 4) / 8} s={1.0} rot={-5} color="#FFE680" /></Over>
    </AbsoluteFill>
  );
};

/* 23 — "...nobody could climb?" — Randolph narrows his eyes */
const S23: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t: V3 = [RW[0], RW[1] + 1.12, RW[2]];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(t, 1.7, IN - 0.12, 0.03), l: t, fov: 40 }, { f: dur, p: cam(t, 1.5, IN - 0.09, 0.03), l: t, fov: 40 }]} />
        <NightLights {...WALL_LIGHT} />
        <NightSky />
        <NorthFace3 ladder={23} />
        <Card who="randolph" p={RW} size={S} expr="sideeye" pose={{ L: [42, -115], R: [22, -152] }} tint={TORCH} frame={f} res={2048} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 24 — FLASHBACK "Because years before, he lived in that castle," — out of the window and down his rope */
const S24: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const y = ease(f, 0, dur, SILL_Y - 1.2, SILL_Y - 1.75, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [WIN[0] + 1.9, SILL_Y + 0.5, WIN[2] + 3.9], l: [WIN[0], SILL_Y - 0.1, WIN[2]], fov: 46 }, { f: dur, p: [WIN[0] + 1.6, SILL_Y + 0.3, WIN[2] + 3.5], l: [WIN[0], SILL_Y - 0.35, WIN[2]], fov: 46 }]} />
        <NightLights shadowAt={[5, 16, -3]} shadowSize={8} />
        <NightSky />
        <NorthFace3 windowLit />
        <Card who="francis" p={[WIN[0], y, WIN[2] + 0.33]} size={S} expr="love" pose={climb(f)} climbing={-f * 0.25} grip="rope" turn={0.6} tint={WARM} frame={f} res={1024} shadow={false} />
        <Grade look="palace" tone="neutral" threshold={1.0} grain={0.16} vignette={0.85} />
      </Stage>
      <Over><g opacity={0.92}><rect x={40} y={140} width={330} height={74} rx={12} fill="#5A3A20" stroke={INK} strokeWidth={6} /><text x={205} y={192} textAnchor="middle" fontFamily={FONT} fontSize={44} fill="#FBF0D0">YEARS EARLIER</text></g></Over>
    </AbsoluteFill>
  );
};

/* 25 — "and he used to sneak down that rock at night" — hand over hand down the rope */
const S25: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const X = WIN[0], y0 = 11.5, y1 = 8.2;
  const y = ease(f, 0, dur, y0, y1, Easing.linear);
  const tg = (yy: number): V3 => [X, yy + 0.9, climbZ(X, yy)];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam(tg(y0), 3.5, 0.4, 0.4), l: tg(y0), fov: 46 }, { f: dur, p: cam(tg(y1), 3.3, 0.35, 0.36), l: tg(y1), fov: 46 }]} />
        <NightLights shadowAt={[5, 9, -2]} shadowSize={8} />
        <NightSky />
        <NorthFace3 windowLit />
        <Card who="francis" p={[X, y, climbZ(X, y)]} size={S} expr="love" pose={climb(f)} climbing={-f * 0.3} grip="rope" turn={0.55} tint={WARM} frame={f} res={1024} shadow={false} />
        <Grade look="palace" tone="neutral" threshold={1.0} grain={0.16} vignette={0.85} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 26 — "to visit his girlfriend" — her candlelit window in town */
const S26: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-1.3, 1.6, 5.4], l: [1.6, 2.4, -1.6], fov: 46 }, { f: dur, p: [-1.0, 1.7, 4.6], l: [1.7, 2.5, -1.7], fov: 46 }]} />
        <NightLights shadowAt={[1, 0, -2]} shadowSize={10} fog={[30, 260]} />
        <NightSky />
        <TownLane3 />
        <Card who="sweetheart" p={[SWEET_WIN[0] - 0.45, SWEET_WIN[1] - 1.05, SWEET_WIN[2]]} size={S} expr="love" pose="wave" tint={WARM} frame={f} res={1024} shadow={false} />
        <Card who="francis" p={[0.6, 0, -1.0]} size={S} expr="love" pose={{ L: [8, 6], R: [120, -20] }} holdR={<Flower />} tint={WARM} frame={f + 3} res={1024} />
        <Grade look="palace" tone="neutral" threshold={1.0} grain={0.16} vignette={0.85} />
      </Stage>
      <Over><Hearts f={f} x={620} y={820} /></Over>
    </AbsoluteFill>
  );
};

/* 27 — "in town." — back on the wall: Francis winks, Randolph facepalms */
const S27: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.2, 22.65, -8.3], l: [0.35, 22.4, -4.7], fov: 42 }, { f: dur, p: [0.05, 22.6, -6.9], l: [0.05, 22.5, -4.5], fov: 40 }]} />
        <NightLights {...WALL_LIGHT} />
        <NightSky />
        <NorthFace3 ladder={23} />
        <Card who="francis" p={FW} size={S} expr="wink" pose={{ L: [42, -115], R: [120, -60] }} tint={TORCH} frame={f} res={1536} />
        <Card who="randolph" p={RW} size={S} expr="dazed" pose="facepalm" tint={TORCH} frame={f + 4} res={1024} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
type Def = { id: string; line: number; cue?: string; nth?: number; C: React.FC<TShot> };
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S01 }, { id: "02-face", line: 0, cue: "cliff in the", C: S02 },
  { id: "03-castle", line: 1, C: S03 }, { id: "04-english", line: 1, cue: "held by the", C: S04 },
  { id: "05-rock", line: 2, C: S05 }, { id: "06-drop", line: 2, cue: "and the", C: S06 },
  { id: "07-randolph", line: 3, C: S07 }, { id: "08-francis", line: 3, cue: "a guide", C: S08 },
  { id: "09-uptere", line: 4, C: S09 }, { id: "10-feet", line: 5, C: S10 },
  { id: "11-climb", line: 6, C: S11 }, { id: "12-guard", line: 6, cue: "Right above", C: S12 },
  { id: "13-shout", line: 7, C: S13 },
  { id: "14-throw", line: 8, C: S14 }, { id: "15-smash", line: 8, cue: "It smashes", C: S15 },
  { id: "16-freeze", line: 9, C: S16 }, { id: "17-breathe", line: 9, cue: "Nobody", nth: 2, C: S17 },
  { id: "18-laugh", line: 10, C: S18 }, { id: "19-relief", line: 10, cue: "He was just", C: S19 },
  { id: "20-hook", line: 11, C: S20 }, { id: "21-take", line: 11, cue: "take the", C: S21 },
  { id: "22-sohow", line: 12, C: S22 }, { id: "23-suspicious", line: 12, cue: "a cliff", C: S23 },
  { id: "24-window", line: 13, C: S24 }, { id: "25-sneak", line: 13, cue: "to sneak", C: S25 }, { id: "26-girl", line: 13, cue: "visit his", C: S26 },
  { id: "27-wink", line: 13, cue: "in town.", C: S27 },
];
export const EDIN_FRAMES = msF(timeline.durationMs) + 20;
const shotStart = (s: Def) => {
  const l0 = timeline.lines[s.line].startMs;
  if (!s.cue) return msF(l0);
  const cs = timeline.captions.filter((c) => c.startMs >= l0 && c.text.includes(s.cue!));
  const c = cs[(s.nth ?? 1) - 1];
  return c ? msF(c.startMs) : msF(l0);
};
export const EDIN_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? EDIN_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  return { ...s, from, dur: to - from };
});
const Body: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ backgroundColor: "#0C1020" }}>
    {EDIN_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    {audio && <Audio src={staticFile("edin/mix.wav")} />}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
export const EdinShort: React.FC = () => <Body audio />;
export const EdinSilent: React.FC = () => <Body audio={false} />;
export const Edin3DShort: React.FC = () => <Is3D.Provider value><Body audio /></Is3D.Provider>;
export const Edin3DSilent: React.FC = () => <Is3D.Provider value><Body audio={false} /></Is3D.Provider>;
export const _e = { at };
