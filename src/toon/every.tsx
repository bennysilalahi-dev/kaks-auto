import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "../Captions";
import envData from "../data/every_env.json";
import timeline from "../data/every_timeline.json";
import { FONT } from "../three/common";
import { boing, clamp01, ease, Heart as _h, Layer, Poof, rng, Scene, Sparkle, SpeedLines, Twinkles, Word } from "./lib";
import { Bottle, Cabin, Bed, Cannon, Chest, Deck, FLOOR, FogDock, GoldPile, Hold, Lantern, MoneyBag, Nassau, OpenSea, PosterWall, Sea, Ship, Spyglass, Tusk, Wanted, Wheel, WorldMap, Harbour } from "./pirate";
import { Bang, chat, Flash, lerpPose, NameTag, Zzz } from "./shots";
import { Barrel } from "./lib";
import { INK, Pose, Toon } from "./Toon";

/* ======================================================================== *
 *  "The pirate they never caught" — Henry Every (1694-96), 2D illustrated  *
 *  style. One component per shot; `from` = first global frame of the shot. *
 * ======================================================================== */

const FPS = 30;
const LEAD = 2;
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

/* ---------------------------------- small bits ---------------------------------- */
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
const Brush: React.FC = () => (
  <g transform="translate(0 -20)">
    <rect x={-7} y={0} width={14} height={120} fill="#8A5A30" stroke={INK} strokeWidth={3} />
    <path d="M -14 116 L 14 116 L 12 160 Q 0 174 -12 160 Z" fill="#F2C440" stroke={INK} strokeWidth={3} />
  </g>
);
const Linstock: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <g transform="translate(0 -30)">
      <rect x={-6} y={0} width={12} height={170} fill="#6A4424" stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={176} r={40} fill="url(#glowF)" />
      <path d={`M -8 170 Q ${-4 + Math.sin(f) * 3} 200 0 214 Q 6 196 8 170 Z`} fill="#FF9A30" />
    </g>
  );
};
const Plaque: React.FC<{ f: number; at: number; big: string; small: string; y?: number }> = ({ f, at: a, big, small, y = 480 }) => (f > a - 2 ? (
  <g transform={`translate(540 ${y}) scale(${boing(f, a, 12)}) rotate(-3)`}>
    <rect x={-320} y={-90} width={640} height={180} rx={20} fill="url(#gold)" stroke={INK} strokeWidth={8} />
    <rect x={-304} y={-74} width={608} height={148} rx={14} fill="none" stroke="#FFF4C0" strokeWidth={4} />
    <text x={0} y={-4} textAnchor="middle" fontFamily={FONT} fontSize={88} fill="#FFF" stroke={INK} strokeWidth={10} paintOrder="stroke">{big}</text>
    <text x={0} y={62} textAnchor="middle" fontFamily={FONT} fontSize={40} fill="#5A3A0A">{small}</text>
  </g>
) : null);
const CoinRain: React.FC<{ f: number; from: number; n?: number }> = ({ f, from, n = 24 }) => {
  if (f < from) return null;
  const g = rng(17);
  return <g>{Array.from({ length: n }, (_, i) => { const x = g() * 1080, sp = 14 + g() * 10, y0 = g() * 900; const y = ((f - from) * sp + y0) % 2100 - 200; const k = Math.abs(Math.cos(f * 0.3 + i)); return <g key={i} transform={`translate(${x} ${y}) scale(${0.25 + k * 0.85} 1)`}><circle r={26} fill="url(#gold)" stroke={INK} strokeWidth={4} /><text y={9} textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize={24} fill="#A87018">£</text></g>; })}</g>;
};
const HeldChestGlow = () => null;

/* ======================================================================== */
/* 01 — hook: the captain on his deck at sunset with an open chest of gold   */
/* ======================================================================== */
const S01: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.15, 1.32);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1260, z, 880), z }}>
        <Deck mood="sunset" jolly />
        <Layer d={1}>
          <Chest x={760} y={FLOOR + 120} s={1.3} open={ease(f, 4, 18, 0, 1)} />
          <Twinkles x={760} y={FLOOR - 70} r={160} n={7} s={1} seed={3} />
          <Toon who="every" x={420} y={FLOOR + 90} s={1.6} expr="smug" pose="hips" frame={f} tilt={-4} />
        </Layer>
        <Layer d={0}><Word x={540} y={360} text="1695" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 02 — "And nobody ever caught him." navy men search; he's in the barrel behind them */
const S02: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const peek = Math.max(0, Math.sin(f * 0.12)) ** 2;
  const look = Math.sin(f * 0.08) * 12;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1260, 1.25, 900), z: ease(f, 0, dur, 1.22, 1.3) }}>
        <Harbour />
        <Layer d={1}>
          <Toon who="every" x={820} y={FLOOR + 130 - peek * 140 + 140} s={1.4} expr="sneaky" frame={f} />
          <Barrel x={820} y={FLOOR + 180} s={2.1} />
          <Toon who="navy" x={300} y={FLOOR + 120} s={1.55} flip={look < 0} expr="determined" pose={{ L: [8, 6], R: [30, -150] }} holdR={<g transform="rotate(180)"><Spyglass s={1} /></g>} frame={f} tilt={look * 0.4} />
          <Toon who="navy" x={560} y={FLOOR + 150} s={1.5} flip={look > 0} expr="worried" pose="hips" frame={f + 9} />
          {peek > 0.6 && <Sparkle x={870} y={1300} s={0.6} t={(f % 12) / 12} />}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 03 — "You see, Henry Every is a sailor on an English ship" */
const S03: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.25, 1.35);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 520, y: camY(1270, z, 880), z }}>
        <Harbour />
        <Layer d={1}><Toon who="everysailor" x={500} y={FLOOR + 110} s={1.6} expr="happy" pose="wave" talk={chat(f, 0.6)} frame={f} /></Layer>
        <NameTag text="HENRY EVERY" sub="an English sailor" f={f} at={4} y={330} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 04 — "stuck in a Spanish port," bored crew on the quay, months pass */
const S04: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.1, 1.18);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1300, z, 900), z }}>
        <Harbour mood="dusk" />
        <Layer d={1}>
          {([["pirate2", 200], ["everysailor", 540], ["pirate1", 860]] as const).map(([w, x], i) => (
            <g key={w}><Toon who={w} x={x} y={FLOOR + 120} s={1.3} expr="worried" sit blink={((f + i * 13) % 40) < 22 ? 1 : 0} frame={f} tilt={Math.sin(f * 0.05 + i) * 6} /><Zzz x={x + 40} y={1160} f={f + i * 10} /></g>
          ))}
        </Layer>
        <Layer d={0}>
          <g transform="translate(540 330) rotate(-3)">
            <rect x={-300} y={-70} width={600} height={140} rx={10} fill="#8A5A30" stroke={INK} strokeWidth={8} />
            <text x={0} y={-6} textAnchor="middle" fontFamily={FONT} fontSize={62} fill="#FBF0D0">A CORUÑA, SPAIN</text>
            <text x={0} y={46} textAnchor="middle" fontFamily={FONT} fontSize={34} fill="#F2C440">{`DAY ${Math.min(150, 20 + Math.floor(f * 3))}...`}</text>
          </g>
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 05 — "and nobody is getting paid." empty purse, a moth flies out */
const S05: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = 1.45;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1265, z, 780), z }}>
        <Harbour mood="dusk" />
        <Layer d={1}>
          <Toon who="everysailor" x={540} y={FLOOR + 110} s={1.6} expr={f > 14 ? "worried" : "neutral"} pose="present" frame={f} />
          <g transform={`translate(700 ${FLOOR - 250})`}>
            <path d="M -40 -20 Q -60 30 -30 50 Q 0 60 30 50 Q 60 30 40 -20 Z" fill="#C8A878" stroke={INK} strokeWidth={4} transform={`rotate(${180 * clamp01((f - 6) / 6)})`} />
          </g>
          <Moth x={700} y={FLOOR - 260} t={(f - 12) / 30} />
        </Layer>
        <Layer d={0}><Word x={300} y={560} text="$0" t={(f - 16) / 8} s={0.8} rot={-8} color="#FFF" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 06 — "So one night, while the captain is drunk in bed," */
const S06: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.2, 1.32);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 520, y: camY(1380, z, 860), z }}>
        <Cabin />
        <Layer d={1}>
          <ellipse cx={330} cy={FLOOR - 20} rx={120} ry={50} fill="#FBF6EC" stroke={INK} strokeWidth={5} />
          <g transform={`translate(660 ${FLOOR + 30})`}>
            <g transform="rotate(-82) translate(0 -60)"><Toon who="gibson" x={0} y={0} s={1.25} expr="happy" blink={1} talk={0.15 + Math.max(0, Math.sin(f * 0.12)) * 0.4} frame={f} /></g>
          </g>
          <Bed x={540} y={FLOOR + 120} />
          <Bottle x={250} y={FLOOR + 170} s={1.1} rot={70} />
          <Bottle x={860} y={FLOOR + 180} s={1.1} rot={-8} />
          <Zzz x={300} y={1300} f={f} />
          {[0, 1].map((k) => { const t = ((f + k * 20) % 40) / 40; return <circle key={k} cx={360 + t * 40} cy={1330 - t * 120} r={8 + t * 18} fill="none" stroke="#DDEEFF" strokeWidth={3} opacity={1 - t} />; })}
        </Layer>
        <Layer d={0}><Word x={760} y={520} text="HIC!" t={((f % 30) - 2) / 6} s={0.7} rot={10} color="#FFF" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 07 — "Every takes the ship." grabs the wheel at night, Jolly Roger up */
const S07: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.18, 1.3, Easing.out(Easing.cubic));
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1260, z, 880), z, shake: f < 6 ? 6 : 0 }}>
        <Deck mood="night" jolly={f > 10} />
        <Layer d={1}>
          <Toon who="pirate1" x={140} y={FLOOR + 120} s={1.3} expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.4)) * 20} frame={f} />
          <Wheel x={620} y={FLOOR - 230} s={1.15} rot={f * 3} />
          <Toon who="everysailor" x={560} y={FLOOR + 140} s={1.6} expr="determined" pose={{ L: [70, 30], R: [70, 30] }} frame={f} />
          <Toon who="pirate2" x={960} y={FLOOR + 120} s={1.3} flip expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.4 + 1)) * 20} frame={f} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 08 — "Anyone who doesn't want to be a pirate, get in the boat!" */
const S08: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const z = ease(f, 0, dur, 1.45, 1.55);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 520, y: camY(1235, z, 860), z }}>
        <Deck mood="night" jolly />
        <Layer d={1}>
          <Toon who="everysailor" x={480} y={FLOOR + 110} s={1.6} expr="shout" talk={speak(g, 3)} pose={{ L: [42, -115], R: [100, 4] }} frame={f} lean={-3} />
          <Lantern x={820} y={1100} s={0.9} seed={3} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 09 — "He renames her the Fancy" — the name is painted on the hull */
const S09: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const n = Math.min(5, Math.floor(ease(f, 4, dur - 6, 0, 5.99, Easing.linear)));
  return (
    <AbsoluteFill>
      <Scene cam={{ x: ease(f, 0, dur, 640, 700), y: 1060, z: 1.55 }}>
        <OpenSea />
        <Layer d={1}>
          <Ship x={520} y={1260} s={1.25} kind="english" flag="jolly" name={"FANCY".slice(0, n)} seed={2} />
          <Toon who="every" x={790} y={1140} s={0.9} expr="smug" pose={{ L: [8, 6], R: [70, -20] }} holdR={<Brush />} frame={f} />
          {n > 0 && <Sparkle x={760 + n * 30} y={1190} s={1} t={(f % 10) / 10} />}
        </Layer>
        <NameTag text="THE FANCY" f={f} at={dur - 22} y={320} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 10 — "and sails all the way to the Indian Ocean." map route */
const S10: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const r = ease(f, 0, dur - 4, 0, 1, Easing.inOut(Easing.quad));
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: ease(f, 0, dur, 900, 1050), z: ease(f, 0, dur, 1.05, 1.15) }}>
        <WorldMap route={r} f={f} />
        <Layer d={0.5}>
          {(() => { const t = r; const x = 380 + (760 - 380) * t + Math.sin(t * Math.PI) * -120, y = 600 + (980 - 600) * t + Math.sin(t * Math.PI) * 650; return <g transform={`translate(${x} ${y}) scale(0.22)`}><Ship x={0} y={0} flag="jolly" seed={1} /></g>; })()}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 11 — "There, he spots the Mughal emperor's treasure ship," spyglass view */
const S11: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const sway = Math.sin(f * 0.07) * 20;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560 + sway, y: 1080, z: ease(f, 0, dur, 1.0, 1.12) }}>
        <OpenSea />
        <Layer d={1}><Ship x={560} y={1300} s={1.0} kind="mughal" flag="mughal" seed={5} /><Twinkles x={520} y={1000} r={260} n={8} s={1.1} seed={5} /></Layer>
      </Scene>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs><mask id="scope"><rect width={1080} height={1920} fill="#fff" /><circle cx={540} cy={930} r={470} fill="#000" /></mask></defs>
        <rect width={1080} height={1920} fill="#0A0808" mask="url(#scope)" />
        <circle cx={540} cy={930} r={470} fill="none" stroke="#3A2A1A" strokeWidth={26} />
        <path d="M 540 500 v 120 M 540 1240 v 120 M 110 930 h 120 M 850 930 h 120" stroke="#000" strokeWidth={4} opacity={0.4} />
      </svg>
      <Scene vignette={0}><NameTag text="GANJ-I-SAWAI" sub="the Mughal emperor's treasure ship" f={f} at={10} y={290} /></Scene>
    </AbsoluteFill>
  );
};

/* 12 — "packed with gold and silver." cutaway of the treasure hold */
const S12: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.1, 1.22);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1300, z, 900), z }}>
        <Hold />
        <Layer d={1}>
          <Toon who="mughal" x={190} y={FLOOR + 160} s={1.4} expr="happy" pose="present" frame={f} />
          <Toon who="mughal" x={900} y={FLOOR + 170} s={1.35} flip expr="smug" pose="hips" frame={f + 7} />
          <Twinkles x={540} y={1420} r={280} n={10} s={1.1} seed={9} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 13 — "One lucky cannon shot" — Every lights the cannon */
const S13: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const fire = at(28275, from) + 4;
  const ft = f >= fire ? (f - fire) / 18 : 0;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: camY(1300, 1.3, 900), z: ease(f, 0, dur, 1.25, 1.35), shake: f >= fire && f < fire + 8 ? 14 : 0 }}>
        <Deck mood="battle" jolly />
        <Layer d={1}>
          <Cannon x={700} y={FLOOR + 150} s={1.4} fire={ft} fuse={f < fire ? f / 20 : 0} />
          <Toon who="every" x={340} y={FLOOR + 130} s={1.5} expr={f >= fire ? "shocked" : "determined"} pose={f >= fire ? "armsUp" : { L: [42, -115], R: [80, 10] }} holdR={f < fire ? <Linstock /> : undefined} frame={f} lean={f >= fire ? -8 : 4} />
        </Layer>
      </Scene>
      <Flash f={f} at={fire} len={3} />
    </AbsoluteFill>
  );
};

/* 14 — "snaps her mainmast. Boom!" */
const S14: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const snap = at(29686, from);
  const boom = at(30216, from);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 600, y: 980, z: ease(f, 0, dur, 1.15, 1.3), shake: f >= boom && f < boom + 10 ? 16 : 0 }}>
        <OpenSea mood="battle" />
        <Layer d={0.7}><Ship x={-80} y={1200} s={0.55} kind="english" flag="jolly" seed={1} smoke={clamp01(f / 30)} /></Layer>
        <Layer d={1}>
          <Ship x={680} y={1340} s={1.0} kind="mughal" flag="mughal" seed={5} broken={ease(f, snap, snap + 14, 0, 1, Easing.in(Easing.quad))} />
          {f >= snap - 2 && f < snap + 10 && <Sparkle x={640} y={760} s={2} t={(f - snap + 2) / 12} color="#FFE680" />}
        </Layer>
        <Layer d={0}><Word x={540} y={520} text="BOOM!" t={(f - boom) / 6} s={1.5} rot={-8} color="#FF8A2A" /></Layer>
      </Scene>
      <Flash f={f} at={boom} len={4} />
    </AbsoluteFill>
  );
};

/* 15 — "The pirates grab up to six hundred thousand pounds." */
const S15: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const big = at(32176, from);
  const z = ease(f, 0, dur, 1.12, 1.2);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1310, z, 940), z }}>
        <Hold />
        <Layer d={1}>
          <Toon who="pirate1" x={200} y={FLOOR + 170} s={1.35} expr="happy" pose="carry" walk={f * 0.3} frame={f} fixR={<g transform="translate(-20 30)"><circle r={30} fill="url(#gold)" stroke={INK} strokeWidth={4} /></g>} />
          <Toon who="every" x={540} y={FLOOR + 190} s={1.45} expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.35)) * 24} frame={f} />
          <Toon who="pirate2" x={890} y={FLOOR + 170} s={1.35} flip expr="love" pose="carry" frame={f} fixR={<g transform="translate(-20 20) scale(0.5)"><Chest x={0} y={60} open={1} /></g>} />
        </Layer>
        <Layer d={0}><Plaque f={f} at={big} big="£600,000" small="IN GOLD & SILVER" y={460} /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 16 — "Every sailor is suddenly rich." coin shower on deck */
const S16: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.2, 1.28);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1270, z, 880), z }}>
        <Deck mood="day" jolly />
        <Layer d={1}>
          {([["pirate1", 170, 0], ["every", 540, 1], ["pirate2", 900, 2]] as const).map(([w, x, i]) => <Toon key={w} who={w} x={x} y={FLOOR + 120} s={1.4} flip={i === 2} expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.4 + i)) * 30} frame={f} />)}
          <GoldPile x={540} y={FLOOR + 230} s={0.8} seed={8} />
        </Layer>
        <Layer d={0}><CoinRain f={f} from={0} n={26} /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 17 — "Now the whole world wants his head." WANTED everywhere */
const S17: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: ease(f, 0, dur, 300, 760), y: ease(f, 0, dur, 680, 720), z: 1.5 }}>
        <PosterWall f={f} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 18 — "It's the first worldwide manhunt in history." */
const S18: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: 960, z: ease(f, 0, dur, 1.1, 1.0) }}>
        <WorldMap route={1} hunt={clamp01(f / (dur * 0.8))} f={f} />
        <NameTag text="THE FIRST WORLDWIDE MANHUNT" f={f} at={8} y={200} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 19 — "So Every sails to the Bahamas" */
const S19: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Scene cam={{ x: ease(f, 0, dur, 420, 640), y: 1050, z: 1.25 }}>
        <OpenSea mood="tropic" />
        <Layer d={0.6}>
          <path d="M 700 1010 Q 900 900 1300 1000 Z" fill="#E8D49A" stroke={INK} strokeWidth={5} />
          {[880, 1000, 1120].map((x, i) => <g key={x} transform={`translate(${x} 990) scale(0.35)`}><g><path d="M -18 0 Q -10 -200 40 -420 L 62 -416 Q 14 -200 18 0 Z" fill="#8A6034" stroke={INK} strokeWidth={8} /><g transform="translate(50 -420)">{[-150, -100, -40, 20, 80, 140].map((a) => <path key={a} transform={`rotate(${a + Math.sin(f * 0.05 + i) * 4})`} d="M 0 0 Q 70 -40 170 10 Q 90 -10 0 10 Z" fill="#2E8030" stroke={INK} strokeWidth={6} />)}</g></g></g>)}
        </Layer>
        <Layer d={1}><Ship x={ease(f, 0, dur, 200, 520, Easing.linear)} y={1330} s={0.9} kind="english" flag="jolly" name="FANCY" seed={3} /></Layer>
        <NameTag text="THE BAHAMAS" sub="1696" f={f} at={6} y={300} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 20 — "and hands the governor a gift." */
const S20: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 1.3, 1.38);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1265, z, 880), z }}>
        <Nassau porch />
        <Layer d={1}>
          <Toon who="gov" x={760} y={FLOOR + 110} s={1.55} flip expr={f > 18 ? "love" : "smug"} pose={f > 18 ? "grab" : "hips"} frame={f} />
          <Toon who="every" x={360} y={FLOOR + 110} s={1.55} expr="smug" pose="give" lean={8} frame={f} fixR={<g transform="translate(20 20)"><rect x={-50} y={-60} width={100} height={80} rx={6} fill="#C8202A" stroke={INK} strokeWidth={5} /><path d="M 0 -60 v 80 M -50 -20 h 100" stroke="#F2C440" strokeWidth={10} /><path d="M 0 -60 q -30 -30 -40 0 M 0 -60 q 30 -30 40 0" fill="none" stroke="#F2C440" strokeWidth={8} /></g>} />
        </Layer>
        <NameTag text="GOVERNOR NICHOLAS TROTT" f={f} at={6} y={320} />
      </Scene>
    </AbsoluteFill>
  );
};

/* 21 — "Ivory, cash, and the ship itself." */
const S21: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const a1 = at(44029, from), a2 = at(44376, from), a3 = at(44676, from);
  const z = ease(f, 0, dur, 1.08, 1.14);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1300, z, 900), z }}>
        <Nassau />
        <Layer d={0.35}>{f >= a3 && <g transform={`translate(220 1050) scale(${boing(f, a3, 12) * 0.9})`}><path d="M -70 -30 L 70 30 M -70 30 L 70 -30" stroke="#E8202E" strokeWidth={22} strokeLinecap="round" /><circle r={30} fill="#E8202E" stroke={INK} strokeWidth={5} /></g>}</Layer>
        <Layer d={1}>
          <Toon who="gov" x={780} y={FLOOR + 110} s={1.5} flip expr={f > a3 ? "shocked" : "love"} pose={f > a3 ? "armsUp" : "grab"} frame={f} />
          <Toon who="every" x={340} y={FLOOR + 110} s={1.5} expr="smug" pose={f > a3 ? "point" : "present"} frame={f} />
          {f >= a1 && <g transform={`translate(520 ${FLOOR + 120}) scale(${boing(f, a1, 10)})`}><Tusk x={-130} y={0} s={1.7} /><Tusk x={-60} y={30} s={1.6} rot={-8} /></g>}
          {f >= a2 && <g transform={`translate(600 ${FLOOR + 170}) scale(${boing(f, a2, 10)})`}><MoneyBag x={0} y={0} s={1.0} /></g>}
        </Layer>
        <Layer d={0}>
          <Word x={300} y={500} text="IVORY" t={(f - a1) / 6} s={0.6} rot={-8} color="#FFF" />
          <Word x={760} y={460} text="CASH" t={(f - a2) / 6} s={0.6} rot={8} color="#7AE07A" />
          <Word x={540} y={640} text="+ THE SHIP!" t={(f - a3) / 6} s={0.75} rot={-4} color="#FFD84A" />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 22 — the Governor: "Welcome to Nassau, gentlemen!" */
const S22: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const z = ease(f, 0, dur, 1.55, 1.65);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1255, z, 840), z }}>
        <Nassau porch />
        <Layer d={1}>
          <Toon who="gov" x={540} y={FLOOR + 110} s={1.55} expr="happy" talk={speak(g, 10)} pose={ease(f, 0, 10, 0, 1) > 0.5 ? "present" : "idle"} frame={f} tilt={Math.sin(f * 0.1) * 4} />
          <Twinkles x={540} y={1150} r={260} n={6} s={0.9} seed={14} />
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 23 — "Then the crew splits up." */
const S23: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = 1.1;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1300, z, 900), z }}>
        <Nassau />
        <Layer d={1}>
          <Toon who="pirate1" x={480 - f * 14} y={FLOOR + 110} s={1.35} flip expr="happy" pose="run" walk={f * 0.7} run frame={f} />
          <Toon who="pirate2" x={600 + f * 14} y={FLOOR + 130} s={1.35} expr="happy" pose="run" walk={f * 0.7 + 1} run frame={f} />
          <Toon who="hunt" x={540} y={FLOOR + 160 + f * 6} s={1.35 + f * 0.01} expr="sneaky" pose="run" walk={f * 0.7 + 2} run frame={f} />
        </Layer>
        <Layer d={0}><SpeedLines y={1000} h={500} dir={1} o={0.35} /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 24 — "Six of them get caught and hanged." six posters get stamped */
const S24: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const who = ["pirate1", "pirate2", "hunt", "perrot", "pirate1", "pirate2"] as const;
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: 900, z: 1.0 }}>
        <Layer d={0.5}><rect x={-500} y={-500} width={2100} height={2900} fill="#6A5A48" />{Array.from({ length: 20 }, (_, i) => <rect key={i} x={-500} y={-400 + i * 140} width={2100} height={8} fill="#5A4A3A" />)}</Layer>
        <Layer d={1}>
          {who.map((w, i) => (
            <Wanted key={i} x={220 + (i % 3) * 320} y={620 + Math.floor(i / 3) * 520} s={0.78} who={w} reward="£500" rot={(i % 2 ? 3 : -3)} stamp="HANGED" stampT={(f - 4 - i * 5) / 5} f={f} />
          ))}
        </Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 25 — "And Henry Every? He vanishes." poof — only the hat is left */
const S25: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const v = at(52580, from);
  const gone = f >= v + 3;
  const hatY = gone ? Math.min(FLOOR + 120, 1110 + (f - v - 3) ** 2 * 3) : 0;
  const z = ease(f, 0, dur, 1.35, 1.45);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 540, y: camY(1260, z, 880), z }}>
        <FogDock />
        <Layer d={1}>
          {!gone && <Toon who="every" x={540} y={FLOOR + 110} s={1.6} expr="smug" pose={f > v - 14 ? "wave" : "hips"} frame={f} tilt={-5} />}
          {gone && (
            <g transform={`translate(540 ${hatY}) rotate(${Math.min(20, (f - v) * 3)}) scale(1.6)`}>
              <path d="M -96 10 Q -60 -6 0 -4 Q 60 -6 96 10 Q 70 -30 50 -52 Q 0 -30 -50 -52 Q -70 -30 -96 10 Z" fill="#1E1A1C" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
              <path d="M -88 6 Q -60 -6 0 -4 Q 60 -6 88 6" fill="none" stroke="#E8C048" strokeWidth={5} />
            </g>
          )}
          <Poof x={540} y={1250} at={v} len={22} s={2} color="#EEF0F4" />
        </Layer>
        <Layer d={0}><Word x={540} y={520} text="POOF!" t={(f - v) / 6} s={0.9} rot={6} color="#FFF" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* 26 — "They never caught him. Or the money." the navy finds a hat... and an empty chest */
const S26: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const money = at(54536, from);
  const z = ease(f, 0, dur, 1.3, 1.4);
  return (
    <AbsoluteFill>
      <Scene cam={{ x: 560, y: camY(1265, z, 880), z }}>
        <FogDock />
        <Layer d={1}>
          <Toon who="navy" x={380} y={FLOOR + 110} s={1.55} expr={f > money + 4 ? "shocked" : "worried"} pose={f < money ? { L: [42, -115], R: [80, -10] } : "shrug"} frame={f} tilt={Math.sin(f * 0.1) * 6}
            fixR={f < money ? <g transform="translate(10 -10) scale(0.9)"><path d="M -96 10 Q -60 -6 0 -4 Q 60 -6 96 10 Q 70 -30 50 -52 Q 0 -30 -50 -52 Q -70 -30 -96 10 Z" fill="#1E1A1C" stroke={INK} strokeWidth={5} /></g> : undefined} />
          <Chest x={780} y={FLOOR + 150} s={1.25} open={ease(f, money, money + 6, 0, 1)} empty />
          <Moth x={780} y={FLOOR - 40} t={(f - money - 4) / 26} />
        </Layer>
        <Layer d={0}><Word x={760} y={560} text="?!" t={(f - money - 6) / 8} s={1} color="#FFF" /></Layer>
      </Scene>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
type Def = { id: string; line: number; cue?: string; C: React.FC<TShot> };
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S01 },
  { id: "02-nobody", line: 0, cue: "And nobody", C: S02 },
  { id: "03-sailor", line: 1, C: S03 },
  { id: "04-stuck", line: 1, cue: "stuck in a", C: S04 },
  { id: "05-paid", line: 1, cue: "and nobody", C: S05 },
  { id: "06-captain", line: 2, C: S06 },
  { id: "07-takes", line: 2, cue: "Every takes", C: S07 },
  { id: "08-boat", line: 3, C: S08 },
  { id: "09-fancy", line: 4, C: S09 },
  { id: "10-map", line: 4, cue: "sails all", C: S10 },
  { id: "11-spot", line: 5, C: S11 },
  { id: "12-gold", line: 5, cue: "packed with", C: S12 },
  { id: "13-cannon", line: 6, C: S13 },
  { id: "14-mast", line: 6, cue: "snaps her", C: S14 },
  { id: "15-loot", line: 7, C: S15 },
  { id: "16-rich", line: 7, cue: "Every sailor", C: S16 },
  { id: "17-wanted", line: 8, C: S17 },
  { id: "18-manhunt", line: 8, cue: "It's the", C: S18 },
  { id: "19-bahamas", line: 9, C: S19 },
  { id: "20-gift", line: 9, cue: "hands the", C: S20 },
  { id: "21-ivory", line: 9, cue: "Ivory", C: S21 },
  { id: "22-welcome", line: 10, C: S22 },
  { id: "23-split", line: 11, C: S23 },
  { id: "24-hanged", line: 11, cue: "Six of them", C: S24 },
  { id: "25-vanish", line: 12, C: S25 },
  { id: "26-never", line: 13, C: S26 },
];
export const EVERY_FRAMES = msF(timeline.durationMs) + 20;
const shotStart = (s: Def) => {
  const l0 = timeline.lines[s.line].startMs;
  if (!s.cue) return msF(l0);
  const c = timeline.captions.find((c) => c.startMs >= l0 && c.text.includes(s.cue!));
  return c ? msF(c.startMs) : msF(l0);
};
export const EVERY_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? EVERY_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  return { ...s, from, dur: to - from };
});
const Body: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ backgroundColor: "#1A1214" }}>
    {EVERY_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    {audio && <Audio src={staticFile("every/mix.wav")} />}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
export const EveryShort: React.FC = () => <Body audio />;
export const EverySilent: React.FC = () => <Body audio={false} />;
export const _e = { HeldChestGlow, Sea, _h, Bang, lerpPose };
export type _P = Pose;
