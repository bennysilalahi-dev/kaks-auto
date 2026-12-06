import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "../Captions";
import envData from "../data/musa_env.json";
import timeline from "../data/musa_timeline.json";
import { FONT } from "../three/common";
import { boing, clamp01, ease, Layer, rng, Scene, Sparkle, SpeedLines, Sweat, Twinkles, Word } from "./lib";
import { Balance, Camel, Cairo, Desert, FLOOR, Giza, GoldBar, GoldHills, IOU, MaliCourt, Nugget, Parasol, PriceBoard, Sack, SultanHall, YearCal } from "./mali";
import { Chest } from "./pirate";
import { chat, Flash, NameTag, Sunburst } from "./shots";
import { INK, Toon, type Who } from "./Toon";

/* ======================================================================== *
 *  "The king who crashed the price of gold" — Mansa Musa of Mali, 1324.    *
 *  2D illustrated style, one component per shot synced to the narration.   *
 * ======================================================================== */

const FPS = 30, LEAD = 2;
const msF = (ms: number) => Math.round((ms / 1000) * FPS);
const ENV = envData as number[];
const LINES = timeline.lines;
const speak = (g: number, i: number) => {
  const a = msF(LINES[i].startMs), b = msF(LINES[i].endMs);
  if (g < a || g > b + 1) return 0;
  return clamp01((((ENV[g - 1] ?? 0) + 2 * (ENV[g] ?? 0) + (ENV[g + 1] ?? 0)) / 4) * 1.15);
};
const camY = (wy: number, z: number, sy = 880) => wy - (sy - 960) / z;
type TShot = { dur: number; from: number };
const at = (ms: number, from: number) => msF(ms) - from + LEAD;
const capMs = (text: string, line: number) => {
  const l0 = LINES[line].startMs;
  return timeline.captions.find((c) => c.startMs >= l0 && c.text.includes(text))?.startMs ?? l0;
};

/* ---------------------------------- small bits ---------------------------------- */
const Dinar: React.FC<{ x: number; y: number; s?: number; spin?: number }> = ({ x, y, s = 1, spin = 0 }) => {
  const k = Math.abs(Math.cos(spin)) * 0.85 + 0.15;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * k} ${s})`}>
      <circle r={26} fill="url(#gold)" stroke={INK} strokeWidth={4} />
      <circle r={17} fill="none" stroke="#A87018" strokeWidth={3} />
      <path d="M 0 -10 L 3 -3 L 10 -3 L 4 2 L 6 10 L 0 5 L -6 10 L -4 2 L -10 -3 L -3 -3 Z" fill="#A87018" />
    </g>
  );
};
const GoldRain: React.FC<{ f: number; from?: number; n?: number; seed?: number }> = ({ f, from = 0, n = 26, seed = 17 }) => {
  if (f < from) return null;
  const g = rng(seed);
  return <g>{Array.from({ length: n }, (_, i) => { const x = g() * 1080, sp = 14 + g() * 10, y0 = g() * 900; const y = ((f - from) * sp + y0) % 2100 - 200; return <Dinar key={i} x={x} y={y} s={1.1} spin={f * 0.3 + i} />; })}</g>;
};
/** coins arcing from a hand (hx,hy) toward a target zone */
const Toss: React.FC<{ f: number; hx: number; hy: number; dir?: number; n?: number; from?: number; every?: number }> = ({ f, hx, hy, dir = 1, n = 14, from = 0, every = 3 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const t0 = from + i * every, t = (f - t0) / 26;
      if (t < 0 || t > 1) return null;
      const g = rng(i + 3);
      const vx = (260 + g() * 320) * dir, vy = -(420 + g() * 260);
      return <Dinar key={i} x={hx + vx * t} y={hy + vy * t + 900 * t * t} s={0.9} spin={f * 0.4 + i} />;
    })}
  </g>
);
const Moth: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  if (t <= 0 || t > 1.4) return null;
  const f = useCurrentFrame();
  const fl = Math.abs(Math.sin(f * 1.2)) * 0.8 + 0.2;
  return (
    <g transform={`translate(${x + Math.sin(t * 8) * 40 + t * 60} ${y - t * 260})`}>
      <path d={`M 0 0 Q ${-36} ${-30 * fl} -40 ${6} Q -16 10 0 0 Q 16 10 40 6 Q 36 ${-30 * fl} 0 0 Z`} fill="#A8A094" stroke={INK} strokeWidth={3} />
      <ellipse cx={0} cy={4} rx={6} ry={14} fill="#6A6258" stroke={INK} strokeWidth={2} />
    </g>
  );
};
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
/** Musa riding a camel: camel origin (x,y), scale s */
const MusaOnCamel: React.FC<{ x: number; y: number; s?: number; f: number; walk?: number | null; load?: "gold" | "empty" | "none"; expr?: "smug" | "happy" | "worried" | "neutral" | "determined"; pose?: string | { L: [number, number]; R: [number, number] }; camelExpr?: "smug" | "neutral" | "tired"; holdR?: React.ReactNode; fixR?: React.ReactNode; flip?: boolean }> = ({ x, y, s = 1, f, walk = null, load = "gold", expr = "smug", pose = "idle", camelExpr = "neutral", holdR, fixR, flip }) => {
  const bob = walk === null ? 0 : Math.abs(Math.sin(walk)) * 6 * s;
  return (
    <g>
      <Camel x={x} y={y} s={s} walk={walk} load="none" expr={camelExpr} flip={flip} />
      <Toon who="musa" x={x + (flip ? 1 : -1) * -10 * s} y={y - 300 * s - bob} s={s * 0.95} sit expr={expr} pose={pose} frame={f} holdR={holdR} fixR={fixR} flip={flip} />
      {load !== "none" && <g transform={`translate(${x + (flip ? 1 : -1) * 120 * s} ${y - 250 * s - bob}) scale(${s})`}><Sack x={0} y={0} s={1.1} spill={load === "gold"} empty={load === "empty"} /></g>}
    </g>
  );
};

/* ======================================================================== */
/* 01 — hook: the emperor under his royal parasol, tossing gold like confetti */
/* ======================================================================== */
const S01: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.12, 1.3);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1290, z, 900), z }}>
        <MaliCourt glow={0.6} />
        <Layer d={1}>
          <Parasol x={700} y={FLOOR + 110} s={1.25} tilt={4} />
          <Toon who="maliherald" x={860} y={FLOOR + 140} s={1.45} expr="happy" pose={{ L: [8, 6], R: [40, -60] }} frame={f + 5} />
          <Toon who="musa" x={500} y={FLOOR + 120} s={1.65} expr="happy" pose={{ L: [42, -115], R: [150 - Math.abs(Math.sin(f * 0.35)) * 40, 20] }} frame={f} />
          <Toss f={f} hx={560} hy={FLOOR - 380} dir={1} n={24} every={2} />
          <Toss f={f} hx={560} hy={FLOOR - 380} dir={-1} n={18} from={4} every={3} />
          <Twinkles x={540} y={FLOOR - 400} r={260} n={8} s={1} seed={2} />
        </Layer>
        <Layer d={0}><Word x={540} y={340} text="1324" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 02 — "he crashed the price of gold in an entire country." — the price board plunges */
const S02: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const drop = ease(f, 6, 20, 0, 1, Easing.in(Easing.quad));
  const price = drop < 0.5 ? 25 : drop < 0.85 ? 24 : 22;
  const z = ease(f, 0, dur, 1.2, 1.32);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1250, z, 900), z, shake: f > 18 && f < 26 ? 8 : 0 }}>
        <Cairo market={false} />
        <Layer d={1}>
          <PriceBoard x={540} y={FLOOR - 560} s={1.25} price={price} trend={-drop} />
          <Toon who="merchant" x={300} y={FLOOR + 140} s={1.5} expr={f > 16 ? "shocked" : "neutral"} pose={f > 16 ? "armsUp" : "hips"} frame={f} />
          <Toon who="cairene1" x={800} y={FLOOR + 150} s={1.45} flip expr={f > 18 ? "shocked" : "neutral"} pose={f > 18 ? { L: [8, 6], R: [25, -160] } : "idle"} frame={f + 7} />
        </Layer>
        <Layer d={0}><Word x={540} y={330} text="CRASH!" t={(f - 18) / 6} s={1.1} rot={-6} color="#FF5A3A" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 03 — "You see, Mansa Musa rules the Mali Empire," */
const S03: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.25, 1.36);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 520, y: camY(1270, z, 880), z }}>
        <MaliCourt />
        <Layer d={1}>
          <Parasol x={720} y={FLOOR + 100} s={1.2} />
          <Toon who="musa" x={520} y={FLOOR + 110} s={1.65} expr="smug" pose={{ L: [42, -115], R: [60, -70] }} fixR={<g transform="translate(0 -20)"><Nugget s={1.1} /></g>} frame={f} talk={0} />
        </Layer>
        <NameTag text="MANSA MUSA" sub="Emperor of Mali" f={f} at={4} y={330} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 04 — "and Mali is sitting on mountains of gold." — the king atop a gold mountain */
const S04: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.6, 1.05, Easing.inOut(Easing.cubic));
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: ease(f, 0, dur, 780, 1080), z }}>
        <GoldHills />
        <Layer d={0.6}>
          <Toon who="musa" x={540} y={790} s={1.25} sit expr="happy" pose="cheer" frame={f} bob={Math.abs(Math.sin(f * 0.3)) * 8} />
        </Layer>
        <Layer d={1}>
          <Toon who="malisoldier" x={160} y={FLOOR + 120} s={1.35} expr="happy" pose={{ L: [60, -40], R: [60, -40] }} fixR={<g transform="translate(-30 10)"><ellipse rx={70} ry={20} fill="#6A4A2E" stroke={INK} strokeWidth={4} /><ellipse rx={50} ry={12} fill="url(#gold)" /></g>} frame={f} />
          <Toon who="maliherald" x={920} y={FLOOR + 130} s={1.35} flip expr="love" pose="carry" fixR={<GoldBar x={-30} y={20} s={1} />} frame={f + 6} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 05 — "So he heads to Mecca" — the royal caravan sets off across the dunes */
const S05: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = 1.08;
  const x = ease(f, 0, dur, 380, 560, Easing.linear);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1300, z, 940), z }}>
        <Desert mood="day" caravan />
        <Layer d={1}>
          <Toon who="maliherald" x={x + 420} y={FLOOR + 130} s={1.25} expr="determined" walk={f * 0.35} pose={{ L: [8, 6], R: [30, -40] }} holdR={<g><rect x={-7} y={-120} width={14} height={300} fill="url(#goldH)" stroke={INK} strokeWidth={3} /><circle cx={0} cy={-128} r={18} fill="url(#gold)" stroke={INK} strokeWidth={3} /></g>} frame={f} />
          <MusaOnCamel x={x} y={FLOOR + 140} s={1.05} f={f} walk={f * 0.3} load="gold" expr="happy" pose="wave" />
          <Camel x={x - 520} y={FLOOR + 150} s={0.95} walk={f * 0.3 + 1} load="gold" />
        </Layer>
        <Sign text="TO MECCA →" f={f} at={6} y={330} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 06 — "sixty thousand people" — drone-high: an endless line across the Sahara */
const S06: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 0.92, 1.0);
  const n = Math.round(ease(f, 0, 18, 0, 60000, Easing.out(Easing.cubic)));
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: 1180, z }}>
        <Desert mood="day" caravan />
        <Layer d={0.6}>
          {Array.from({ length: 14 }, (_, i) => { const xx = ((i * 150 + f * 3) % 2100) - 500; const yy = 1330 + Math.sin(i) * 10; const w: Who = (["malisoldier", "maliherald", "malisoldier"] as const)[i % 3]; return i % 4 === 1 ? <Camel key={i} x={xx} y={yy + 20} s={0.42} walk={f * 0.3 + i} load="gold" /> : <Toon key={i} who={w} x={xx} y={yy} s={0.55} walk={f * 0.35 + i} frame={f + i * 7} />; })}
        </Layer>
        <Layer d={1}>
          {Array.from({ length: 8 }, (_, i) => { const xx = ((i * 290 + f * 6) % 2400) - 650; const w: Who = (["malisoldier", "maliherald"] as const)[i % 2]; return i % 3 === 2 ? <Camel key={i} x={xx} y={FLOOR + 160} s={0.8} walk={f * 0.3 + i} load="gold" /> : <Toon key={i} who={w} x={xx} y={FLOOR + 150} s={1.05} walk={f * 0.35 + i} expr="determined" frame={f + i * 5} />; })}
        </Layer>
        <Layer d={0}><Plaque f={f} at={2} big={n.toLocaleString("en-US")} small="PEOPLE IN THE CARAVAN" y={430} /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 07 — "and camels loaded with gold." — close on a smug camel; a bar slips off */
const S07: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.35, 1.48);
  const fall = clamp01((f - 14) / 10);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: camY(1260, z, 880), z }}>
        <Desert mood="day" />
        <Layer d={1}>
          <Camel x={520} y={FLOOR + 150} s={1.2} walk={f * 0.22} load="gold" expr="smug" chew={Math.abs(Math.sin(f * 0.4))} necklace />
          <GoldBar x={440 + fall * 60} y={FLOOR - 230 + fall * fall * 380} s={0.9} rot={fall * 70} />
          <Twinkles x={480} y={FLOOR - 350} r={180} n={7} s={1} seed={5} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 08 — "On the way, he stops in Cairo" — the camp by the pyramids at sunset */
const S08: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.0, 1.12);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 960), z }}>
        <Giza mood="sunset" />
        <Layer d={1}>
          <Camel x={260} y={FLOOR + 150} s={0.95} load="gold" expr="tired" />
          <Toon who="malisoldier" x={560} y={FLOOR + 140} s={1.3} expr="happy" pose="point" frame={f} />
          <Toon who="maliherald" x={850} y={FLOOR + 150} s={1.3} flip expr="happy" pose="wave" frame={f + 4} />
        </Layer>
        <Sign text="CAIRO, EGYPT" sub="JULY 1324" f={f} at={4} y={330} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 09 — "to meet the Sultan of Egypt." — the Sultan on his dais in the Citadel */
const S09: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.15, 1.3);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1180, z, 900), z }}>
        <SultanHall />
        <Layer d={1}>
          <Toon who="sultan" x={540} y={1370} s={1.55} sit expr="smug" pose="hips" frame={f} />
          <Toon who="emir" x={170} y={FLOOR + 140} s={1.4} expr="neutral" pose="present" frame={f + 3} />
        </Layer>
        <NameTag text="SULTAN AL-NASIR" sub="Mamluk ruler of Egypt" f={f} at={4} y={230} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 10 — the official: "Kiss the ground before the Sultan!" */
const S10: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const z = ease(f, 0, dur, 1.5, 1.62);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 470, y: camY(1260, z, 860), z, shake: f < 6 ? 4 : 0 }}>
        <SultanHall />
        <Layer d={1}>
          <Toon who="sultan" x={760} y={1370} s={1.4} sit expr="smug" pose="hips" frame={f} />
          <Toon who="emir" x={420} y={FLOOR + 110} s={1.65} expr="shout" talk={speak(g, 4)} pose={{ L: [42, -115], R: [60 + Math.sin(f * 0.5) * 8, 40] }} frame={f} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 11 — Musa: "I bow only to God, who created me." — he points to the sky; the court gasps */
const S11: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const z = ease(f, 0, dur, 1.45, 1.58);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1270, z, 860), z }}>
        <SultanHall />
        <Layer d={1}>
          <Toon who="sultan" x={850} y={1370} s={1.3} sit expr={f > 12 ? "shocked" : "smug"} pose="hips" frame={f} />
          <Toon who="emir" x={170} y={FLOOR + 140} s={1.4} expr="shocked" pose="armsUp" frame={f} />
          <Toon who="musa" x={560} y={FLOOR + 110} s={1.7} expr="determined" talk={speak(g, 5)} pose={f > 10 ? "pointUp" : "hips"} frame={f} tilt={-4} />
          {f > 10 && <g transform={`translate(610 ${FLOOR - 640})`} opacity={clamp01((f - 10) / 8)}><circle r={120} fill="url(#glowW)" /></g>}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 12 — "Then he starts handing out gold" — Cairo street, chest open, gold flies */
const S12: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.12, 1.24);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 900), z }}>
        <Cairo />
        <Layer d={1}>
          <Chest x={300} y={FLOOR + 140} s={1.3} open={ease(f, 0, 8, 0, 1)} />
          <Toon who="musa" x={470} y={FLOOR + 120} s={1.6} expr="happy" pose={{ L: [40, -40], R: [140 - Math.abs(Math.sin(f * 0.4)) * 60, 10] }} frame={f} />
          <Toss f={f} hx={540} hy={FLOOR - 400} dir={1} n={30} every={2} />
          <Toon who="cairene1" x={830} y={FLOOR + 150} s={1.4} flip expr="love" pose="cheer" frame={f} bob={Math.abs(Math.sin(f * 0.4)) * 14} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 13 — "to officials, merchants," — gifts pop in for each */
const S13: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const a1 = at(capMs("officials", 6), from), a2 = at(capMs("merchants", 6), from);
  const z = ease(f, 0, dur, 1.2, 1.28);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 900), z }}>
        <Cairo />
        <Layer d={1}>
          <Toon who="emir" x={300} y={FLOOR + 130} s={1.5} expr={f >= a1 ? "love" : "neutral"} pose="carry" fixR={f >= a1 ? <g transform={`translate(-34 40) scale(${boing(f, a1, 10)})`}><Sack x={0} y={0} s={1} spill /></g> : undefined} frame={f} />
          <Toon who="merchant" x={780} y={FLOOR + 140} s={1.5} flip expr={f >= a2 ? "love" : "neutral"} pose="carry" fixR={f >= a2 ? <g transform={`translate(-34 40) scale(${boing(f, a2, 10)})`}><GoldBar x={0} y={0} s={1.1} /><GoldBar x={0} y={-34} s={1} /></g> : undefined} frame={f + 5} />
        </Layer>
        <Layer d={0}>
          <Word x={300} y={560} text="OFFICIALS" t={(f - a1) / 6} s={0.62} rot={-6} color="#FFE680" />
          <Word x={780} y={500} text="MERCHANTS" t={(f - a2) / 6} s={0.62} rot={6} color="#FFE680" />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 14 — "almost everyone." — the whole street holds gold, even the camel */
const S14: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.0, 1.08);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 960), z }}>
        <Cairo gold={0.4} />
        <Layer d={1}>
          <Camel x={860} y={FLOOR + 160} s={0.8} expr="smug" necklace chew={Math.abs(Math.sin(f * 0.4))} />
          {([["cairene2", 120], ["cairene1", 330], ["merchant", 540]] as const).map(([w, x], i) => (
            <Toon key={w} who={w} x={x} y={FLOOR + 150} s={1.2} expr="love" pose="cheer" frame={f + i * 5} bob={Math.abs(Math.sin(f * 0.4 + i)) * 16} />
          ))}
          <GoldRain f={f} n={18} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 15 — "Soon there's so much gold in Cairo," — the merchant sweeps gold off his doorstep */
const S15: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.2, 1.3);
  const sw = Math.sin(f * 0.35) * 25;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 900), z }}>
        <Cairo gold={1} />
        <Layer d={1}>
          {Array.from({ length: 22 }, (_, i) => { const g = rng(i + 9); return <Dinar key={i} x={120 + g() * 840} y={FLOOR + 60 + g() * 150} s={0.9} spin={1.4} />; })}
          <Toon who="merchant" x={480} y={FLOOR + 120} s={1.6} expr="worried" pose={{ L: [30, -40], R: [40 + sw * 0.4, -30] }} frame={f}
            holdR={<g transform={`rotate(${sw})`}><rect x={-6} y={-40} width={12} height={260} fill="#8A5A30" stroke={INK} strokeWidth={3} /><path d="M -40 220 L 40 220 L 50 290 L -50 290 Z" fill="#D8B060" stroke={INK} strokeWidth={4} /></g>} />
          <Toss f={f} hx={640} hy={FLOOR + 100} dir={1} n={10} every={4} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 16 — "it isn't worth as much anymore." — the money-changer's board drops 25 → 22 */
const S16: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = ease(f, 4, 26, 0, 1);
  const price = Math.round(25 - 3 * k);
  const z = ease(f, 0, dur, 1.22, 1.32);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1220, z, 900), z }}>
        <Cairo market={false} />
        <Layer d={1}>
          <PriceBoard x={560} y={FLOOR - 640} s={1.15} price={price} trend={-k} />
          <Balance x={300} y={FLOOR - 330} s={0.9} tip={-14 * k} left={<Dinar x={0} y={-20} s={1.2} />} right={<g>{[0, 1, 2].map((i) => <ellipse key={i} cx={-30 + i * 30} cy={-14} rx={22} ry={12} fill="#C8C8D0" stroke={INK} strokeWidth={3} />)}</g>} />
          <Toon who="merchant" x={780} y={FLOOR + 140} s={1.45} flip expr="dazed" pose="shrug" frame={f} />
        </Layer>
        <Layer d={0}><Word x={860} y={880} text="MEH." t={(f - 22) / 6} s={0.8} rot={-8} color="#FFF" /></Layer>
      </Scene>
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
      <Scene cam={{ x: 540, y: camY(1200, 1.3, 860), z: 1.3 }}>
        <Cairo market={false} />
        <Layer d={1}>
          <YearCal x={540} y={FLOOR - 560} s={1.5} year={yr} flip={t % 1} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 18 — "the price still hasn't recovered." — cobwebs on the board, the merchant has aged */
const S18: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.25, 1.34);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1220, z, 900), z }}>
        <Cairo market={false} />
        <Layer d={1}>
          <PriceBoard x={560} y={FLOOR - 640} s={1.15} price={22} title="STILL..." />
          <g transform={`translate(${560 + 230 * 1.15} ${FLOOR - 640 - 200 * 1.15})`} stroke="#F4F4F0" strokeWidth={3} fill="none" opacity={0.9}>{[0, 1, 2, 3].map((k) => <path key={k} d={`M 0 0 L ${-90 + k * 10} ${k * 34}`} />)}{[30, 60, 90].map((r) => <path key={r} d={`M ${-r} 0 Q ${-r * 0.7} ${r * 0.4} ${-r * 0.75} ${r}`} />)}</g>
          <Toon who="cairene2" x={300} y={FLOOR + 140} s={1.5} expr="dazed" pose={{ L: [8, 6], R: [30, -60] }} holdR={<rect x={-6} y={-40} width={12} height={300} fill="#8A5A30" stroke={INK} strokeWidth={3} />} lean={6} frame={f} />
          <Toon who="merchant" x={800} y={FLOOR + 140} s={1.45} flip expr="worried" pose="hips" frame={f} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 19 — "And the twist?" */
const S19: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: 960, z: ease(f, 0, dur, 1.0, 1.1) }}>
        <Layer d={0}><Sunburst x={540} y={900} o={1} f={f} c1="#8A5AC8" c2="#5A2E9A" /></Layer>
        <Layer d={1}>
          <Toon who="musa" x={540} y={1540} s={1.7} expr="smug" pose="hips" frame={f} />
        </Layer>
        <Layer d={0}><Word x={540} y={470} text="THE TWIST?" t={(f - 2) / 8} s={1.05} rot={-5} color="#FFE680" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 20 — "He gives away so much," — he reaches into the chest... a moth */
const S20: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.35, 1.45);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1290, z, 880), z }}>
        <Giza mood="sunset" />
        <Layer d={1}>
          <Toon who="musa" x={430} y={FLOOR + 110} s={1.6} expr={f > 14 ? "shocked" : "neutral"} pose={{ L: [8, 6], R: [70, 20] }} frame={f} lean={8} />
          <Chest x={760} y={FLOOR + 150} s={1.35} open={1} empty />
          <Moth x={760} y={FLOOR - 40} t={(f - 6) / 26} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 21 — "he runs out of money." — empty sacks, the court shrugs */
const S21: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.15, 1.24);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 900), z }}>
        <Giza mood="sunset" />
        <Layer d={1}>
          <Camel x={180} y={FLOOR + 160} s={0.85} load="empty" expr="tired" />
          <Toon who="musa" x={540} y={FLOOR + 120} s={1.6} expr="worried" pose={{ L: [60, 30], R: [60, 30] }} frame={f}
            fixR={<g transform="translate(0 10)"><Sack x={0} y={70} s={0.9} empty /></g>} fixL={<g transform="translate(0 10)"><Sack x={0} y={70} s={0.9} empty /></g>} />
          <Toon who="maliherald" x={880} y={FLOOR + 150} s={1.35} flip expr="worried" pose="shrug" frame={f + 4} />
          <Sweat x={610} y={FLOOR - 560} t={(f % 20) / 20} />
        </Layer>
        <Layer d={0}><Plaque f={f} at={8} big="$0" small="THE ROYAL BUDGET" y={420} /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 22 — "So the richest king on Earth" — he tiptoes up to a merchant's stall */
const S22: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.12, 1.22);
  const x = ease(f, 0, dur * 0.7, 160, 400);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1260, z, 900), z }}>
        <Cairo />
        <Layer d={1}>
          <Toon who="musa" x={x} y={FLOOR + 120} s={1.55} expr="worried" pose="sneaky" walk={f < dur * 0.7 ? f * 0.3 : null} frame={f} />
          <Toon who="merchant" x={820} y={FLOOR + 140} s={1.5} flip expr="smug" pose="hips" frame={f} />
        </Layer>
        <Layer d={0}>
          {f > 6 && <g transform={`translate(${x * 1.17 - 80} 560) scale(${boing(f, 6, 10)})`}><rect x={-230} y={-60} width={460} height={110} rx={18} fill="#FFE680" stroke={INK} strokeWidth={6} /><text x={0} y={16} textAnchor="middle" fontFamily={FONT} fontSize={52} fill={INK}>RICHEST KING</text><path d="M 0 50 L -20 90 L 20 90 Z" fill="#FFE680" stroke={INK} strokeWidth={6} /></g>}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 23 — "has to borrow" — the merchant unrolls an I.O.U., the king signs */
const S23: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.3, 1.4);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1260, z, 880), z }}>
        <Cairo />
        <Layer d={1}>
          <Toon who="musa" x={330} y={FLOOR + 120} s={1.55} expr="worried" pose={{ L: [8, 6], R: [60, -30] }} holdR={<g transform="translate(0 -40)"><path d="M 0 0 L -10 90 L 10 90 Z" fill="#F4F4F0" stroke={INK} strokeWidth={3} /><path d="M -2 0 Q -40 -60 -10 -120 Q 10 -60 2 0 Z" fill="#F4F4F0" stroke={INK} strokeWidth={3} /></g>} frame={f} />
          <Toon who="merchant" x={820} y={FLOOR + 140} s={1.5} flip expr="smug" pose="present" frame={f} />
          <IOU x={590} y={FLOOR - 430} s={1.05} open={ease(f, 0, 10, 0, 1)} signed={ease(f, 14, 30, 0, 1)} amount="LOTS OF GOLD" />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 24 — "from the merchants he just made rich." — the stall is piled with Musa's own gold */
const S24: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.18, 1.3);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: camY(1260, z, 900), z }}>
        <Cairo gold={0.5} />
        <Layer d={1}>
          <rect x={560} y={FLOOR - 220} width={520} height={250} fill="#8A5A30" stroke={INK} strokeWidth={6} />
          {Array.from({ length: 4 }, (_, i) => <GoldBar key={i} x={640 + (i % 2) * 130} y={FLOOR - 220 - Math.floor(i / 2) * 34} s={1} />)}
          {Array.from({ length: 5 }, (_, i) => <Sack key={i} x={900 + (i % 3) * 70 - 70} y={FLOOR - 220 - Math.floor(i / 3) * 70} s={0.75} spill />)}
          <Twinkles x={820} y={FLOOR - 300} r={200} n={8} s={1} seed={9} />
          <Toon who="merchant" x={820} y={FLOOR + 140} s={1.5} flip expr="smug" pose={{ L: [42, -115], R: [60, -60] }} fixR={<Dinar x={0} y={-10} s={1.2} spin={f * 0.3} />} frame={f} />
          <Toon who="musa" x={300} y={FLOOR + 120} s={1.5} expr="dazed" pose="idle" frame={f} />
        </Layer>
        <Layer d={0}><Word x={760} y={470} text="MALI GOLD" t={(f - 6) / 6} s={0.7} rot={6} color="#FFE680" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 25 — merchant: "Pleasure doing business, Your Majesty!" — close-up, waving the I.O.U. */
const S25: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const z = ease(f, 0, dur, 1.55, 1.65);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1260, z, 860), z }}>
        <Cairo />
        <Layer d={1}>
          <Toon who="merchant" x={560} y={FLOOR + 110} s={1.7} expr="happy" talk={speak(g, 11)} pose={{ L: [42, -115], R: [120 + Math.sin(f * 0.5) * 10, 20] }} fixR={<g transform="translate(0 -40) rotate(-8)"><IOU s={0.45} open={1} signed={1} amount="LOTS OF GOLD" /></g>} frame={f} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 26 — "He crashed the price of gold," — the caravan heads home at sunset, sacks empty */
const S26: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur, 720, 560, Easing.linear);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1300, 1.1, 940), z: 1.1 }}>
        <Desert mood="sunset" />
        <Layer d={1}>
          <MusaOnCamel x={x} y={FLOOR + 140} s={1.05} f={f} walk={f * 0.22} load="empty" expr="worried" camelExpr="tired" flip />
          <Camel x={x + 520} y={FLOOR + 150} s={0.9} walk={f * 0.22 + 1} load="empty" expr="tired" flip />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 27 — "and still went home in debt." — close: the I.O.U. flaps on the saddle; facepalm */
const S27: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const debt = at(capMs("debt.", 12), from);
  const z = ease(f, 0, dur, 1.4, 1.55);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1110, z, 880), z }}>
        <Desert mood="dusk" />
        <Layer d={1}>
          <MusaOnCamel x={520} y={FLOOR + 140} s={1.1} f={f} walk={f * 0.2} load="empty" expr="worried" camelExpr="tired" pose={f > 8 ? { L: [8, 6], R: [25, -160] } : "idle"} flip />
          <g transform={`translate(330 ${FLOOR - 300}) rotate(${Math.sin(f * 0.4) * 8})`}><IOU s={0.5} open={1} signed={1} amount="LOTS OF GOLD" /></g>
        </Layer>
        <Layer d={0}><Word x={540} y={470} text="IN DEBT" t={(f - debt) / 6} s={1.05} rot={-5} color="#FF7A6A" /></Layer>
      </Scene>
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
export const MUSA_FRAMES = msF(timeline.durationMs) + 20;
const shotStart = (s: Def) => {
  const l0 = timeline.lines[s.line].startMs;
  if (!s.cue) return msF(l0);
  const c = timeline.captions.find((c) => c.startMs >= l0 && c.text.includes(s.cue!));
  return c ? msF(c.startMs) : msF(l0);
};
export const MUSA_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? MUSA_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  return { ...s, from, dur: to - from };
});
const Body: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ backgroundColor: "#1A1214" }}>
    {MUSA_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    {audio && <Audio src={staticFile("musa/mix.wav")} />}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
export const MusaShort: React.FC = () => <Body audio />;
export const MusaSilent: React.FC = () => <Body audio={false} />;
export const _m = { Sparkle, SpeedLines, Flash, chat };
