import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/eiffel_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const EIFFEL_FRAMES = msToF(timeline.durationMs);

type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string };

// Script lines: tools/script_eiffel.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hook", line: 0, C: S.ShotHook },
  { id: "01b-tag", line: 0, cue: "the Eiffel", C: S.ShotTag },
  { id: "02-cafe", line: 1, C: S.ShotCafe },
  { id: "02b-news", line: 1, cue: "Lustig reads", C: S.ShotNews },
  { id: "02c-rust", line: 1, cue: "costs a", C: S.ShotRust },
  { id: "03-forge", line: 2, C: S.ShotForge },
  { id: "03b-crillon", line: 2, cue: "invites", C: S.ShotCrillon },
  { id: "04-salon", line: 3, C: S.ShotSalon },
  { id: "04b-tons", line: 3, cue: "Seven", C: S.ShotTons },
  { id: "05-poisson", line: 4, C: S.ShotPoisson },
  { id: "05b-tour", line: 4, cue: "is new in", C: S.ShotTour },
  { id: "06-hint", line: 5, C: S.ShotHint },
  { id: "06b-envelope", line: 5, cue: "could use", C: S.ShotEnvelope },
  { id: "07-bribe", line: 6, C: S.ShotBribe },
  { id: "08-pay", line: 7, C: S.ShotPay },
  { id: "08b-train", line: 7, cue: "the cash and", C: S.ShotTrain },
  { id: "09-ashamed", line: 8, C: S.ShotAshamed },
  { id: "10-return", line: 9, C: S.ShotCrillon, variant: "return" },
  { id: "10b-again", line: 9, cue: "and sells", C: S.ShotSalon, variant: "second" },
  { id: "11-cops", line: 10, C: S.ShotCops },
  { id: "11b-america", line: 10, cue: "Lustig runs", C: S.ShotAmerica },
  { id: "11c-alcatraz", line: 10, cue: "and ends up", C: S.ShotAlcatraz },
  { id: "12-cell", line: 11, C: S.ShotCell },
  { id: "12b-cert", line: 11, cue: "his death", C: S.ShotCertificate },
  { id: "13-salesman", line: 12, C: S.ShotCertificate, variant: "zoom" },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const EIFFEL_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? EIFFEL_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const EiffelShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#14100E" }}>
    {EIFFEL_SHOTS.map((s) => (
      <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
        <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
      </Sequence>
    ))}
    {/* voice + music + sound design, mixed by tools/eiffel_audio.py + ffmpeg */}
    <Audio src={staticFile("eiffel/mix.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
