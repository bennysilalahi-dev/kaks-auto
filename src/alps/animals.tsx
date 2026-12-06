import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng, V3 } from "../three/common";

/* ======================================================================== *
 *  Alpine predators, v2: brown bear and grey wolf.                          *
 *  Bodies, heads and limbs are smooth lofted surfaces (stations of elliptic *
 *  cross-sections along a spine), clothed in shell fur: stacked offset      *
 *  copies with a strand alpha map that thin out toward the tips, darker at  *
 *  the roots and lighter at the tips, sagging slightly under gravity.       *
 *  Every limb is a jointed group driven by the frame. Animals face +x.      *
 * ======================================================================== */

type Station = [number, number, number, number]; // along, centre offset, half-width, half-height

/** lofted tube along x (axis "x") or down y (axis "y"); sections are ellipses with a flattened underside */
const loft = (st: Station[], axis: "x" | "y", seg = 22, belly = 0.12) => {
  const S = 6, rows: Station[] = [];
  for (let i = 0; i < st.length - 1; i++) for (let k = 0; k < S; k++) {
    const t = k / S, e = (1 - Math.cos(Math.PI * t)) / 2;
    const a = st[i], b = st[i + 1];
    rows.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e]);
  }
  rows.push(st[st.length - 1]);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  rows.forEach(([s, c, w, h], i) => {
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      let u = Math.cos(th), v = Math.sin(th);
      if (v < 0) v *= 1 - belly;
      if (axis === "x") pos.push(s, c + v * h, u * w);
      else pos.push(c + v * h, s, u * w); // legs: "along" is y, "offset/height" is x (front-back)
      uv.push(i / (rows.length - 1), j / seg);
    }
  });
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    if (axis === "x") idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** fur colour map: dark back -> light belly across v, slight banding along u */
const furColor = (back: string, belly: string, seed: number, snout?: string) => {
  const c = document.createElement("canvas");
  c.width = 256; c.height = 128;
  const ctx = c.getContext("2d")!;
  const b0 = new THREE.Color(back), b1 = new THREE.Color(belly), col = new THREE.Color();
  for (let y = 0; y < 128; y++) {
    const th = (1 - y / 128) * Math.PI * 2;
    const k = Math.max(0, -Math.sin(th)) ** 0.8;
    col.copy(b0).lerp(b1, k);
    ctx.fillStyle = col.getStyle(); ctx.fillRect(0, y, 256, 1);
  }
  if (snout) {
    const gr = ctx.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.55, "rgba(0,0,0,0)"); gr.addColorStop(0.8, snout); gr.addColorStop(1, snout);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 128);
  }
  const r = rng(seed);
  for (let i = 0; i < 2600; i++) { const v = 0.75 + r() * 0.5; ctx.fillStyle = `rgba(${v > 1 ? 255 : 0},${v > 1 ? 255 : 0},${v > 1 ? 255 : 0},${Math.abs(v - 1) * 0.25})`; ctx.fillRect(r() * 256, r() * 128, 2, 4); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
let strandTex: THREE.CanvasTexture | null = null;
const strands = () => {
  if (strandTex) return strandTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000"; ctx.fillRect(0, 0, 256, 256);
  const r = rng(99);
  for (let i = 0; i < 9000; i++) { const v = Math.floor(80 + r() * 175); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(Math.floor(r() * 256), Math.floor(r() * 256), 2, 2); }
  strandTex = new THREE.CanvasTexture(c);
  strandTex.wrapS = strandTex.wrapT = THREE.RepeatWrapping;
  strandTex.repeat.set(10, 5);
  return strandTex;
};

/** a lofted part with shell fur */
const Furry: React.FC<{ geo: THREE.BufferGeometry; map: THREE.Texture; len: number; layers?: number; tip?: string }> = ({ geo, map, len, layers = 9, tip = "#FFFFFF" }) => {
  const shells = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    const p = geo.attributes.position, n = geo.attributes.normal;
    for (let k = 1; k <= layers; k++) {
      const f = k / layers;
      const g = geo.clone();
      const q = g.attributes.position;
      for (let i = 0; i < p.count; i++) q.setXYZ(i, p.getX(i) + n.getX(i) * len * f, p.getY(i) + n.getY(i) * len * f - len * 0.35 * f * f, p.getZ(i) + n.getZ(i) * len * f);
      out.push(g);
    }
    return out;
  }, [geo, len, layers]);
  const mats = useMemo(() => shells.map((_, k) => {
    const f = (k + 1) / layers;
    return new THREE.MeshStandardMaterial({ map, alphaMap: strands(), alphaTest: 0.25 + 0.6 * f, color: new THREE.Color("#FFFFFF").multiplyScalar(0.72 + 0.28 * f).lerp(new THREE.Color(tip), f * 0.35), roughness: 1 });
  }), [shells, map, layers, tip]);
  return (
    <>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial map={map} color="#B8B8B8" roughness={1} />
      </mesh>
      {shells.map((g, k) => <mesh key={k} geometry={g} material={mats[k]} />)}
    </>
  );
};

/** two-segment lofted leg; a = swing at the shoulder/hip, b = knee/elbow bend */
const Leg2: React.FC<{ at: V3; upper: THREE.BufferGeometry; lower: THREE.BufferGeometry; up: number; a: number; b: number; map: THREE.Texture; fur: number; paw: string; claws?: boolean; pawLen: number }> = ({ at, upper, lower, up, a, b, map, fur, paw, claws, pawLen }) => (
  <group position={at} rotation={[0, 0, a]}>
    <Furry geo={upper} map={map} len={fur} layers={8} />
    <group position={[0, -up, 0]} rotation={[0, 0, b]}>
      <Furry geo={lower} map={map} len={fur * 0.8} layers={6} />
      {claws
        ? [-1.5, -0.5, 0.5, 1.5].map((k) => (
            <mesh key={k} position={[pawLen * 0.9, -lowerLen(lower) - 0.01, k * pawLen * 0.22]} rotation={[0, 0, -Math.PI / 2 - 0.5]}>
              <coneGeometry args={[pawLen * 0.06, pawLen * 0.5, 6]} />
              <meshStandardMaterial color={paw} roughness={0.35} />
            </mesh>
          ))
        : null}
    </group>
  </group>
);
const lowerLen = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); return -g.boundingBox!.min.y; };

/* ================================== BEAR ================================== */
export const Bear: React.FC<{ p: V3; ry?: number; s?: number; pose?: "walk" | "roar" | "stand"; phase?: number; rise?: number }> = ({ p, ry = 0, s = 1, pose = "walk", phase = 0, rise = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30 + phase;
  const geo = useMemo(() => ({
    body: loft([[-1.0, 0.0, 0.04, 0.04], [-0.92, 0.0, 0.26, 0.3], [-0.65, 0.0, 0.4, 0.43], [-0.25, -0.03, 0.42, 0.45], [0.12, 0.02, 0.44, 0.48], [0.42, 0.1, 0.41, 0.5], [0.66, 0.06, 0.3, 0.36], [0.86, 0.04, 0.22, 0.25]], "x", 26),
    head: loft([[-0.04, 0.0, 0.2, 0.2], [0.08, 0.03, 0.25, 0.23], [0.22, 0.01, 0.21, 0.19], [0.34, -0.04, 0.13, 0.12], [0.46, -0.06, 0.09, 0.08], [0.53, -0.06, 0.03, 0.03]], "x", 22),
    jaw: loft([[0.0, 0.03, 0.1, 0.05], [0.16, 0.02, 0.07, 0.04], [0.24, 0.03, 0.03, 0.02]], "x", 14),
    upperF: loft([[0.1, 0.0, 0.12, 0.16], [-0.15, 0.0, 0.14, 0.18], [-0.36, 0.0, 0.11, 0.13]], "y", 16),
    lowerF: loft([[0.02, 0.0, 0.11, 0.12], [-0.22, 0.0, 0.1, 0.1], [-0.34, 0.04, 0.12, 0.14], [-0.4, 0.06, 0.1, 0.12]], "y", 16),
    upperH: loft([[0.08, 0.0, 0.2, 0.26], [-0.15, 0.02, 0.17, 0.22], [-0.36, -0.02, 0.11, 0.13]], "y", 16),
    lowerH: loft([[0.02, 0.0, 0.11, 0.12], [-0.24, 0.0, 0.1, 0.1], [-0.36, 0.06, 0.12, 0.16], [-0.42, 0.08, 0.1, 0.12]], "y", 16),
  }), []);
  const map = useMemo(() => furColor("#4A3220", "#6E5034", 3), []);
  const headMap = useMemo(() => furColor("#4A3220", "#6E5034", 5, "rgba(140,104,66,0.9)"), []);
  const walk = pose === "walk" ? 1 : 0;
  const roar = pose === "roar" ? rise : 0;
  const w = (o: number) => Math.sin(t * 5.2 + o) * 0.45 * walk;
  const breathe = 1 + Math.sin(t * (roar ? 6 : 2.2)) * 0.02;
  const jaw = pose === "roar" ? 0.55 + 0.15 * Math.sin(t * 11) : 0.05;
  const headShake = roar * Math.sin(t * 9) * 0.12;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group position={[-0.55, 0.92, 0]} rotation={[0, 0, roar * 1.1 + Math.sin(t * 5.2) * 0.02 * walk]}>
        <group position={[0.55, Math.abs(Math.sin(t * 5.2)) * 0.03 * walk, 0]} scale={[1, breathe, breathe]}>
          <Furry geo={geo.body} map={map} len={0.06} layers={10} tip="#C8A070" />
          <group position={[0.84, 0.1, 0]} rotation={[headShake, 0, -0.18 - roar * 0.55 + Math.sin(t * 1.3) * 0.05]}>
            <Furry geo={geo.head} map={headMap} len={0.04} layers={8} tip="#C8A070" />
            <mesh position={[0.53, -0.04, 0]} scale={[0.7, 0.6, 1]}>
              <sphereGeometry args={[0.045, 14, 10]} />
              <meshStandardMaterial color="#141010" roughness={0.15} metalness={0.2} />
            </mesh>
            {[-1, 1].map((sd) => (
              <group key={sd}>
                <group position={[0.04, 0.2, sd * 0.16]} rotation={[sd * 0.3 + Math.sin(t * 3 + sd) * 0.08, 0, 0]}>
                  <mesh scale={[0.7, 1, 0.45]} castShadow>
                    <sphereGeometry args={[0.07, 14, 10]} />
                    <meshStandardMaterial map={map} roughness={1} />
                  </mesh>
                  <mesh position={[0.02, 0, 0]} scale={[0.4, 0.7, 0.3]}>
                    <sphereGeometry args={[0.06, 12, 8]} />
                    <meshStandardMaterial color="#2A1C12" roughness={1} />
                  </mesh>
                </group>
                <mesh position={[0.27, 0.08, sd * 0.13]}>
                  <sphereGeometry args={[0.022, 12, 8]} />
                  <meshStandardMaterial color="#0C0806" roughness={0.1} metalness={0.3} />
                </mesh>
              </group>
            ))}
            {/* lower jaw, tongue and teeth */}
            <group position={[0.18, -0.13, 0]} rotation={[0, 0, -jaw]}>
              <Furry geo={geo.jaw} map={map} len={0.025} layers={5} />
              {pose === "roar" ? (
                <>
                  <mesh position={[0.12, 0.03, 0]} scale={[1.4, 0.3, 0.7]}>
                    <sphereGeometry args={[0.07, 14, 8]} />
                    <meshStandardMaterial color="#9A3A3A" roughness={0.4} />
                  </mesh>
                  {[-1, 1].map((sd) => (
                    <mesh key={sd} position={[0.22, 0.05, sd * 0.045]}>
                      <coneGeometry args={[0.012, 0.05, 6]} />
                      <meshStandardMaterial color="#F2ECDA" roughness={0.3} />
                    </mesh>
                  ))}
                </>
              ) : null}
            </group>
            {pose === "roar" ? (
              <>
                <mesh position={[0.3, -0.12, 0]} scale={[1.2, 0.35, 0.8]}>
                  <sphereGeometry args={[0.08, 14, 8]} />
                  <meshStandardMaterial color="#3A1414" roughness={0.6} />
                </mesh>
                {[-1, 1].map((sd) => (
                  <mesh key={sd} position={[0.44, -0.11, sd * 0.045]} rotation={[0, 0, Math.PI]}>
                    <coneGeometry args={[0.013, 0.06, 6]} />
                    <meshStandardMaterial color="#F2ECDA" roughness={0.3} />
                  </mesh>
                ))}
              </>
            ) : null}
          </group>
          {[-1, 1].map((sd) => (
            <Leg2 key={`f${sd}`} at={[0.45, -0.12, sd * 0.2]} upper={geo.upperF} lower={geo.lowerF} up={0.36} a={w(sd > 0 ? 0 : Math.PI) + roar * (-1.5 + 0.35 * Math.sin(t * 7 + sd * 2))} b={Math.max(0, -w(sd > 0 ? 0 : Math.PI)) * 0.8 + roar * 0.9} map={map} fur={0.06} paw="#E8E0CC" claws pawLen={0.16} />
          ))}
        </group>
      </group>
      {[-1, 1].map((sd) => (
        <Leg2 key={`h${sd}`} at={[-0.5, 0.86, sd * 0.21]} upper={geo.upperH} lower={geo.lowerH} up={0.36} a={w(sd > 0 ? Math.PI * 0.5 : Math.PI * 1.5) + roar * 0.2} b={-Math.max(0, w(sd > 0 ? Math.PI * 0.5 : Math.PI * 1.5)) * 0.6 - roar * 0.25} map={map} fur={0.06} paw="#E8E0CC" claws pawLen={0.16} />
      ))}
    </group>
  );
};

/* ================================== WOLF ================================== */
export const Wolf: React.FC<{ p: V3; ry?: number; s?: number; pose?: "walk" | "stand" | "howl"; phase?: number; tone?: string; rise?: number }> = ({ p, ry = 0, s = 1, pose = "stand", phase = 0, tone = "#6A665E", rise = 1 }) => {
  const frame = useCurrentFrame();
  const t = frame / 30 + phase;
  const geo = useMemo(() => ({
    body: loft([[-0.5, 0.02, 0.05, 0.05], [-0.44, 0.0, 0.13, 0.15], [-0.25, -0.01, 0.15, 0.17], [0.0, -0.02, 0.14, 0.17], [0.22, 0.0, 0.17, 0.23], [0.36, 0.03, 0.16, 0.22], [0.48, 0.08, 0.11, 0.13]], "x", 22),
    head: loft([[-0.04, 0.0, 0.1, 0.1], [0.06, 0.02, 0.12, 0.11], [0.14, 0.0, 0.1, 0.09], [0.24, -0.03, 0.05, 0.05], [0.33, -0.04, 0.035, 0.035], [0.36, -0.04, 0.012, 0.012]], "x", 18),
    jaw: loft([[0.08, 0.0, 0.05, 0.025], [0.2, -0.005, 0.035, 0.018], [0.3, 0.0, 0.012, 0.01]], "x", 12),
    tail: loft([[0.0, 0.0, 0.05, 0.05], [-0.12, -0.02, 0.07, 0.07], [-0.3, -0.06, 0.06, 0.06], [-0.42, -0.1, 0.02, 0.02]], "x", 14),
    upperF: loft([[0.03, 0.0, 0.06, 0.07], [-0.12, 0.0, 0.05, 0.06], [-0.26, 0.0, 0.035, 0.04]], "y", 12),
    lowerF: loft([[0.0, 0.0, 0.035, 0.04], [-0.2, 0.0, 0.025, 0.028], [-0.28, 0.025, 0.03, 0.04], [-0.3, 0.035, 0.022, 0.03]], "y", 12),
    upperH: loft([[0.04, 0.0, 0.08, 0.11], [-0.12, 0.02, 0.06, 0.08], [-0.28, -0.03, 0.035, 0.04]], "y", 12),
    lowerH: loft([[0.0, 0.0, 0.035, 0.04], [-0.22, 0.02, 0.025, 0.028], [-0.3, 0.04, 0.03, 0.045], [-0.32, 0.05, 0.022, 0.03]], "y", 12),
  }), []);
  const map = useMemo(() => furColor(tone, "#D8CFBE", 7), [tone]);
  const headMap = useMemo(() => furColor(tone, "#E8E0D0", 8, "rgba(210,200,184,0.7)"), [tone]);
  const walk = pose === "walk" ? 1 : 0;
  const howl = pose === "howl" ? rise : 0;
  const w = (o: number) => Math.sin(t * 7.5 + o) * 0.5 * walk;
  const jaw = howl ? 0.35 + 0.08 * Math.sin(t * 4) : 0.03 + (pose === "stand" ? 0.12 * Math.max(0, Math.sin(t * 5)) : 0);
  const tailSway = Math.sin(t * (walk ? 6 : 2.4)) * 0.25;
  const breathe = 1 + Math.sin(t * (howl ? 3 : 4.5)) * 0.03;
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <group position={[-0.32, 0.6 - 0.12 * howl, 0]} rotation={[0, 0, howl * 0.42]}>
        <group position={[0.32, Math.abs(Math.sin(t * 7.5)) * 0.02 * walk, 0]} scale={[1, breathe, breathe]}>
          <Furry geo={geo.body} map={map} len={0.035} layers={9} tip="#E8E2D4" />
          {/* neck ruff + head */}
          <group position={[0.46, 0.12, 0]} rotation={[0, Math.sin(t * 1.7) * 0.15 * (1 - howl), 0.25 + howl * 0.95 + Math.sin(t * 2.2) * 0.04]}>
            <Furry geo={geo.head} map={headMap} len={0.022} layers={7} tip="#E8E2D4" />
            <mesh position={[0.36, -0.035, 0]} scale={[0.8, 0.7, 1]}>
              <sphereGeometry args={[0.022, 12, 8]} />
              <meshStandardMaterial color="#121010" roughness={0.15} metalness={0.2} />
            </mesh>
            <group position={[0.06, -0.06, 0]} rotation={[0, 0, -jaw]}>
              <Furry geo={geo.jaw} map={map} len={0.012} layers={4} />
            </group>
            {[-1, 1].map((sd) => (
              <group key={sd}>
                <group position={[0.02, 0.11, sd * 0.06]} rotation={[sd * 0.25, 0, -0.1 + Math.sin(t * 4 + sd) * 0.06]}>
                  <mesh position={[0, 0.05, 0]} scale={[1, 1, 0.45]} castShadow>
                    <coneGeometry args={[0.04, 0.12, 10]} />
                    <meshStandardMaterial map={map} roughness={1} />
                  </mesh>
                </group>
                <mesh position={[0.15, 0.04, sd * 0.062]}>
                  <sphereGeometry args={[0.013, 10, 8]} />
                  <meshStandardMaterial color="#C8962A" emissive="#5A3A08" emissiveIntensity={0.5} roughness={0.15} />
                </mesh>
              </group>
            ))}
          </group>
          {[-1, 1].map((sd) => (
            <Leg2 key={`f${sd}`} at={[0.32, -0.1, sd * 0.09]} upper={geo.upperF} lower={geo.lowerF} up={0.26} a={w(sd > 0 ? 0 : Math.PI) - howl * 0.4} b={Math.max(0, -w(sd > 0 ? 0 : Math.PI)) * 0.9} map={map} fur={0.02} paw="#3A3632" pawLen={0.06} />
          ))}
          <group position={[-0.46, 0.05, 0]} rotation={[tailSway * 0.6, tailSway, -0.5 - howl * 0.6 + (walk ? 0.2 : 0)]}>
            <Furry geo={geo.tail} map={map} len={0.04} layers={8} tip="#3A3632" />
          </group>
        </group>
      </group>
      {[-1, 1].map((sd) => (
        <Leg2 key={`h${sd}`} at={[-0.33, 0.6 - 0.12 * howl, sd * 0.09]} upper={geo.upperH} lower={geo.lowerH} up={0.27} a={howl ? 1.0 : w(sd > 0 ? Math.PI * 0.5 : Math.PI * 1.5)} b={howl ? -2.0 : -Math.max(0, w(sd > 0 ? Math.PI * 0.5 : Math.PI * 1.5)) * 0.7} map={map} fur={0.02} paw="#3A3632" pawLen={0.06} />
      ))}
    </group>
  );
};
