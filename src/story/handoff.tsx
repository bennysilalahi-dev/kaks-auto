import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useState } from "react";
import { Effect } from "postprocessing";
import { EXRLoader } from "three/examples/jsm/loaders/EXRLoader.js";
import { getInputProps, useDelayRender } from "remotion";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

/* ======================================================================== *
 *  Blender light hand-off (adapted from the Sen Yapardin 2.5D cartoon kit). *
 *  When the render is started with inputProps.handoff = "http://host:port", *
 *  every frame's set (meshes + lights + camera) is exported as .glb/.json  *
 *  so Blender Cycles can light it with real bounce light and soft shadows.  *
 * ======================================================================== */

const props = getInputProps() as { handoff?: string };
export const HANDOFF = props.handoff ?? "";

/* the glTF writer only takes pictures it can draw: turn raw-pixel textures into canvases once */
const drawable = (im: unknown) => im instanceof HTMLImageElement || im instanceof HTMLCanvasElement || (typeof ImageBitmap !== "undefined" && im instanceof ImageBitmap) || (typeof OffscreenCanvas !== "undefined" && im instanceof OffscreenCanvas);
const fixed = new Map<THREE.Texture, THREE.Texture | null>();
const fixTex = (t: THREE.Texture | null | undefined): THREE.Texture | null => {
  if (!t) return null;
  if (drawable(t.image)) return t;
  if (fixed.has(t)) return fixed.get(t)!;
  let out: THREE.Texture | null = null;
  const im = t.image as { data?: ArrayLike<number>; width?: number; height?: number } | undefined;
  if (im?.data && im.width && im.height && im.data.length >= im.width * im.height * 4) {
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const id = c.getContext("2d")!.createImageData(im.width, im.height);
    const src = im.data, f = src instanceof Float32Array ? 255 : 1;
    for (let i = 0; i < id.data.length; i++) id.data[i] = Math.max(0, Math.min(255, src[i] * f));
    c.getContext("2d")!.putImageData(id, 0, 0);
    out = new THREE.CanvasTexture(c); out.wrapS = t.wrapS; out.wrapT = t.wrapT; out.repeat.copy(t.repeat); out.offset.copy(t.offset); out.colorSpace = t.colorSpace; out.flipY = t.flipY;
  }
  fixed.set(t, out);
  return out;
};
const MAPS = ["map", "emissiveMap", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "alphaMap", "bumpMap"] as const;

export const Handoff: React.FC<{ frame: number }> = ({ frame }) => {
  const { scene, camera } = useThree();
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  useLayoutEffect(() => {
    if (!HANDOFF) return;
    const h = delayRender("blender handoff");
    const undo: (() => void)[] = [];
    const lights: Record<string, unknown>[] = [];
    const solid = new Map<THREE.Material, THREE.Material>();
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld(true);
    scene.traverse((o) => {
      const at = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
      const L = o as THREE.Light & { isHemisphereLight?: boolean; isPointLight?: boolean; isDirectionalLight?: boolean; isAmbientLight?: boolean; groundColor?: THREE.Color; decay?: number; target?: THREE.Object3D; distance?: number };
      if (L.isLight && o.visible && L.intensity > 0) {
        const l: Record<string, unknown> = { type: o.type, colour: L.color.toArray(), intensity: L.intensity, at: at.toArray() };
        if (L.isPointLight) { l.decay = L.decay; l.distance = L.distance; }
        if (L.isHemisphereLight) l.ground = L.groundColor!.toArray();
        if (L.isAmbientLight) { l.type = "HemisphereLight"; l.ground = L.color.toArray(); }
        if (L.isDirectionalLight) l.to = new THREE.Vector3().setFromMatrixPosition(L.target!.matrixWorld).toArray();
        lights.push(l);
      }
      const m = o as THREE.Mesh;
      if (!(m.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine)) return;
      const mt = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material & { color?: THREE.Color; map?: THREE.Texture | null; emissive?: THREE.Color; emissiveIntensity?: number; isShaderMaterial?: boolean; uniforms?: Record<string, { value: unknown }> };
      const hide = () => { if (o.visible) { o.visible = false; undo.push(() => { o.visible = true; }); } };
      // ink hulls (back faces), sprites, particles, see-through air: Blender would draw them as solid shells
      if (!m.isMesh || !mt || mt.side === THREE.BackSide || (mt.transparent && !mt.depthWrite) || (mt.transparent && (mt.opacity ?? 1) < 0.9 && !(mt as THREE.MeshStandardMaterial).alphaTest)) { hide(); return; }
      if (!(mt as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
        if (!solid.has(mt)) {
          let nm: THREE.Material;
          if (mt.isShaderMaterial) {
            // sky domes and sea shaders: the sky becomes the world colour, the sea a glossy dark-blue surface
            const big = (m.geometry.boundingSphere ?? (m.geometry.computeBoundingSphere(), m.geometry.boundingSphere))!.radius > 300;
            nm = big ? new THREE.MeshBasicMaterial({ visible: false }) : new THREE.MeshStandardMaterial({ color: "#1E5A78", roughness: 0.08, metalness: 0 });
          } else if ((mt as THREE.MeshBasicMaterial).isMeshBasicMaterial) {
            const c = mt.color ?? new THREE.Color(1, 1, 1);
            const s = Math.max(c.r, c.g, c.b, 1e-4);
            nm = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c.clone().multiplyScalar(1 / s), emissiveMap: mt.map ?? null, emissiveIntensity: s, roughness: 1, side: mt.side });
          } else {
            nm = new THREE.MeshStandardMaterial({ color: mt.color ?? new THREE.Color(0.7, 0.7, 0.7), map: mt.map ?? null, emissive: mt.emissive ?? new THREE.Color(0, 0, 0), emissiveIntensity: mt.emissiveIntensity ?? 0, roughness: 1, side: mt.side });
          }
          solid.set(mt, nm);
        }
        const nm = solid.get(mt)!;
        if (!nm.visible) { hide(); return; }
        const was = m.material;
        m.material = nm;
        undo.push(() => { m.material = was; });
      }
      // every texture slot must hold a drawable picture
      const cur = m.material as THREE.MeshStandardMaterial & Record<string, unknown>;
      for (const k of MAPS) {
        const t = cur[k] as THREE.Texture | null | undefined;
        if (t && !drawable(t.image)) { const nt = fixTex(t); cur[k] = nt; undo.push(() => { cur[k] = t; }); }
      }
    });
    const name = String(frame).padStart(4, "0");
    const cam = camera as THREE.PerspectiveCamera;
    new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, maxTextureSize: 1024 })
      .then(async (glb) => {
        undo.forEach((f) => f());
        await fetch(`${HANDOFF}/save/${name}.glb`, { method: "PUT", body: glb as ArrayBuffer });
        const bg = (scene.background as THREE.Color | null)?.isColor ? (scene.background as THREE.Color).toArray() : [0.62, 0.78, 0.92];
        await fetch(`${HANDOFF}/save/${name}.json`, { method: "PUT", body: JSON.stringify({ width: 1080, height: 1920, fov: cam.fov, matrix: cam.matrixWorld.toArray(), look: cam.getWorldDirection(new THREE.Vector3()).multiplyScalar(3).add(cam.position).toArray(), sky: bg, lights }) });
        continueRender(h);
      })
      .catch((e) => { undo.forEach((f) => f()); cancelRender(e); });
  }, [frame, scene, camera, delayRender, continueRender, cancelRender]);
  return null;
};

/* ------------------------------------------------------------------------ *
 *  Back from Blender: the frame's path-traced light (linear EXR, alpha 0    *
 *  where only sky was seen) replaces the browser's own lighting at the head *
 *  of the grade, so ink, haze, depth blur, bloom, LUT and captions stay.    *
 * ------------------------------------------------------------------------ */

const litProps = getInputProps() as { lit?: string; litGain?: number };
export const LIT = litProps.lit ?? "";
const GAIN = litProps.litGain ?? 1;

class LightSwapEffect extends Effect {
  constructor(tex: THREE.Texture | null) {
    super("LightSwap", /* glsl */ `
      uniform sampler2D tLight;
      uniform float uOn;
      uniform float uGain;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec4 L = texture2D(tLight, uv);
        outputColor = vec4(mix(inputColor.rgb, L.rgb * uGain, L.a * uOn), inputColor.a);
      }`, { uniforms: new Map<string, THREE.Uniform>([["tLight", new THREE.Uniform(tex)], ["uOn", new THREE.Uniform(tex ? 1 : 0)], ["uGain", new THREE.Uniform(GAIN)]]) });
  }
  setLight(tex: THREE.Texture | null) { this.uniforms.get("tLight")!.value = tex; this.uniforms.get("uOn")!.value = tex ? 1 : 0; this.uniforms.get("uGain")!.value = GAIN * ((tex?.userData.gain as number) ?? 1); }
}
export const LightSwap: React.FC<{ tex: THREE.Texture | null }> = ({ tex }) => {
  const fx = React.useMemo(() => new LightSwapEffect(tex), []); // eslint-disable-line react-hooks/exhaustive-deps
  fx.setLight(tex);
  return <primitive object={fx} dispose={null} />;
};

/** loads frame N's Blender light (delays the render until it is in) */
export const useBlenderLight = (frame: number): THREE.Texture | null => {
  const [tex, setTex] = useState<{ f: number; t: THREE.Texture } | null>(null);
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  useLayoutEffect(() => {
    if (!LIT || tex?.f === frame) return;
    const h = delayRender("blender light " + frame);
    new EXRLoader().loadAsync(`${LIT}/${String(frame).padStart(4, "0")}.exr`).then((t) => {
      t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.flipY = false; t.needsUpdate = true;
      // interiors come out of Blender much darker than the browser's fill-lit picture: lift dark frames toward a readable median
      const d = t.image.data as ArrayLike<number>, half = t.type === THREE.HalfFloatType;
      const v = (i: number) => (half ? THREE.DataUtils.fromHalfFloat(d[i] as number) : (d[i] as number));
      const lum: number[] = [];
      for (let i = 0; i < d.length; i += 4 * 23) if (v(i + 3) > 0.5) lum.push(0.2126 * v(i) + 0.7152 * v(i + 1) + 0.0722 * v(i + 2));
      lum.sort((a, b) => a - b);
      const med = lum.length ? lum[Math.floor(lum.length / 2)] : 0.05;
      t.userData.gain = Math.min(3, Math.max(1, 0.035 / Math.max(med, 1e-4)));
      setTex((old) => { old?.t.dispose(); return { f: frame, t }; });
      continueRender(h);
    }).catch((e) => cancelRender(e));
  }, [frame]); // eslint-disable-line react-hooks/exhaustive-deps
  return LIT && tex?.f === frame ? tex.t : null;
};
