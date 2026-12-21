import { useFrame, useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useDelayRender } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import type { V3 } from "../three/common";
import { Toon, type ToonProps } from "../toon/Toon";

/* ======================================================================== *
 *  2D-on-3D characters: the flat SVG Toon rig is rasterised every frame    *
 *  into a texture on a camera-facing card that stands in the 3D set, so    *
 *  the characters stay crisp hand-drawn cartoons while the camera flies    *
 *  around a fully lit 3D world (the look of the reference Short).          *
 * ======================================================================== */

const DEFS = `<defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#FFE680"/><stop offset="50%" stop-color="#E8B030"/><stop offset="100%" stop-color="#B07818"/></linearGradient></defs>`;
const imgCache = new Map<string, Promise<HTMLImageElement>>();
const loadSvg = (svg: string) => {
  const hit = imgCache.get(svg);
  if (hit) { imgCache.delete(svg); imgCache.set(svg, hit); return hit; }
  const p = new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("svg card failed to load"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
  imgCache.set(svg, p);
  if (imgCache.size > 160) imgCache.delete(imgCache.keys().next().value as string);
  return p;
};

/** reference look switches: real cast shadows from the card silhouette */
export const CARD_FX = { castShadow: false, blob: 1 };

export type CardProps = Omit<ToonProps, "x" | "y"> & {
  p: V3;
  /** metres per 300 rig units (1 = head centre at 1 m, hat top ~1.5 m) */
  size?: number;
  /** texture resolution (square), raise for close-ups */
  res?: number;
  /** "y" = turn round the vertical axis to the camera, "full" = face the camera completely (top-down shots), or a fixed yaw */
  face?: "y" | "full" | number;
  tint?: string;
  shadow?: boolean;
  shadowO?: number;
  /** painted light: 0 = flat sticker, 1 = full key/fill shading across the card */
  shade?: number;
  /** cool colour of the shadow side */
  shadeColor?: string;
  /** roll in the picture plane (radians, + = counter-clockwise): crawling / lying down */
  roll?: number;
};

export const Card: React.FC<CardProps> = ({ p, size = 1, res = 768, face = "y", tint = "#FFFFFF", shadow = true, shadowO = 0.4, shade = 0, shadeColor = "#7E8CB8", roll = 0, ...toon }) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${res}" height="${res}" viewBox="-300 -560 600 600">${DEFS}${renderToStaticMarkup(<Toon x={0} y={0} noGround {...toon} />)}</svg>`;
  const { canvas, tex } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = res;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return { canvas: c, tex: t };
  }, [res]);
  const m = useMemo(() => {
    const mm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, side: THREE.DoubleSide, toneMapped: false });
    // painted key/fill light: soft light from the top-left of the figure, cool shade bottom-right, darker feet
    mm.userData.u = { uShade: { value: 0 }, uShadeCol: { value: new THREE.Color("#7E8CB8") } };
    mm.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, mm.userData.u);
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uShade;\nuniform vec3 uShadeCol;")
        .replace("#include <map_fragment>", `#include <map_fragment>
          {
            vec2 q = vMapUv - vec2(0.36, 0.84);
            float d = clamp(length(q * vec2(1.25, 1.0)) / 0.95, 0.0, 1.0);
            float k = smoothstep(0.25, 1.0, d) * 0.55 + smoothstep(0.42, 0.0, vMapUv.y) * 0.25;
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uShadeCol, k * uShade);
            diffuseColor.rgb += vec3(1.0, 0.96, 0.88) * (1.0 - smoothstep(0.0, 0.45, d)) * 0.06 * uShade;
          }`);
    };
    return mm;
  }, [tex]);
  // the card casts a real shadow of its drawn silhouette (alpha-tested depth), like the reference's characters on the floor
  const depthMat = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5, side: THREE.DoubleSide }), [tex]);
  useLayoutEffect(() => { m.color.set(tint); m.userData.u.uShade.value = shade; m.userData.u.uShadeCol.value.set(shadeColor); }, [m, tint, shade, shadeColor]);
  const { advance } = useThree();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const drawn = useRef("");
  useLayoutEffect(() => {
    if (drawn.current === svg) return;
    const h = delayRender("Rasterising a 2D card");
    let alive = true;
    loadSvg(svg).then((img) => {
      if (!alive) { continueRender(h); return; }
      const ctx = canvas.getContext("2d")!;
      ctx.clearRect(0, 0, res, res);
      ctx.drawImage(img, 0, 0, res, res);
      tex.needsUpdate = true;
      drawn.current = svg;
      advance(performance.now());
      continueRender(h);
    }).catch((e) => cancelRender(e));
    return () => { alive = false; };
  }, [svg, canvas, tex, res, advance, delayRender, continueRender, cancelRender]);

  const g = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const camLocal = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const o = g.current;
    if (!o) return;
    if (face === "full") o.quaternion.copy(camera.quaternion);
    else if (face === "y") {
      // turn towards the camera in the card's own frame, so cards inside a rotated/rocking group (a boat) still face the lens
      const host = o.parent;
      if (host) { host.updateWorldMatrix(true, false); camLocal.copy(camera.position); host.worldToLocal(camLocal); o.rotation.set(0, Math.atan2(camLocal.x, camLocal.z), 0); }
      else o.rotation.set(0, Math.atan2(camera.position.x - p[0], camera.position.z - p[2]), 0);
    }
    else o.rotation.set(0, face, 0);
  });
  const k = size / 300;
  const hip = 112 * k, thick = 52 * k, sr = Math.abs(Math.sin(roll));
  return (
    <group position={[p[0], p[1] - (hip - thick) * sr, p[2]]}>
      {shadow && face !== "full" && (
        <mesh position={[0, 0.012 + (hip - thick) * sr, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1 + sr * 1.3, 1, 1]} renderOrder={1}>
          <planeGeometry args={[150 * k * 2, 90 * k * 2]} />
          <meshBasicMaterial map={softTex()} color="#000000" transparent opacity={shadowO * CARD_FX.blob} depthWrite={false} />
        </mesh>
      )}
      <group ref={g}>
        <group position={[0, hip, 0]} rotation={[0, 0, roll]}>
          <mesh position={[0, 260 * k - hip, 0]} material={m} renderOrder={2} castShadow={CARD_FX.castShadow && shadow} customDepthMaterial={depthMat}>
            <planeGeometry args={[600 * k, 600 * k]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
