import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";
import { Cam } from "./common";

export type ShotProps = {
  dur: number; // frames in this shot
  marks: number[]; // frame (within the shot) where each narration line in this shot starts
  variant?: string; // optional per-use tweak of a reusable shot
};

/** Shared 3D canvas for every shot. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ fov: 40, near: 0.05, far: 600, position: [0, 1, 5] }}
    >
      {/* cameras first: actors read this frame's camera when they turn to face it */}
      {React.Children.toArray(children).sort((a, b) => Number(React.isValidElement(b) && b.type === Cam) - Number(React.isValidElement(a) && a.type === Cam))}
    </ThreeCanvas>
  );
};
