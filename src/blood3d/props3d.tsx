import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { useStudioEnv } from "../three/Medal3D";
import { inkBack, INK3, mat, V3 } from "./rig";

/* ======================================================================== *
 *  3D story props: St Edward's Crown (squashable), the Sovereign's Orb, the *
 *  Sceptre with the Cross (sawable), mallet, file-saw, purse, pardon,       *
 *  halberd, seal stamp, coins. Hand props grip at the origin and extend     *
 *  along +Y unless noted.                                                    *
 * ======================================================================== */

const useGold = () => {
  const env = useStudioEnv();
  return useMemo(() => new THREE.MeshStandardMaterial({ color: "#F0BC3C", metalness: 0.92, roughness: 0.22, envMap: env, envMapIntensity: 1.5, emissive: "#6A4208", emissiveIntensity: 0.35 }), [env]);
};
const useGems = () => {
  const env = useStudioEnv();
  return useMemo(
    () => ["#D8142A", "#1E4ED8", "#16A050", "#E8E4F4"].map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.06, metalness: 0.1, envMap: env, envMapIntensity: 1.4, emissive: c, emissiveIntensity: i === 3 ? 0.1 : 0.45 })),
    [env],
  );
};

/** St Edward's Crown (~0.32 m wide), origin at the bottom of the band. flat 0..1 = squashed by the mallet */
export const CrownSE: React.FC<{ s?: number; flat?: number }> = ({ s = 1, flat = 0 }) => {
  const gold = useGold();
  const gems = useGems();
  const sy = 1 - flat * 0.78, sx = 1 + flat * 0.4;
  const R = 0.15;
  const arch = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * R * 0.98, 0.06 + Math.sin(a) * 0.14 - Math.pow(Math.sin(a), 8) * 0.025, 0)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 8, false);
  }, []);
  return (
    <group scale={[s * sx, s * sy, s * sx]}>
      {/* purple cap + ermine */}
      <mesh position={[0, 0.05, 0]} scale={[1, 0.95, 1]} material={mat("#5A1A78", { rough: 0.9 })} castShadow><sphereGeometry args={[R * 0.93, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0.0, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#FBF8F0", { rough: 0.95 })} castShadow><torusGeometry args={[R * 1.0, 0.026, 12, 40]} /></mesh>
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * R * 1.12, 0.01, Math.cos(a) * R * 1.12]} material={mat(INK3)}><sphereGeometry args={[0.006, 6, 4]} /></mesh>; })}
      {/* band */}
      <mesh position={[0, 0.04, 0]} material={gold} castShadow><cylinderGeometry args={[R * 1.0, R * 1.0, 0.05, 40, 1, true]} /></mesh>
      <mesh position={[0, 0.04, 0]} material={inkBack} scale={[1.04, 1.1, 1.04]}><cylinderGeometry args={[R, R, 0.05, 32, 1, true]} /></mesh>
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * R * 1.01, 0.04, Math.cos(a) * R * 1.01]} material={gems[i % 3]}><sphereGeometry args={[0.014, 10, 8]} /></mesh>; })}
      {/* crosses pattée and fleurs on the rim */}
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return <group key={i} position={[Math.sin(a) * R, 0.085, Math.cos(a) * R]} rotation={[0, a, 0]}>
        {i % 2 === 0 ? <mesh material={gold} castShadow><boxGeometry args={[0.045, 0.05, 0.012]} /></mesh> : <mesh material={gold} castShadow scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.02, 10, 8]} /></mesh>}
        {i % 2 === 0 && <mesh position={[0, 0, 0.008]} material={gems[(i / 2) % 3]}><sphereGeometry args={[0.009, 8, 6]} /></mesh>}
      </group>; })}
      {/* two crossing arches with pearls */}
      {[0, Math.PI / 2].map((ry) => <mesh key={ry} geometry={arch} material={gold} rotation={[0, ry, 0]} castShadow />)}
      {[0, 1, 2, 3].map((k) => [0.35, 0.65].map((q) => { const a = q * Math.PI, ry = (k * Math.PI) / 2; const r = Math.cos(a) * R * 0.98; return <mesh key={`${k}${q}`} position={[Math.cos(ry) * r * (k < 2 ? 1 : 1), 0.06 + Math.sin(a) * 0.14 + 0.012, Math.sin(ry) * r]} material={mat("#FBF6EC", { rough: 0.25 })}><sphereGeometry args={[0.009, 8, 6]} /></mesh>; }))}
      {/* monde + cross */}
      <mesh position={[0, 0.215, 0]} material={gold} castShadow><sphereGeometry args={[0.028, 20, 14]} /></mesh>
      <mesh position={[0, 0.27, 0]} material={gold}><boxGeometry args={[0.014, 0.07, 0.014]} /></mesh>
      <mesh position={[0, 0.278, 0]} material={gold}><boxGeometry args={[0.05, 0.014, 0.014]} /></mesh>
    </group>
  );
};

/** Sovereign's Orb (radius ~0.075), origin at the centre */
export const Orb3: React.FC<{ s?: number }> = ({ s = 1 }) => {
  const gold = useGold();
  const gems = useGems();
  return (
    <group scale={s}>
      <mesh material={gold} castShadow><sphereGeometry args={[0.075, 32, 24]} /></mesh>
      <mesh material={inkBack} scale={1.06}><sphereGeometry args={[0.075, 20, 14]} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={gold}><torusGeometry args={[0.076, 0.008, 8, 40]} /></mesh>
      <mesh rotation={[0, 0, 0]} material={gold}><torusGeometry args={[0.076, 0.008, 8, 40, Math.PI]} /></mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI * 2; return <mesh key={i} position={[Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08]} material={gems[i % 3]}><sphereGeometry args={[0.009, 8, 6]} /></mesh>; })}
      <mesh position={[0, 0.095, 0]} material={gems[3]}><octahedronGeometry args={[0.016]} /></mesh>
      <mesh position={[0, 0.13, 0]} material={gold}><boxGeometry args={[0.012, 0.055, 0.012]} /></mesh>
      <mesh position={[0, 0.137, 0]} material={gold}><boxGeometry args={[0.04, 0.012, 0.012]} /></mesh>
    </group>
  );
};

/** Sceptre with the Cross (~0.9 m), origin at the middle (the cut). cut = gap between the halves */
export const Sceptre3: React.FC<{ s?: number; gap?: number; tilt?: number }> = ({ s = 1, gap = 0, tilt = 0 }) => {
  const gold = useGold();
  const gems = useGems();
  return (
    <group scale={s}>
      <group position={[0, gap / 2, 0]} rotation={[0, 0, tilt]}>
        <mesh position={[0, 0.2, 0]} material={gold} castShadow><cylinderGeometry args={[0.009, 0.009, 0.4, 12]} /></mesh>
        <mesh position={[0, 0.12, 0]} material={gold}><sphereGeometry args={[0.018, 12, 8]} /></mesh>
        <mesh position={[0, 0.4, 0]} material={gold} scale={[1, 1.4, 1]}><sphereGeometry args={[0.03, 16, 12]} /></mesh>
        <mesh position={[0, 0.45, 0]} material={gems[3]} scale={[1, 1.4, 1]}><octahedronGeometry args={[0.032]} /></mesh>
        <mesh position={[0, 0.5, 0]} material={gold}><sphereGeometry args={[0.016, 12, 8]} /></mesh>
        <mesh position={[0, 0.535, 0]} material={gold}><boxGeometry args={[0.01, 0.05, 0.01]} /></mesh>
        <mesh position={[0, 0.54, 0]} material={gold}><boxGeometry args={[0.034, 0.01, 0.01]} /></mesh>
      </group>
      <group position={[0, -gap / 2, 0]} rotation={[0, 0, -tilt]}>
        <mesh position={[0, -0.2, 0]} material={gold} castShadow><cylinderGeometry args={[0.009, 0.009, 0.4, 12]} /></mesh>
        <mesh position={[0, -0.16, 0]} material={gold}><sphereGeometry args={[0.018, 12, 8]} /></mesh>
        <mesh position={[0, -0.41, 0]} material={gold}><sphereGeometry args={[0.02, 12, 8]} /></mesh>
        <mesh position={[0, -0.1, 0]} material={gems[0]}><sphereGeometry args={[0.012, 8, 6]} /></mesh>
      </group>
    </group>
  );
};

export const Mallet3: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, 0.16, 0]} material={mat("#B07A44", { rough: 0.8 })} castShadow><cylinderGeometry args={[0.016, 0.018, 0.4, 10]} /></mesh>
    <group position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]}>
      <mesh material={mat("#8A5A30", { rough: 0.8 })} castShadow><cylinderGeometry args={[0.065, 0.065, 0.2, 18]} /></mesh>
      <mesh material={inkBack} scale={[1.08, 1.04, 1.08]}><cylinderGeometry args={[0.065, 0.065, 0.2, 18]} /></mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[0, sd * 0.09, 0]} material={mat("#3A3A40", { metal: 0.6, rough: 0.4 })}><cylinderGeometry args={[0.068, 0.068, 0.02, 18]} /></mesh>)}
    </group>
  </group>
);
export const Saw3: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, 0.0, 0]} material={mat("#8A5A30")} castShadow><boxGeometry args={[0.04, 0.1, 0.03]} /></mesh>
    <mesh position={[0, 0.22, 0]} material={mat("#C8D0D8", { metal: 0.8, rough: 0.3 })} castShadow><boxGeometry args={[0.035, 0.34, 0.004]} /></mesh>
    {Array.from({ length: 14 }, (_, i) => <mesh key={i} position={[0.02, 0.07 + i * 0.022, 0]} rotation={[0, 0, Math.PI / 4]} material={mat("#A8B0B8", { metal: 0.8, rough: 0.3 })}><boxGeometry args={[0.012, 0.012, 0.004]} /></mesh>)}
  </group>
);
export const Halberd3: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, 0.3, 0]} material={mat("#7A5230", { rough: 0.8 })} castShadow><cylinderGeometry args={[0.014, 0.014, 1.9, 8]} /></mesh>
    <group position={[0, 1.28, 0]}>
      <mesh position={[0, 0.1, 0]} material={mat("#D8DEE6", { metal: 0.85, rough: 0.3 })} castShadow><coneGeometry args={[0.025, 0.2, 4]} /></mesh>
      <mesh position={[0.08, -0.04, 0]} rotation={[0, 0, -0.2]} material={mat("#D8DEE6", { metal: 0.85, rough: 0.3 })} castShadow scale={[1, 1, 0.15]}><cylinderGeometry args={[0.09, 0.05, 0.16, 3]} /></mesh>
      <mesh position={[-0.05, -0.02, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#D8DEE6", { metal: 0.85, rough: 0.3 })} scale={[1, 1, 0.2]}><coneGeometry args={[0.03, 0.09, 4]} /></mesh>
      <mesh position={[0, -0.14, 0]} material={mat("#C8202A")}><cylinderGeometry args={[0.022, 0.022, 0.06, 8]} /></mesh>
    </group>
  </group>
);
/** purse of coins; origin at the drawstring (hangs down) */
export const Pouch3: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, -0.11, 0]} scale={[1, 0.9, 0.85]} material={mat("#B0783A", { rough: 0.9 })} castShadow><sphereGeometry args={[0.1, 20, 16]} /></mesh>
    <mesh position={[0, -0.11, 0]} scale={[1.06, 0.95, 0.9]} material={inkBack}><sphereGeometry args={[0.1, 16, 12]} /></mesh>
    <mesh position={[0, -0.02, 0]} material={mat("#9A6630", { rough: 0.9 })}><cylinderGeometry args={[0.03, 0.05, 0.05, 12]} /></mesh>
    <mesh position={[0, -0.025, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#E8C048")}><torusGeometry args={[0.04, 0.007, 6, 16]} /></mesh>
    {[[-0.02, 0.01], [0.015, 0.015], [0.0, 0.025]].map(([x, y], i) => <mesh key={i} position={[x, y, 0]} rotation={[0.4 * i, 0, 0.3]} material={mat("#F0BC3C", { metal: 0.85, rough: 0.25 })}><cylinderGeometry args={[0.018, 0.018, 0.005, 16]} /></mesh>)}
  </group>
);
export const Coin3: React.FC<{ p: V3; spin: number; s?: number }> = ({ p, spin, s = 1 }) => (
  <mesh position={p} rotation={[Math.PI / 2, spin, spin * 0.3]} scale={s} material={mat("#F0BC3C", { metal: 0.85, rough: 0.25, emissive: "#6A4208", ei: 0.4 })}>
    <cylinderGeometry args={[0.03, 0.03, 0.006, 18]} />
  </mesh>
);
export const Stamp3: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, 0.0, 0]} material={mat("#6A4424")} castShadow><sphereGeometry args={[0.03, 12, 10]} /></mesh>
    <mesh position={[0, 0.07, 0]} material={mat("#8A5A30")} castShadow><cylinderGeometry args={[0.012, 0.016, 0.12, 10]} /></mesh>
    <mesh position={[0, 0.14, 0]} material={mat("#E0B040", { metal: 0.8, rough: 0.3 })} castShadow><cylinderGeometry args={[0.05, 0.05, 0.03, 20]} /></mesh>
  </group>
);

/** pardon document lying flat (0.5 x 0.36), with the red seal appearing at `stamped` (0..1) */
export const Pardon3: React.FC<{ stamped?: number }> = ({ stamped = 0 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024; c.height = 740;
    const x = c.getContext("2d")!;
    x.fillStyle = "#F4E8C8"; x.fillRect(0, 0, 1024, 740);
    x.strokeStyle = "#8A6A3A"; x.lineWidth = 10; x.strokeRect(24, 24, 976, 692);
    x.fillStyle = "#3A2A1A"; x.textAlign = "center";
    x.font = "italic bold 96px Georgia"; x.fillText("Royal Pardon", 512, 150);
    x.font = "italic 40px Georgia";
    ["Charles the Second, by the Grace of God,", "King of England, Scotland, France", "and Ireland, doth hereby pardon", "Colonel Thomas Blood of all treasons..."].forEach((l, i) => x.fillText(l, 512, 250 + i * 64));
    x.font = "italic bold 56px Georgia"; x.fillText("Charles R", 740, 640);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[0.5, 0.36]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
      {stamped > 0 && (
        <group position={[-0.14, 0.006, 0.1]} scale={stamped}>
          <mesh material={mat("#B8141E", { rough: 0.5 })}><cylinderGeometry args={[0.05, 0.052, 0.012, 24]} /></mesh>
          <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat("#7A0A10", { rough: 0.5 })}><ringGeometry args={[0.03, 0.036, 24]} /></mesh>
        </group>
      )}
    </group>
  );
};

/** glittering sparkle sprites around a point (looping twinkles) */
export const Sparkles3: React.FC<{ at: V3; r?: number; n?: number; size?: number; seed?: number }> = ({ at, r = 0.3, n = 8, size = 0.06, seed = 1 }) => {
  const f = useCurrentFrame();
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const x = c.getContext("2d")!;
    const g = x.createRadialGradient(64, 64, 2, 64, 64, 30);
    g.addColorStop(0, "rgba(255,255,240,1)"); g.addColorStop(1, "rgba(255,230,150,0)");
    x.fillStyle = g; x.beginPath(); x.arc(64, 64, 30, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#FFFFF0";
    x.beginPath(); x.moveTo(64, 0); x.quadraticCurveTo(68, 60, 128, 64); x.quadraticCurveTo(68, 68, 64, 128); x.quadraticCurveTo(60, 68, 0, 64); x.quadraticCurveTo(60, 60, 64, 0); x.fill();
    return new THREE.CanvasTexture(c);
  }, []);
  const pts = useMemo(() => { let a = seed * 9301 + 49297; const rnd = () => ((a = (a * 9301 + 49297) % 233280) / 233280); return Array.from({ length: n }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, rnd()]); }, [n, seed]);
  return (
    <group position={at}>
      {pts.map(([x, y, z, ph], i) => {
        const t = (f * 0.045 + ph) % 1;
        const k = Math.sin(t * Math.PI);
        return (
          <sprite key={i} position={[x * r, y * r, z * r]} scale={[size * k, size * k, 1]}>
            <spriteMaterial map={tex} transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
          </sprite>
        );
      })}
    </group>
  );
};
