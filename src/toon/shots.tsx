import React from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import timeline from "../data/blood_timeline.json";
import envData from "../data/blood_env.json";
import { FONT } from "../three/common";
import { Cell, FLOOR, Ireland, JewelHouse, Parlour, ParlourTable, Raven, Sheep, Spaniel, Throne, ThroneRoom, TowerGate, TowerYard, TowerYardFG } from "./bgs";
import { boing, clamp01, Crate, DizzyStars, Door, DustCloud, ease, Heart, Impact, Layer, Poof, rng, Scene, SpeedLines, Sparkle, Sweat, Twinkles, Word } from "./lib";
import { Coin, Crown, Halberd, Mallet, Orb, Pardon, Pouch, Saw, Sceptre, Stamp } from "./props";
import { INK, Pose, POSES, Toon } from "./Toon";

/* ======================================================================== *
 *  The Colonel Blood Short: one component per shot. Every shot receives    *
 *  `from` (its first global frame) so mouths can lip-sync to the voice     *
 *  envelope on the dialogue lines, and `dur`.                              *
 * ======================================================================== */

export type TShot = { dur: number; from: number };
const FPS = 30;
export const msF = (ms: number) => Math.round((ms / 1000) * FPS);
const LINES = timeline.lines;
const ENV = envData as number[];
/** mouth opening for a speaking character on dialogue line i at global frame g */
export const speak = (g: number, i: number) => {
  const a = msF(LINES[i].startMs), b = msF(LINES[i].endMs);
  if (g < a || g > b + 1) return 0;
  const v = ((ENV[g - 1] ?? 0) + 2 * (ENV[g] ?? 0) + (ENV[g + 1] ?? 0)) / 4;
  return clamp01(v * 1.15);
};
/** made-up chatter for characters acting under narration */
export const chat = (f: number, k = 1, seed = 0) => Math.max(0, Math.sin(f * 0.85 + seed) * Math.sin(f * 0.31 + seed * 2)) * 0.8 * k;
export const lerpPose = (a: Pose | string, b: Pose | string, k: number): Pose => {
  const A = typeof a === "string" ? POSES[a] : a, B = typeof b === "string" ? POSES[b] : b;
  const m = (x: [number, number], y: [number, number]): [number, number] => [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k];
  return { L: m(A.L, B.L), R: m(A.R, B.R) };
};

/** camera y that puts world point wy at screen height sy for zoom z (action plane) */
const camY = (wy: number, z: number, sy = 880) => wy - (sy - 960) / z;

/* ---------------------------------- overlays ---------------------------------- */
export const NameTag: React.FC<{ text: string; sub?: string; f: number; at?: number; y?: number }> = ({ text, sub, f, at = 4, y = 300 }) => {
  const k = boing(f, at, 12);
  if (k <= 0) return null;
  const w = Math.max(420, text.length * 34 + 80, (sub?.length ?? 0) * 19 + 140);
  return (
    <Layer d={0}>
      <g transform={`translate(540 ${y}) scale(${k}) rotate(-2)`}>
        <path d={`M ${-w / 2 - 70} 10 L ${-w / 2 - 20} -30 L ${-w / 2 - 20} 60 Z M ${w / 2 + 70} 10 L ${w / 2 + 20} -30 L ${w / 2 + 20} 60 Z`} fill="#C8A86A" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <rect x={-w / 2} y={-50} width={w} height={100} rx={8} fill="#F2E2B8" stroke={INK} strokeWidth={7} />
        <text x={0} y={18} textAnchor="middle" fontFamily={FONT} fontSize={58} fill="#4A2A14">{text}</text>
        {sub && <g><rect x={-w / 2 + 40} y={50} width={w - 80} height={54} rx={6} fill="#B8202A" stroke={INK} strokeWidth={5} /><text x={0} y={88} textAnchor="middle" fontFamily={FONT} fontSize={36} fill="#FFF4D8">{sub}</text></g>}
      </g>
    </Layer>
  );
};
export const Bubble: React.FC<{ x: number; y: number; t: number; w?: number; h?: number; tail?: number; children: React.ReactNode }> = ({ x, y, t, w = 300, h = 220, tail = -1, children }) => {
  const k = boing(t * 10, 0, 10);
  if (k <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={`M ${tail * 40} ${h / 2 - 10} L ${tail * 110} ${h / 2 + 70} L ${tail * 90} ${h / 2 - 20} Z`} fill="#FFF" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
      <ellipse rx={w / 2} ry={h / 2} fill="#FFF" stroke={INK} strokeWidth={7} />
      <path d={`M ${tail * 36} ${h / 2 - 16} L ${tail * 88} ${h / 2 - 22}`} stroke="#FFF" strokeWidth={10} />
      {children}
    </g>
  );
};
export const Zzz: React.FC<{ x: number; y: number; f: number }> = ({ x, y, f }) => (
  <g>{[0, 1, 2].map((i) => { const t = ((f / 40 + i / 3) % 1); return <text key={i} x={x + t * 60 + i * 6} y={y - t * 120} fontFamily={FONT} fontSize={40 + t * 30} fill="#FFF" stroke={INK} strokeWidth={6} paintOrder="stroke" opacity={Math.sin(t * Math.PI)}>Z</text>; })}</g>
);
export const Bang: React.FC<{ x: number; y: number; t: number; s?: number }> = ({ x, y, t, s = 1 }) => <Word x={x} y={y} text="!" t={t} s={s} rot={8} color="#FF5A3A" />;
export const Flash: React.FC<{ f: number; at: number; len?: number }> = ({ f, at, len = 4 }) => {
  const k = 1 - clamp01((f - at) / len);
  return f >= at && k > 0 ? <AbsoluteFill style={{ background: "#FFFFFF", opacity: k * 0.85 }} /> : null;
};
export const Sunburst: React.FC<{ x: number; y: number; o: number; f: number; c1?: string; c2?: string }> = ({ x, y, o, f, c1 = "#F2B840", c2 = "#E88A2A" }) => (
  <g opacity={o}>
    <rect x={-1000} y={-1000} width={3000} height={4000} fill={c2} />
    {Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2 + f * 0.01; const b = a + Math.PI / 18; return <path key={i} d={`M ${x} ${y} L ${x + Math.cos(a) * 2600} ${y + Math.sin(a) * 2600} L ${x + Math.cos(b) * 2600} ${y + Math.sin(b) * 2600} Z`} fill={c1} />; })}
  </g>
);
/** lying-down wrapper: rotates a standing character onto the floor */
const Lying: React.FC<{ x: number; y: number; children: React.ReactNode; dir?: 1 | -1 }> = ({ x, y, children, dir = -1 }) => <g transform={`translate(${x} ${y}) rotate(${dir * 88}) translate(0 -40)`}>{children}</g>;

/* ======================================================================== */
/* 01 — hook: a man sneaks off with the crown                               */
/* ======================================================================== */
export const S01Hook: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur, 820, 430, Easing.linear);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: ease(f, 0, dur, 600, 520), y: camY(1250, ease(f, 0, dur, 1.18, 1.32), 900), z: ease(f, 0, dur, 1.18, 1.32) }} tint="#3A2A6A" tintK={0.18}>
        <TowerYard dusk />
        <Layer d={1}>
          <Toon who="guard" x={230} y={FLOOR + 10} s={1.25} expr="neutral" blink={1} tilt={14} pose="hold" fixR={<Halberd s={0.8} />} frame={f} />
          <Zzz x={270} y={1150} f={f} />
          <Toon who="bloodrogue" x={x} y={FLOOR + 90} s={1.6} flip expr="sneaky" pose="carry" walk={f * 0.32} lean={-7} bob={Math.abs(Math.sin(f * 0.32)) * 14} frame={f}
            fixR={<g transform="translate(-40 -6) scale(0.55)"><Crown /></g>} />
        </Layer>
        <TowerYardFG />
        <Layer d={0}><Word x={540} y={360} text="1671" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 02 — "And the king gave him a reward."                                    */
/* ======================================================================== */
export const S02Reward: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const give = ease(f, 6, 22, 0, 1);
  const got = f > 26;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 620, y: camY(1190, ease(f, 0, dur, 1.12, 1.25), 860), z: ease(f, 0, dur, 1.12, 1.25) }}>
        <ThroneRoom />
        <Layer d={1}>
          <Throne x={500} y={FLOOR - 120} />
          <Toon who="king" x={500} y={FLOOR - 120} s={1.45} sit expr="smug" pose={lerpPose("idle", "give", give)} frame={f}
            fixR={!got ? <g transform="translate(10 10) scale(0.7)"><Pouch hand={false} y={110} /></g> : undefined} />
          <Toon who="bloodrogue" x={880} y={FLOOR + 90} s={1.55} flip expr={got ? "happy" : "shocked"} pose={got ? "cheer" : lerpPose("idle", "grab", give)} bob={got ? Math.abs(Math.sin(f * 0.4)) * 30 : 0} frame={f}
            fixR={got ? <g transform="translate(0 30) scale(0.7)"><Pouch y={110} /></g> : undefined} />
          <Spaniel x={180} y={FLOOR + 120} s={1.3} />
          {got && <Twinkles x={830} y={1080} r={140} n={6} s={0.9} />}
        </Layer>
        <Layer d={0}>{f > 4 && <Word x={760} y={520} text="?!" t={(f - 30) / 10} s={0.9} color="#FFF" />}</Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 03 — "You see, Colonel Thomas Blood dresses up as a priest"               */
/* ======================================================================== */
export const S03Disguise: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const at = msF(6959) - from + 2;
  const priest = f >= at + 5;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1240, ease(f, 0, dur, 1.2, 1.38), 860), z: ease(f, 0, dur, 1.2, 1.38) }}>
        <TowerGate port={0.95} />
        <Layer d={1}>
          <Toon who={priest ? "blood" : "bloodrogue"} x={540} y={FLOOR + 110} s={1.7} expr={priest ? "smug" : "sneaky"} pose={priest ? "hips" : f > at - 12 ? "armsUp" : "sneaky"} tilt={priest ? -6 : 0} frame={f}
            squash={f > at - 12 && f < at ? 1 + Math.sin((f - at) * 0.9) * 0.06 : 1} />
          <Poof x={540} y={1300} at={at} len={20} s={1.9} />
          {priest && <Twinkles x={540} y={1050} r={230} n={7} s={1.1} seed={4} />}
        </Layer>
        <NameTag text="COLONEL THOMAS BLOOD" sub="Irish adventurer" f={f} at={2} y={330} />
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 04 — "and befriends the old jewel keeper"                                 */
/* ======================================================================== */
export const S04Befriend: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const shake = Math.sin(f * 0.7) * 12;
  const hs: Pose = { L: [8, 6], R: [52 + shake, -22] };
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1265, ease(f, 0, dur, 1.3, 1.4), 870), z: ease(f, 0, dur, 1.3, 1.4) }}>
        <TowerYard />
        <Layer d={1}>
          <Toon who="blood" x={400} y={FLOOR + 90} s={1.55} expr="smug" pose={hs} frame={f} lean={3} />
          <Toon who="edwards" x={720} y={FLOOR + 90} s={1.55} flip expr="happy" talk={chat(f, 1, 2)} pose={hs} frame={f} bob={Math.abs(Math.sin(f * 0.35)) * 8} />
          {[0, 1, 2].map((i) => { const t = ((f + i * 14) % 42) / 42; return <Heart key={i} x={560 + Math.sin(t * 6 + i) * 30} y={1300 - t * 260} s={(1 - t) * 1.3} />; })}
        </Layer>
        <TowerYardFG />
        <NameTag text="TALBOT EDWARDS" sub="Keeper of the Jewels, age 77" f={f} at={6} y={330} />
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 05 — "at the Tower of London."                                            */
/* ======================================================================== */
export const S05Tower: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: ease(f, 0, dur, 1060, 960), z: ease(f, 0, dur, 1.25, 1.0) }}>
        <TowerYard />
        <Layer d={0.82}>
          <Toon who="guard" x={ease(f, 0, dur, 120, 330, Easing.linear)} y={1580} s={0.75} expr="determined" pose="hold" fixR={<Halberd s={0.8} />} walk={f * 0.3} frame={f} />
        </Layer>
        <Layer d={1}>
          <Toon who="blood" x={ease(f, 0, dur, 700, 760, Easing.linear)} y={FLOOR + 80} s={1.1} flip expr="smug" walk={f * 0.3} frame={f} />
          <Toon who="edwards" x={ease(f, 0, dur, 860, 920, Easing.linear)} y={FLOOR + 80} s={1.1} flip expr="happy" talk={chat(f)} walk={f * 0.3 + 1} frame={f} />
        </Layer>
        <TowerYardFG />
        <NameTag text="THE TOWER OF LONDON" f={f} at={3} y={300} />
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 06 — "He even offers to marry his nephew to the keeper's daughter."       */
/* ======================================================================== */
export const S06Marriage: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const nephew = msF(13126) - from;
  const push = ease(f, nephew - 6, nephew + 6, 0, 1);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1324, ease(f, 0, dur, 1.05, 1.15), 900), z: ease(f, 0, dur, 1.05, 1.15) }}>
        <Parlour />
        <Layer d={1}>
          <ParlourTable x={470} y={FLOOR + 150} />
          <Toon who="lizzie" x={190} y={FLOOR + 110} s={1.42} expr={f > nephew + 6 ? "love" : "neutral"} pose={f > nephew + 6 ? "carry" : "idle"} tilt={f > nephew + 6 ? 8 : 0} frame={f} />
          <Toon who="son" x={ease(push, 0, 1, 760, 700)} y={FLOOR + 110} s={1.42} flip expr={f > nephew ? "worried" : "neutral"} lean={push * -8} frame={f} />
          {f > nephew + 4 && <Sweat x={640} y={1060} t={(f - nephew) / 14} />}
          <Toon who="blood" x={930} y={FLOOR + 100} s={1.45} flip expr="smug" talk={chat(f, 1, 1)} pose={f > nephew - 6 ? { L: [8, 6], R: [70, 5] } : "hips"} frame={f} />
          {f > nephew + 6 && [0, 1, 2, 3].map((i) => { const t = ((f - nephew + i * 9) % 36) / 36; return <Heart key={i} x={210 + Math.sin(t * 5 + i * 2) * 60} y={1180 - t * 330} s={(1 - t * 0.6) * 1.2} />; })}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 07 — "So the happy old man shows them the crown jewels."                  */
/* ======================================================================== */
export const S07Show: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const open = ease(f, 4, 26, 1, 0.12);
  const seen = f > 20;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1395, ease(f, 0, dur, 1.0, 1.1), 950), z: ease(f, 0, dur, 1.0, 1.1) }}>
        <JewelHouse grille={open} />
        <Layer d={1}>
          <Toon who="edwards" x={170} y={FLOOR + 150} s={1.45} expr="happy" pose={f > 18 ? "present" : "idle"} talk={chat(f, 1, 3)} frame={f} />
          <Toon who="blood" x={500} y={FLOOR + 190} s={1.45} expr={seen ? "shocked" : "smug"} frame={f} squash={seen ? 1 + Math.sin(f * 0.6) * 0.02 : 1} />
          <Toon who="hunt" x={730} y={FLOOR + 200} s={1.4} flip expr={seen ? "shocked" : "neutral"} frame={f} />
          <Toon who="perrot" x={940} y={FLOOR + 190} s={1.4} flip expr={seen ? "shocked" : "neutral"} frame={f} />
          {seen && [500, 730, 940].map((x, i) => <Twinkles key={x} x={x} y={1190 - 40} r={80} n={3} s={0.7} seed={i + 20} speed={1.4} />)}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 08 — close on the crown, three greedy faces                               */
/* ======================================================================== */
export const S08Jewels: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: 960, z: ease(f, 0, dur, 1.0, 1.12) }} vignette={0.7}>
        <Layer d={0.6}>
          <rect x={-400} y={-400} width={1900} height={2800} fill="url(#velvet)" />
          {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M ${-300 + i * 190} -400 Q ${-260 + i * 190} 900 ${-320 + i * 190} 2400`} stroke="#4A0812" strokeWidth={30} opacity={0.5} fill="none" />)}
          <circle cx={540} cy={820} r={620} fill="url(#glowGold)" opacity={0.9} />
        </Layer>
        <Layer d={1}>
          <rect x={160} y={1010} width={760} height={90} rx={14} fill="#5A0A16" stroke={INK} strokeWidth={6} />
          <Crown x={540} y={1010} s={2.4} />
          <Twinkles x={540} y={760} r={330} n={10} s={1.3} seed={31} speed={1.3} />
          {(["blood", "hunt", "perrot"] as const).map((w, i) => (
            <Toon key={w} who={w} x={220 + i * 320} y={2280 - (i === 1 ? 40 : 0) + ease(f, 0, 10, 160, 0, Easing.out(Easing.back(2)))} s={1.7} expr="shocked" frame={f} flip={i === 2} />
          ))}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 09 — "Big mistake." the mallet comes out                                  */
/* ======================================================================== */
export const S09Mistake: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const lift = ease(f, 3, 18, 0, 1, Easing.out(Easing.cubic));
  const z = ease(f, 0, dur, 1.3, 1.42);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1310, z, 880), z }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Toon who="edwards" x={700} y={FLOOR + 90} s={1.45} expr="happy" pose="present" talk={chat(f, 1, 5)} frame={f} />
          <Toon who="blood" x={400} y={FLOOR + 170} s={1.6} expr="sneaky" pose={lerpPose("idle", { L: [16, -100], R: [175, 20] }, lift)} holdR={<Mallet s={1.1} />} holdRRot={ease(lift, 0, 1, 0, 168)} frame={f} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 10 — "Bonk!"                                                              */
/* ======================================================================== */
export const S10Bonk: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 3;
  const k = ease(f, 0, hit, 0, 1, Easing.in(Easing.quad));
  const down = f >= hit;
  const headY = FLOOR + 90 - 1.45 * 300;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 580, y: camY(1310, 1.45, 880), z: 1.45, shake: f >= hit && f < hit + 8 ? 14 * (1 - (f - hit) / 8) : 0 }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Toon who="edwards" x={700} y={FLOOR + 90} s={1.45} expr={down ? "dazed" : "happy"} pose={down ? "shrug" : "present"} squash={down ? 0.84 + Math.min(0.16, (f - hit) * 0.02) : 1} tilt={down ? Math.sin(f * 0.5) * 10 : 0} frame={f} />
          {down && <DizzyStars x={700} y={headY - 120} r={95} />}
          <Toon who="blood" x={400} y={FLOOR + 170} s={1.6} expr="determined" pose={lerpPose({ L: [16, -100], R: [175, 20] }, { L: [16, -100], R: [150, 0] }, k)} holdR={<Mallet s={1.1} />} holdRRot={ease(k, 0, 1, 168, -120)} frame={f} />
          <Impact x={670} y={headY - 70} t={(f - hit) / 7} s={1.0} />
        </Layer>
        <Layer d={0}><Word x={560} y={500} text="BONK!" t={(f - hit) / 6} s={1.3} rot={-10} /></Layer>
      </Scene>
      <Flash f={f} at={hit} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 11 — "They flatten the crown with a mallet,"                              */
/* ======================================================================== */
export const S11Flatten: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hits = [9, 21, 33, 45];
  const n = hits.filter((h) => f >= h).length;
  // swing phase: 0 = mallet up, 1 = mallet down on the crown
  const sw = (() => {
    for (const h of hits) { if (f < h) return clamp01(1 - (h - f) / 4); if (f < h + 8) return 1 - clamp01((f - h - 2) / 6); }
    return 0;
  })();
  const last = hits.filter((h) => f >= h).pop() ?? -100;
  const ph = f - last;
  const z = 1.2;
  const cx = 760, top = FLOOR + 180 - 110 * 1.25;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 620, y: camY(top, z, 1120), z, shake: ph >= 0 && ph < 5 ? 9 : 0 }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Lying x={250} y={FLOOR + 30} dir={1}><Toon who="edwards" x={0} y={0} s={0.95} expr="dazed" frame={f} /></Lying>
          <DizzyStars x={560} y={FLOOR - 40} r={60} />
          <Crate x={cx} y={FLOOR + 180} s={1.25} />
          <Crown x={cx} y={top + 4} s={0.9} flat={Math.min(0.92, n * 0.25)} glint={false} />
          <Toon who="blood" x={500} y={FLOOR + 210} s={1.5} expr="determined" pose={lerpPose({ L: [16, -100], R: [165, 10] }, { L: [16, -100], R: [72, 8] }, sw)} holdR={<Mallet s={1.1} />} holdRRot={ease(sw, 0, 1, 160, -28)} frame={f} />
          {hits.map((h) => <Impact key={h} x={cx} y={top - 20} t={(f - h) / 6} s={0.7} color="#FFF4A0" />)}
          {hits.map((h, i) => <Word key={h} x={i % 2 ? 960 : 800} y={top - 330 - (i % 2) * 60} text={i % 2 ? "CLANG!" : "BONK!"} t={(f - h) / 5} s={0.55} rot={i % 2 ? 10 : -10} />)}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 12 — "stuff the orb down their pants,"                                    */
/* ======================================================================== */
export const S12Orb: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = ease(f, 6, 20, 0, 1, Easing.in(Easing.quad));
  const inside = f > 20;
  const S = 1.6, X = ease(f, 22, dur, 520, 640, Easing.linear), Y = FLOOR + 130;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 580, y: camY(1290, ease(f, 0, dur, 1.2, 1.28), 760), z: ease(f, 0, dur, 1.2, 1.28) }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Toon who="perrot" x={X} y={Y} s={S} expr={inside ? "worried" : "sneaky"} pose={inside ? "hips" : "stuff"} bulge={inside ? ease(f, 20, 26, 0, 1.2, Easing.out(Easing.back(3))) : 0} walk={inside ? f * 0.25 : null} lean={inside ? Math.sin(f * 0.25) * 6 : 0} frame={f} />
          {!inside && <Orb x={X} y={Y - S * (205 - k * 80)} s={0.55 * S * (1 - k * 0.25)} />}
          {inside && (
            <g>
              <ellipse cx={X} cy={Y - S * 128} rx={58 * S * 0.62} ry={44 * S * 0.62} fill="#6A5034" stroke={INK} strokeWidth={6} />
              <circle cx={X} cy={Y - S * 128} r={90} fill="url(#glowGold)" opacity={0.7} />
              <Twinkles x={X} y={Y - S * 128} r={70} n={3} s={0.6} seed={41} speed={1.5} />
              <Sweat x={X + 80} y={Y - S * 360} t={f / 12} />
            </g>
          )}
        </Layer>
        <Layer d={0}>{inside && <Word x={760} y={540} text="ahem" t={(f - 28) / 8} s={0.55} rot={6} color="#FFF" />}</Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 13 — "and saw the sceptre in half."                                       */
/* ======================================================================== */
export const S13Saw: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const split = 34;
  const sawing = f < split;
  const g = rng(5);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: camY(1693, ease(f, 0, dur, 1.2, 1.28), 1120), z: ease(f, 0, dur, 1.2, 1.28) }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Crate x={700} y={FLOOR + 190} s={1.3} />
          <Sceptre x={490} y={FLOOR + 190 - 148} s={0.85} rot={-90} half="top" />
          <g transform={`translate(${f > split ? ease(f, split, split + 8, 0, 90, Easing.out(Easing.cubic)) : 0} ${f > split ? ease(f, split, split + 8, 0, 30, Easing.in(Easing.quad)) : 0}) rotate(${f > split ? ease(f, split, split + 8, 0, 12) : 0} 700 ${FLOOR})`}>
            <Sceptre x={490} y={FLOOR + 190 - 148} s={0.85} rot={-90} half="bottom" />
          </g>
          <Toon who="hunt" x={430} y={FLOOR + 210} s={1.5} expr={sawing ? "determined" : "happy"} pose={sawing ? (Math.floor(f / 3) % 2 ? "saw1" : "saw2") : "cheer"} holdR={sawing ? <Saw s={1} /> : undefined} frame={f} />
          {sawing && Array.from({ length: 6 }, (_, i) => { const t = ((f * 0.12 + i / 6) % 1); return <circle key={i} cx={672 + (g() - 0.5) * 40 + t * (g() - 0.5) * 160} cy={FLOOR + 44 + t * 120} r={6} fill={i % 2 ? "#FFE680" : "#E8B030"} stroke={INK} strokeWidth={2} />; })}
          {sawing && <Sparkle x={675} y={FLOOR + 40} s={1.2} t={(f % 6) / 6} />}
          {!sawing && <Twinkles x={700} y={FLOOR - 10} r={110} n={4} s={0.8} seed={8} />}
        </Layer>
        <Layer d={0}>{sawing && <Word x={760} y={520} text="SCRITCH" t={(f - 2) / 6} s={0.6} rot={-6} color="#FFF" />}</Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 14 — "But the keeper's son walks in at that exact moment."                */
/* ======================================================================== */
export const S14Son: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const at = msF(24539) - from;
  const open = ease(f, at, at + 4, 0, 1, Easing.out(Easing.cubic));
  const froze = f > at + 3;
  const jit = (s: number) => (froze ? Math.sin(f * 2.3 + s) * 3 : 0);
  const z = froze ? ease(f, at + 3, at + 9, 1.05, 1.16, Easing.out(Easing.cubic)) : 1.05;
  const swing = Math.floor(f / 4) % 2;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1425, z, 900), z, shake: froze && f < at + 10 ? 8 : 0 }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Door x={80} y={1060} w={300} h={600} open={open} />
          {open > 0.2 && <circle cx={230} cy={1300} r={260} fill="url(#glowW)" opacity={0.35 * open} />}
          {open > 0.2 && <Toon who="wythe" x={250} y={FLOOR + 20} s={1.3} expr="angry" pose={f > at + 8 ? "point" : "idle"} frame={f} />}
          <Toon who="blood" x={560 + jit(1)} y={FLOOR + 190} s={1.35} expr={froze ? "shocked" : "determined"} pose={froze ? "armsUp" : swing ? { L: [16, -100], R: [165, 10] } : { L: [16, -100], R: [72, 8] }} holdR={<Mallet s={1} />} holdRRot={froze ? 178 : swing ? 160 : -28} frame={f} />
          <Toon who="perrot" x={770 + jit(2)} y={FLOOR + 170} s={1.3} flip expr={froze ? "shocked" : "sneaky"} bulge={1.2} pose={froze ? "armsUp" : "hips"} frame={f} />
          <Toon who="hunt" x={960 + jit(3)} y={FLOOR + 200} s={1.3} flip expr={froze ? "shocked" : "determined"} pose={froze ? "armsUp" : Math.floor(f / 3) % 2 ? "saw1" : "saw2"} holdR={<Saw s={0.9} />} frame={f} />
          {froze && [560, 770, 960].map((x, i) => <Bang key={x} x={x + 60} y={1150 - i * 10} t={(f - at - 4 - i * 2) / 6} s={0.8} />)}
        </Layer>
        <NameTag text="WYTHE EDWARDS" sub="the keeper's son, back from war" f={f} at={at + 10} y={300} />
      </Scene>
      <Flash f={f} at={at + 2} len={3} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 15 — "Blood runs for the gate,"                                           */
/* ======================================================================== */
export const S15Run: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur + 6, -60, 880, Easing.linear);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: x + 120, y: camY(1300, 1.25, 860), z: 1.25 }}>
        <TowerGate port={ease(f, 0, dur, 0.95, 0.55)} />
        <Layer d={1}>
          <Toon who="blood" x={x} y={FLOOR + 110} s={1.5} expr="shocked" pose="run" walk={f * 0.75} run lean={10} frame={f} fixL={<g transform="translate(-20 20) scale(0.4)"><Crown flat={0.9} glint={false} /></g>} />
          <Toon who="guard" x={x - 380} y={FLOOR + 120} s={1.45} expr="angry" pose="run" walk={f * 0.75 + 1} run lean={10} frame={f} />
          <Toon who="wythe" x={x - 640} y={FLOOR + 110} s={1.4} expr="shout" pose="shout" walk={f * 0.75 + 2} run lean={8} frame={f} />
          {[0, 1, 2].map((i) => <circle key={i} cx={x - 60 - ((f * 6 + i * 30) % 90)} cy={FLOOR + 100} r={14 + ((f * 6 + i * 30) % 90) * 0.3} fill="#E4D8C4" opacity={1 - ((f * 6 + i * 30) % 90) / 90} />)}
        </Layer>
        <Layer d={0}><SpeedLines y={900} h={700} dir={1} o={0.65} /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 16 — "gets tackled,"                                                      */
/* ======================================================================== */
export const S16Tackle: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 6;
  const k = clamp01(f / hit);
  const gx = 200 + k * 330, gy = FLOOR + 110 - Math.sin(k * Math.PI) * 220;
  const c = clamp01((f - hit) / 16);
  const cx = 640 + c * 260, cy = 1250 - Math.sin(c * Math.PI) * 420 + c * 380;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: camY(1300, 1.3, 860), z: 1.3, shake: f >= hit && f < hit + 8 ? 16 : 0 }}>
        <TowerGate port={0.5} />
        <Layer d={1}>
          {f < hit ? (
            <>
              <Toon who="blood" x={640} y={FLOOR + 110} s={1.5} expr="shocked" pose="run" walk={f * 0.75} run lean={10} frame={f} />
              <Toon who="guard" x={gx} y={gy} s={1.45} expr="shout" pose="grab" lean={60 * k} frame={f} />
            </>
          ) : (
            <>
              <Lying x={330} y={FLOOR + 170} dir={1}><Toon who="blood" x={0} y={0} s={1.15} expr="dazed" frame={f} /></Lying>
              <g transform={`translate(380 ${FLOOR + 70}) rotate(72)`}><Toon who="guard" x={0} y={0} s={1.15} expr="determined" pose="grab" frame={f} /></g>
              <DustCloud x={600} y={FLOOR + 170} t={clamp01((f - hit) / 14)} s={1.5} />
              <DizzyStars x={830} y={FLOOR + 40} r={70} />
            </>
          )}
          {f >= hit && <g transform={`translate(${cx} ${cy}) rotate(${(f - hit) * 25})`}><Crown s={0.5} flat={0.9} glint={false} /></g>}
        </Layer>
        <Layer d={0}><Word x={540} y={500} text="OOF!" t={(f - hit) / 6} s={1.1} rot={8} /></Layer>
      </Scene>
      <Flash f={f} at={hit} len={3} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 17 — "and yells: It was a gallant attempt! It was for a crown!"           */
/* ======================================================================== */
export const S17Yell: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const crownAt = msF(30794) - from;
  const push = ease(f, crownAt - 4, crownAt + 6, 0, 1, Easing.out(Easing.cubic));
  const talk = speak(g, 8);
  const struggle = Math.sin(f * 0.5) * 6;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1295, ease(f, 0, crownAt, 1.2, 1.28) + push * 0.55, 860 - push * 100), z: ease(f, 0, crownAt, 1.2, 1.28) + push * 0.55 }}>
        <TowerGate port={0.5} />
        <Layer d={0.9}><Sunburst x={540} y={1100} o={push * 0.85} f={f} /></Layer>
        <Layer d={1}>
          <Toon who="guard" x={260} y={FLOOR + 110} s={1.45} expr="determined" pose={{ L: [8, 6], R: [80, -30] }} frame={f} lean={-4} />
          <Toon who="guard" x={830} y={FLOOR + 110} s={1.45} flip expr="angry" pose={{ L: [8, 6], R: [80, -30] }} frame={f} lean={-4} />
          <Toon who="blood" x={545 + struggle} y={FLOOR + 120} s={1.55} expr="shout" talk={Math.max(talk, f < 19 ? chat(f, 0.8) : 0)} pose={{ L: [30, -40], R: [150 + Math.sin(f * 0.3) * 15, 20] }} tilt={Math.sin(f * 0.2) * 6} frame={f} />
          <Crown x={760} y={FLOOR + 230} s={0.5} flat={0.9} glint={false} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 18 — "Then he demands to see the king."                                   */
/* ======================================================================== */
export const S18Demand: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1325, ease(f, 0, dur, 1.25, 1.35), 860), z: ease(f, 0, dur, 1.25, 1.35) }}>
        <Cell />
        <Layer d={1}>
          <Toon who="blood" x={470} y={FLOOR + 150} s={1.55} expr="angry" talk={chat(f, 1.1)} pose={{ L: [42, -115], R: [150, 10 + Math.sin(f * 0.4) * 15] }} frame={f} />
          <Bubble x={760} y={980} t={(f - 6) / 10} tail={-1} w={280} h={210}>
            <g transform="translate(0 50) scale(0.62)"><Crown glint={false} /></g>
            <text x={88} y={-40} fontFamily={FONT} fontSize={70} fill="#C8202A">!</text>
          </Bubble>
        </Layer>
        <Layer d={1.15}>
          {[-60, 140, 940, 1140].map((x) => <rect key={x} x={x} y={-200} width={34} height={2600} fill="#2A2830" stroke={INK} strokeWidth={5} />)}
          <rect x={-200} y={420} width={1500} height={30} fill="#2A2830" stroke={INK} strokeWidth={5} />
          <Toon who="guard" x={1010} y={2070} s={1.9} flip expr="neutral" blink={f % 40 < 20 ? 0 : 0} pose="hold" fixR={<Halberd s={0.8} />} frame={f} tilt={-6} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 19 — "And King Charles the Second actually meets him."                    */
/* ======================================================================== */
export const S19Meet: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, 40, 1150, 820);
  const kneel = ease(f, 40, 52, 0, 1);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: ease(f, 0, dur, 1080, 1140), z: ease(f, 0, dur, 1.0, 1.1) }}>
        <ThroneRoom />
        <Layer d={1}>
          <Throne x={540} y={FLOOR - 120} />
          <Toon who="king" x={540} y={FLOOR - 120} s={1.45} sit expr={f > 50 ? "smug" : "neutral"} pose="chin" frame={f} />
          <Spaniel x={250} y={FLOOR + 80} s={1.3} />
          <Spaniel x={330} y={FLOOR + 130} s={1.1} flip seed={3} />
          <Toon who="guard" x={x + 200} y={FLOOR + 140} s={1.4} flip expr="determined" pose="hold" fixR={<Halberd s={0.8} />} walk={f < 40 ? f * 0.3 : null} frame={f} />
          <Toon who="blood" x={x} y={FLOOR + 160} s={1.45} flip expr="smug" walk={f < 40 ? f * 0.3 + 1 : null} pose={kneel > 0 ? lerpPose("idle", "bow", kneel) : "chained"} lean={kneel * -18} frame={f} />
        </Layer>
        <NameTag text="KING CHARLES II" f={f} at={8} y={290} />
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 20 — the King: "What if I should give you your life?"                     */
/* ======================================================================== */
export const S20King: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: ease(f, 0, dur, 1180, 1150), z: ease(f, 0, dur, 1.85, 2.0) }}>
        <ThroneRoom />
        <Layer d={1}>
          <Throne x={540} y={FLOOR - 120} />
          <Toon who="king" x={540} y={FLOOR - 120} s={1.45} sit expr="smug" talk={speak(g, 10)} pose={f > 30 ? { L: [16, -100], R: [100, -20] } : "chin"} tilt={Math.sin(f * 0.08) * 5} frame={f} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 21 — Blood: "I would endeavour to deserve it, Sire!"                      */
/* ======================================================================== */
export const S21Bow: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const bow = ease(f, 36, 48, 0, 1);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1335, ease(f, 0, dur, 1.5, 1.62), 850), z: ease(f, 0, dur, 1.5, 1.62) }}>
        <ThroneRoom />
        <Layer d={1}>
          <Toon who="blood" x={540} y={FLOOR + 160} s={1.55} expr={bow > 0.5 ? "happy" : "determined"} talk={speak(g, 11)} pose={bow > 0 ? lerpPose({ L: [8, 6], R: [30, -120] }, "bow", bow) : { L: [8, 6], R: [30, -120] }} lean={bow * 22} frame={f} />
          <Twinkles x={540} y={1120} r={180} n={5} s={0.9} seed={51} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 22 — "The king pardons him,"                                              */
/* ======================================================================== */
export const S22Pardon: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 14;
  const raise = ease(f, 0, 10, 0, 1);
  const down = f >= hit;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: 1300, z: 1.5, shake: down && f < hit + 6 ? 12 : 0 }}>
        <ThroneRoom />
        <Layer d={1}>
          <Toon who="king" x={420} y={FLOOR + 240} s={1.6} expr={down ? "happy" : "smug"} pose={down ? { L: [8, 6], R: [60, -10] } : lerpPose("idle", { L: [8, 6], R: [160, 10] }, raise)} holdR={<Stamp s={1} />} frame={f} />
          <rect x={460} y={1600} width={560} height={40} rx={10} fill="#6A3E1E" stroke={INK} strokeWidth={6} />
          <rect x={480} y={1640} width={30} height={300} fill="#5A3418" stroke={INK} strokeWidth={5} />
          <rect x={970} y={1640} width={30} height={300} fill="#5A3418" stroke={INK} strokeWidth={5} />
          <g transform="translate(740 1450) rotate(-4) scale(0.9 0.5)"><Pardon open={1} stamped={down ? boing(f, hit, 8) : 0} /></g>
          <Impact x={700} y={1520} t={(f - hit) / 6} s={0.8} color="#FF7A5A" />
        </Layer>
        <Layer d={0}><Word x={560} y={560} text="PARDONED!" t={(f - hit - 1) / 6} s={0.95} rot={-6} color="#FFD84A" /></Layer>
      </Scene>
      <Flash f={f} at={hit} len={3} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 23 — "and gives him land in Ireland worth five hundred pounds a year."    */
/* ======================================================================== */
export const S23Ireland: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const money = msF(43523) - from;
  const g = rng(77);
  const coins = Array.from({ length: 22 }, () => [g() * 1080, g() * 600, 0.7 + g() * 0.6, g() * 6]);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: ease(f, 0, 34, 760, 1230, Easing.inOut(Easing.quad)), z: ease(f, 0, dur, 1.05, 1.22) }}>
        <Ireland />
        <Layer d={1}>
          <Sheep x={160} y={FLOOR + 40} s={1.1} seed={1} />
          <Sheep x={930} y={FLOOR + 160} s={1.3} flip seed={2} />
          <Toon who="bloodrogue" x={540} y={FLOOR + 140} s={1.55} expr="happy" pose={f > money ? "cheer" : "hips"} bob={f > money ? Math.abs(Math.sin(f * 0.4)) * 34 : 0} frame={f} fixR={f > money ? <g transform="translate(0 30) scale(0.65)"><Pouch y={110} /></g> : undefined} />
        </Layer>
        <Layer d={0}>
          {f > money && coins.map(([x, y0, s, sp], i) => { const y = -100 + ((f - money) * (14 + s * 6) + y0) % 2100 - 600; return y > -80 ? <Coin key={i} x={x} y={y} s={s} spin={f * 0.3 + sp} /> : null; })}
          {f > money - 2 && (
            <g transform={`translate(540 500) scale(${boing(f, money, 12)}) rotate(-3)`}>
              <rect x={-300} y={-90} width={600} height={180} rx={20} fill="url(#gold)" stroke={INK} strokeWidth={8} />
              <rect x={-284} y={-74} width={568} height={148} rx={14} fill="none" stroke="#FFF4C0" strokeWidth={4} />
              <text x={0} y={-4} textAnchor="middle" fontFamily={FONT} fontSize={96} fill="#FFF" stroke={INK} strokeWidth={10} paintOrder="stroke">£500</text>
              <text x={0} y={62} textAnchor="middle" fontFamily={FONT} fontSize={46} fill="#5A3A0A">A YEAR, FOREVER</text>
            </g>
          )}
        </Layer>
        <NameTag text="IRELAND" f={f} at={msF(43119) - from} y={240} />
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 24 — "He stole the king's crown."                                         */
/* ======================================================================== */
export const S24Stole: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1330, ease(f, 0, dur, 1.2, 1.32), 760), z: ease(f, 0, dur, 1.2, 1.32) }}>
        <JewelHouse grille={0.12} />
        <Layer d={1}>
          <Toon who="edwardsbandage" x={540} y={FLOOR + 170} s={1.6} expr="neutral" pose="carry" frame={f} blink={f > 18 && f < 22 ? 1 : 0}
            fixR={<g transform="translate(-34 60) scale(0.5)"><Crown flat={0.88} glint={false} /></g>} />
          <g transform="translate(640 990)">{f > 14 && <text fontFamily={FONT} fontSize={44} fill="#5A3A1A" opacity={0.85}>...</text>}</g>
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 25 — "And the king paid him for it."                                      */
/* ======================================================================== */
export const S25Paid: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const give = ease(f, 4, 18, 0, 1);
  const got = f > 20;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 580, y: ease(f, 0, dur, 1200, 1230), z: ease(f, 0, dur, 1.12, 1.2) }}>
        <ThroneRoom />
        <Layer d={1}>
          <Throne x={420} y={FLOOR - 120} />
          <Toon who="king" x={420} y={FLOOR - 120} s={1.45} sit expr="happy" pose={lerpPose("idle", "give", give)} frame={f}
            fixR={!got ? <g transform="translate(10 10) scale(0.7)"><Pouch y={110} /></g> : undefined} />
          <Toon who="bloodrogue" x={800} y={FLOOR + 80} s={1.5} flip expr={got ? "happy" : "smug"} pose={got ? "cheer" : lerpPose("idle", "grab", give)} bob={got ? Math.abs(Math.sin(f * 0.4)) * 30 : 0} frame={f}
            fixR={got ? <g transform="translate(0 30) scale(0.7)"><Pouch y={110} /></g> : undefined} />
          {got && <Twinkles x={760} y={1080} r={150} n={6} s={0.9} seed={61} />}
        </Layer>
        <Layer d={1.3}>
          <Toon who="edwardsbandage" x={330} y={2300} s={2.0} expr="neutral" pose="idle" frame={f} blink={0} tilt={-4} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

export const _keep = { Raven, Halberd, Bang };
