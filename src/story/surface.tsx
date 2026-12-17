import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import type { V3 } from "../three/common";

/* ======================================================================== *
 *  Reference look, part 1: surfaces and air.                               *
 *  - SurfaceDetail: patches every lit material in the scene with a         *
 *    world-space procedural texture (albedo variation + bump), so flat      *
 *    low-poly colours read as sand, stone, bark and planks without UVs.    *
 *  - Atmos: drifting dust motes and soft light shafts around the action.   *
 * ======================================================================== */

const NOISE = /* glsl */ `
varying vec3 vSurfW;
uniform float uSurf;
uniform float uBump;
float sHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float sNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(sHash(i), sHash(i + vec3(1, 0, 0)), f.x), mix(sHash(i + vec3(0, 1, 0)), sHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(sHash(i + vec3(0, 0, 1)), sHash(i + vec3(1, 0, 1)), f.x), mix(sHash(i + vec3(0, 1, 1)), sHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

type Mat = THREE.MeshStandardMaterial & { userData: { surf?: boolean } };
const patch = (m: Mat) => {
  if (m.userData.surf || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
  m.userData.surf = true;
  // water, glass, polished metal stay clean; rough natural materials get the most grain
  if (m.roughness < 0.3 || m.transparent) return;
  const k = m.metalness > 0.5 ? 0.35 : m.roughness >= 0.85 ? 1 : 0.7;
  const prev = m.onBeforeCompile.bind(m);
  const prevKey = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (sh, r) => {
    prev(sh, r);
    sh.uniforms.uSurf = { value: k };
    sh.uniforms.uBump = { value: 1.6 * k };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSurfW;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        #ifdef USE_INSTANCING
          vSurfW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #else
          vSurfW = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + NOISE)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float sBig = sNoise(vSurfW * 0.42);
        float sMid = sNoise(vSurfW * 2.3);
        float sFine = sNoise(vSurfW * 9.0);
        float sH = sMid * 0.65 + sFine * 0.35;
        diffuseColor.rgb *= 1.0 + uSurf * ((sBig - 0.5) * 0.26 + (sMid - 0.5) * 0.16 + (sFine - 0.5) * 0.1);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {
          vec3 sx = normalize(dFdx(-vViewPosition)), sy = normalize(dFdy(-vViewPosition));
          vec2 dh = vec2(dFdx(sH), dFdy(sH)) * uBump;
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - grad);
        }`);
  };
  m.customProgramCacheKey = () => prevKey() + "|surf";
  m.needsUpdate = true;
};

/** walks the scene once per shot and gives every lit material the procedural surface */
export const SurfaceDetail: React.FC = () => {
  const { scene } = useThree();
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const mm = (o as THREE.Mesh).material;
      if (!mm) return;
      (Array.isArray(mm) ? mm : [mm]).forEach((x) => patch(x as Mat));
    });
  });
  return null;
};

/* ------------------------------- air ------------------------------- */
const r1 = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
/** dust motes floating in the light + a few soft light shafts behind the action */
export const Atmos: React.FC<{ at: V3; color?: string; dust?: number; shafts?: number; night?: boolean }> = ({ at, color = "#FFE6B0", dust = 70, shafts = 3, night = false }) => {
  const f = useCurrentFrame();
  const motes = useMemo(() => Array.from({ length: dust }, (_, i) => ({ x: (r1(i, 1) - 0.5) * 6, y: 0.15 + r1(i, 2) * 2.0, z: (r1(i, 3) - 0.5) * 6, s: 0.012 + r1(i, 4) * 0.02, ph: r1(i, 5) * 6.28 })), [dust]);
  const tex = softTex();
  return (
    <group position={at}>
      {motes.map((m, i) => (
        <sprite key={i} position={[m.x + Math.sin(f * 0.013 + m.ph) * 0.35, m.y + ((f * 0.0035 + m.ph) % 1) * 0.4, m.z + Math.cos(f * 0.011 + m.ph) * 0.3]} scale={[m.s, m.s, 1]}>
          <spriteMaterial map={tex} color={color} transparent opacity={night ? 0.25 : 0.45} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      ))}
      {!night && Array.from({ length: shafts }, (_, i) => (
        <sprite key={`s${i}`} position={[-2.6 + i * 2.4, 2.6, -2.6 - i * 0.9]} scale={[1.1 + r1(i, 9) * 0.8, 9, 1]}>
          <spriteMaterial map={tex} color={color} transparent opacity={0.075 + 0.02 * Math.sin(f * 0.02 + i)} depthWrite={false} blending={THREE.AdditiveBlending} rotation={0.42} />
        </sprite>
      ))}
    </group>
  );
};

/* ------------------------------- light ------------------------------- */
const WARM = new THREE.Color("#FFD6A0");
/** reference contrast: a stronger, warmer key with softer shadow edges and less flat fill (deep warm shadows) */
export const LightRig: React.FC<{ keyMul?: number; fill?: number }> = ({ keyMul: kMul = 1.35, fill = 0.68 }) => {
  const { scene } = useThree();
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const L = o as THREE.Light & { isDirectionalLight?: boolean; isHemisphereLight?: boolean; isAmbientLight?: boolean; shadow?: THREE.LightShadow };
      if (!L.isLight || L.userData.rig) return;
      L.userData.rig = true;
      if (L.isDirectionalLight) {
        L.intensity *= kMul;
        L.color.lerp(WARM, 0.22);
        if (L.shadow) { L.shadow.radius = 2.5; L.shadow.bias = Math.min(L.shadow.bias, -0.0004); L.shadow.normalBias = Math.max(L.shadow.normalBias, 0.02); }
      } else if (L.isHemisphereLight || L.isAmbientLight) L.intensity *= fill;
    });
  });
  return null;
};
