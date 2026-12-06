import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, Sequence, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import { Pouch3, Sparkles3 } from "../blood3d/props3d";
import { inkBack, lerpP3, mat, P3, Pose3, Toon3D, V3 } from "../blood3d/rig";
import { CamPath } from "../blood3d/shots3d";
import { Captions } from "../Captions";
import envData from "../data/every_env.json";
import timeline from "../data/every_timeline.json";
import { Carrack, CARRACK_DECK, sternX } from "../griffin/carrack";
import { Explosion } from "../griffin/sets";
import { Stage } from "../three/Stage";
import { FONT } from "../three/common";
import { boing, clamp01, ease, Scene, SpeedLines, Word } from "../toon/lib";
import { Flash, NameTag, Zzz } from "../toon/shots";
import { BarStack, CoinPile, CoinRain3, GiftBox3, Goblet, TreasureChest, Tusk3, useGold } from "./gold";
import { Grade } from "./grade";
import { Bottle3, Cabin3, Cannon3, Deck3, DECK_Y, flagTex, FogDock3, Harbour3, Hold3, MapTable3, MiniShip, Nassau3, Poster3, PosterWall3, ROUTE, sandY, SeaMood } from "./sets";

/* ======================================================================== *
 *  Henry Every in 3D: 26 shots — drone dives over the pirate ship at sunset, *
 *  orbits, a time-lapse, top-down inserts, a spyglass POV, macro gold with  *
 *  depth of field, crash zooms and whip pans — graded teal & gold.          *
 * ======================================================================== */

type TShot = { dur: number; from: number };
const FPS = 30, LEAD = 2;
const msF = (ms: number) => Math.round((ms / 1000) * FPS);
const at = (ms: number, from: number) => msF(ms) - from + LEAD;
const ENV = envData as number[];
const speak = (g: number, i: number) => {
  const a = msF(timeline.lines[i].startMs), b = msF(timeline.lines[i].endMs);
  if (g < a || g > b + 1) return 0;
  return clamp01((((ENV[g - 1] ?? 0) + 2 * (ENV[g] ?? 0) + (ENV[g + 1] ?? 0)) / 4) * 1.15);
};
const chat = (f: number, k = 1, seed = 0) => Math.max(0, Math.sin(f * 0.85 + seed) * Math.sin(f * 0.31 + seed * 2)) * 0.8 * k;
const D = (x: number, y: number, z: number): V3 => [x, y + DECK_Y, z];
const Over: React.FC<{ children: React.ReactNode }> = ({ children }) => <Scene vignette={0}>{children}</Scene>;
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);

/* ------------------------------ small 3D bits ------------------------------ */
const Moth3: React.FC<{ p: V3; t: number }> = ({ p, t }) => {
  if (t <= 0 || t > 1.4) return null;
  const f = useCurrentFrame();
  const fl = Math.sin(f * 1.3) * 0.9;
  return (
    <group position={[p[0] + Math.sin(t * 7) * 0.15 + t * 0.2, p[1] + t * 0.9, p[2] + t * 0.15]}>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.03, 0, 0]} rotation={[0, 0, sd * fl]} material={new THREE.MeshStandardMaterial({ color: "#A8A094", side: THREE.DoubleSide })}><planeGeometry args={[0.06, 0.05]} /></mesh>)}
      <mesh material={mat("#6A6258")}><capsuleGeometry args={[0.008, 0.03, 4, 6]} /></mesh>
    </group>
  );
};
const Poof3: React.FC<{ p: V3; at: number; len?: number; s?: number }> = ({ p, at: a, len = 22, s = 1 }) => {
  const f = useCurrentFrame();
  const k = (f - a) / len;
  if (k < 0 || k > 1) return null;
  return <group position={p}>{Array.from({ length: 14 }, (_, i) => { const an = (i / 14) * Math.PI * 2; const d = (0.2 + k * 0.8) * s; return <sprite key={i} position={[Math.cos(an) * d, 0.4 * s + Math.sin(i * 1.7) * 0.4 * s * (0.4 + k), Math.sin(an) * d * 0.7]} scale={[s * (0.8 + k), s * (0.8 + k), 1]}><spriteMaterial map={softTex()} color="#F2F2F0" transparent opacity={(1 - k * k) * 0.95} depthWrite={false} /></sprite>; })}</group>;
};
const Splash3: React.FC<{ p: V3; t: number; s?: number }> = ({ p, t, s = 1 }) => {
  if (t <= 0 || t >= 1) return null;
  return <group position={p}>{Array.from({ length: 18 }, (_, i) => { const an = (i / 18) * Math.PI * 2; const d = t * 3 * s; return <sprite key={i} position={[Math.cos(an) * d, Math.sin(t * Math.PI) * (2 + (i % 3)) * s, Math.sin(an) * d]} scale={[1.6 * s, 1.6 * s, 1]}><spriteMaterial map={softTex()} color="#FFFFFF" transparent opacity={(1 - t) * 0.9} depthWrite={false} /></sprite>; })}</group>;
};
/** tricorn hat on its own (dropped / held) */
const Tricorn: React.FC<{ p?: V3; r?: V3; s?: number }> = ({ p = [0, 0, 0], r = [0, 0, 0], s = 1 }) => (
  <group position={p} rotation={r} scale={s}>
    {[0, 1, 2].map((k) => (
      <group key={k} rotation={[0, (k * Math.PI * 2) / 3, 0]}>
        <mesh position={[0, 0.05, 0.23]} rotation={[-0.5, 0, 0]} material={mat("#1E1A1C", { rough: 0.85 })} castShadow><boxGeometry args={[0.37, 0.15, 0.03]} /></mesh>
        <mesh position={[0, 0.125, 0.245]} rotation={[-0.5, 0, 0]} material={mat("#E0B040", { metal: 0.6, rough: 0.35 })}><boxGeometry args={[0.36, 0.018, 0.035]} /></mesh>
      </group>
    ))}
    <mesh scale={[1, 0.62, 1]} material={mat("#1E1A1C", { rough: 0.85 })} castShadow><sphereGeometry args={[0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
    <mesh scale={[1.06, 0.66, 1.06]} material={inkBack}><sphereGeometry args={[0.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
  </group>
);
/** burning linstock in hand space (+Y along the forearm) */
const Linstock3: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <group>
      <mesh position={[0, 0.3, 0]} material={mat("#6A4424")}><cylinderGeometry args={[0.012, 0.012, 0.7, 6]} /></mesh>
      <sprite position={[0, 0.66, 0]} scale={[0.12 + Math.sin(f) * 0.02, 0.16, 1]}><spriteMaterial color="#FFB040" blending={THREE.AdditiveBlending} toneMapped={false} depthWrite={false} /></sprite>
      <pointLight position={[0, 0.7, 0]} color="#FFA040" intensity={0.35} distance={2} />
    </group>
  );
};
const Brush3: React.FC = () => (
  <group>
    <mesh position={[0, 0.12, 0]} material={mat("#8A5A30")}><cylinderGeometry args={[0.012, 0.012, 0.26, 6]} /></mesh>
    <mesh position={[0, 0.27, 0]} material={mat("#E0B040", { metal: 0.3, rough: 0.5 })}><coneGeometry args={[0.03, 0.08, 8]} /></mesh>
  </group>
);
const Plaque: React.FC<{ f: number; at: number; big: string; small: string; y?: number }> = ({ f, at: a, big, small, y = 470 }) => (f > a - 2 ? (
  <g transform={`translate(540 ${y}) scale(${boing(f, a, 12)}) rotate(-3)`}>
    <rect x={-320} y={-90} width={640} height={180} rx={20} fill="url(#gold)" stroke="#171314" strokeWidth={8} />
    <rect x={-304} y={-74} width={608} height={148} rx={14} fill="none" stroke="#FFF4C0" strokeWidth={4} />
    <text x={0} y={-4} textAnchor="middle" fontFamily={FONT} fontSize={88} fill="#FFF" stroke="#171314" strokeWidth={10} paintOrder="stroke">{big}</text>
    <text x={0} y={62} textAnchor="middle" fontFamily={FONT} fontSize={40} fill="#5A3A0A">{small}</text>
  </g>
) : null);

/* ======================================================================== */
/* 01 — hook: DRONE dive at sunset onto the pirate ship and its captain      */
/* ======================================================================== */
const S01: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const move = 2.2, x = (move * f) / 30;
  const C: V3 = [x - 2.2, 1.6, 0.2];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [70, 60, 95], l: [0, 6, 0], fov: 40 },
          { f: dur * 0.5, p: [x + 16, 12, 22], l: [x, 4, 0], fov: 42 },
          { f: dur * 0.75, p: [x + 19, 7, -6], l: [x - 1, 3.5, 0], fov: 44 },
          { f: dur, p: [x - 0.4, 3.4, -3.8], l: [x - 1.75, 2.45, -0.4], fov: 44 },
        ]} />
        <SeaMood mood="sunset" shadowAt={[x - 2, 2, 0]} shadowSize={10} />
        <Carrack p={[0, 0.1, 0]} ry={0} s={0.8} move={move} livery="fancy" flagTex={flagTex("jolly")} sea={[0.45, 1]}>
          <Toon3D who="every" p={[-2.2, CARRACK_DECK * 0.8, 0.2]} yaw={f > dur * 0.6 ? 2.6 : 1.0} expr="smug" pose="hips" />
          <TreasureChest p={[-1.1, CARRACK_DECK * 0.8, -0.9]} ry={2.9} open={ease(f, 90, 112, 0, 1)} />
          <Sparkles3 at={[-1.1, CARRACK_DECK * 0.8 + 0.7, -0.9]} r={0.4} n={8} size={0.14} />
        </Carrack>
        <Grade look="gold" bloom={1.0} />
      </Stage>
      <Over><Word x={540} y={360} text="1695" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Over>
      {C && null}
    </AbsoluteFill>
  );
};

/* 02 — "And nobody ever caught him." navy search the quay; he peeks from a barrel */
const S02: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const peek = Math.pow(Math.max(0, Math.sin(f * 0.11 - 0.5)), 2);
  const look = Math.sin(f * 0.07);
  const Q = 0.6;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [2.7, 1.3, 16.8], l: [-0.1, 1.3, 9.6], fov: 46 }, { f: dur, p: [2.45, 1.25, 16.2], l: [-0.1, 1.3, 9.6], fov: 44 }]} />
        <Harbour3 mood="day" />
        <Toon3D who="navy" p={[-0.6, Q, 10.4]} yaw={0.4 + look * 0.9} expr="determined" pose={{ L: P3.idle.L, R: [0.05, 0.95, 0.25] }} />
        <Toon3D who="navy" p={[-0.5, Q, 8.4]} yaw={-0.3 - look * 0.8} expr="worried" pose="hips" />
        <group>
          <Toon3D who="every" p={[1.75, Q + 0.2 - 0.55 + peek * 0.42, 12.5]} yaw={-0.9} expr="sneaky" />
          <mesh position={[1.75, Q + 0.62, 12.5]} material={mat("#7A5030", { rough: 0.8 })} castShadow><cylinderGeometry args={[0.46, 0.4, 1.25, 20, 1, true]} /></mesh>
          {[0.15, 0.6, 1.05].map((y) => <mesh key={y} position={[1.75, Q + y, 12.5]} material={mat("#3A3634", { metal: 0.5 })}><cylinderGeometry args={[0.47, 0.47, 0.06, 20, 1, true]} /></mesh>)}
        </group>
        <Grade look="gold" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 03 — "You see, Henry Every is a sailor on an English ship" — orbit on the quay */
const S03: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const C: V3 = [0, 0.6, 10];
  const a = ease(f, 0, dur, 0.55, -0.45, Easing.inOut(Easing.sin));
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [C[0] + Math.sin(a) * 3.2, 1.75, C[2] + Math.cos(a) * 3.2], l: [C[0] - Math.sin(a) * 0.5, 1.6, C[2] - 1], fov: 44 }]} />
        <Harbour3 mood="day" />
        <Toon3D who="everysailor" p={C} yaw="camera" expr="happy" pose="wave" talk={chat(f, 0.5)} />
        <Grade look="gold" />
      </Stage>
      <Over><NameTag text="HENRY EVERY" sub="an English sailor" f={f} at={4} y={330} /></Over>
    </AbsoluteFill>
  );
};

/* 04 — "stuck in a Spanish port," — DRONE time-lapse orbit over the harbour */
const S04: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const a = ease(f, 0, dur, 0.9, -0.3, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [Math.sin(a) * 26, 18, 8 + Math.cos(a) * 26], l: [-2, 1, 4], fov: 42 }]} />
        <Harbour3 mood="sunset" />
        {([["pirate2", -3], ["everysailor", -1.6], ["pirate1", -0.2]] as const).map(([w, x], i) => <Toon3D key={w} who={w} p={[x, 0.6, 8.2]} yaw={Math.PI} sit expr="worried" blink={(f + i * 13) % 40 < 22} />)}
        <Grade look="gold" />
      </Stage>
      <Over>
        <g transform="translate(540 330) rotate(-3)">
          <rect x={-300} y={-70} width={600} height={140} rx={10} fill="#8A5A30" stroke="#171314" strokeWidth={8} />
          <text x={0} y={-6} textAnchor="middle" fontFamily={FONT} fontSize={62} fill="#FBF0D0">A CORUÑA, SPAIN</text>
          <text x={0} y={46} textAnchor="middle" fontFamily={FONT} fontSize={34} fill="#F2C440">{`DAY ${Math.min(150, 20 + Math.floor(f * 3))}...`}</text>
        </g>
      </Over>
    </AbsoluteFill>
  );
};

/* 05 — "and nobody is getting paid." macro: empty purse, a moth flies out */
const S05: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const C: V3 = [0, 0.6, 10];
  const flip = ease(f, 4, 12, 0, Math.PI);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1.0, 1.42, 12.4], l: [0.15, 1.25, 10.2], fov: 42 }, { f: dur, p: [0.9, 1.4, 12.1], l: [0.15, 1.25, 10.2], fov: 40 }]} />
        <Harbour3 mood="sunset" />
        <Toon3D who="everysailor" p={C} yaw={0.3} expr={f > 14 ? "worried" : "neutral"} pose={{ L: P3.idle.L, R: [0.24, 0.6, 0.36] }} fixR={<group rotation={[flip, 0, 0]}><Pouch3 s={0.7} /></group>} />
        <Moth3 p={[0.36, 1.15, 10.4]} t={(f - 12) / 30} />
        <Grade look="gold" focus={[0.2, 1.3, 10.3]} bokeh={3} />
      </Stage>
      <Over><Word x={790} y={700} text="$0" t={(f - 16) / 8} s={0.8} rot={-8} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 06 — "So one night, while the captain is drunk in bed," — top-down, slow rotation */
const S06: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [2.45, 2.0, 0.1], l: [0.4, 0.85, -1.55], fov: 50, roll: 0.18 }, { f: dur, p: [2.1, 1.8, -0.15], l: [0.35, 0.85, -1.55], fov: 48, roll: 0.34 }]} near={0.02} />
        <Cabin3 />
        <Toon3D who="gibson" p={[1.0, 0.62, -1.62]} yaw={0} lying={Math.PI / 2} expr="happy" blink talk={0.15 + Math.max(0, Math.sin(f * 0.12)) * 0.4} />
        <Bottle3 p={[1.6, 0.0, -0.6]} lying ry={0.6} />
        <Bottle3 p={[-0.9, 0.0, -0.7]} ry={0.2} />
        <Bottle3 p={[1.3, 0.72, -1.15]} lying ry={-0.4} />
        <Grade look="night" bloom={0.8} />
      </Stage>
      <Over><Zzz x={320} y={760} f={f} /><Word x={760} y={520} text="HIC!" t={((f % 30) - 2) / 6} s={0.7} rot={10} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 07 — "Every takes the ship." — low hero angle at the wheel, crane up */
const S07: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const H: V3 = [-8.25, 0.9, 0];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: D(-7.05, 1.15, 2.15), l: D(-8.1, 1.85, 0.15), fov: 48 }, { f: dur, p: D(-6.95, 1.9, 2.3), l: D(-8.1, 1.8, 0.15), fov: 48 }]} shake={f < 6 ? 0.02 : 0} />
        <SeaMood mood="night" shadowAt={D(-7, 0, 0)} shadowSize={10} />
        <Deck3 lanterns={4}>
          <Toon3D who="everysailor" p={H} yaw={Math.PI / 2 + 0.35} expr="determined" pose={{ L: [-0.2, 1.0, 0.5], R: [0.2, 1.0, 0.5] }} />
          <pointLight position={[-6.9, 2.5, 1.6]} color="#FFB070" intensity={6} distance={7} decay={1.4} />
        </Deck3>
        <Grade look="night" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 08 — "Anyone who doesn't want to be a pirate, get in the boat!" — handheld close-up */
const S08: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: D(1.75, 1.6, 2.25), l: D(0.2, 1.02, 0.2), fov: 42 }, { f: dur, p: D(1.45, 1.55, 1.95), l: D(0.2, 1.02, 0.2), fov: 40 }]} shake={0.012} />
        <SeaMood mood="night" shadowAt={D(0, 0, 0)} shadowSize={8} />
        <Deck3 lanterns={4}>
          <Toon3D who="everysailor" p={[0.2, 0, 0.2]} yaw={0.85} expr="shout" talk={speak(g, 3)} pose={{ L: P3.hips.L, R: [0.5, 0.95, 0.25] }} />
          <Toon3D who="pirate1" p={[-1.8, 0, -1.4]} yaw={1.0} expr="worried" />
          <pointLight position={[1.4, 2.2, 1.6]} color="#FFB070" intensity={5} distance={6} decay={1.4} />
        </Deck3>
        <Grade look="night" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 09 — "He renames her the Fancy" — the name painted on the stern, macro dolly */
const nameTex = (n: number) => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 256;
  const x = c.getContext("2d")!;
  x.fillStyle = "#3A2414"; x.fillRect(0, 0, 1024, 256);
  x.strokeStyle = "#E0B040"; x.lineWidth = 10; x.strokeRect(14, 14, 996, 228);
  x.font = "bold italic 170px Georgia"; x.textAlign = "center"; x.fillStyle = "#F2C440"; x.strokeStyle = "#7A5010"; x.lineWidth = 6;
  const txt = "FANCY".slice(0, n);
  x.textAlign = "left";
  x.fillText(txt, 230, 190); x.strokeText(txt, 230, 190);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const S09: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const n = Math.min(5, Math.floor(ease(f, 4, dur - 8, 0, 5.99, Easing.linear)));
  const tex = useMemo(() => nameTex(n), [n]);
  const s = 0.8, sx = sternX(4.2) * s - 0.12;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [sx - 2.7, 4.15, 3.0], l: [sx, 4.0, 1.4], fov: 44 }, { f: dur, p: [sx - 7.6, 3.75, 1.2], l: [sx, 3.45, 0.55], fov: 48 }]} />
        <SeaMood mood="day" shadowAt={[sx, 3, 0]} shadowSize={8} />
        <Carrack p={[0, 0.1, 0]} s={s} livery="fancy" flagTex={flagTex("jolly")} sea={[0.3, 0.7]} wake={false}>
          <mesh position={[sx, 3.4, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[2.8, 0.7]} /><meshStandardMaterial map={tex} roughness={0.5} metalness={0.2} /></mesh>
          <Toon3D who="every" p={[sx - 0.35, 3.0, 1.75]} yaw={-Math.PI / 2 + 1.2} expr="smug" pose={{ L: [-0.17, 0.9, 0.1], R: [0.22, 1.0, 0.4] }} holdR={<Brush3 />} />
          {[-0.25, 0.25].map((d) => <mesh key={d} position={[sx - 0.35, 5.2, 1.75 + d]} material={mat("#B8925A")}><cylinderGeometry args={[0.012, 0.012, 4.4, 5]} /></mesh>)}
          <mesh position={[sx - 0.35, 2.97, 1.75]} material={mat("#7A5030")}><boxGeometry args={[0.36, 0.05, 0.62]} /></mesh>
        </Carrack>
        <Grade look="gold" />
      </Stage>
      <Over><NameTag text="THE FANCY" f={f} at={dur - 20} y={320} /></Over>
    </AbsoluteFill>
  );
};

/* 10 — "and sails all the way to the Indian Ocean." — chart table, mini ship on the route */
const S10: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = ease(f, 0, dur - 2, 0, 1, Easing.inOut(Easing.quad));
  const [x, z] = ROUTE(t);
  const [x2, z2] = ROUTE(Math.min(1, t + 0.02));
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x * 0.6, 1.35, z * 0.6 + 0.8], l: [x, 0, z], fov: 44 }, { f: dur, p: [x + 0.28, 0.42, z + 0.4], l: [x, 0.04, z], fov: 44 }]} near={0.01} />
        <MapTable3 />
        <MiniShip p={[x, 0.004, z]} ry={Math.atan2(x2 - x, z2 - z) - Math.PI / 2} s={2.3} />
        <Grade look="gold" focus={[x, 0.03, z]} bokeh={2.5} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 11 — "There, he spots the Mughal emperor's treasure ship," — spyglass POV */
const S11: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const sway = Math.sin(f * 0.07) * 1.5;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [62, 9, 72], l: [sway, 6, 0], fov: 29 }, { f: dur, p: [62, 9, 72], l: [sway + 1, 5.5, 0], fov: 23 }]} />
        <SeaMood mood="day" shadowAt={[0, 0, 0]} shadowSize={40} />
        <Carrack p={[0, 0.1, 0]} ry={-0.35} s={1.15} move={0.8} livery="mughal" flagTex={flagTex("mughal")} sea={[0.4, 1]} />
        <Grade look="gold" bloom={0.5} threshold={0.92} />
      </Stage>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs><mask id="scope3"><rect width={1080} height={1920} fill="#fff" /><circle cx={540} cy={930} r={470} fill="#000" /></mask><radialGradient id="lens"><stop offset="70%" stopColor="#000" stopOpacity={0} /><stop offset="100%" stopColor="#000" stopOpacity={0.6} /></radialGradient></defs>
        <circle cx={540} cy={930} r={470} fill="url(#lens)" />
        <rect width={1080} height={1920} fill="#0A0808" mask="url(#scope3)" />
        <circle cx={540} cy={930} r={470} fill="none" stroke="#3A2A1A" strokeWidth={26} />
      </svg>
      <Over><NameTag text="GANJ-I-SAWAI" sub="the Mughal emperor's treasure ship" f={f} at={10} y={290} /></Over>
    </AbsoluteFill>
  );
};

/* 12 — "packed with gold and silver." — macro dolly over mountains of real gold */
const S12: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur, -1.6, 1.0, Easing.linear);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x, 1.15, 1.9], l: [x + 0.3, 0.45, 0], fov: 40 }]} />
        <Hold3 />
        <CoinPile p={[0, 0, 0]} r={1.5} h={0.85} n={2200} seed={3} bars={10} gems={40} />
        <CoinPile p={[-2.6, 0, -0.6]} r={1.0} h={0.55} n={1000} seed={5} />
        <CoinPile p={[2.8, 0, -0.4]} r={1.1} h={0.6} n={1100} seed={8} />
        <BarStack p={[1.6, 0, 1.0]} ry={0.4} />
        <TreasureChest p={[-1.8, 0, 1.1]} ry={0.5} open={1} />
        <Goblet p={[0.6, 0.62, 0.9]} s={1.2} tilt={0.3} />
        <Goblet p={[-0.8, 0.5, 1.0]} s={1.1} tilt={-0.5} />
        <Toon3D who="mughal" p={[-3.6, 0, 1.2]} yaw={0.6} expr="happy" pose="present" />
        <Toon3D who="mughal" p={[3.8, 0, 1.0]} yaw={-0.7} expr="smug" pose="hips" />
        <Sparkles3 at={[0, 0.7, 0.4]} r={1.3} n={16} size={0.12} />
        <Grade look="gold" focus={[x + 0.3, 0.5, 0.4]} bokeh={3.5} bloom={0.75} threshold={0.84} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 13 — "One lucky cannon shot" — low behind the gun, Every lights the fuse */
const S13: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const fire = at(28275, from) + 4;
  const ft = f >= fire ? (f - fire) / 20 : 0;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: D(-3.3, 0.55, 4.05), l: D(-2.35, 1.1, 1.3), fov: 54 }, { f: dur, p: D(-3.45, 0.5, 4.1), l: D(-2.35, 1.15, 1.3), fov: 56 }]} shake={f >= fire && f < fire + 9 ? 0.06 : 0} />
        <SeaMood mood="battle" shadowAt={D(-2.5, 0, 2)} shadowSize={8} />
        <Deck3 lanterns={0} guns={false}>
          <Cannon3 p={[-2.5, 0, 2.6]} ry={0} fire={ft} />
          <Toon3D who="every" p={[-2.15, 0, 1.25]} yaw={0.15} expr={f >= fire ? "shocked" : "determined"} pose={f >= fire ? "armsUp" : { L: P3.hips.L, R: [-0.05, 0.75, 0.42] }} holdR={f < fire ? <Linstock3 /> : undefined} lean={f >= fire ? -0.12 : 0.1} />
        </Deck3>
        <Grade look="battle" />
      </Stage>
      <Flash f={f} at={fire} len={3} />
    </AbsoluteFill>
  );
};

/* 14 — "snaps her mainmast. Boom!" — drone over both ships, mast falls, crash zoom */
const S14: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const snap = at(29686, from), boom = at(30216, from);
  const fall = ease(f, snap, snap + 14, 0, 1.45, Easing.in(Easing.quad));
  const M: V3 = [0, 0.1, 0];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [-48, 34, 56], l: [0, 8, 0], fov: 42 },
          { f: boom - 3, p: [-34, 22, 40], l: [1, 8, 0], fov: 42 },
          { f: boom + 3, p: [-22, 14, 30], l: [1, 5, 4], fov: 42 },
          { f: dur, p: [-19, 12, 26], l: [1, 4.5, 5], fov: 42 },
        ]} shake={f >= boom && f < boom + 10 ? 0.3 : 0} linear />
        <SeaMood mood="battle" shadowAt={[0, 0, 0]} shadowSize={30} />
        <Carrack p={M} ry={0.15} s={1.15} livery="mughal" flagTex={flagTex("mughal")} sea={[0.4, 1]} broken={f >= snap} mainGone={f >= snap} />
        {f >= snap && fall < 1.45 && (
          <group position={[1.2 * 1.15, 7, 0]} rotation={[fall, 0.15, 0]}>
            <mesh position={[0, 7, 0]} material={mat("#5A3A20")} castShadow><cylinderGeometry args={[0.35, 0.45, 14, 10]} /></mesh>
            <mesh position={[0, 9, 0.4]} rotation={[0, Math.PI / 2, 0]} castShadow><planeGeometry args={[14, 9]} /><meshStandardMaterial color="#F2E8D0" side={THREE.DoubleSide} /></mesh>
          </group>
        )}
        <Splash3 p={[1.4, 0, 12]} t={(f - snap - 14) / 18} s={2} />
        <Carrack p={[-28, 0.1, -18]} ry={0.5} s={0.8} livery="fancy" flagTex={flagTex("jolly")} sea={[0.4, 1]} />
        <Explosion p={[1.4, 4, 0]} at={boom} s={1.2} />
        <Grade look="battle" bloom={1.1} />
      </Stage>
      <Over><Word x={540} y={520} text="BOOM!" t={(f - boom) / 6} s={1.5} rot={-8} color="#FF8A2A" /></Over>
      <Flash f={f} at={boom} len={4} />
    </AbsoluteFill>
  );
};

/* 15 — "The pirates grab up to six hundred thousand pounds." — low orbit, gold */
const S15: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const big = at(32176, from);
  const a = ease(f, 0, dur, -0.5, 0.5);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [Math.sin(a) * 5.2, 1.4, 0.4 + Math.cos(a) * 5.2], l: [0, 1.0, 0.4], fov: 46 }]} />
        <Hold3 />
        <CoinPile p={[0, 0, -0.4]} r={1.4} h={0.8} n={2000} seed={11} bars={10} gems={36} />
        <BarStack p={[-1.7, 0, 0.6]} ry={-0.5} />
        <TreasureChest p={[1.7, 0, 0.6]} ry={-0.6} open={1} />
        <Toon3D who="pirate1" p={[-0.95, 0, 0.9]} yaw="camera" expr="happy" pose="carry" fixR={<group position={[-0.07, 0, 0.05]}><CoinPile p={[0, 0, 0]} r={0.16} h={0.1} n={60} bars={0} gems={2} seed={4} /></group>} />
        <Toon3D who="every" p={[0, 0.05, 1.3]} yaw="camera" expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.35)) * 0.1} />
        <Toon3D who="pirate2" p={[0.95, 0, 0.9]} yaw="camera" expr="love" pose="carry" fixR={<group position={[-0.07, -0.02, 0.06]}><Goblet p={[0, 0, 0]} s={1} /></group>} />
        <Grade look="gold" bloom={0.75} threshold={0.84} />
      </Stage>
      <Over><Plaque f={f} at={big} big="£600,000" small="IN GOLD & SILVER" /></Over>
    </AbsoluteFill>
  );
};

/* 16 — "Every sailor is suddenly rich." — coin shower, slow orbit on deck */
const S16: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const a = ease(f, 0, dur, 0.6, -0.2);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: D(-2.4 + Math.sin(a) * 3.8, 1.35, Math.cos(a) * 3.8), l: D(-2.4, 1.15, 0), fov: 52 }]} />
        <SeaMood mood="day" shadowAt={D(0, 0, 0)} shadowSize={8} />
        <Deck3 lanterns={0}>
          {([["pirate1", -3.25, 0], ["every", -2.4, 1], ["pirate2", -1.55, 2]] as const).map(([w, x, i]) => <Toon3D key={w} who={w} p={[x, 0, i === 1 ? 0.5 : -0.2]} yaw="camera" expr="happy" pose="cheer" bob={Math.abs(Math.sin(f * 0.4 + i)) * 0.16} />)}
          <CoinPile p={[-2.4, 0, -1.3]} r={0.7} h={0.35} n={600} seed={14} bars={2} gems={10} />
          <CoinRain3 c={[-2.4, 0, 0]} from={0} n={70} area={4} height={4} speed={0.7} />
        </Deck3>
        <Grade look="gold" bloom={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* 17 — "Now the whole world wants his head." — dolly along the WANTED wall */
const S17: React.FC<TShot> = ({ dur }) => {
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-3.2, 2.5, 2.0], l: [-1.4, 2.4, 0], fov: 42 }, { f: dur, p: [1.6, 2.55, 1.8], l: [3.0, 2.4, 0], fov: 42 }]} linear />
        <PosterWall3 />
        <Grade look="gold" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 18 — "It's the first worldwide manhunt in history." — ships pop up on the chart, crane up */
const S18: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const ships = useMemo(() => { let a = 7; const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280); return Array.from({ length: 11 }, () => [(r() - 0.5) * 1.1, (r() - 0.5) * 1.5, r() * 6]); }, []);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.2, 0.55, 0.9], l: [0, 0, 0.1], fov: 46 }, { f: dur, p: [0, 1.75, 0.55], l: [0, 0, 0], fov: 46 }]} near={0.01} />
        <MapTable3 />
        <MiniShip p={[ROUTE(1)[0], 0.004, ROUTE(1)[1]]} ry={0.6} s={2.2} />
        {ships.map(([x, z, ry], i) => { const k = boing(f, 6 + i * 4, 10); return k > 0 ? <group key={i} scale={k}><MiniShip p={[x, 0.004, z]} ry={ry} s={1.8} flag="english" /></group> : null; })}
        <Grade look="gold" />
      </Stage>
      <Over><NameTag text="THE FIRST WORLDWIDE MANHUNT" f={f} at={8} y={220} /></Over>
    </AbsoluteFill>
  );
};

/* 19 — "So Every sails to the Bahamas" — DRONE over turquoise water to the island */
const S19: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-70, 34, 110], l: [-18, 4, 30], fov: 42 }, { f: dur * 0.6, p: [-36, 14, 58], l: [-14, 4, 20], fov: 42 }, { f: dur, p: [-26, 9, 46], l: [0, 4, -6], fov: 44 }]} />
        <Nassau3 />
        <Grade look="tropic" />
      </Stage>
      <Over><NameTag text="THE BAHAMAS" sub="1696" f={f} at={6} y={300} /></Over>
    </AbsoluteFill>
  );
};

/* 20 — "and hands the governor a gift." — OTS from behind Every */
const S20: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const G: V3 = [0.2, 0.7, -3.6], E: V3 = [0.0, sandY(0, -1.9), -1.9];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1.65, 1.55, 1.45], l: [0.1, 1.3, -2.8], fov: 44 }, { f: dur, p: [1.35, 1.5, 0.95], l: [0.1, 1.3, -2.8], fov: 42 }]} />
        <Nassau3 porch />
        <Toon3D who="gov" p={G} yaw={yawTo(G, E)} expr={f > 18 ? "love" : "smug"} pose={f > 18 ? "grab" : "hips"} />
        <Toon3D who="every" p={E} yaw={yawTo(E, G) + 0.7} expr="smug" pose="give" lean={0.12} fixR={<group position={[0, -0.12, 0.08]}><GiftBox3 /></group>} />
        <Grade look="tropic" />
      </Stage>
      <Over><NameTag text="GOVERNOR NICHOLAS TROTT" f={f} at={6} y={320} /></Over>
    </AbsoluteFill>
  );
};

/* 21 — "Ivory, cash, and the ship itself." — items pop, whip pan to the ship */
const Bow3: React.FC<{ p: V3; k: number }> = ({ p, k }) => (k > 0 ? (
  <group position={p} scale={k * 3}>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.5, 0, 0]} rotation={[0, 0, sd * 0.5]} material={mat("#E0202E", { rough: 0.4 })}><torusGeometry args={[0.45, 0.14, 10, 24]} /></mesh>)}
    <mesh material={mat("#E0202E", { rough: 0.4 })}><sphereGeometry args={[0.22, 14, 10]} /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.35, -0.7, 0]} rotation={[0, 0, sd * 0.3]} material={mat("#E0202E", { rough: 0.4 })}><boxGeometry args={[0.22, 1.2, 0.04]} /></mesh>)}
  </group>
) : null);
const S21: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const a1 = at(44029, from), a2 = at(44376, from), a3 = at(44676, from);
  const G: V3 = [0.75, sandY(0.75, 1.2), 1.2], E: V3 = [-0.75, sandY(-0.75, 1.4), 1.4];
  const ship: V3 = [-18, 6, 30];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [0.2, 1.35, 4.6], l: [0, 1.0, 1.2], fov: 44 },
          { f: a3 - 1, p: [0.1, 1.35, 4.5], l: [0, 1.0, 1.2], fov: 44 },
          { f: a3 + 5, p: [-1.0, 2.0, 5.2], l: ship, fov: 34 },
          { f: dur, p: [-1.2, 2.1, 5.4], l: ship, fov: 30 },
        ]} linear />
        <Nassau3 />
        <Toon3D who="gov" p={G} yaw={-0.4} expr={f > a3 ? "shocked" : "love"} pose={f > a3 ? "armsUp" : "grab"} />
        <Toon3D who="every" p={E} yaw={0.5} expr="smug" pose={f > a3 ? "pointFwd" : "present"} />
        {f >= a1 && <group position={[-0.1, sandY(-0.1, 1.8) + 0.05, 1.9]} scale={boing(f, a1, 10)}><Tusk3 p={[-0.4, 0.05, 0]} ry={0.4} /><Tusk3 p={[-0.3, 0.05, 0.2]} ry={0.1} s={0.9} /></group>}
        {f >= a2 && <group position={[0.4, sandY(0.4, 1.9) + 0.25, 1.9]} scale={boing(f, a2, 10) * 1.6}><Pouch3 /></group>}
        <Bow3 p={[ship[0] + 1, 9, ship[2]]} k={boing(f, a3 + 4, 12)} />
        <Grade look="tropic" />
      </Stage>
      <Over>
        <Word x={300} y={500} text="IVORY" t={(f - a1) / 6} s={0.6} rot={-8} color="#FFF" />
        <Word x={760} y={460} text="CASH" t={(f - a2) / 6} s={0.6} rot={8} color="#7AE07A" />
        <Word x={540} y={640} text="+ THE SHIP!" t={(f - a3) / 6} s={0.75} rot={-4} color="#FFD84A" />
      </Over>
    </AbsoluteFill>
  );
};

/* 22 — the Governor: "Welcome to Nassau, gentlemen!" — low angle, slow orbit */
const S22: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const G: V3 = [0, 0.7, -4.0];
  const a = ease(f, 0, dur, -0.3, 0.3);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [Math.sin(a) * 3.0, 1.5, G[2] + Math.cos(a) * 3.0], l: [0, 1.62, G[2]], fov: 42 }]} />
        <Nassau3 porch />
        <Toon3D who="gov" p={G} yaw="camera" expr="happy" talk={speak(g, 10)} pose={f > 8 ? "present" : "idle"} tilt={Math.sin(f * 0.1) * 0.06} />
        <Grade look="tropic" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 23 — "Then the crew splits up." — top-down drone, rising */
const S23: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const run = (dir: number, w: "pirate1" | "pirate2" | "everysailor", k: number) => { const x = Math.cos(dir) * t * 3.2, z = 1.0 + Math.sin(dir) * t * 3.2; return <Toon3D key={k} who={w} p={[x, sandY(x, z), z]} yaw={Math.PI / 2 - dir} expr="happy" pose="run" walk={f * 0.7 + k} run />; };
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 7, 2.2], l: [0, 0.3, 1.0], fov: 46, roll: 0.3 }, { f: dur, p: [0, 13, 2.6], l: [0, 0.3, 1.0], fov: 46, roll: 0.5 }]} />
        <Nassau3 />
        {run(Math.PI * 0.95, "pirate1", 0)}
        {run(0.1, "pirate2", 1)}
        {run(-Math.PI / 2, "everysailor", 2)}
        {run(Math.PI * 0.55, "pirate2", 3)}
        {run(-Math.PI * 0.8, "everysailor", 4)}
        {run(Math.PI * 0.3, "pirate1", 5)}
        <Grade look="tropic" />
      </Stage>
      <Over><SpeedLines y={1000} h={500} dir={1} o={0.25} /></Over>
    </AbsoluteFill>
  );
};

/* 24 — "Six of them get caught and hanged." — six posters stamped */
const S24: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const who = ["pirate1", "pirate2", "hunt", "perrot", "pirate1", "pirate2"] as const;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 2.35, 5.8], l: [0, 2.3, 0], fov: 46 }, { f: dur, p: [0, 2.35, 5.0], l: [0, 2.3, 0], fov: 46 }]} />
        <PosterWall3 bare>
          <mesh position={[0, 2.58, 0.01]}><planeGeometry args={[2.75, 2.1]} /><meshStandardMaterial color="#6A5034" roughness={0.9} /></mesh>
          {who.map((w, i) => <Poster3 key={i} p={[-0.82 + (i % 3) * 0.82, 3.05 - Math.floor(i / 3) * 0.98, 0.03]} rz={i % 2 ? 0.04 : -0.04} s={1.1} who={w} reward="£500" stamp={f >= 4 + i * 6} />)}
        </PosterWall3>
        <Grade look="fog" />
      </Stage>
    </AbsoluteFill>
  );
};

/* 25 — "And Henry Every? He vanishes." — fog dock, poof, the hat drops */
const S25: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const v = at(52580, from);
  const gone = f >= v + 3;
  const P: V3 = [0, 1.03, -3.5];
  const hy = gone ? Math.max(1.03 + 0.04, 1.03 + 1.55 - ((f - v - 3) / 30) ** 2 * 9) : 0;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.35, 1.7, 0.6], l: [0, 1.95, -3.5], fov: 40 }, { f: dur, p: [0.3, 1.6, -0.2], l: [0, 1.85, -3.5], fov: 40 }]} />
        <FogDock3 />
        {!gone && <Toon3D who="every" p={P} yaw={0} expr="smug" pose={f > v - 14 ? "wave" : "hips"} tilt={-0.08} />}
        {gone && <Tricorn p={[0, hy, -3.4]} r={[Math.min(0.3, (f - v) * 0.03), 0, Math.min(0.2, (f - v) * 0.02)]} />}
        <Poof3 p={[0, 1.03, -3.5]} at={v} s={1.3} />
        <Grade look="fog" />
      </Stage>
      <Over><Word x={540} y={520} text="POOF!" t={(f - v) / 6} s={0.9} rot={6} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* 26 — "They never caught him. Or the money." — the hat... and an empty chest */
const S26: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const money = at(54536, from);
  const N: V3 = [-0.55, 1.03, -2.6];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.15, 1.95, 1.4], l: [0.0, 1.55, -2.8], fov: 46 }, { f: money, p: [0.2, 1.9, 0.9], l: [0.1, 1.5, -2.8], fov: 46 }, { f: dur, p: [0.62, 2.2, -1.2], l: [0.55, 1.2, -3.05], fov: 44 }]} />
        <FogDock3 />
        <Toon3D who="navy" p={N} yaw={0.5} expr={f > money + 4 ? "shocked" : "worried"} pose={f < money ? { L: P3.idle.L, R: [0.24, 0.66, 0.3] } : "shrug"} fixR={f < money ? <Tricorn p={[0, 0.02, 0.05]} r={[0.3, 0, 0]} s={0.9} /> : undefined} tilt={Math.sin(f * 0.1) * 0.08} />
        <TreasureChest p={[0.55, 1.03, -3.05]} ry={-0.2} open={ease(f, money, money + 6, 0, 1)} fill={false} />
        <Moth3 p={[0.55, 1.5, -3.0]} t={(f - money - 4) / 26} />
        <Grade look="fog" />
      </Stage>
      <Over><Word x={760} y={560} text="?!" t={(f - money - 6) / 8} s={1} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
type Def = { id: string; line: number; cue?: string; C: React.FC<TShot> };
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S01 }, { id: "02-nobody", line: 0, cue: "And nobody", C: S02 },
  { id: "03-sailor", line: 1, C: S03 }, { id: "04-stuck", line: 1, cue: "stuck in a", C: S04 }, { id: "05-paid", line: 1, cue: "and nobody", C: S05 },
  { id: "06-captain", line: 2, C: S06 }, { id: "07-takes", line: 2, cue: "Every takes", C: S07 },
  { id: "08-boat", line: 3, C: S08 },
  { id: "09-fancy", line: 4, C: S09 }, { id: "10-map", line: 4, cue: "sails all", C: S10 },
  { id: "11-spot", line: 5, C: S11 }, { id: "12-gold", line: 5, cue: "packed with", C: S12 },
  { id: "13-cannon", line: 6, C: S13 }, { id: "14-mast", line: 6, cue: "snaps her", C: S14 },
  { id: "15-loot", line: 7, C: S15 }, { id: "16-rich", line: 7, cue: "Every sailor", C: S16 },
  { id: "17-wanted", line: 8, C: S17 }, { id: "18-manhunt", line: 8, cue: "It's the", C: S18 },
  { id: "19-bahamas", line: 9, C: S19 }, { id: "20-gift", line: 9, cue: "hands the", C: S20 }, { id: "21-ivory", line: 9, cue: "Ivory", C: S21 },
  { id: "22-welcome", line: 10, C: S22 },
  { id: "23-split", line: 11, C: S23 }, { id: "24-hanged", line: 11, cue: "Six of them", C: S24 },
  { id: "25-vanish", line: 12, C: S25 }, { id: "26-never", line: 13, C: S26 },
];
export const EVERY3D_FRAMES = msF(timeline.durationMs) + 20;
const shotStart = (s: Def) => {
  const l0 = timeline.lines[s.line].startMs;
  if (!s.cue) return msF(l0);
  const c = timeline.captions.find((c) => c.startMs >= l0 && c.text.includes(s.cue!));
  return c ? msF(c.startMs) : msF(l0);
};
const SH = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? EVERY3D_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  return { ...s, from, dur: to - from };
});
const Body: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ backgroundColor: "#0A0808" }}>
    {SH.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    {audio && <Audio src={staticFile("every/mix.wav")} />}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
export const Every3DShort: React.FC = () => <Body audio />;
export const Every3DSilent: React.FC = () => <Body audio={false} />;
export const _x = { lerpP3, useGold, BarStack };
export type _p = Pose3;
