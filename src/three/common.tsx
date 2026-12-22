import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useState } from "react";
import { Easing, interpolate, useCurrentFrame, useDelayRender } from "remotion";
import * as THREE from "three";

export type V3 = [number, number, number];

export const INK = "#2B1E1A";
export const FONT = "LilitaOne";

/** Deterministic pseudo-random generator, so every render of a frame is identical. */
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const ease = Easing.inOut(Easing.cubic);
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Camera move driven by the current frame: position and look-at target glide from A to B. */
export const Cam: React.FC<{
  dur: number;
  from: V3;
  to: V3;
  lookFrom: V3;
  lookTo?: V3;
  fov?: number;
  shake?: number;
  far?: number;
}> = ({ dur, from, to, lookFrom, lookTo, fov = 40, shake = 0, far = 600 }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const t = interpolate(frame, [0, Math.max(1, dur)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: ease,
    });
    const p = lerp3(from, to, t);
    const l = lerp3(lookFrom, lookTo ?? lookFrom, t);
    const sx = shake * (Math.sin(frame * 0.9) * 0.6 + Math.sin(frame * 2.3) * 0.4);
    const sy = shake * (Math.cos(frame * 1.1) * 0.6 + Math.sin(frame * 1.9) * 0.4);
    camera.position.set(p[0] + sx, p[1] + sy, p[2]);
    camera.lookAt(l[0], l[1], l[2]);
    camera.fov = fov;
    camera.near = 0.05;
    camera.far = far;
    camera.updateProjectionMatrix();
  }, [frame, camera, dur, from, to, lookFrom, lookTo, fov, shake, far]);
  return null;
};

/** Warm low key light against cool blue-purple fill; shadows never black. */
export const Lights: React.FC<{
  bg: string;
  fog?: [string, number, number];
  sun?: number;
  keyPos?: V3;
  keyColor?: string;
  hemi?: number;
  sky?: string;
  ground?: string;
  shadowAt?: V3; // centre of the area where the key light casts real shadows
  shadowSize?: number; // half-size of that area in metres
}> = ({
  bg,
  fog,
  sun = 2.5,
  keyPos = [6, 4, 5],
  keyColor = "#FFB86B",
  hemi = 1.1,
  sky = "#9FB4FF",
  ground = "#6B4E3A",
  shadowAt,
  shadowSize = 6,
}) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  const n = new THREE.Vector3(...keyPos).normalize();
  const pos: V3 = shadowAt ? [shadowAt[0] + n.x * 40, shadowAt[1] + n.y * 40, shadowAt[2] + n.z * 40] : keyPos;
  return (
    <>
      <color attach="background" args={[bg]} />
      {fog ? <fog attach="fog" args={fog} /> : null}
      <hemisphereLight args={[sky, ground, hemi]} />
      <primitive object={target} position={shadowAt ?? [0, 0, 0]} />
      <directionalLight
        position={pos}
        intensity={sun}
        color={keyColor}
        target={target}
        castShadow={!!shadowAt}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-camera-near={1}
        shadow-camera-far={90}
      />
      <ambientLight intensity={0.15} color="#B8A8FF" />
    </>
  );
};

/** Holds rendering until the caption/diegetic font is ready, so canvas text draws in the right face. */
export const useFontReady = () => {
  const check = () => document.fonts.check(`40px ${FONT}`);
  const [ready, setReady] = useState(check);
  const { delayRender, continueRender } = useDelayRender();
  useLayoutEffect(() => {
    if (ready) return;
    const h = delayRender("font for canvas textures");
    document.fonts.load(`40px ${FONT}`).then(() => {
      setReady(true);
      continueRender(h);
    });
  }, [ready, delayRender, continueRender]);
  return ready;
};

/** A canvas texture redrawn whenever `deps` change (e.g. each frame for progressive writing). */
export const useCanvasTexture = (
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  deps: unknown[],
) => {
  const ready = useFontReady();
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [w, h]);
  useLayoutEffect(() => {
    const ctx = (tex.image as HTMLCanvasElement).getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    draw(ctx);
    tex.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tex, ready, ...deps]);
  return tex;
};

/** Repeating plank texture for floors and walls. */
export const usePlanks = (base: string, dark: string, rows = 8, repeat: [number, number] = [2, 2]) => {
  const tex = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(7);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      const rh = 512 / rows;
      for (let i = 0; i < rows; i++) {
        ctx.fillStyle = r() > 0.5 ? base : shade(base, -0.06 - r() * 0.05);
        ctx.fillRect(0, i * rh, 512, rh);
        ctx.fillStyle = dark;
        ctx.fillRect(0, i * rh, 512, 4);
        const x = 60 + r() * 380;
        ctx.fillRect(x, i * rh, 4, rh);
        ctx.globalAlpha = 0.18;
        for (let g = 0; g < 3; g++) ctx.fillRect(0, i * rh + 10 + r() * (rh - 20), 512, 1.5);
        ctx.globalAlpha = 1;
      }
    },
    [],
  );
  // only re-upload when the wrap mode really changes: an inline repeat array is new every frame, and a
  // per-frame re-upload under the headless GL sometimes samples a half-uploaded texture (grey flicker on decks)
  const [rx, ry] = repeat;
  useLayoutEffect(() => {
    if (tex.wrapS !== THREE.RepeatWrapping || tex.wrapT !== THREE.RepeatWrapping) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
    }
    tex.repeat.set(rx, ry);
  }, [tex, rx, ry]);
  return tex;
};

export const shade = (hex: string, amt: number) => {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return `#${c.getHexString()}`;
};

/** Floating dust motes (instanced, seeded, drift driven by frame). */
export const Dust: React.FC<{ count?: number; area?: V3; center?: V3; color?: string; size?: number }> = ({
  count = 120,
  area = [6, 3, 6],
  center = [0, 1.5, 0],
  color = "#FFE2B0",
  size = 0.012,
}) => {
  const frame = useCurrentFrame();
  const base = useMemo(() => {
    const r = rng(42);
    return new Array(count).fill(0).map(() => [r() - 0.5, r() - 0.5, r() - 0.5, r() * 6.28] as const);
  }, [count]);
  const geo = useMemo(() => new THREE.BufferGeometry(), []);
  useLayoutEffect(() => {
    const pos = new Float32Array(count * 3);
    base.forEach((b, i) => {
      pos[i * 3] = center[0] + b[0] * area[0] + Math.sin(frame * 0.01 + b[3]) * 0.1;
      pos[i * 3 + 1] = center[1] + b[1] * area[1] + Math.sin(frame * 0.013 + b[3] * 2) * 0.08;
      pos[i * 3 + 2] = center[2] + b[2] * area[2];
    });
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  }, [frame, base, geo, count, area, center]);
  return (
    <points geometry={geo}>
      <pointsMaterial color={color} size={size} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
    </points>
  );
};

/** A flat, unlit card with a canvas-drawn label (signs, chalk, painted marks). */
export const LabelCard: React.FC<{
  position: V3;
  rotation?: V3;
  size: [number, number];
  tex: THREE.Texture;
  opacity?: number;
}> = ({ position, rotation = [0, 0, 0], size, tex, opacity = 1 }) => (
  <mesh position={position} rotation={rotation}>
    <planeGeometry args={size} />
    <meshBasicMaterial map={tex} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
  </mesh>
);

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
