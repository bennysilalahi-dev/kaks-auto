import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/bretz_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const BRETZ_FRAMES = msToF(timeline.durationMs);

type Sfx = { src: string; at: number; vol: number };
type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string; sfx?: Sfx[]; amb?: string; ambVol?: number };

// Script lines: tools/script_bretz.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hook-rim", line: 0, C: S.ShotRim },
  { id: "02-laugh", line: 1, C: S.ShotHallLaugh, sfx: [{ src: "crowd", at: 2, vol: 0.55 }] },
  { id: "03-flyover", line: 2, C: S.ShotFlyover },
  { id: "03b-walk", line: 2, cue: "Harlen", C: S.ShotWalk },
  { id: "04-dry-falls", line: 3, C: S.ShotDryFalls },
  { id: "04b-ripples", line: 3, cue: "Giant", C: S.ShotRipples },
  { id: "04c-boulder", line: 3, cue: "Boulders", C: S.ShotBoulder },
  { id: "05-point", line: 4, C: S.ShotRim, variant: "point" },
  { id: "06-elder-jab", line: 5, C: S.ShotElderBoard, sfx: [{ src: "crowd", at: 10, vol: 0.35 }] },
  { id: "07-meeting", line: 6, C: S.ShotMeeting },
  { id: "07b-ambush", line: 6, cue: "It was an", C: S.ShotHallLaugh, variant: "low", sfx: [{ src: "crowd", at: 0, vol: 0.55 }] },
  { id: "08-water", line: 7, C: S.ShotElderBoard, variant: "water" },
  { id: "09-crushed", line: 8, C: S.ShotCrushed, amb: "storm", ambVol: 0.2 },
  { id: "09b-map-cross", line: 8, cue: "His flood", C: S.ShotMapCross, sfx: [{ src: "quill", at: 3, vol: 0.45 }], amb: "storm", ambVol: 0.2 },
  { id: "10-pardee", line: 9, C: S.ShotPardee },
  { id: "11-lake", line: 10, C: S.ShotLake },
  { id: "11b-dam", line: 10, cue: "a wall of", C: S.ShotLake, variant: "dam" },
  { id: "12-burst", line: 11, C: S.ShotBurst, sfx: [{ src: "boom", at: 8, vol: 0.9 }, { src: "roar", at: 8, vol: 0.7 }] },
  { id: "12b-flood-canyon", line: 11, cue: "out at fifty", C: S.ShotFloodCanyon, sfx: [{ src: "roar", at: 0, vol: 0.7 }] },
  { id: "13-tour", line: 12, C: S.ShotTour },
  { id: "13b-telegram", line: 12, cue: "sent him", C: S.ShotTelegram },
  { id: "14-telegram-read", line: 13, C: S.ShotTelegram, variant: "read" },
  { id: "15-medal", line: 14, C: S.ShotMedal, sfx: [{ src: "crowd", at: 4, vol: 0.4 }] },
  { id: "15b-medal-insert", line: 14, cue: "he got their", C: S.ShotMedal, variant: "insert" },
  { id: "16-complaint", line: 15, C: S.ShotMedal, variant: "close" },
  { id: "17-gloat", line: 16, C: S.ShotGloat },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const BRETZ_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? BRETZ_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const BretzShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#120C0A" }}>
    {BRETZ_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
        {s.sfx?.map((x, i) => (
          <Sequence key={i} from={x.at} layout="none">
            <Audio src={staticFile(`sfx/${x.src}.wav`)} volume={x.vol} />
          </Sequence>
        ))}
        {s.amb ? <Audio src={staticFile(`sfx/${s.amb}.wav`)} volume={s.ambVol ?? 0.3} /> : null}
      </Sequence>
    ))}
    <Audio src={staticFile("bretz/voice.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
