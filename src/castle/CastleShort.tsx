import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/castle_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const CASTLE_FRAMES = msToF(timeline.durationMs);

type Sfx = { src: string; at: number; vol: number };
type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string; sfx?: Sfx[]; amb?: string; ambVol?: number };

// Script lines: tools/script_castle.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hero", line: 0, C: S.ShotHero, amb: "storm", ambVol: 0.05 },
  { id: "01b-toilet", line: 0, cue: "because of a", C: S.ShotToilet, sfx: [{ src: "drip", at: 2, vol: 0.3 }] },
  { id: "02-richard", line: 1, C: S.ShotRichard },
  { id: "02b-aerial", line: 1, cue: "fortress on", C: S.ShotAerial },
  { id: "03-rings", line: 2, C: S.ShotRings, sfx: [{ src: "thud", at: 6, vol: 0.3 }, { src: "thud", at: 26, vol: 0.3 }, { src: "thud", at: 46, vol: 0.3 }] },
  { id: "03b-towers", line: 2, cue: "Built in", C: S.ShotAerial, variant: "towers" },
  { id: "04-philip", line: 3, C: S.ShotPhilip, sfx: [{ src: "crowd", at: 10, vol: 0.3 }] },
  { id: "05-butter", line: 4, C: S.ShotRichard, variant: "laugh", sfx: [{ src: "crowd", at: 8, vol: 0.35 }] },
  { id: "06-crown", line: 5, C: S.ShotSuccession },
  { id: "06b-john", line: 5, cue: "His brother", C: S.ShotSuccession, variant: "john" },
  { id: "07-chapel", line: 6, C: S.ShotChapel },
  { id: "08-siege", line: 7, C: S.ShotSiege, sfx: [{ src: "roar", at: 0, vol: 0.25 }] },
  { id: "08b-ladders", line: 7, cue: "Ladders too", C: S.ShotSiege, variant: "ladders" },
  { id: "09-winter", line: 8, C: S.ShotWinter, amb: "storm", ambVol: 0.25 },
  { id: "09b-bogis", line: 8, cue: "named Bogis", C: S.ShotWinter, variant: "bogis", amb: "storm", ambVol: 0.15 },
  { id: "10-chute", line: 9, C: S.ShotWinter, variant: "chute", sfx: [{ src: "zip", at: 0, vol: 0.3 }] },
  { id: "11-popup", line: 10, C: S.ShotToilet, variant: "bogis", sfx: [{ src: "splash", at: 6, vol: 0.4 }] },
  { id: "11b-gate", line: 10, cue: "and his men", C: S.ShotGate, sfx: [{ src: "crowd", at: 6, vol: 0.4 }] },
  { id: "12-surrender", line: 11, C: S.ShotSurrender },
  { id: "13-callback", line: 12, C: S.ShotChapel, variant: "callback", sfx: [{ src: "crowd", at: 20, vol: 0.4 }] },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const CASTLE_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? CASTLE_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const CastleShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0E1418" }}>
    {CASTLE_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
      </Sequence>
    ))}
    {/* voice + music + sound design, mixed by tools/castle_audio.py + ffmpeg */}
    <Audio src={staticFile("castle/mix.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
