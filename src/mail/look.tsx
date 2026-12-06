import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { useThree } from "@react-three/fiber";
import { ToneMappingMode } from "postprocessing";
import React, { useEffect, useLayoutEffect, useMemo } from "react";
import { continueRender, delayRender } from "remotion";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { FONT, rng, shade, useCanvasTexture, V3 } from "../three/common";

/* ------------------------------------------------------------------------ *
 *  "Warm diorama" look, after the reference: golden sun through big         *
 *  windows, glossy floors with soft reflections, light beams, bloom.        *
 * ------------------------------------------------------------------------ */

export const useRepeat = (tex: THREE.Texture, rx: number, ry: number) => {
  useLayoutEffect(() => {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }, [tex, rx, ry]);
  return tex;
};

/** Bloom + vignette + ACES (the composer renders linear, so tone mapping goes last). */
/** Remotion advances the canvas before the composer has its passes on the first
 *  frame of a mount; render once more after the composer is ready. */
export const Kick: React.FC = () => {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    const h = delayRender("post-fx first frame");
    const id = requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(h);
    });
    return () => {
      cancelAnimationFrame(id);
      continueRender(h);
    };
  }, [advance]);
  return null;
};

export const Post: React.FC<{ bloom?: number; threshold?: number; vignette?: number }> = ({ bloom = 0.55, threshold = 0.82, vignette = 0.42 }) => (
  <>
    <EffectComposer multisampling={4}>
      <Bloom intensity={bloom} luminanceThreshold={threshold} luminanceSmoothing={0.2} mipmapBlur />
      <Vignette offset={0.32} darkness={vignette} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
    <Kick />
  </>
);

/** Glossy floor: a planar mirror under a semi-opaque textured layer. */
export const GlossFloor: React.FC<{ w: number; d: number; position?: V3; map: THREE.Texture; gloss?: number; roughness?: number; color?: string }> = ({ w, d, position = [0, 0, 0], map, gloss = 0.22, roughness = 0.32, color = "#FFFFFF" }) => {
  const size = useThree((s) => s.size);
  const mirror = useMemo(() => {
    const r = new Reflector(new THREE.PlaneGeometry(w, d), {
      textureWidth: Math.round(size.width * 0.5),
      textureHeight: Math.round(size.height * 0.5),
      color: 0x808080,
      clipBias: 0.003,
    });
    r.rotation.x = -Math.PI / 2;
    return r;
  }, [w, d, size.width, size.height]);
  return (
    <group position={position}>
      <primitive object={mirror} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={map} color={color} roughness={roughness} transparent opacity={1 - gloss} depthWrite />
      </mesh>
    </group>
  );
};

/* -------------------------------- beams --------------------------------- */
let beamTex: THREE.Texture | null = null;
const beamAlpha = () => {
  if (beamTex) return beamTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#000");
  g.addColorStop(0.12, "#fff");
  g.addColorStop(0.7, "#888");
  g.addColorStop(1, "#000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const s = ctx.createLinearGradient(0, 0, 64, 0);
  s.addColorStop(0, "rgba(0,0,0,1)");
  s.addColorStop(0.25, "rgba(0,0,0,0)");
  s.addColorStop(0.75, "rgba(0,0,0,0)");
  s.addColorStop(1, "rgba(0,0,0,1)");
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, 64, 256);
  beamTex = new THREE.CanvasTexture(c);
  return beamTex;
};

/** A soft sun beam: starts at a window (from) and travels along dir for len metres. */
export const Beam: React.FC<{ from: V3; dir: V3; len?: number; w?: number; h?: number; color?: string; opacity?: number }> = ({ from, dir, len = 6, w = 1.2, h = 2.2, color = "#FFD9A0", opacity = 0.14 }) => {
  const { pos, quat } = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize();
    const p = new THREE.Vector3(...from).addScaledVector(d, len / 2);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    return { pos: p, quat: q };
  }, [from, dir, len]);
  const a = beamAlpha();
  return (
    <group position={pos} quaternion={quat}>
      {[0, Math.PI / 2].map((r) => (
        <mesh key={r} rotation={[0, r, 0]} scale={[r ? h : w, 1, 1]}>
          <planeGeometry args={[1, len]} />
          <meshBasicMaterial color={color} alphaMap={a} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------- textures ------------------------------- */
/** Cream marble tiles with grey veins and small navy diamond inserts. */
export const useMarble = (rx: number, ry: number, base = "#EADBC2", insert = "#24305E") => {
  const t = useCanvasTexture(
    1024,
    1024,
    (ctx) => {
      const r = rng(31);
      const T = 512;
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          ctx.fillStyle = shade(base, (r() - 0.5) * 0.05);
          ctx.fillRect(i * T, j * T, T, T);
          ctx.strokeStyle = "rgba(120,100,80,0.18)";
          for (let v = 0; v < 6; v++) {
            ctx.lineWidth = 1 + r() * 2.5;
            ctx.beginPath();
            let x = i * T + r() * T, y = j * T + r() * T;
            ctx.moveTo(x, y);
            for (let k = 0; k < 8; k++) {
              x += (r() - 0.4) * 70;
              y += (r() - 0.5) * 70;
              ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        }
      ctx.fillStyle = "rgba(90,70,50,0.45)";
      for (let k = 0; k <= 2; k++) {
        ctx.fillRect(k * T - 2, 0, 4, 1024);
        ctx.fillRect(0, k * T - 2, 1024, 4);
      }
      ctx.fillStyle = insert;
      for (let i = 0; i <= 2; i++)
        for (let j = 0; j <= 2; j++) {
          ctx.save();
          ctx.translate(i * T, j * T);
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-34, -34, 68, 68);
          ctx.strokeStyle = "#C9A24A";
          ctx.lineWidth = 6;
          ctx.strokeRect(-34, -34, 68, 68);
          ctx.restore();
        }
    },
    [base, insert],
  );
  return useRepeat(t, rx, ry);
};

/** Navy carpet with gold four-petal flowers. */
export const useCarpet = (rx: number, ry: number, base = "#1F2C66", gold = "#D9A63A") => {
  const t = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(8);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 6000; i++) {
        ctx.fillStyle = r() > 0.5 ? "#000" : "#6A7AC0";
        ctx.fillRect(r() * 512, r() * 512, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = gold;
      const flower = (x: number, y: number, s: number) => {
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.5, s * 0.26, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(x, y, s * 0.18, 0, Math.PI * 2);
        ctx.fillStyle = "#B8342E";
        ctx.fill();
        ctx.fillStyle = gold;
      };
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) flower(128 + i * 256, 128 + j * 256, 44);
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2; j++) {
          ctx.beginPath();
          ctx.arc(256 * i, 256 * j, 7, 0, Math.PI * 2);
          ctx.fill();
        }
    },
    [base, gold],
  );
  return useRepeat(t, rx, ry);
};

/** Dark wood wainscot with raised panels. */
export const usePanels = (rx: number, ry = 1, base = "#7A4426") => {
  const t = useCanvasTexture(
    512,
    256,
    (ctx) => {
      const r = rng(17);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 256);
      ctx.globalAlpha = 0.18;
      for (let y = 0; y < 256; y += 3) {
        ctx.fillStyle = r() > 0.5 ? "#000" : "#E8B080";
        ctx.fillRect(0, y, 512, 1 + r() * 2);
      }
      ctx.globalAlpha = 1;
      for (let k = 0; k < 2; k++) {
        const x = 24 + k * 256, w = 208, y = 40, h = 176;
        const g = ctx.createLinearGradient(x, y, x + w, y + h);
        g.addColorStop(0, shade(base, 0.22));
        g.addColorStop(1, shade(base, -0.3));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = shade(base, 0.04);
        ctx.fillRect(x + 12, y + 12, w - 24, h - 24);
      }
      ctx.fillStyle = shade(base, -0.35);
      ctx.fillRect(0, 0, 512, 14);
      ctx.fillRect(0, 242, 512, 14);
    },
    [base],
  );
  return useRepeat(t, rx, ry);
};

/** Warm plaster with soft mottling. */
export const usePlaster = (rx: number, ry: number, base = "#B9693E") => {
  const t = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(23);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 70; i++) {
        const x = r() * 512, y = r() * 512;
        const g = ctx.createRadialGradient(x, y, 2, x, y, 40 + r() * 90);
        g.addColorStop(0, r() > 0.5 ? "rgba(255,220,180,0.10)" : "rgba(60,20,0,0.10)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
      }
    },
    [base],
  );
  return useRepeat(t, rx, ry);
};

/** Speckled ground (sidewalk, dirt road, grass). */
export const useSpeckle = (base: string, specks: string[], seed: number, rx: number, ry: number, grid?: number) => {
  const t = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(seed);
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 6000; i++) {
        ctx.fillStyle = specks[Math.floor(r() * specks.length)];
        ctx.globalAlpha = 0.2 + r() * 0.4;
        const s = 1 + r() * 2.5;
        ctx.fillRect(r() * 512, r() * 512, s, s);
      }
      ctx.globalAlpha = 1;
      if (grid) {
        ctx.strokeStyle = "rgba(80,70,60,0.35)";
        ctx.lineWidth = 3;
        for (let k = 0; k <= grid; k++) {
          ctx.beginPath();
          ctx.moveTo((k * 512) / grid, 0);
          ctx.lineTo((k * 512) / grid, 512);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, (k * 512) / grid);
          ctx.lineTo(512, (k * 512) / grid);
          ctx.stroke();
        }
      }
    },
    [base, seed, grid],
  );
  return useRepeat(t, rx, ry);
};

/** Text plaque texture (signs, lettering on glass). */
export const useText = (lines: string[], w: number, h: number, bg: string | null, fg: string, size: number, opts?: { border?: string; font?: string }) =>
  useCanvasTexture(
    w,
    h,
    (ctx) => {
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
      } else ctx.clearRect(0, 0, w, h);
      if (opts?.border) {
        ctx.strokeStyle = opts.border;
        ctx.lineWidth = Math.max(6, h * 0.05);
        ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, w - ctx.lineWidth * 2, h - ctx.lineWidth * 2);
      }
      ctx.fillStyle = fg;
      ctx.font = `${size}px ${opts?.font ?? FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lh = size * 1.1;
      lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh + size * 0.05));
    },
    [lines.join("|"), w, h, bg, fg, size, opts?.border],
  );
