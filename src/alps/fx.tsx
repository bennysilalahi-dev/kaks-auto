import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng, V3 } from "../three/common";
import { Kick } from "../mail/look";

/* ------------------------------------------------------------------------ *
 *  Small living details for the Alps Short: breath vapour, spindrift,       *
 *  drifting cloud banks, alpine choughs, meltwater drips, dust motes,       *
 *  a camera flash, and a post chain with depth of field for macro shots.    *
 * ------------------------------------------------------------------------ */

let soft: THREE.CanvasTexture | null = null;
export const softTex = () => {
  if (soft) return soft;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const r = rng(5);
  for (let i = 0; i < 12; i++) {
    const x = 36 + r() * 56, y = 36 + r() * 56, rr = 18 + r() * 26;
    const g = ctx.createRadialGradient(x, y, 1, x, y, rr);
    g.addColorStop(0, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
  }
  soft = new THREE.CanvasTexture(c);
  return soft;
};

/** breath vapour: a small puff every `every` seconds from `p`, drifting along `wind` */
export const Breath: React.FC<{ p: V3; every?: number; wind?: V3; k?: number; size?: number }> = ({ p, every = 1.4, wind = [0.25, 0.12, 0.35], k = 1, size = 0.22 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const age = (t + i * every) % (every * 3);
        if (age > 1.3) return null;
        const a = age / 1.3;
        return (
          <sprite key={i} position={[p[0] + wind[0] * age, p[1] + wind[1] * age, p[2] + wind[2] * age]} scale={[size * (0.4 + a * 1.6), size * (0.35 + a * 1.3), 1]}>
            <spriteMaterial map={softTex()} color="#F4F8FC" transparent opacity={0.55 * k * (1 - a) * Math.min(1, age * 8)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** spindrift: veils of snow skating low over the ground along the wind */
export const Spindrift: React.FC<{ at: V3; size?: [number, number]; n?: number; wind?: [number, number]; k?: number; ground?: (x: number, z: number) => number }> = ({ at, size = [16, 12], n = 26, wind = [-6, 1.5], k = 1, ground }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const seeds = useMemo(() => { const r = rng(17); return Array.from({ length: n }, () => [r(), r(), 0.6 + r() * 0.8, r()]); }, [n]);
  return (
    <>
      {seeds.map(([a, b, sp, c], i) => {
        const wrap = (v: number, s: number) => ((v % s) + s) % s - s / 2;
        const x = at[0] + wrap(a * size[0] + wind[0] * t * sp, size[0]);
        const z = at[2] + wrap(b * size[1] + wind[1] * t * sp, size[1]);
        const y = (ground ? ground(x, z) : at[1]) + 0.12 + c * 0.25;
        const fade = Math.min(1, (size[0] / 2 - Math.abs(x - at[0])) / 2);
        return (
          <sprite key={i} position={[x, y, z]} scale={[2.2 + c * 2.5, 0.35 + c * 0.4, 1]}>
            <spriteMaterial map={softTex()} color="#FFFFFF" transparent opacity={0.5 * k * Math.max(0, fade)} depthWrite={false} />
          </sprite>
        );
      })}
    </>
  );
};

/** big soft cloud banks drifting past the peaks */
export const CloudBanks: React.FC<{ n?: number; y?: number; r?: number; k?: number; color?: string; drift?: number }> = ({ n = 10, y = 120, r = 400, k = 1, color = "#FFFFFF", drift = 3 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const s = useMemo(() => { const g = rng(31); return Array.from({ length: n }, () => [g() * Math.PI * 2, 0.6 + g() * 0.6, g()]); }, [n]);
  return (
    <>
      {s.map(([a, d, c], i) => (
        <sprite key={i} position={[Math.cos(a) * r * d + t * drift, y + c * 60, Math.sin(a) * r * d - 120]} scale={[160 + c * 140, 50 + c * 40, 1]}>
          <spriteMaterial map={softTex()} color={color} transparent opacity={0.55 * k} depthWrite={false} fog={false} />
        </sprite>
      ))}
    </>
  );
};

/** alpine choughs wheeling: black birds with flapping wings */
export const Choughs: React.FC<{ n?: number; centre: V3; radius?: number; s?: number }> = ({ n = 5, centre, radius = 12, s = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const b = useMemo(() => { const g = rng(8); return Array.from({ length: n }, () => [g(), g(), 0.7 + g() * 0.6]); }, [n]);
  return (
    <>
      {b.map(([a, h, sp], i) => {
        const ang = t * 0.35 * sp + a * 6.28;
        const x = centre[0] + Math.cos(ang) * radius * (0.6 + h * 0.6), z = centre[2] + Math.sin(ang) * radius * (0.6 + h * 0.6);
        const y = centre[1] + Math.sin(t * 0.8 + i) * 2 + h * 4;
        const flap = Math.sin(t * 10 * sp + i * 2) * 0.6;
        return (
          <group key={i} position={[x, y, z]} rotation={[0, -ang, Math.sin(t + i) * 0.2]} scale={s}>
            {[-1, 1].map((sd) => (
              <mesh key={sd} position={[0, 0, sd * 0.22]} rotation={[sd * (0.15 + flap), 0, 0]}>
                <boxGeometry args={[0.16, 0.012, 0.42]} />
                <meshStandardMaterial color="#141414" roughness={0.6} />
              </mesh>
            ))}
            <mesh>
              <capsuleGeometry args={[0.04, 0.2, 4, 8]} />
              <meshStandardMaterial color="#141414" roughness={0.6} />
            </mesh>
            <mesh position={[0.14, 0.01, 0]} rotation={[0, 0, -Math.PI / 2]}>
              <coneGeometry args={[0.012, 0.05, 6]} />
              <meshStandardMaterial color="#E8C030" />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

/** meltwater drips falling from an ice edge */
export const Drips: React.FC<{ from: V3[]; fall?: number }> = ({ from, fall = 0.5 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  return (
    <>
      {from.map((p, i) => {
        const ph = (t * 1.6 + i * 0.37) % 1;
        return (
          <mesh key={i} position={[p[0], p[1] - ph * ph * fall, p[2]]} scale={[1, 1.4, 1]}>
            <sphereGeometry args={[0.012, 8, 6]} />
            <meshPhysicalMaterial color="#DDF0FA" transparent opacity={0.85} roughness={0} clearcoat={1} />
          </mesh>
        );
      })}
    </>
  );
};

/** dust motes floating in a light beam */
export const Motes: React.FC<{ at: V3; size: V3; n?: number }> = ({ at, size, n = 90 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const s = useMemo(() => { const g = rng(3); return Array.from({ length: n }, () => [g(), g(), g(), g()]); }, [n]);
  return (
    <>
      {s.map(([a, b, c, d], i) => (
        <mesh key={i} position={[at[0] + (a - 0.5) * size[0] + Math.sin(t * 0.4 + i) * 0.03, at[1] + ((b + t * 0.02 * (d - 0.4)) % 1) * size[1], at[2] + (c - 0.5) * size[2]]}>
          <sphereGeometry args={[0.0035 + d * 0.003, 4, 3]} />
          <meshBasicMaterial color="#FFF4DC" transparent opacity={0.5 + 0.4 * Math.sin(t * 2 + i)} />
        </mesh>
      ))}
    </>
  );
};

/** post chain; with `focus` adds a depth-of-field pass focused on that world point */
export const PostFX: React.FC<{ bloom?: number; vignette?: number; focus?: V3; bokeh?: number }> = ({ bloom = 0.55, vignette = 0.42, focus, bokeh = 3 }) => (
  <>
    {focus ? (
      <EffectComposer multisampling={4}>
        <DepthOfField target={new THREE.Vector3(...focus)} focalLength={0.02} bokehScale={bokeh} />
        <Bloom intensity={bloom} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.32} darkness={vignette} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    ) : (
      <EffectComposer multisampling={4}>
        <Bloom intensity={bloom} luminanceThreshold={0.82} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette offset={0.32} darkness={vignette} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    )}
    <Kick />
  </>
);
