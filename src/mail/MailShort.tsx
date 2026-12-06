import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions } from "../Captions";
import timeline from "../data/mail_timeline.json";
import { ShotProps } from "../three/Stage";
import * as S from "./shots";

export const FPS = 30;
const LEAD = 2;
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const MAIL_FRAMES = msToF(timeline.durationMs);

type Sfx = { src: string; at: number; vol: number };
type Def = { id: string; line: number; cue?: string; C: React.FC<ShotProps>; variant?: string; sfx?: Sfx[]; amb?: string; ambVol?: number };

// Script lines: tools/script_mail.py. `cue` = start mid-line on the caption chunk containing that text.
const SHOTS: Def[] = [
  { id: "01-arrive", line: 0, C: S.ShotArrive, amb: "storm", ambVol: 0.06 },
  { id: "01b-scale", line: 0, cue: "daughter", C: S.ShotOnScale, sfx: [{ src: "clink", at: 8, vol: 0.3 }] },
  { id: "02-clerk", line: 1, C: S.ShotClerk },
  { id: "03-grandma", line: 2, C: S.ShotGrandma },
  { id: "03b-diorama", line: 2, cue: "miles away", C: S.ShotDiorama },
  { id: "04-ticket", line: 3, C: S.ShotTicket, sfx: [{ src: "thud", at: 26, vol: 0.45 }] },
  { id: "04b-poster", line: 3, cue: "But parcel", C: S.ShotPoster },
  { id: "05-limit", line: 4, C: S.ShotLimit, sfx: [{ src: "clink", at: 10, vol: 0.25 }] },
  { id: "05b-weigh", line: 4, cue: "May weighs", C: S.ShotOnScale, variant: "weigh", sfx: [{ src: "clink", at: 20, vol: 0.35 }] },
  { id: "06-rules", line: 5, C: S.ShotRules, sfx: [{ src: "quill", at: 4, vol: 0.3 }] },
  { id: "07-stamps", line: 6, C: S.ShotStamps, sfx: [{ src: "thud", at: 14, vol: 0.25 }, { src: "thud", at: 34, vol: 0.25 }] },
  { id: "08-train", line: 7, C: S.ShotTrain, amb: "roar", ambVol: 0.18 },
  { id: "08b-mailcar", line: 7, cue: "tucked", C: S.ShotMailCar, amb: "roar", ambVol: 0.1 },
  { id: "09-cousin", line: 8, C: S.ShotMailCar, variant: "cousin", amb: "roar", ambVol: 0.1 },
  { id: "10-deliver", line: 9, C: S.ShotDeliver },
  { id: "11-news", line: 10, C: S.ShotNews },
  { id: "11b-laugh", line: 10, cue: "and the", C: S.ShotTownLaugh, sfx: [{ src: "crowd", at: 0, vol: 0.55 }] },
  { id: "12-boss", line: 11, C: S.ShotBoss },
  { id: "13-demerits", line: 12, C: S.ShotBoss, variant: "demerits", sfx: [{ src: "thud", at: 14, vol: 0.7 }] },
  { id: "14-ban", line: 13, C: S.ShotBan, sfx: [{ src: "thud", at: 40, vol: 0.7 }] },
  { id: "15-finale", line: 14, C: S.ShotFinale, sfx: [{ src: "crowd", at: 4, vol: 0.45 }] },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const MAIL_SHOTS = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? MAIL_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

export const MailShort: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0E1418" }}>
    {MAIL_SHOTS.map((s) => (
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
    <Audio src={staticFile("mail/voice.wav")} volume={1} />
    <Captions captions={timeline.captions as Caption[]} />
  </AbsoluteFill>
);
