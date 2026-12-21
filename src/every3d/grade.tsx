import { Bloom, DepthOfField, EffectComposer, LUT, N8AO, Noise, ToneMapping, Vignette } from "@react-three/postprocessing";
import { BlendFunction, LookupTexture, ToneMappingMode } from "postprocessing";
import React, { useMemo } from "react";
import * as THREE from "three";
import type { V3 } from "../blood3d/rig";
import { Kick } from "../mail/look";
import { InkEdges } from "../story/look";
import { LightSwap } from "../story/handoff";

/* ======================================================================== *
 *  Cinematic colour grade for the Henry Every Short: a procedural 3D LUT   *
 *  (teal shadows, warm golden highlights, filmic S-curve, rich saturation) *
 *  after ACES tone mapping, plus bloom on the gold, vignette and grain.    *
 * ======================================================================== */

export type Look = "gold" | "night" | "tropic" | "fog" | "battle" | "desert" | "dusk" | "palace";
const LOOKS: Record<Look, { shadow: V3; high: V3; sat: number; contrast: number; lift: number }> = {
  gold: { shadow: [-0.03, 0.035, 0.07], high: [0.075, 0.03, -0.055], sat: 1.22, contrast: 1.16, lift: 0.012 },
  night: { shadow: [-0.02, 0.03, 0.1], high: [0.06, 0.035, -0.03], sat: 1.12, contrast: 1.12, lift: 0.02 },
  tropic: { shadow: [-0.04, 0.04, 0.05], high: [0.05, 0.025, -0.04], sat: 1.3, contrast: 1.1, lift: 0.01 },
  fog: { shadow: [-0.01, 0.02, 0.05], high: [0.03, 0.02, 0.0], sat: 0.85, contrast: 1.05, lift: 0.04 },
  battle: { shadow: [-0.02, 0.03, 0.06], high: [0.09, 0.03, -0.06], sat: 1.12, contrast: 1.22, lift: 0.0 },
  desert: { shadow: [-0.035, 0.03, 0.075], high: [0.07, 0.035, -0.05], sat: 1.18, contrast: 1.14, lift: 0.01 },
  dusk: { shadow: [0.0, 0.0, 0.09], high: [0.1, 0.03, -0.04], sat: 1.15, contrast: 1.16, lift: 0.015 },
  palace: { shadow: [-0.03, 0.02, 0.06], high: [0.06, 0.035, -0.04], sat: 1.15, contrast: 1.12, lift: 0.012 },
};
const cache = new Map<string, LookupTexture>();
/** ref = the reference Short's palette: calmer saturation, warm sunlit highlights, warm-brown shadows */
const makeLUT = (look: Look, ref = false) => {
  const ck = `${look}|${ref ? 1 : 0}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const L0 = LOOKS[look];
  const L = ref ? { ...L0, sat: Math.min(1.02, L0.sat * 0.8), contrast: L0.contrast + 0.05, high: [L0.high[0] + 0.035, L0.high[1] + 0.018, L0.high[2] - 0.025] as V3, shadow: [L0.shadow[0] + 0.012, L0.shadow[1] + 0.004, L0.shadow[2] - 0.01] as V3 } : L0;
  const N = 32;
  const data = new Float32Array(N * N * N * 4);
  const curve = (x: number) => {
    // filmic S around mid-grey with a lifted toe
    const c = 0.5 + (x - 0.5) * L.contrast;
    const s = c < 0.5 ? 0.5 * Math.pow(Math.max(0, c * 2), 1.08) : 1 - 0.5 * Math.pow(Math.max(0, (1 - c) * 2), 1.08);
    return L.lift + s * (1 - L.lift);
  };
  for (let b = 0; b < N; b++)
    for (let g = 0; g < N; g++)
      for (let r = 0; r < N; r++) {
        let R = r / (N - 1), G = g / (N - 1), B = b / (N - 1);
        const lum = 0.2126 * R + 0.7152 * G + 0.0722 * B;
        // saturation
        R = lum + (R - lum) * L.sat; G = lum + (G - lum) * L.sat; B = lum + (B - lum) * L.sat;
        // split toning: teal into the shadows, gold into the highlights
        const sh = Math.pow(1 - lum, 2), hi = Math.pow(lum, 1.6);
        R += L.shadow[0] * sh + L.high[0] * hi; G += L.shadow[1] * sh + L.high[1] * hi; B += L.shadow[2] * sh + L.high[2] * hi;
        // keep warm skin/gold hues rich: boost orange slightly where red > blue
        const warm = Math.max(0, R - B) * 0.08;
        R += warm; G += warm * 0.35;
        const i = (r + g * N + b * N * N) * 4;
        data[i] = Math.min(1, Math.max(0, curve(R)));
        data[i + 1] = Math.min(1, Math.max(0, curve(G)));
        data[i + 2] = Math.min(1, Math.max(0, curve(B)));
        data[i + 3] = 1;
      }
  const t = new LookupTexture(data, N);
  t.needsUpdate = true;
  cache.set(ck, t);
  return t;
};

const THR: Record<Look, number> = { gold: 0.8, night: 0.75, tropic: 0.9, fog: 0.88, battle: 0.82, desert: 0.88, dusk: 0.8, palace: 0.82 };
export const Grade: React.FC<{ look?: Look; bloom?: number; threshold?: number; vignette?: number; focus?: V3; bokeh?: number; grain?: number; tone?: "aces" | "neutral"; ms?: number; noBloom?: boolean; ink?: number; inkFar?: number; range?: number; ao?: number; refLook?: boolean; light?: THREE.Texture | null }> = ({ look = "gold", bloom = 0.8, threshold: thr, vignette = 0.55, focus, bokeh = 3, grain = 0.06, tone = "aces", ms = 4, noBloom = false, ink = 0, inkFar = 70, range = 0.02, ao = 0, refLook = false, light = null }) => {
  const tm = tone === "neutral" ? ToneMappingMode.NEUTRAL : ToneMappingMode.ACES_FILMIC;
  const threshold = thr ?? THR[look];
  const lut = useMemo(() => makeLUT(look, refLook), [look, refLook]);
  const target = useMemo(() => (focus ? new THREE.Vector3(...focus) : null), [focus]);
  return (
    <>
      {target ? (
        <EffectComposer multisampling={ms}>
          {light && <LightSwap tex={light} />}
          {ao > 0 && <N8AO halfRes quality="low" aoRadius={1.3} distanceFalloff={1.2} intensity={ao} color="#2A1A10" />}
          <DepthOfField target={target} focalLength={range} bokehScale={bokeh} />
          <InkEdges strength={ink} far={inkFar} near={inkFar * 0.2} />
          <Bloom intensity={noBloom ? 0 : bloom} luminanceThreshold={threshold} luminanceSmoothing={0.25} mipmapBlur />
          <ToneMapping mode={tm} />
          <LUT lut={lut} />
          <Vignette offset={0.3} darkness={vignette} />
          <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={grain} />
        </EffectComposer>
      ) : (
        <EffectComposer multisampling={ms}>
          {light && <LightSwap tex={light} />}
          {ao > 0 && <N8AO halfRes quality="low" aoRadius={1.3} distanceFalloff={1.2} intensity={ao} color="#2A1A10" />}
          <InkEdges strength={ink} far={inkFar} near={inkFar * 0.2} />
          <Bloom intensity={noBloom ? 0 : bloom} luminanceThreshold={threshold} luminanceSmoothing={0.25} mipmapBlur />
          <ToneMapping mode={tm} />
          <LUT lut={lut} />
          <Vignette offset={0.3} darkness={vignette} />
          <Noise premultiply blendFunction={BlendFunction.SOFT_LIGHT} opacity={grain} />
        </EffectComposer>
      )}
      <Kick />
    </>
  );
};
