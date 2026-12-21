import type { Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Easing, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CamPath } from "../blood3d/shots3d";
import { Pouch3 } from "../blood3d/props3d";
import { mat } from "../blood3d/rig";
import { Crate3, JewelHouse3 } from "../blood3d/rooms3d";
import { TowerComplex } from "../blood3d/tower3d";
import { softTex } from "../alps/fx";
import { Captions } from "../Captions";
import { CastleExt, WarTent } from "../castle/sets";
import { Barrel } from "../castle/stone";
import { Apple3, Rock3, Sword3 } from "../edin/actor";
import {
  CastleRock3, climbZ, Courtyard3, DayLights, faceZ, LEDGE_Y, ledgeZ, NightLights, NightSky, NorthFace3, rockClimbZ, TownLane3, WALK_Y,
} from "../edin/sets";
import { BarStack, CoinPile, TreasureChest } from "../every3d/gold";
import { Grade } from "../every3d/grade";
import { Cannon3, Deck3, DECK_Y, Harbour3, Hold3, Nassau3, sandY, SeaMood } from "../every3d/sets";
import { Cairo3, Camel3, DesertSky, Dunes3, Giza3, MaliCourt3, Nugget3, Parasol3, Tent3 } from "../musa3d/sets";
import { FONT, Lights, V3 } from "../three/common";
import { Island3, islY, Jungle3, jungleY } from "./survival";
import { AlpsMood, Blizzard, ValleyPines } from "../alps/sets";
import { Boulders, Mountains, passY } from "../alps/terrain";
import { Bear, Wolf } from "../alps/animals";
import { Iceberg } from "../violet/sets";
import { OceanBoat } from "./boat";
import { Fire } from "../blood3d/kit3d";
import { Stage } from "../three/Stage";
import { boing, clamp01, ease, Scene, Word } from "../toon/lib";
import { NameTag } from "../toon/shots";
import { INK, SPECS, type Expr, type Who } from "../toon/Toon";
import envData from "../data/story_env.json";
import timeline from "../data/story_timeline.json";
import storyData from "../data/story.json";
import PRESETS from "./presets.json";
import { Clutter, Foreground, PaintedPatch, type Family, type Paint } from "./look";
import { duneY } from "../musa3d/sets";
import { Shelter, type ShelterKind } from "./shelter";
import { Atmos, LightRig, SurfaceDetail } from "./surface";
import { Handoff, LIT, useBlenderLight } from "./handoff";
import { Yacht, YachtCabin, yachtLift, type YachtMood, type YachtRig } from "./yacht";
import { Critter3D, type CritterKind } from "./critters";
import { HAND3 } from "./hold3d";
import { P3, RIG_FX, Toon3D, type Pose3 } from "../blood3d/rig";
import { CARD_FX } from "../edin/card";
import { TOON_V2 } from "../toon/Toon";

/* reference look (Ricks Clips castle Short): v2 characters, real card shadows */
TOON_V2.on = true;
CARD_FX.castShadow = true;
CARD_FX.blob = 0.55;
/* the cast is now fully 3D (toon-lit bodies, ink hulls, lit faces) */
RIG_FX.lit = true;
/* storybook cast (v3): toon steps, thick ink, sleeves, gloves, boots, big eyes; a story can opt out with "castStyle": "v2" */
RIG_FX.v3 = (storyData as { castStyle?: string }).castStyle !== "v2";
/** reference-look grade knobs */
const REF = { ink: 0.12, ao: 0 };
const AIR: Record<string, string> = { night: "#AFC4FF", dusk: "#FFD2A8", fog: "#E6ECF2", tropic: "#FFF0C4", gold: "#FFE2A8", desert: "#FFE4B8", palace: "#FFE2B8", battle: "#FFE0C0" };

/* ======================================================================== *
 *  STORY ENGINE: turns one story.json (script + cast + shot list) into a   *
 *  fully 3D YouTube Short, using the set/prop/character kits of earlier    *
 *  hand-built episodes. See docs/STORY_GUIDE.md for the schema.            *
 * ======================================================================== */

/* ------------------------------- schema ------------------------------- */
type Look = "night" | "gold" | "tropic" | "fog" | "battle" | "desert" | "dusk" | "palace";
export type StoryActor = {
  who: string; spot: string; expr?: Expr; pose?: string; do?: "idle" | "talk" | "walk" | "run" | "cheer" | "climb" | "descend" | "sit" | "crawl" | "lie";
  to?: string; face?: string; hold?: string; then?: { at?: number; expr?: Expr; pose?: string };
};
export type StoryShot = {
  line: number; cue?: string; nth?: number; set: string; setProps?: Record<string, unknown>;
  /** hybrid shot: an AI-made clip (stories/<slug>/ai/<file>) plays over the 3D shot; aiSec = its length (it is time-stretched to fit, 0.75x-1.33x) */
  ai?: string; aiSec?: number;
  cam?: "drone" | "wide" | "medium" | "close" | "low" | "high" | "orbit" | "push" | "ots" | "topdown"; focus?: string;
  actors?: StoryActor[]; props?: { kind: string; spot?: string; at?: V3; ry?: number; s?: number }[];
  text?: { kind: "word" | "tag" | "plaque" | "label" | "flashback"; text: string; sub?: string; color?: string };
  flashback?: boolean; fx?: "shake"; sfx?: unknown[];
  /** background extras (figuran) for presets that have a crowd; default true */
  crowd?: boolean;
  /** 2D cartoon animals: goats, cats, rats walking/running between spots (n = herd size) */
  critters?: { kind: CritterKind; from: string | V3; to?: string | V3; n?: number; at?: number; until?: number; run?: boolean; mood?: string; spread?: number }[];
  /** which side the camera swings to (-1 / 1); default alternates per line */
  side?: number;
  /** explicit camera move (world coords) for hand-framed shots */
  camPath?: { p: V3; l: V3; p1?: V3; l1?: V3; fov?: number };
  /** objects thrown / dropped with real ballistic arcs and bounces */
  throw?: { kind: string; from: string | V3; to: string | V3; at?: number; arc?: number }[];
};
export type Story = {
  slug: string; mood?: string; voices?: Record<string, [string, number]>;
  cast?: Record<string, Record<string, unknown>>; lines: { v: string; text: string; beat?: string }[]; shots: StoryShot[];
};
const STORY = storyData as unknown as Story;
/** render-speed knobs (SwiftShader on 2 CPUs is the bottleneck). ms = MSAA samples on the post-processing target: 4 smooths every edge (~+25% render time) */
export const PERF = { ms: 4, cardRes: 768 };
type PresetMeta = { look: Look; face?: number; deck?: boolean; maxDist?: number; spots: Record<string, unknown>; crowd?: string; extras?: V3[]; xform?: { p: V3; ry: number } };
/** local (inside a moving group, e.g. a lifeboat) -> world, for the camera */
const toWorld = (m: PresetMeta, q: V3): V3 => {
  if (!m.xform) return q;
  const { p, ry } = m.xform, c = Math.cos(ry), sn = Math.sin(ry);
  return [p[0] + q[0] * c + q[2] * sn, p[1] + q[1], p[2] - q[0] * sn + q[2] * c];
};
const META = PRESETS as unknown as Record<string, PresetMeta>;

/* register the story's original cast with the character rig */
const SPEC_DEFAULT = { robe: "#7A6A5A", robeDark: "#5A4A3A", hat: "none", hair: "short", hairColor: "#4A3020" };
for (const [k, v] of Object.entries(STORY.cast ?? {})) (SPECS as Record<string, unknown>)[k] = { ...SPEC_DEFAULT, ...v };

/* ------------------------------- timing ------------------------------- */
const FPS = 30, LEAD = 2;
const msF = (ms: number) => Math.round((ms / 1000) * FPS);
const ENV = envData as number[];
const LINES = timeline.lines;
const speak = (g: number, i: number) => {
  const L = LINES[i];
  if (!L) return 0;
  const a = msF(L.startMs), b = msF(L.endMs);
  if (g < a || g > b + 1) return 0;
  return clamp01((((ENV[g - 1] ?? 0) + 2 * (ENV[g] ?? 0) + (ENV[g + 1] ?? 0)) / 4) * 1.15);
};
export const STORY_FRAMES = msF(timeline.durationMs) + 20;
const normW = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, "");
/** start (ms) of the word sequence `cue` inside line `line`, matched word by word across caption chunks */
const cueMs = (line: number, cue: string, nth = 1) => {
  const L = LINES[line];
  const caps = (timeline.captions as Caption[]).filter((c) => c.startMs >= L.startMs && c.startMs <= L.endMs + 1);
  const words = caps.flatMap((c) => c.text.split(/\s+/).filter(Boolean).map((w) => ({ w: normW(w), ms: c.startMs })));
  const cw = cue.split(/\s+/).map(normW).filter(Boolean);
  let hit = 0;
  for (let i = 0; i + cw.length <= words.length; i++) if (cw.every((x, j) => words[i + j].w === x) && ++hit === nth) return words[i].ms;
  return null;
};
const shotStart = (s: StoryShot) => {
  const l0 = LINES[s.line]?.startMs ?? 0;
  if (!s.cue) return msF(l0);
  const ms = cueMs(s.line, s.cue, s.nth ?? 1);
  return msF(ms ?? l0);
};
/** shot boundaries, forced to move forward (min 8 frames per shot) even if a cue is off */
const STARTS = (() => {
  const out: number[] = [];
  STORY.shots.forEach((s, k) => { const v = k === 0 ? 0 : shotStart(s) - LEAD; out.push(k === 0 ? 0 : Math.max(v, out[k - 1] + 8)); });
  return out;
})();
export const SHOTS = STORY.shots.map((s, k) => {
  const from = STARTS[k];
  const to = k === STORY.shots.length - 1 ? STORY_FRAMES : STARTS[k + 1];
  return { s, from, dur: Math.max(8, to - from) };
});

/* ------------------------------- spots ------------------------------- */
type Spot = { p: V3; climb?: "rock" | "face"; base: [number, number] };
const resolveSpot = (set: string, name: string | undefined, lift = 0): Spot => {
  const m = META[set];
  const raw = (m?.spots ?? {})[name ?? "A"] ?? Object.values(m?.spots ?? {})[0] ?? [0, 0, 0];
  if (Array.isArray(raw)) {
    const [x, y, z] = raw as [number, number | string, number];
    const gy = y === "sand" ? sandY(x, z) : y === "pass" ? passY(x, z) : y === "isl" ? islY(x, z) : y === "jungle" ? jungleY(x, z) : (y as number);
    return { p: [x, gy, z], base: [x, 0] };
  }
  const o = raw as { climb?: [number, number]; climbRock?: [number, number]; ledge?: number };
  if (o.climb) { const [x, y] = o.climb; return { p: [x, y + lift, climbZ(x, y + lift)], climb: "face", base: [x, y] }; }
  if (o.climbRock) { const [x, y] = o.climbRock; return { p: [x, y + lift, rockClimbZ(x, y + lift)], climb: "rock", base: [x, y] }; }
  if (o.ledge !== undefined) return { p: [o.ledge, LEDGE_Y, ledgeZ(o.ledge)], base: [o.ledge, 0] };
  return { p: [0, 0, 0], base: [0, 0] };
};

/** an [x, y|"sand"|"pass"|"isl"|"jungle", z] point on the ground */
const groundPt = (q: unknown[]): V3 => {
  const [x, y, z] = q as [number, number | string, number];
  return [x, y === "sand" ? sandY(x, z) : y === "pass" ? passY(x, z) : y === "isl" ? islY(x, z) : y === "jungle" ? jungleY(x, z) : (y as number), z];
};

/* ------------------------------- props ------------------------------- */
const Scroll3: React.FC = () => <mesh position={[0, 0.06, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#F2E6C4", { rough: 0.8 })} castShadow><cylinderGeometry args={[0.03, 0.03, 0.26, 12]} /></mesh>;
const TorchH: React.FC = () => <group><mesh position={[0, 0.15, 0]} material={mat("#5A3A1C")}><cylinderGeometry args={[0.02, 0.025, 0.45, 8]} /></mesh><mesh position={[0, 0.42, 0]} material={mat("#FFB040", { emissive: "#FF8A20", ei: 3 })}><sphereGeometry args={[0.06, 10, 8]} /></mesh><pointLight position={[0, 0.5, 0]} color="#FFA050" intensity={3} distance={5} decay={1.6} /></group>;
const SceneProp: React.FC<{ set: string; k: { kind: string; spot?: string; at?: V3; ry?: number; s?: number } }> = ({ set, k }) => {
  const p: V3 = k.at ?? resolveSpot(set, k.spot).p;
  const ry = k.ry ?? 0, s = k.s ?? 1;
  switch (k.kind) {
    case "chest": return <TreasureChest p={p} ry={ry} s={s} open={1} />;
    case "coins": return <CoinPile p={p} r={0.7 * s} h={0.35 * s} n={500} seed={3} />;
    case "goldbars": return <BarStack p={p} ry={ry} s={s} />;
    case "camel": return <Camel3 p={p} ry={ry} s={s} load="gold" />;
    case "barrel": return <Barrel p={p} s={s} ry={ry} />;
    case "cannon": return <Cannon3 p={p} ry={ry} s={s} />;
    case "tent": return <Tent3 p={p} s={s} ry={ry} />;
    case "parasol": return <Parasol3 p={p} s={s} />;
    case "crate": return <Crate3 p={p} s={s} ry={ry} />;
    case "bear": return <Bear p={p} ry={ry} s={s} pose="roar" />;
    case "bearwalk": return <Bear p={p} ry={ry} s={s} pose="walk" />;
    case "wolf": return <Wolf p={p} ry={ry} s={s} pose="howl" />;
    case "fire": return <Fire p={p} s={0.7 * s} light={5 * s} />;
    case "iceberg": return <Iceberg p={p} s={s} seed={5} />;
    default: return null;
  }
};

/* ------------------------------- set presets ------------------------------- */
type Ctx = { f: number; dur: number; T: V3; props: Record<string, unknown>; children: React.ReactNode };
const num = (v: unknown, d: number) => (typeof v === "number" ? v : d);
const SCENES: Record<string, (c: Ctx) => React.ReactNode> = {
  castleNight: (c) => <><NightLights shadowAt={[0, 30, 10]} shadowSize={60} fog={[60, 700]} keyPos={[-40, 50, 60]} /><NightSky /><CastleRock3 />{c.children}</>,
  castleDay: (c) => <><DayLights shadowAt={[0, 40, 0]} shadowSize={70} /><CastleRock3 night={false} mist={false} />{c.children}</>,
  cliffBase: (c) => <><NightLights shadowAt={c.T} shadowSize={10} /><NightSky /><NorthFace3 />{c.children}</>,
  cliffClimb: (c) => <><NightLights shadowAt={c.T} shadowSize={10} /><NightSky /><NorthFace3 />{c.children}</>,
  cliffLedge: (c) => <><NightLights shadowAt={c.T} shadowSize={8} /><NightSky /><NorthFace3 />{c.children}</>,
  wallWalk: (c) => <><NightLights shadowAt={[0, WALK_Y, -5]} shadowSize={8} keyPos={[-20, 40, -30]} key={1.6} /><NightSky /><NorthFace3 ladder={num(c.props.ladder, 0)} />{c.children}</>,
  wallWalkDay: (c) => <><DayLights shadowAt={[0, WALK_Y, -5]} shadowSize={10} keyPos={[40, 60, -50]} /><NorthFace3 night={false} />{c.children}</>,
  courtyard: (c) => <><NightLights shadowAt={[0, 0, -3]} shadowSize={12} keyPos={[-20, 40, 20]} key={1.4} /><NightSky /><Courtyard3 flag={num(c.props.flag, 0)} />{c.children}</>,
  townLane: (c) => <><NightLights shadowAt={[1, 0, -2]} shadowSize={10} fog={[30, 260]} /><NightSky /><TownLane3 />{c.children}</>,
  castleSiege: (c) => <><CastleExt phase={(c.props.phase as "day") ?? "siege"} shadowAt={c.T} shadowSize={10} />{c.children}</>,
  warTent: (c) => <><WarTent rings={3} />{c.children}</>,
  desert: (c) => { const m = (c.props.mood as "day" | "noon" | "storm" | "night") ?? "day"; return <><DesertSky mood={m} sunDisc={m !== "storm"} shadowAt={c.T} shadowSize={12} /><Dunes3 color={m === "night" ? "#9A8AA0" : "#E2B478"} />{m === "storm" && <Blizzard at={[c.T[0], c.T[1] + 1.2, c.T[2]]} size={[14, 5, 12]} n={1400} wind={[-14, -0.6, 3]} color="#E8C08A" flake={0.07} k={1.1} />}{c.children}</>; },
  desertDusk: (c) => <><DesertSky mood="sunset" shadowAt={c.T} shadowSize={12} /><Dunes3 color="#C88A62" dusk />{c.children}</>,
  royalCourt: (c) => <><MaliCourt3 /><Parasol3 p={[1.25, 0.4, -5.4]} s={0.9} />{c.children}</>,
  pyramids: (c) => <><Giza3 mood="sunset" />{c.children}</>,
  bazaar: (c) => <><Cairo3 />{c.children}</>,
  shipDeck: (c) => {
    // setProps.sink: the ship lists, rolls and goes down over the shot (the deck, its people and props with it)
    const k = c.props.sink === true ? ease(c.f, 0, c.dur, 0, 1, Easing.in(Easing.quad)) : 0;
    return <><SeaMood mood={(c.props.time as "night") ?? "night"} shadowAt={[c.T[0], DECK_Y, c.T[2]]} shadowSize={10} /><group position={[0, -3.6 * k, 0]} rotation={[-0.1 * k, 0, 0.3 * k]}><Deck3 lanterns={4}>{c.children}<pointLight position={[c.T[0] + 1.2, 2.2, c.T[2] + 1.6]} color="#FFB070" intensity={5} distance={7} decay={1.4} /></Deck3></group></>;
  },
  harbour: (c) => <><Harbour3 mood="day" />{c.children}</>,
  treasureHold: (c) => <><Hold3 /><CoinPile p={[0, 0, -0.4]} r={1.4} h={0.8} n={1400} seed={11} bars={10} gems={30} /><BarStack p={[-1.7, 0, 0.6]} ry={-0.5} /><TreasureChest p={[1.7, 0, 0.6]} ry={-0.6} open={1} />{c.children}</>,
  tropicPorch: (c) => <><Nassau3 porch />{c.children}</>,
  towerLondon: (c) => <><Lights bg="#C8DCEA" sun={2.3} keyPos={[60, 70, 50]} keyColor="#FFE6C0" shadowAt={c.T} shadowSize={14} hemi={0.85} sky="#BFD8FF" ground="#7A6A4A" /><TowerComplex dusk={c.props.dusk === true} />{c.children}</>,
  shelter: (c) => <><Shelter kind={(c.props.kind as ShelterKind) ?? "cave"} night={c.props.night === true} at={[0, 0, 0]} />{c.children}</>,
  snowPass: (c) => <><AlpsMood mood={(c.props.mood as "storm") ?? "storm"} shadowAt={c.T} shadowSize={8} /><Mountains snow={1} /><Boulders n={50} />{(c.props.mood ?? "storm") === "storm" && <Blizzard at={[c.T[0], c.T[1] + 1.4, c.T[2]]} size={[12, 5, 10]} n={900} wind={[-10, -1.2, 2.5]} />}{c.children}</>,
  pineValley: (c) => <><AlpsMood mood={(c.props.mood as "summer") ?? "summer"} shadowAt={c.T} shadowSize={10} /><Mountains snow={c.props.mood === "clear" ? 1 : 0.35} /><ValleyPines />{c.children}</>,
  yacht: (c) => <Yacht mood={(c.props.mood as YachtMood) ?? "day"} rig={(c.props.rig as YachtRig) ?? "full"} tether={c.props.tether === true} wave={c.props.wave === true} island={c.props.island === true} ship={c.props.ship === true} f={c.f} dur={c.dur}>{c.children}</Yacht>,
  yachtCabin: (c) => <YachtCabin flooded={c.props.flooded === true} storm={c.props.storm === true}>{c.children}</YachtCabin>,
  oceanBoat: (c) => <OceanBoat mood={(c.props.mood as "atlantic") ?? "atlantic"} icebergs={c.props.icebergs === true}>{c.children}</OceanBoat>,
  jungle: (c) => <><Jungle3 rain={c.props.rain === true} night={c.props.night === true} />{c.children}</>,
  castaway: (c) => <><SeaMood mood={(c.props.mood as "tropic") ?? "tropic"} shadowAt={c.T} shadowSize={14} /><Island3 sos={c.props.sos === true} wreck={c.props.wreck !== false} camp={c.props.camp === true} tree={c.props.tree === true} tally={num(c.props.tally, 23)} />{c.children}</>,
  jewelRoom: (c) => <><Lights bg="#000000" sun={0.35} keyPos={[3, 6, 4]} keyColor="#FFE0B8" shadowAt={[0, 0, 0]} shadowSize={6} hemi={0.45} /><pointLight position={[0.5, 2.2, 1.6]} intensity={2.5} color="#FFE0C0" distance={8} /><JewelHouse3 grille={1} />{c.children}</>,
};
/** establishing / drone flights per preset (f in frames) */
const DRONES: Record<string, (dur: number) => { f: number; p: V3; l: V3; fov?: number }[]> = {
  castleNight: (d) => { const fz = faceZ(0, 19); return [{ f: 0, p: [10, 70, 170], l: [-20, 110, -300], fov: 44 }, { f: d * 0.55, p: [12, 40, 90], l: [0, 22, fz] }, { f: d, p: [3, 22, fz + 16], l: [0, 19, fz], fov: 40 }]; },
  castleDay: (d) => [{ f: 0, p: [110, 38, 150], l: [-2, 42, 0], fov: 40 }, { f: d, p: [92, 36, 128], l: [-2, 44, 0], fov: 40 }],
  royalCourt: (d) => [{ f: 0, p: [34, 46, 46], l: [0, 4, -10], fov: 40 }, { f: d * 0.55, p: [9, 8, 9], l: [0, 2.2, -5] }, { f: d, p: [1.6, 1.9, -0.6], l: [0, 1.4, -4.8], fov: 44 }],
  tropicPorch: (d) => [{ f: 0, p: [-70, 34, 110], l: [-18, 4, 30], fov: 42 }, { f: d * 0.6, p: [-36, 14, 58], l: [-14, 4, 20] }, { f: d, p: [-26, 9, 46], l: [0, 4, -6], fov: 44 }],
  pyramids: (d) => [{ f: 0, p: [1, 1.6, 8], l: [0, 2.2, -20], fov: 44 }, { f: d, p: [0, 9, 13], l: [0, 10, -110], fov: 44 }],
  bazaar: (d) => [{ f: 0, p: [0.4, 9, 18], l: [0, 2, -6], fov: 44 }, { f: d, p: [0.4, 2.4, 7.4], l: [0, 1.9, -1.4], fov: 44 }],
};

/* ------------------------------- cameras ------------------------------- */
const cam = (t: V3, d: number, yaw: number, pitch = 0): V3 => [t[0] + d * Math.sin(yaw) * Math.cos(pitch), t[1] + d * Math.sin(pitch), t[2] + d * Math.cos(yaw) * Math.cos(pitch)];
type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number };
const cameraFor = (s: StoryShot, dur: number, pts: V3[], yb: number, focus: V3, maxD = 99): Key[] => {
  if (s.camPath) { const c = s.camPath; return [{ f: 0, p: c.p, l: c.l, fov: c.fov ?? 52 }, { f: dur, p: c.p1 ?? c.p, l: c.l1 ?? c.l, fov: c.fov ?? 52 }]; }
  const kind = s.cam ?? (pts.length ? "medium" : "drone");
  const T: V3 = [focus[0], focus[1] + 0.95, focus[2]];
  // reference framing: lens a little below the eye line looking slightly up, subject on a third, sides alternate per line
  const sd = s.side ?? (s.line % 2 ? 1 : -1);
  const lowAt = (d: number, yaw: number, h: number): V3 => [T[0] + d * Math.sin(yaw), focus[1] + h, T[2] + d * Math.cos(yaw)];
  const third = (p: V3, l: V3, k: number): V3 => { const dx = l[0] - p[0], dz = l[2] - p[2], n = Math.hypot(dx, dz) || 1; return [l[0] - (dz / n) * k * sd, l[1], l[2] + (dx / n) * k * sd]; };
  const H: V3 = [focus[0], focus[1] + 1.12, focus[2]];
  const xs = pts.map((p) => p[0]), spread = pts.length > 1 ? Math.max(...xs) - Math.min(...xs) + Math.abs(Math.max(...pts.map((p) => p[2])) - Math.min(...pts.map((p) => p[2]))) * 0.5 : 0;
  const fit = (fov: number) => Math.min(maxD, (spread / 2 + 0.65) / (Math.tan(((fov / 2) * Math.PI) / 180) * 0.5625));
  switch (kind) {
    case "drone": {
      const D = DRONES[s.set];
      if (D) return D(dur);
      const c = pts.length ? T : ([0, 1, 0] as V3);
      return [{ f: 0, p: cam(c, 22, yb + 0.7, 0.55), l: c, fov: 44 }, { f: dur, p: cam(c, 9, yb + 0.25, 0.25), l: c, fov: 44 }];
    }
    case "wide": { const d = Math.min(maxD * 1.3, Math.max(5.2, fit(52))); return [{ f: 0, p: cam(T, d * 1.1, yb + 0.25, 0.12), l: T, fov: 52 }, { f: dur, p: cam(T, d, yb + 0.18, 0.1), l: T, fov: 52 }]; }
    case "close": { const a = lowAt(2.35, yb + 0.2 * sd, 1.0), b = lowAt(2.1, yb + 0.12 * sd, 1.0); const l: V3 = [H[0], H[1] - 0.14, H[2]]; return [{ f: 0, p: a, l: third(a, l, 0.2), fov: 48 }, { f: dur, p: b, l: third(b, l, 0.18), fov: 48 }]; }
    case "low": { const b = focus; return [{ f: 0, p: [b[0] + Math.sin(yb + 0.15) * 2.6, b[1] + 0.42, b[2] + Math.cos(yb + 0.15) * 2.6], l: [b[0], b[1] + 1.2, b[2]], fov: 58 }, { f: dur, p: [b[0] + Math.sin(yb + 0.1) * 2.3, b[1] + 0.42, b[2] + Math.cos(yb + 0.1) * 2.3], l: [b[0], b[1] + 1.25, b[2]], fov: 58 }]; }
    case "high": return [{ f: 0, p: cam(T, 5.2, yb + 0.35, 0.8), l: T, fov: 46 }, { f: dur, p: cam(T, 4.4, yb + 0.25, 0.75), l: T, fov: 46 }];
    case "orbit": { const d = Math.max(3.1, fit(52)); return [{ f: 0, p: cam(T, d, yb - 0.55, 0.08), l: T, fov: 52 }, { f: dur * 0.5, p: cam(T, d, yb - 0.1, 0.08), l: T, fov: 52 }, { f: dur, p: cam(T, d, yb + 0.35, 0.08), l: T, fov: 52 }]; }
    case "push": { const d = Math.max(3.8, fit(52)); return [{ f: 0, p: cam(T, d, yb + 0.15, 0.06), l: T, fov: 52 }, { f: dur, p: cam(H, 1.45, yb + 0.08, 0.02), l: H, fov: 50 }]; }
    case "topdown": return [{ f: 0, p: [T[0] + 0.3, T[1] + 9, T[2] + 1.6], l: T, fov: 52, roll: 0 }, { f: dur, p: [T[0] + 0.3, T[1] + 10.5, T[2] + 1.8], l: T, fov: 52, roll: 0.45 }];
    case "ots": {
      const A = pts[0] ?? focus, Bp = pts[1] ?? [focus[0] + 1, focus[1], focus[2] + 1];
      const dx = Bp[0] - A[0], dz = Bp[2] - A[2], n = Math.hypot(dx, dz) || 1;
      // behind and beside B's shoulder, B's head soft in the foreground edge, A framed
      const side = (dz / n) * 0.75 * (yb === 0 ? 1 : -1);
      const p0: V3 = [Bp[0] + (dx / n) * 1.7 + side, Bp[1] + 1.3, Bp[2] + (dz / n) * 1.7 - (dx / n) * 0.75];
      const l: V3 = [A[0], A[1] + 1.05, A[2]];
      return [{ f: 0, p: p0, l, fov: 46 }, { f: dur, p: [p0[0] - (dx / n) * 0.25, p0[1], p0[2] - (dz / n) * 0.25], l, fov: 46 }];
    }
    default: {
      const d = Math.max(2.7, fit(58)), k = pts.length <= 1 ? 0.12 * d : 0;
      const a = lowAt(d * 1.2, yb + 0.24 * sd, 0.7), b = lowAt(d * 1.06, yb + 0.13 * sd, 0.72);
      return [{ f: 0, p: a, l: third(a, T, k), fov: 58 }, { f: dur, p: b, l: third(b, T, k), fov: 58 }];
    }
  }
};

/* ------------------------------- actors (flat 2D cards, reference style) ------------------------------- */
const S_ACT = 1.15 / 1.08; // kept for spacing maths (3D-era)
const CLIMB_RATE = 1 / 18;
type ThrowT = NonNullable<StoryShot["throw"]>[number];
/** card tint per look so the unlit 2D characters sit in the light of the set */
const TINTS: Record<string, string> = { night: "#C9D3F0", dusk: "#FFE3CF", palace: "#FFE6C6", fog: "#E6EAF0", battle: "#F4E4D4", gold: "#FFF6E8", tropic: "#FFFFFF", desert: "#FFF4E4" };
/** which side of the screen a point is on, seen from camera p0 looking at l0 (true = left) */
const leftOf = (cam: { p: V3; l: V3 }, from: V3, to: V3) => {
  const dx = cam.l[0] - cam.p[0], dz = cam.l[2] - cam.p[2];
  const rx = -dz, rz = dx; // camera right vector (y up)
  return (to[0] - from[0]) * rx + (to[2] - from[2]) * rz > 0;
};
const poseOf = (p?: string): Pose3 | string => (p && P3[p] ? p : "idle");
const ActorView: React.FC<{ a: StoryActor; set: string; f: number; dur: number; g: number; line: number; voice: string; others: Record<string, V3>; yb: number; speakerAt?: V3; throws: ThrowT[]; cam: { p: V3; l: V3 }; tint: string; look: string; sd: number; kind: string; focus: boolean }> = ({ a, set, f, dur, g, line, voice, others, yb, speakerAt, throws, cam, sd, kind, focus }) => {
  const climbing = a.do === "climb" || a.do === "descend";
  const sp0 = resolveSpot(set, a.spot);
  const c = climbing ? (a.do === "descend" ? -1 : 1) * f * CLIMB_RATE : undefined;
  const sp = climbing ? resolveSpot(set, a.spot, 0.4 * S_ACT * (c ?? 0)) : sp0;
  let p = sp.p;
  const late = a.then && f >= (a.then.at ?? 0.5) * dur;
  const expr = (late ? a.then!.expr : undefined) ?? a.expr ?? "neutral";
  let pose: Pose3 | string = poseOf((late ? a.then!.pose : undefined) ?? a.pose);
  const talk = a.who === voice ? speak(g, line) : a.do === "talk" ? Math.abs(Math.sin(f * 0.55)) * 0.45 : 0;
  const myThrow = throws.find((t) => t.from === a.who || t.from === a.spot);
  const tf = myThrow ? Math.round((myThrow.at ?? 0.3) * dur) : 1e9;
  if (myThrow && f >= tf - 5 && f < tf) pose = "shout";
  if (myThrow && f >= tf && f < tf + 14) pose = "pointFwd";
  const Hold = a.hold && !(myThrow && f >= tf) ? HAND3[a.hold] : undefined;
  const thenAt = a.then ? Math.round((a.then.at ?? 0.5) * dur) : -99;
  const squash = f >= thenAt && f < thenAt + 6 ? 1 + Math.sin((f - thenAt) * 1.1) * 0.06 : 1;
  const lookTarget = a.face && others[a.face] ? others[a.face] : speakerAt && a.who !== voice ? speakerAt : undefined;
  // in a close-up the framed face stays on the lens: the head only turns halfway to whoever it addresses
  const closeUp = focus && (kind === "close" || kind === "push");
  const lookAt: V3 | undefined = lookTarget ? (closeUp ? [(lookTarget[0] + cam.p[0]) / 2, (lookTarget[1] + 1.12 + cam.p[1]) / 2, (lookTarget[2] + cam.p[2]) / 2] : [lookTarget[0], lookTarget[1] + 1.12, lookTarget[2]]) : undefined;
  const hold = Hold ? <Hold /> : undefined;
  if (climbing || sp.climb) return <Toon3D who={a.who as Who} p={p} s={S_ACT} expr={expr} talk={talk} yaw={Math.PI + 0.45} climb={c ?? 0} />;
  const camYaw = Math.atan2(cam.p[0] - p[0], cam.p[2] - p[2]);
  if (a.do === "lie") return <Toon3D who={a.who as Who} p={p} s={S_ACT} expr={expr} talk={talk} pose={a.pose ? pose : "idle"} yaw={camYaw - 0.25} lying={1.5} idle={false} lookAt={lookAt} blink={expr === "neutral" || expr === "dazed" ? true : undefined} />;
  if (a.do === "crawl") {
    let q = p;
    let dirYaw = camYaw;
    if (a.to) {
      const to = resolveSpot(set, a.to).p;
      const k = ease(f, 0, dur, 0, 1, Easing.linear) * 0.6;
      q = [p[0] + (to[0] - p[0]) * k, p[1] + (to[1] - p[1]) * k, p[2] + (to[2] - p[2]) * k];
      dirYaw = Math.atan2(to[0] - p[0], to[2] - p[2]);
    }
    // belly down, head toward the destination: yaw sideways to the path so the z-roll lays him along it
    return <Toon3D who={a.who as Who} p={q} s={S_ACT} expr={expr} talk={talk} pose={Math.sin(f * 0.22) > 0 ? "climbL" : "climbR"} yaw={dirYaw - Math.PI / 2} lying={-1.3} idle={false} holdR={hold} />;
  }
  let yaw: number | "camera" = "camera";
  let yawOffset = 0;
  let gait: number | undefined;
  if ((a.do === "walk" || a.do === "run") && a.to) {
    const q = resolveSpot(set, a.to).p;
    const k = ease(f, 0, dur, 0, 1, Easing.linear);
    p = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
    yaw = Math.atan2(q[0] - sp.p[0], q[2] - sp.p[2]);
    gait = (Math.hypot(q[0] - sp.p[0], q[2] - sp.p[2]) * k) / S_ACT;
  } else if (a.face && others[a.face]) {
    const o = others[a.face];
    const toO = Math.atan2(o[0] - p[0], o[2] - p[2]);
    // three-quarter: body halfway between the other person and the camera, head turns the rest
    let d = camYaw - toO; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    yaw = toO + d * (closeUp ? 0.75 : 0.45);
  } else {
    // playing to camera, but turned a little like the reference's three-quarter stance
    yawOffset = 0.32 * sd;
  }
  const bob = a.do === "cheer" ? Math.abs(Math.sin(f * 0.4)) * 0.07 : 0;
  return <Toon3D who={a.who as Who} p={p} s={S_ACT} expr={expr} talk={talk} pose={a.do === "cheer" && !a.pose ? "cheer" : pose} yaw={yaw} yawOffset={yawOffset} gait={gait} run={a.do === "run"} sit={a.do === "sit"} bob={bob} squash={squash} lookAt={lookAt} holdR={hold} />;
};

/* ------------------------------- extras (figuran) ------------------------------- */
const CROWDS: Record<string, Record<string, Record<string, unknown>>> = {
  medieval: {
    x_m1: { robe: "#6A5A3A", robeDark: "#4A3E28", hat: "cap", hatColor: "#5A4A30", hair: "short", hairColor: "#4A3020", stubble: true, facial: "#4A3020", belt: "#3A2414" },
    x_m2: { robe: "#3E5A3A", robeDark: "#2A3E28", long: true, hat: "kerchief", hatColor: "#C8B898", hair: "bun", hairColor: "#6A3A1A" },
    x_m3: { robe: "#8A2A2A", robeDark: "#5A1A1A", hat: "kettle", hatColor: "#9AA2AE", hair: "none", stubble: true, facial: "#3A2A1A", belt: "#2A1A10" },
    x_m4: { robe: "#5A4A6A", robeDark: "#3E3050", hat: "beanie", hatColor: "#7A3A2A", hair: "none", beard: "full", facial: "#8A6A4A" },
  },
  desert: {
    x_d1: { robe: "#E8D8B8", robeDark: "#C8B890", long: true, hat: "turban", hatColor: "#F4F0E8", skin: "#8A5A3A", hair: "none", beard: "full", facial: "#1A1414" },
    x_d2: { robe: "#3A4A8A", robeDark: "#26306A", long: true, hat: "wrap", hatColor: "#2A3A6A", skin: "#6A4228", hair: "none" },
    x_d3: { robe: "#C87A3A", robeDark: "#9A5A28", hat: "kufi", hatColor: "#F4EEDC", skin: "#9A6A44", hair: "none", stache: "thin", facial: "#1A1414" },
    x_d4: { robe: "#7A2A3A", robeDark: "#5A1A28", long: true, hat: "kerchief", hatColor: "#E8B830", skin: "#7A4A30", hair: "bun", hairColor: "#1A1414" },
  },
  sea: {
    x_s1: { robe: "#F4F4F0", robeDark: "#C8C8C0", stripes: "#2E4E9A", hat: "bandana", hatColor: "#C8282E", hair: "none", stubble: true, facial: "#3A2A1A" },
    x_s2: { robe: "#2E4E6A", robeDark: "#1E3448", hat: "tricorn", hatColor: "#2A2026", hair: "short", hairColor: "#3A2414", beard: "full", facial: "#3A2414", belt: "#2A1A10" },
    x_s3: { robe: "#8A6A3A", robeDark: "#6A4E28", hat: "cap", hatColor: "#3A3A3A", hair: "short", hairColor: "#C88A4A", stache: "thin", facial: "#C88A4A" },
  },
  modern: {
    x_v1: { robe: "#E8782A", robeDark: "#B85A1A", hat: "beanie", hatColor: "#3A4A6A", hair: "none", stubble: true, facial: "#4A3424", belt: "#2A2A2A" },
    x_v2: { robe: "#4A6A3A", robeDark: "#344A28", hat: "cap", hatColor: "#3A3A3A", hair: "short", hairColor: "#2A1A10" },
    x_v3: { robe: "#2E4E8A", robeDark: "#1E3464", hat: "none", hair: "short", hairColor: "#C88A4A", beard: "full", facial: "#C88A4A" },
    x_v4: { robe: "#B82A3A", robeDark: "#8A1E2A", long: true, hat: "kerchief", hatColor: "#F2C440", hair: "bun", hairColor: "#3A2414" },
  },
  tudor: {
    x_t1: { robe: "#2A2A3A", robeDark: "#1A1A28", collar: "ruff", hat: "tudor", hatColor: "#1A1A24", hair: "short", hairColor: "#4A3020", beard: "goatee", facial: "#4A3020" },
    x_t2: { robe: "#8A1A24", robeDark: "#5A1018", long: true, collar: "ruff", hat: "bonnet", hatColor: "#F4EEDC", hair: "bun", hairColor: "#8A4A22" },
    x_t3: { robe: "#B8282E", robeDark: "#8A1A20", trim: "#E8B830", hat: "tudor", hatColor: "#2A1A1A", hair: "none", stache: "handlebar", facial: "#3A2414" },
  },
};
for (const group of Object.values(CROWDS)) for (const [k, v] of Object.entries(group)) (SPECS as Record<string, unknown>)[k] = { ...SPEC_DEFAULT, ...v };
const Extras: React.FC<{ set: string; f: number; dur: number; focus: V3; beat: string; tint: string }> = ({ set, f, dur, beat, tint }) => {
  const m = META[set];
  if (!m?.crowd || !m.extras) return null;
  const pool = Object.keys(CROWDS[m.crowd] ?? {});
  return (
    <>
      {m.extras.map((q0, i) => {
        const q = groundPt(q0 as unknown[]);
        const who = pool[(i * 7 + set.length) % pool.length] as Who;
        const r = Math.sin(i * 12.9898 + set.length * 78.233) * 43758.5453;
        const rnd = r - Math.floor(r);
        const walker = i % 4 === 3;
        const dx = walker ? (rnd > 0.5 ? 1 : -1) * 1.6 : 0;
        const k = walker ? ease(f, 0, dur, 0, 1, Easing.linear) : 0;
        const pp: V3 = [q[0] + dx * (k - 0.5), q[1], q[2]];
        const cheer = (beat === "action" || beat === "triumph") && i % 2 === 0;
        const scared = beat === "tension" || beat === "silence" || beat === "hit";
        const expr: Expr = cheer ? "happy" : scared ? "worried" : beat === "comic" ? "grin" : i % 3 === 0 ? "neutral" : "happy";
        const talk = !walker && !cheer && i % 3 === 1 ? Math.max(0, Math.sin(f * 0.5 + i)) * 0.4 : 0;
        return (
          <Toon3D key={i} who={who} p={pp} s={S_ACT * (0.95 + rnd * 0.1)} expr={expr} talk={talk} pose={cheer ? "cheer" : scared && i % 2 ? "chin" : "idle"}
            bob={cheer ? Math.abs(Math.sin(f * 0.4 + i)) * 0.07 : 0} yaw={walker ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : "camera"} yawOffset={walker ? 0 : (rnd - 0.5) * 0.9} gait={walker ? (Math.abs(dx) * k) / S_ACT : undefined} />
        );
      })}
    </>
  );
};

/* ------------------------------- physics props ------------------------------- */
const GRAV = -9.8;
const Coin3: React.FC = () => <mesh rotation={[Math.PI / 2, 0, 0]} material={mat("#FFB540", { metal: 0.85, rough: 0.25, emissive: "#7A4400", ei: 0.4 })} castShadow><cylinderGeometry args={[0.06, 0.06, 0.012, 16]} /></mesh>;
const THROWN: Record<string, React.FC> = {
  rock: Rock3, apple: Apple3, sword: Sword3, pouch: () => <Pouch3 />, scroll: Scroll3, coin: Coin3, coins: Coin3, gold: () => <Nugget3 />,
  crate: () => <Crate3 p={[0, -0.25, 0]} s={0.5} />, barrel: () => <Barrel p={[0, -0.3, 0]} s={0.6} />, torch: TorchH,
};
/** ballistic flight from A to B, then up to three damped bounces and rest */
const flight = (A: V3, B: V3, t: number, arc = 1) => {
  const g = GRAV * arc;
  const dist = Math.hypot(B[0] - A[0], B[2] - A[2], B[1] - A[1]);
  const T = 0.45 + dist * 0.09;
  const v = [(B[0] - A[0]) / T, (B[1] - A[1] - 0.5 * g * T * T) / T, (B[2] - A[2]) / T];
  if (t <= T) return { p: [A[0] + v[0] * t, A[1] + v[1] * t + 0.5 * g * t * t, A[2] + v[2] * t] as V3, spin: t, hit: -1, T };
  let vy = -(v[1] + g * T) * 0.38, vx = v[0] * 0.45, vz = v[2] * 0.45, tt = t - T;
  const pos: V3 = [...B];
  let spin = T;
  for (let k = 0; k < 3; k++) {
    const tb = (2 * vy) / -g;
    if (tt <= tb) return { p: [pos[0] + vx * tt, pos[1] + vy * tt + 0.5 * g * tt * tt, pos[2] + vz * tt] as V3, spin: spin + tt * 0.6, hit: t - T, T };
    pos[0] += vx * tb; pos[2] += vz * tb; tt -= tb; spin += tb * 0.6; vy *= 0.38; vx *= 0.5; vz *= 0.5;
  }
  return { p: pos, spin, hit: t - T, T };
};
const Dust: React.FC<{ at: V3; age: number }> = ({ at, age }) => {
  if (age < 0 || age > 0.7) return null;
  return <group position={at}>{Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; const r = 0.12 + age * 0.9; return <sprite key={i} position={[Math.cos(a) * r, 0.08 + age * 0.3, Math.sin(a) * r]} scale={[0.25 + age, 0.25 + age, 1]}><spriteMaterial map={softTex()} color="#A89A88" transparent opacity={(1 - age / 0.7) * 0.6} depthWrite={false} /></sprite>; })}</group>;
};
const Throws: React.FC<{ s: StoryShot; f: number; dur: number; where: (k: string | V3, hand: boolean) => V3 }> = ({ s, f, dur, where }) => (
  <>
    {(s.throw ?? []).map((t, i) => {
      const t0 = Math.round((t.at ?? 0.3) * dur);
      if (f < t0) return null;
      const A = where(t.from, true), B = where(t.to, false);
      const C = THROWN[t.kind] ?? Rock3;
      const n = t.kind === "coins" ? 26 : 1;
      return (
        <group key={i}>
          {Array.from({ length: n }, (_, j) => {
            const jx = n > 1 ? Math.sin(j * 2.3) * 0.7 : 0, jz = n > 1 ? Math.cos(j * 1.7) * 0.5 : 0;
            const fl = flight(A, [B[0] + jx, B[1], B[2] + jz], (f - t0 - (n > 1 ? j * 0.4 : 0)) / 30, (t.arc ?? 1) * (n > 1 ? 0.8 + (j % 3) * 0.15 : 1));
            if (f - t0 - (n > 1 ? j * 0.4 : 0) < 0) return null;
            return <group key={j} position={[fl.p[0], fl.p[1] + 0.03, fl.p[2]]} rotation={[fl.spin * 7, fl.spin * 4, fl.spin * 5]}><C /></group>;
          })}
          <Dust at={B} age={(f - t0) / 30 - flight(A, B, 0, t.arc ?? 1).T} />
        </group>
      );
    })}
  </>
);

/* ------------------------------- overlays ------------------------------- */
const Plaque: React.FC<{ f: number; big: string; small?: string }> = ({ f, big, small }) => (
  <g transform={`translate(540 420) scale(${boing(f, 4, 12)}) rotate(-3)`}>
    <rect x={-310} y={-86} width={620} height={172} rx={18} fill="#8A5A30" stroke={INK} strokeWidth={8} />
    <text x={0} y={-2} textAnchor="middle" fontFamily={FONT} fontSize={big.length > 10 ? 70 : 86} fill="#FBF0D0" stroke={INK} strokeWidth={8} paintOrder="stroke">{big}</text>
    {small && <text x={0} y={58} textAnchor="middle" fontFamily={FONT} fontSize={36} fill="#F2C440">{small}</text>}
  </g>
);
const Label: React.FC<{ f: number; text: string; color?: string }> = ({ f, text, color = "#FFE680" }) => {
  const k = clamp01((f - 8) / 8);
  if (k <= 0) return null;
  const x = 540, y = 1180, ax = 560, ay = 1180 - 220 * k;
  return (
    <g opacity={Math.min(1, k * 1.5)}>
      <path d={`M ${x} ${y - 40} L ${ax} ${ay}`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d={`M ${x} ${y - 40} L ${ax} ${ay}`} stroke={color} strokeWidth={7} strokeLinecap="round" />
      <g transform={`translate(${x} ${y}) scale(${boing(f, 8, 10)})`}>
        <rect x={-260} y={-50} width={520} height={92} rx={16} fill={color} stroke={INK} strokeWidth={7} />
        <text x={0} y={18} textAnchor="middle" fontFamily={FONT} fontSize={text.length > 14 ? 44 : 54} fill={INK}>{text}</text>
      </g>
    </g>
  );
};
/** on-screen titles are switched off channel-wide: the video carries only voice-over + subtitles */
const SHOW_TEXT = false;
const Overlay: React.FC<{ s: StoryShot; f: number }> = ({ s, f }) => {
  const t = s.text;
  if (!t || !SHOW_TEXT) return null;
  return (
    <Scene vignette={0}>
      {t.kind === "word" && <Word x={540} y={380} text={t.text} t={(f - 3) / 9} s={t.text.length > 8 ? 0.9 : 1.2} rot={-4} color={t.color ?? "#FFD84A"} />}
      {t.kind === "tag" && <NameTag text={t.text} sub={t.sub} f={f} at={4} y={300} />}
      {t.kind === "plaque" && <Plaque f={f} big={t.text} small={t.sub} />}
      {t.kind === "label" && <Label f={f} text={t.text} color={t.color} />}
      {t.kind === "flashback" && <g opacity={0.92}><rect x={40} y={140} width={360} height={74} rx={12} fill="#5A3A20" stroke={INK} strokeWidth={6} /><text x={220} y={192} textAnchor="middle" fontFamily={FONT} fontSize={42} fill="#FBF0D0">{t.text}</text></g>}
    </Scene>
  );
};

/* --------------------- painted-3D dressing per set family --------------------- */
type Dress = { fam: Family; paint?: Paint; ground: (x: number, z: number) => number; tile?: number };
const dune = (x: number, z: number) => duneY(x, z, 4);
const DRESS = (set: string, props: Record<string, unknown>): Dress | null => {
  const m = props.mood as string | undefined;
  switch (set) {
    case "snowPass": return { fam: "snow", paint: "snow", ground: passY };
    case "pineValley": return m === "clear" ? { fam: "snow", paint: "snow", ground: passY } : { fam: "forest", paint: "grass", ground: passY };
    case "desert": case "desertDusk": return { fam: "sand", paint: "sand", ground: dune, tile: 2.2 };
    case "jungle": return { fam: "jungle", paint: "soil", ground: jungleY };
    case "castaway": return { fam: "beach", paint: "beach", ground: islY };
    case "shelter": { const k = props.kind as string; return k === "tent" ? null : { fam: k === "shrine" ? "sand" : k === "ice" ? "snow" : "rock", ground: () => 0 }; }
    default: return null;
  }
};
const DOF: Record<string, [number, number]> = { close: [2.4, 1.4], ots: [2.2, 2.5], push: [2.0, 2.5] };

/* ------------------------------- one shot ------------------------------- */
const ShotView: React.FC<{ s: StoryShot; dur: number; from: number }> = ({ s, dur, from }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const blenderLight = useBlenderLight(g);
  const meta = META[s.set] ?? META.castleNight;
  const yb = meta.face ?? 0;
  const actors = s.actors ?? [];
  const pts = actors.map((a) => resolveSpot(s.set, a.spot).p);
  const moving = actors.map((a) => (a.do === "walk" || a.do === "run" || a.do === "crawl") && a.to ? resolveSpot(s.set, a.to).p : null);
  const others: Record<string, V3> = {};
  actors.forEach((a, i) => { others[a.who] = pts[i]; others[a.spot] = pts[i]; });
  const fi = s.focus ? actors.findIndex((a) => a.who === s.focus || a.spot === s.focus) : 0;
  const lift = actors[fi]?.do === "climb" ? f * 0.012 : actors[fi]?.do === "descend" ? -f * 0.012 : 0;
  const focus: V3 = pts.length ? (s.cam === "wide" || s.cam === "orbit" || !s.focus) && pts.length > 1 && s.cam !== "close" && s.cam !== "low" && s.cam !== "push"
    ? [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length, pts.reduce((a, p) => a + p[2], 0) / pts.length]
    : moving[Math.max(0, fi)] ? (() => { const a0 = pts[Math.max(0, fi)], b0 = moving[Math.max(0, fi)]!, k = actors[Math.max(0, fi)].do === "crawl" ? 0.3 : 0.5; return [a0[0] + (b0[0] - a0[0]) * k, a0[1] + (b0[1] - a0[1]) * k, a0[2] + (b0[2] - a0[2]) * k] as V3; })()
    : [pts[Math.max(0, fi)][0], pts[Math.max(0, fi)][1] + lift, pts[Math.max(0, fi)][2]] : [0, 0, 0];
  // lying / crawling hero: frame lower so the body sits in the picture
  if (actors[fi]?.do === "lie" || actors[fi]?.do === "crawl") focus[1] -= 0.5;
  const sk = s.set === "shelter" ? (s.setProps?.kind as string) ?? "cave" : "";
  const tint = s.flashback ? TINTS.palace : sk ? (sk === "ice" ? "#D6E6FF" : s.setProps?.night === true && sk === "shrine" ? "#C9D3F0" : "#FFE6CC") : (meta as PresetMeta & { tint?: string }).tint ?? TINTS[meta.look] ?? "#FFFFFF";
  const yOff = meta.deck ? DECK_Y : 0;
  const W = (q: V3): V3 => { const w = toWorld(meta, q); return [w[0], w[1] + yOff, w[2]]; };
  const framePts: V3[] = [...pts];
  actors.forEach((a, i) => { if (a.do === "lie") framePts.push([pts[i][0] - 1.0, pts[i][1], pts[i][2]], [pts[i][0] + 1.0, pts[i][1], pts[i][2]]); });
  moving.forEach((m, i) => { if (!m) return; const a0 = pts[i], k = actors[i].do === "crawl" ? 0.6 : 1; framePts.push([a0[0] + (m[0] - a0[0]) * k, a0[1] + (m[1] - a0[1]) * k, a0[2] + (m[2] - a0[2]) * k]); });
  const keys0 = cameraFor(s, dur, framePts.map(W), yb, W(focus), meta.maxDist);
  // at sea the lens stays clear of the swell (no water splashing over the camera)
  const keys = s.set === "oceanBoat" || s.set === "yacht" ? keys0.map((k) => ({ ...k, p: [k.p[0], Math.max(k.p[1], 0.8), k.p[2]] as V3 })) : keys0;
  const ym = s.set === "yacht" ? ((s.setProps?.mood as string) ?? "day") : "";
  const look = s.flashback ? "palace" : sk === "ice" ? "fog" : sk && s.setProps?.night === true ? "night" : ym ? ({ storm: "fog", night: "night", sunset: "dusk", dawn: "dusk", day: "tropic" } as Record<string, Look>)[ym] ?? meta.look : s.set === "yachtCabin" && s.setProps?.storm === true ? "fog" : meta.look;
  const shake = s.fx === "shake" && f > dur * 0.25 && f < dur * 0.25 + 9 ? 0.04 : 0;
  const k0 = keys[0];
  const camLocal = { p: [k0.p[0], k0.p[1] - yOff, k0.p[2]] as V3, l: [k0.l[0], k0.l[1] - yOff, k0.l[2]] as V3 };
  if (meta.xform) { // bring the camera into the boat's frame for left/right decisions
    const { p, ry } = meta.xform, c = Math.cos(-ry), sn = Math.sin(-ry);
    const back = (q: V3): V3 => { const x = q[0] - p[0], z = q[2] - p[2]; return [x * c + z * sn, q[1] - p[1], -x * sn + z * c]; };
    camLocal.p = back(camLocal.p); camLocal.l = back(camLocal.l);
  }
  const voice = STORY.lines[s.line]?.v ?? "";
  const beat = STORY.lines[s.line]?.beat ?? "calm";
  const speakerAt = others[voice];
  const where = (k: string | V3, hand: boolean): V3 => {
    if (Array.isArray(k)) return k as V3;
    const q = others[k] ?? resolveSpot(s.set, k).p;
    return hand ? [q[0] + 0.15, q[1] + 1.25 * S_ACT, q[2] + 0.1] : q;
  };
  const dress = meta.xform || meta.deck ? null : DRESS(s.set, s.setProps ?? {});
  const patchAt: V3 = [Math.round(focus[0] * 2) / 2, 0, Math.round(focus[2] * 2) / 2];
  const kind = s.cam ?? (pts.length ? "medium" : "drone");
  const fgKey = kind === "push" ? keys[keys.length - 1] : keys[0];
  const camDist = Math.hypot(fgKey.l[0] - fgKey.p[0], fgKey.l[2] - fgKey.p[2]);
  const fg = ["drone", "topdown", "high", "low"].includes(kind) || actors[fi]?.do === "climb" || s.set === "yacht" || (s.set === "shelter" && sk !== "shrine") ? null
    : Math.floor(from / 13) % 3 === 2 ? null : { cam: { p: fgKey.p, l: fgKey.l }, side: Math.floor(from / 11) % 2 ? 1 : -1, dist: Math.min(1.8, camDist * 0.5), fov: fgKey.fov ?? 50 };
  const dof = DOF[kind];
  const scene = (SCENES[s.set] ?? SCENES.castleNight)({
    f, dur, T: focus, props: s.setProps ?? {},
    children: <>
      {actors.map((a, i) => <ActorView key={i} a={a} set={s.set} f={f} dur={dur} g={g} line={s.line} voice={voice} others={others} yb={yb} speakerAt={speakerAt} throws={s.throw ?? []} cam={camLocal} tint={tint} look={look} sd={s.side ?? (s.line % 2 ? 1 : -1)} kind={kind} focus={i === Math.max(0, fi)} />)}
      {(s.props ?? []).map((k, i) => <SceneProp key={`p${i}`} set={s.set} k={k} />)}
      {s.crowd !== false && <Extras set={s.set} f={f} dur={dur} focus={focus} beat={beat} tint={tint} />}
      {dress && dress.paint && <PaintedPatch at={patchAt} ground={dress.ground} kind={dress.paint} tile={dress.tile ?? 2.6} size={36} tint={s.set === "desertDusk" ? "#E8B8A0" : "#FFFFFF"} />}
      {dress && <Clutter fam={dress.fam} at={patchAt} ground={dress.ground} avoid={pts} seed={s.line + 1} />}
      {dress && fg && <Foreground fam={dress.fam} cam={fg.cam} ground={dress.ground} side={fg.side} dist={fg.dist} fov={fg.fov} seed={from} />}
      <Throws s={s} f={f} dur={dur} where={where} />
      <Atmos at={[focus[0], focus[1], focus[2]]} color={sk && s.setProps?.night !== true ? "#FFC890" : AIR[look] ?? "#FFF0C8"} night={look === "night"} dust={sk || s.set === "jungle" || meta.deck ? 55 : 22} shafts={(sk && sk !== "tent") || s.set === "jungle" ? 3 : 0} />
      {(s.critters ?? []).map((c, ci) => {
        const P = (q: string | V3): V3 => (Array.isArray(q) ? groundPt(q as unknown[]) : resolveSpot(s.set, q).p);
        const A = P(c.from), B = c.to ? P(c.to) : A;
        const n = c.n ?? 1, t0 = (c.at ?? 0) * dur, t1 = (c.until ?? 1) * dur;
        const u = c.to ? Math.min(1, Math.max(0, (f - t0) / Math.max(1, t1 - t0))) : 0;
        const moving = c.to && f > t0 && f < t1;
        const fl = leftOf(camLocal, A, B);
        return Array.from({ length: n }, (_, j) => {
          const jr = (k: number) => { const v = Math.sin((ci * 13 + j) * 91.7 + k * 17.3) * 43758.5; return v - Math.floor(v); };
          const sp = c.spread ?? (c.kind === "rat" ? 0.35 : 0.8);
          const ox = n > 1 ? (jr(1) - 0.5) * sp * 2 : 0, oz = n > 1 ? (jr(2) - 0.5) * sp : 0;
          const uj = Math.min(1, Math.max(0, u * (1 + jr(3) * 0.25) - jr(4) * 0.1));
          const q: V3 = [A[0] + (B[0] - A[0]) * uj + ox, A[1] + (B[1] - A[1]) * uj, A[2] + (B[2] - A[2]) * uj + oz];
          const dist = Math.hypot(B[0] - A[0], B[2] - A[2]) * uj;
          const stride = c.kind === "rat" ? 0.07 : c.kind === "cat" ? 0.22 : 0.45;
          const ph = moving ? (dist / stride) * Math.PI + jr(5) * 6 : Math.sin(f * 0.05 + j) * 0.15;
          const yawC = c.to ? Math.atan2(B[0] - A[0], B[2] - A[2]) : (jr(6) - 0.5) * 3.2 + (fl ? 0.4 : -0.4);
          return <Critter3D key={`c${ci}-${j}`} kind={c.kind} p={q} yaw={yawC} ph={ph} run={c.run ? 1 : 0} mood={moving ? "" : c.mood ?? ""} />;
        });
      })}
      <LightRig keyMul={look === "night" ? 1.15 : 1.35} fill={sk && look === "night" ? 1.3 : look === "night" ? 0.85 : 0.66} />
      {/* animation-style character fill from the lens side (soft, no shadows) so faces read in night and backlit shots */}
      <pointLight position={[keys[0].p[0] - 0.4, keys[0].p[1] + 0.9, keys[0].p[2]]} intensity={look === "night" || sk ? 1.3 : 0.45} decay={0} distance={0} color={look === "night" ? "#C8D4FF" : "#FFE6CC"} />
      <SurfaceDetail />
    </>,
  });
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={keys} shake={shake} avoid={!s.camPath} lift={s.set === "yacht" ? yachtLift(f, ((s.setProps?.mood as YachtMood) ?? "day"), s.setProps?.wave === true, f, dur) * (s.setProps?.wave === true ? 0.35 : 0.85) : 0} />
        {scene}
        <Handoff frame={g} />
        <Grade light={blenderLight} ms={PERF.ms} look={look} bloom={0.6} grain={s.flashback ? 0.16 : 0.06} vignette={s.flashback ? 0.85 : 0.55} focus={dof && pts.length ? W([focus[0], focus[1] + 1.05, focus[2]]) : undefined} bokeh={dof?.[0] ?? 2.5} range={dof?.[1] ?? 0.02} ink={LIT ? 0.85 : REF.ink} inkFar={kind === "wide" || kind === "drone" ? 140 : 60} ao={REF.ao} refLook />
      </Stage>
      <Overlay s={s} f={f} />
    </AbsoluteFill>
  );
};

const Body: React.FC<{ audio: boolean }> = ({ audio }) => (
  <AbsoluteFill style={{ backgroundColor: "#0C1020" }}>
    {SHOTS.map(({ s, from, dur }, i) => (
      <Sequence key={i} name={`${i + 1}-${s.set}-${s.cam ?? ""}`} from={from} durationInFrames={dur}>
        <ShotView s={s} dur={dur} from={from} />
        {s.ai && <AbsoluteFill><OffthreadVideo src={staticFile(`story/ai/${s.ai}`)} muted playbackRate={Math.min(1.33, Math.max(0.75, ((s.aiSec ?? dur / 30) * 30) / dur))} style={{ width: "100%", height: "100%", objectFit: "cover" }} /></AbsoluteFill>}
      </Sequence>
    ))}
    {audio && <Audio src={staticFile("story/mix.wav")} />}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
export const StoryShort: React.FC = () => <Body audio />;
export const StorySilent: React.FC = () => <Body audio={false} />;
