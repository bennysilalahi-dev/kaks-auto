import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/ice_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const ICE_FRAMES = msToF(timeline.durationMs);

type Sfx = { src: string; at: number; vol: number };
type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string; sfx?: Sfx[]; amb?: string; ambVol?: number };

// Script lines: tools/script_ice.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-hook-wharf", line: 0, C: S.ShotHook, amb: "storm", ambVol: 0.12 },
  { id: "01b-sail", line: 0, cue: "the tropics", C: S.ShotSail, amb: "waves", ambVol: 0.3 },
  { id: "02-laugh", line: 1, C: S.ShotLaugh, sfx: [{ src: "crowd", at: 2, vol: 0.55 }] },
  { id: "03-harbor", line: 2, C: S.ShotHarbor, amb: "storm", ambVol: 0.15 },
  { id: "03b-pond", line: 2, cue: "Frederic", C: S.ShotPond, sfx: [{ src: "saw", at: 0, vol: 0.4 }] },
  { id: "04-gazette", line: 3, C: S.ShotGazette, sfx: [{ src: "quill", at: 2, vol: 0.3 }] },
  { id: "04b-quote", line: 3, cue: "We hope", C: S.ShotGazette, variant: "close" },
  { id: "05-sea", line: 4, C: S.ShotSail, amb: "waves", ambVol: 0.35 },
  { id: "05b-hold", line: 4, cue: "Half his", C: S.ShotHold, sfx: [{ src: "drip", at: 0, vol: 0.5 }, { src: "splash", at: 6, vol: 0.3 }] },
  { id: "06-martinique", line: 5, C: S.ShotMartinique, amb: "waves", ambVol: 0.15 },
  { id: "06b-shrug", line: 5, cue: "Nobody buys", C: S.ShotMartinique, variant: "shrug" },
  { id: "07-ledger", line: 6, C: S.ShotLedger, sfx: [{ src: "quill", at: 4, vol: 0.4 }] },
  { id: "08-refuse", line: 7, C: S.ShotRefuse, amb: "storm", ambVol: 0.12 },
  { id: "09-jab", line: 8, C: S.ShotRefuse, variant: "jab", sfx: [{ src: "crowd", at: 2, vol: 0.4 }] },
  { id: "10-cell", line: 9, C: S.ShotCell, sfx: [{ src: "thud", at: 20, vol: 0.5 }] },
  { id: "11-tests", line: 10, C: S.ShotTests, sfx: [{ src: "drip", at: 10, vol: 0.3 }] },
  { id: "12-sawdust", line: 11, C: S.ShotTests, variant: "macro", sfx: [{ src: "clink", at: 6, vol: 0.4 }] },
  { id: "13-load", line: 12, C: S.ShotLoad, amb: "storm", ambVol: 0.1 },
  { id: "13b-voyage", line: 12, cue: "Four months", C: S.ShotSail, variant: "sunset", amb: "waves", ambVol: 0.35 },
  { id: "14-calcutta", line: 13, C: S.ShotCalcutta, sfx: [{ src: "clink", at: 6, vol: 0.45 }] },
  { id: "15-icehouses", line: 14, C: S.ShotIceHouses },
  { id: "16-king", line: 15, C: S.ShotLaugh, variant: "king", sfx: [{ src: "crowd", at: 0, vol: 0.5 }] },
  { id: "16b-crown", line: 15, cue: "the Ice", C: S.ShotCrown, sfx: [{ src: "clink", at: 4, vol: 0.4 }] },
  { id: "17-slip", line: 16, C: S.ShotSlip, sfx: [{ src: "zip", at: 8, vol: 0.4 }, { src: "thud", at: 20, vol: 0.6 }], amb: "storm", ambVol: 0.1 },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const ICE_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? ICE_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const IceShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0E1418" }}>
    {ICE_SHOTS.map((s) => (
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
    <Audio src={staticFile("ice/voice.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
