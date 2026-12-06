import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/alps_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const ALPS_FRAMES = msToF(timeline.durationMs);

type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string };

// Script lines: tools/script_alps.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-climb", line: 0, C: S.ShotClimb },
  { id: "01b-ice", line: 0, cue: "And the ice", C: S.ShotIce },
  { id: "02-pass", line: 1, C: S.ShotPass },
  { id: "03-wind", line: 2, C: S.ShotWind },
  { id: "03b-bear", line: 2, cue: "Bears", C: S.ShotBear },
  { id: "03c-wolves", line: 2, cue: "Wolves", C: S.ShotWolves },
  { id: "04-kit", line: 3, C: S.ShotKit },
  { id: "04b-flour", line: 3, cue: "Just add", C: S.ShotFlour },
  { id: "05-vow", line: 4, C: S.ShotVow },
  { id: "06-shelter", line: 5, C: S.ShotShelter },
  { id: "07-ring", line: 6, C: S.ShotRing },
  { id: "07b-gods", line: 6, cue: "Maybe a gift", C: S.ShotGods },
  { id: "08-bury", line: 7, C: S.ShotBury },
  { id: "09-melt", line: 8, C: S.ShotMelt },
  { id: "09b-warden", line: 8, cue: "and a warden", C: S.ShotWarden },
  { id: "10-dig", line: 9, C: S.ShotDig },
  { id: "10b-lab", line: 9, cue: "with traces", C: S.ShotLab },
  { id: "11-ring2026", line: 10, C: S.ShotRing2026 },
  { id: "12-unknown", line: 11, C: S.ShotUnknown },
  { id: "13-museum", line: 12, C: S.ShotMuseum },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const ALPS_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? ALPS_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const AlpsShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#10141A" }}>
    {ALPS_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
      </Sequence>
    ))}
    {/* voice + music + sound design, mixed by tools/alps_audio.py + ffmpeg */}
    <Audio src={staticFile("alps/mix.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
