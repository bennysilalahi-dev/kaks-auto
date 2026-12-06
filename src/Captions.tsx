import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import type { Caption } from "@remotion/captions";
import { FONT } from "./three/common";

const Chunk: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1238, // baseline near y = 1305 (~68% height), clear of the Shorts UI
        textAlign: "center",
        fontFamily: FONT,
        fontSize: 80,
        lineHeight: 1,
        color: "#FFFFFF",
        WebkitTextStroke: "16px #120C0A",
        paintOrder: "stroke fill",
        letterSpacing: 1,
        scale: interpolate(frame, [0, 2, 4], [1, 1.07, 1], { extrapolateRight: "clamp" }),
      }}
    >
      {text.trim().toUpperCase()}
    </div>
  );
};

/** 1–2 words at a time; each chunk holds until the next one starts. */
export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      {captions.map((c, i) => {
        const next = captions[i + 1];
        const from = Math.round((c.startMs / 1000) * fps);
        const until = next ? Math.round((next.startMs / 1000) * fps) : Math.round((c.endMs / 1000) * fps) + 12;
        const dur = Math.max(1, until - from);
        return (
          <Sequence key={i} from={from} durationInFrames={dur} layout="none">
            <Chunk text={c.text} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
