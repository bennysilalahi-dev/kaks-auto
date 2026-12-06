import { Audio } from "@remotion/media";
import type { Caption } from "@remotion/captions";
import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Captions } from "./Captions";
import timeline from "./data/timeline.json";
import { ShotCallback, ShotCrossOut, ShotLogbook } from "./shots/Cabin";
import { ShotBoardMax, ShotBoardOdds, ShotGusShoes, ShotHallWide, ShotLaugh, ShotProfClose } from "./shots/Hall";
import { ShotChart, ShotFinalWave, ShotLaser, ShotPlatformWide } from "./shots/Platform";
import { ShotDeck, ShotNightShip, ShotWaveWall } from "./shots/Sea";
import { ShotProps } from "./three/Stage";

export const FPS = 30;
const LEAD = 2; // cut 2 frames before the line starts
const msToF = (ms: number) => Math.round((ms / 1000) * FPS);
export const TOTAL_FRAMES = msToF(timeline.durationMs);

type ShotDef = { id: string; line: number; C: React.FC<ShotProps>; sfx?: { src: string; at: number | { mark: number }; vol: number }[]; storm?: number };

// Each shot starts on a narration line (tools/script_v2.py). One new image every ~2-3 s.
// `cue` starts a shot mid-line, on the first caption chunk containing that text.
type Def = ShotDef & { variant?: string; cue?: string };
const SHOTS: Def[] = [
  { id: "01-hook-deck", line: 0, C: ShotDeck, sfx: [{ src: "roar", at: 0, vol: 0.6 }], storm: 0.45 },
  { id: "02-laugh", line: 1, C: ShotLaugh, variant: "instant", sfx: [{ src: "crowd", at: 2, vol: 0.5 }] },
  { id: "02b-room-jeers", line: 1, cue: "nearly", C: ShotLaugh, variant: "instant-wide" },
  { id: "03-wave-rise", line: 2, C: ShotWaveWall, variant: "rise-a", storm: 0.35 },
  { id: "03b-sailing", line: 2, cue: "French", C: ShotDeck, variant: "calm", storm: 0.25 },
  { id: "04-wave-tall", line: 3, C: ShotWaveWall, variant: "rise-b", sfx: [{ src: "roar", at: 0, vol: 0.55 }], storm: 0.4 },
  { id: "05-logbook", line: 4, C: ShotLogbook, sfx: [{ src: "quill", at: 4, vol: 0.5 }] },
  { id: "06-hall-wide", line: 5, C: ShotHallWide },
  { id: "07-room-laughs", line: 6, C: ShotLaugh, variant: "instant-low", sfx: [{ src: "crowd", at: 2, vol: 0.55 }] },
  { id: "08-board-max", line: 7, C: ShotBoardMax },
  { id: "09-prof-close", line: 8, C: ShotProfClose },
  { id: "10-gus-shoes", line: 9, C: ShotGusShoes },
  { id: "11-cross-out", line: 10, C: ShotCrossOut, sfx: [{ src: "quill", at: 4, vol: 0.4 }] },
  { id: "12-board-odds", line: 11, C: ShotBoardOdds },
  { id: "12b-odds-close", line: 11, cue: "once in", C: ShotBoardOdds, variant: "close" },
  { id: "13-night-ship", line: 12, C: ShotNightShip, storm: 0.45 },
  { id: "14-platform-approach", line: 13, C: ShotPlatformWide, variant: "approach", storm: 0.35 },
  { id: "14b-storm-hits", line: 13, cue: "storm hit", C: ShotPlatformWide, sfx: [{ src: "boom", at: 0, vol: 0.8 }], storm: 0.45 },
  { id: "15-laser", line: 14, C: ShotLaser, storm: 0.3 },
  { id: "16-chart", line: 15, C: ShotChart, sfx: [{ src: "zip", at: { mark: 1 }, vol: 0.6 }] },
  { id: "17-final-wave", line: 17, C: ShotFinalWave, sfx: [{ src: "roar", at: 0, vol: 0.6 }, { src: "boom", at: 20, vol: 0.9 }], storm: 0.45 },
  { id: "18-callback", line: 18, C: ShotCallback },
];

const lineStart = (i: number) => msToF(timeline.lines[i].startMs);
const shotStart = (s: Def) => {
  if (!s.cue) return lineStart(s.line);
  const c = timeline.captions.find((c) => c.startMs >= timeline.lines[s.line].startMs && c.text.includes(s.cue!));
  return c ? msToF(c.startMs) : lineStart(s.line);
};

export const SHOT_TIMES = SHOTS.map((s, k) => {
  const from = k === 0 ? 0 : shotStart(s) - LEAD;
  const to = k === SHOTS.length - 1 ? TOTAL_FRAMES : shotStart(SHOTS[k + 1]) - LEAD;
  const marks: number[] = [];
  for (let l = 0; l < timeline.lines.length; l++) {
    const f = lineStart(l) - from;
    if (f >= -LEAD && f < to - from) marks.push(Math.max(0, f));
  }
  return { ...s, from, dur: to - from, marks };
});

const Flash: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame - at, [0, 1, 3, 5, 9], [0, 0.85, 0.15, 0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ backgroundColor: "#EEF3FF", opacity: o }} />;
};

export const Short: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#120C0A" }}>
      {SHOT_TIMES.map((s) => {
        return (
          <Sequence key={s.id} name={s.id} from={s.from} durationInFrames={s.dur}>
            <s.C dur={s.dur} marks={s.marks} variant={s.variant} />
            {s.id === "14-platform-wide" ? <Flash at={0} /> : null}
            {s.sfx?.map((x, i) => {
              const at = typeof x.at === "number" ? x.at : (s.marks[x.at.mark] ?? 0);
              return (
                <Sequence key={i} from={at} layout="none">
                  <Audio src={staticFile(`sfx/${x.src}.wav`)} volume={x.vol} />
                </Sequence>
              );
            })}
            {s.storm ? <Audio src={staticFile("sfx/storm.wav")} volume={s.storm} /> : null}
          </Sequence>
        );
      })}
      <Audio src={staticFile("voice.wav")} volume={1} />
      <Captions captions={timeline.captions as Caption[]} />
    </AbsoluteFill>
  );
};
