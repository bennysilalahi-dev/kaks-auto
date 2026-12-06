import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/griffin_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const GRIFFIN_FRAMES = msToF(timeline.durationMs);

type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string };

// Script lines: tools/script_griffin.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S.ShotHook },
  { id: "01b-boom", line: 0, cue: "Then it blew", C: S.ShotHook, variant: "boom" },
  { id: "02-hans", line: 1, C: S.ShotCabin },
  { id: "02b-map", line: 1, cue: "king of", C: S.ShotCabin, variant: "map" },
  { id: "03-depart", line: 2, C: S.ShotDepart },
  { id: "03b-deck", line: 2, cue: "loaded with", C: S.ShotDeck },
  { id: "03c-spice", line: 2, cue: "saffron", C: S.ShotCabin, variant: "spice" },
  { id: "04-boast", line: 3, C: S.ShotDeck, variant: "boast" },
  { id: "05-ashore", line: 4, C: S.ShotShore },
  { id: "06-boom", line: 5, C: S.ShotShore, variant: "boom" },
  { id: "06b-sink", line: 5, cue: "and sinks", C: S.ShotShore, variant: "sink" },
  { id: "07-sturgeon", line: 6, C: S.ShotSinking },
  { id: "08-kalmar", line: 7, C: S.ShotKalmar },
  { id: "08b-home", line: 7, cue: "until Hans", C: S.ShotKalmar, variant: "home" },
  { id: "09-army", line: 8, C: S.ShotArmy },
  { id: "10-divers", line: 9, C: S.ShotWreck },
  { id: "10b-barrel", line: 9, cue: "The sturgeon", C: S.ShotWreck, variant: "barrel" },
  { id: "11-boat", line: 10, C: S.ShotBoat },
  { id: "11b-mail", line: 10, cue: "chain mail", C: S.ShotWreck, variant: "mail" },
  { id: "12-head", line: 11, C: S.ShotWreck, variant: "head" },
  { id: "13-swedes", line: 12, C: S.ShotBoat, variant: "end" },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const GRIFFIN_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? GRIFFIN_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const GriffinShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#14100E" }}>
    {GRIFFIN_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
      </Sequence>
    ))}
    {/* voice + music + sound design, mixed by tools/griffin_audio.py + ffmpeg */}
    <Audio src={staticFile("griffin/mix.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
