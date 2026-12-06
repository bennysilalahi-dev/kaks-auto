import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/violet_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const VIOLET_FRAMES = msToF(timeline.durationMs);

type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string };

// Script lines: tools/script_violet.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S.ShotHook },
  { id: "01b-britannic", line: 0, cue: "Four years", C: S.ShotBritannic },
  { id: "02-stair", line: 1, C: S.ShotStair },
  { id: "02b-olympic", line: 1, cue: "biggest", C: S.ShotOlympic },
  { id: "03-hawke", line: 2, C: S.ShotOlympic, variant: "hawke" },
  { id: "03b-ram", line: 2, cue: "gets rammed", C: S.ShotOlympic, variant: "ram" },
  { id: "03c-walk", line: 2, cue: "She walks", C: S.ShotDock },
  { id: "04-titanic", line: 3, C: S.ShotDock, variant: "titanic" },
  { id: "05-iceberg", line: 4, C: S.ShotIceberg },
  { id: "05b-lower", line: 4, cue: "Violet is", C: S.ShotLower },
  { id: "05c-baby", line: 4, cue: "and an", C: S.ShotHook, variant: "baby" },
  { id: "06-snatch", line: 5, C: S.ShotCarpathia },
  { id: "06b-deadpan", line: 5, cue: "Not even", C: S.ShotCarpathia, variant: "deadpan" },
  { id: "07-steward", line: 6, C: S.ShotCabin },
  { id: "07b-violet", line: 7, C: S.ShotCabin, variant: "violet" },
  { id: "08-britannic", line: 8, C: S.ShotBritannic, variant: "sail" },
  { id: "08b-nurse", line: 8, cue: "Violet is a", C: S.ShotNurse },
  { id: "09-mine", line: 9, C: S.ShotBritannic, variant: "blast" },
  { id: "09b-run", line: 9, cue: "Violet runs", C: S.ShotGrab },
  { id: "09c-reach", line: 9, cue: "the one", C: S.ShotGrab, variant: "reach" },
  { id: "10-brush", line: 10, C: S.ShotGrab, variant: "brush" },
  { id: "11-props", line: 11, C: S.ShotProps_ },
  { id: "11b-cant", line: 11, cue: "Violet can't", C: S.ShotBoatDay },
  { id: "11c-jump", line: 11, cue: "She jumps", C: S.ShotBoatDay, variant: "jump" },
  { id: "11d-crack", line: 11, cue: "and cracks", C: S.ShotProps_, variant: "crack" },
  { id: "12-survives", line: 12, C: S.ShotBoatDay, variant: "end" },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const VIOLET_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? VIOLET_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const VioletShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#06080E" }}>
    {VIOLET_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
      </Sequence>
    ))}
    {/* voice + music + sound design, mixed by tools/violet_audio.py + ffmpeg */}
    <Audio src={staticFile("violet/mix.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
