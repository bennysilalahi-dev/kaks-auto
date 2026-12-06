import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/blood_timeline.json";
import * as S from "./shots3d";

const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const BLOOD3D_FRAMES = msToF(timeline.durationMs) + 18;

type Def = { id: string; line: number; cue?: string; C: React.FC<S.TShot> };

// Script lines: tools/script_blood.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S.S01Hook },
  { id: "02-reward", line: 0, cue: "And the king", C: S.S02Reward },
  { id: "03-disguise", line: 1, C: S.S03Disguise },
  { id: "04-befriend", line: 1, cue: "befriends", C: S.S04Befriend },
  { id: "05-tower", line: 1, cue: "at the Tower", C: S.S05Tower },
  { id: "06-marriage", line: 2, C: S.S06Marriage },
  { id: "07-show", line: 3, C: S.S07Show },
  { id: "08-jewels", line: 3, cue: "the crown", C: S.S08Jewels },
  { id: "09-mistake", line: 4, C: S.S09Mistake },
  { id: "10-bonk", line: 4, cue: "Bonk", C: S.S10Bonk },
  { id: "11-flatten", line: 5, C: S.S11Flatten },
  { id: "12-orb", line: 5, cue: "stuff the", C: S.S12Orb },
  { id: "13-saw", line: 5, cue: "and saw the", C: S.S13Saw },
  { id: "14-son", line: 6, C: S.S14Son },
  { id: "15-run", line: 7, C: S.S15Run },
  { id: "16-tackle", line: 7, cue: "gets", C: S.S16Tackle },
  { id: "17-yell", line: 7, cue: "and yells", C: S.S17Yell },
  { id: "18-demand", line: 9, C: S.S18Demand },
  { id: "19-meet", line: 9, cue: "And King", C: S.S19Meet },
  { id: "20-king", line: 10, C: S.S20King },
  { id: "21-bow", line: 11, C: S.S21Bow },
  { id: "22-pardon", line: 12, C: S.S22Pardon },
  { id: "23-ireland", line: 12, cue: "and gives", C: S.S23Ireland },
  { id: "24-stole", line: 13, C: S.S24Stole },
  { id: "25-paid", line: 13, cue: "And the king", C: S.S25Paid },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const BLOOD3D_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? BLOOD3D_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  return { ...s, from, dur: to - from };
});

export const Blood3DShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#1A1214" }}>
    {BLOOD3D_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    <Audio src={staticFile("blood/mix.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);

/** silent version for QA stills (no mix needed) */
export const Blood3DSilent: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#1A1214" }}>
    {BLOOD3D_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} from={s.from} />
      </Sequence>
    ))}
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
