import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { FONT, rng, shade, V3 } from "../three/common";

/* ------------------------------------------------------------------------ *
 *  Stylised medieval stone kit (after the reference): chunky sandstone      *
 *  blocks with bevelled edges (colour + normal map), spiral stair treads,  *
 *  drum pillars, arched walls, torches, banners.                            *
 * ------------------------------------------------------------------------ */

const cache = new Map<string, { map: THREE.Texture; normal: THREE.Texture }>();

type BlockOpts = { base: string; rows?: number; mortar?: string; seed?: number; vary?: number; flag?: boolean };

/** Bevelled block texture + matching normal map. Cached per option set. */
export const blockTextures = (o: BlockOpts) => {
  const key = JSON.stringify(o);
  const hit = cache.get(key);
  if (hit) return hit;
  const N = 1024;
  const r = rng(o.seed ?? 7);
  const rows = o.rows ?? 6;
  const col = document.createElement("canvas");
  col.width = col.height = N;
  const hgt = document.createElement("canvas");
  hgt.width = hgt.height = N;
  const c = col.getContext("2d")!;
  const h = hgt.getContext("2d")!;
  c.fillStyle = o.mortar ?? shade(o.base, -0.42);
  c.fillRect(0, 0, N, N);
  h.fillStyle = "#000";
  h.fillRect(0, 0, N, N);
  const rh = N / rows;
  const gap = 7;
  const blocks: [number, number, number, number][] = [];
  if (o.flag) {
    // irregular flagstones: jittered grid
    const n = rows;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const w = N / n;
        blocks.push([i * w, j * w, w, w]);
      }
  } else {
    for (let y = 0; y < rows; y++) {
      let x = -r() * 120;
      while (x < N) {
        const w = rh * (1.4 + r() * 1.3);
        blocks.push([x, y * rh, w, rh]);
        x += w;
      }
    }
  }
  for (const [bx, by, bw, bh] of blocks) {
    const x0 = bx + gap / 2, y0 = by + gap / 2, w = bw - gap, hh = bh - gap;
    const tone = shade(o.base, (r() - 0.5) * (o.vary ?? 0.16));
    // colour: face + painted bevel (light top-left, dark bottom-right)
    const bev = Math.min(w, hh) * 0.09 + 6;
    c.fillStyle = shade(tone, 0.16);
    c.fillRect(x0, y0, w, hh);
    c.fillStyle = shade(tone, -0.2);
    c.beginPath();
    c.moveTo(x0 + w, y0);
    c.lineTo(x0 + w, y0 + hh);
    c.lineTo(x0, y0 + hh);
    c.lineTo(x0 + bev, y0 + hh - bev);
    c.lineTo(x0 + w - bev, y0 + hh - bev);
    c.lineTo(x0 + w - bev, y0 + bev);
    c.closePath();
    c.fill();
    const g = c.createLinearGradient(x0, y0, x0 + w, y0 + hh);
    g.addColorStop(0, shade(tone, 0.06));
    g.addColorStop(1, shade(tone, -0.06));
    c.fillStyle = g;
    c.fillRect(x0 + bev, y0 + bev, w - bev * 2, hh - bev * 2);
    // painterly speckle + a crack now and then
    c.globalAlpha = 0.18;
    for (let k = 0; k < (w * hh) / 260; k++) {
      c.fillStyle = r() > 0.5 ? "#FFF6E0" : "#3A2A18";
      c.fillRect(x0 + r() * w, y0 + r() * hh, 2 + r() * 3, 2 + r() * 3);
    }
    c.globalAlpha = 1;
    if (r() > 0.75) {
      c.strokeStyle = shade(tone, -0.35);
      c.lineWidth = 2;
      c.beginPath();
      let px = x0 + w * (0.2 + r() * 0.6), py = y0 + bev;
      c.moveTo(px, py);
      for (let k = 0; k < 4; k++) {
        px += (r() - 0.5) * 30;
        py += hh * 0.2;
        c.lineTo(px, py);
      }
      c.stroke();
    }
    // height: nested rects ramp up over the bevel
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const v = Math.round(((s + 1) / steps) * 255);
      h.fillStyle = `rgb(${v},${v},${v})`;
      const d = (bev * s) / steps;
      h.fillRect(x0 + d, y0 + d, w - d * 2, hh - d * 2);
    }
  }
  // normal map from height (Sobel)
  const src = h.getImageData(0, 0, N, N).data;
  const nrm = document.createElement("canvas");
  nrm.width = nrm.height = N;
  const nc = nrm.getContext("2d")!;
  const out = nc.createImageData(N, N);
  const H = (x: number, y: number) => src[(((y + N) % N) * N + ((x + N) % N)) * 4] / 255;
  const k = 2.2;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = (H(x + 1, y) - H(x - 1, y)) * k;
      const dy = (H(x, y + 1) - H(x, y - 1)) * k;
      const l = Math.hypot(dx, dy, 1);
      const i = (y * N + x) * 4;
      out.data[i] = Math.round(((-dx / l) * 0.5 + 0.5) * 255);
      out.data[i + 1] = Math.round(((dy / l) * 0.5 + 0.5) * 255);
      out.data[i + 2] = Math.round((1 / l) * 255);
      out.data[i + 3] = 255;
    }
  nc.putImageData(out, 0, 0);
  const map = new THREE.CanvasTexture(col);
  map.colorSpace = THREE.SRGBColorSpace;
  const normal = new THREE.CanvasTexture(nrm);
  for (const t of [map, normal]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  const res = { map, normal };
  cache.set(key, res);
  return res;
};

/** Stone material with world-scale tiling (size = metres per texture tile). */
export const useStone = (o: BlockOpts, size: number, rough = 0.85) =>
  useMemo(() => {
    const { map, normal } = blockTextures(o);
    const m = map.clone();
    const n = normal.clone();
    for (const t of [m, n]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(1 / size, 1 / size);
      t.needsUpdate = true;
    }
    return new THREE.MeshStandardMaterial({ map: m, normalMap: n, normalScale: new THREE.Vector2(1.1, 1.1), roughness: rough });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(o), size, rough]);

/** Stone material for a cylinder (tower): repeats sized to its circumference and height. */
export const useStoneCyl = (o: BlockOpts, r: number, h: number, size: number, rough = 0.85) =>
  useMemo(() => {
    const { map, normal } = blockTextures(o);
    const m = map.clone();
    const n = normal.clone();
    for (const t of [m, n]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(Math.max(1, Math.round((Math.PI * 2 * r) / size)), h / size);
      t.needsUpdate = true;
    }
    return new THREE.MeshStandardMaterial({ map: m, normalMap: n, normalScale: new THREE.Vector2(1.1, 1.1), roughness: rough });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(o), r, h, size, rough]);

export const SAND = { base: "#C9A06A", rows: 6, seed: 7 };
export const SAND_DARK = { base: "#A9855A", rows: 6, seed: 9 };
export const GREY = { base: "#AFA08A", rows: 6, seed: 11, vary: 0.2 };
export const FLAG = { base: "#C8A47A", rows: 4, seed: 13, flag: true, vary: 0.2 };

/* --------------------------------- shapes -------------------------------- */
/** Wall slab (w x h, thickness t) with arched openings, centred at x = 0, base y = 0, front face +z. */
export const ArchWall: React.FC<{ w: number; h: number; t?: number; holes?: { x: number; w: number; spring: number; y0?: number }[]; mat: THREE.Material; p?: V3; ry?: number; trim?: THREE.Material }> = ({
  w,
  h,
  t = 0.5,
  holes = [],
  mat,
  p = [0, 0, 0],
  ry = 0,
  trim,
}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(w / 2, h);
    s.lineTo(-w / 2, h);
    s.lineTo(-w / 2, 0);
    for (const o of holes) {
      const y0 = o.y0 ?? 0;
      const hp = new THREE.Path();
      const r = o.w / 2;
      hp.moveTo(o.x - r, y0);
      hp.lineTo(o.x + r, y0);
      hp.lineTo(o.x + r, o.spring);
      hp.absarc(o.x, o.spring, r, 0, Math.PI, false);
      hp.lineTo(o.x - r, y0);
      s.holes.push(hp);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 20 });
    g.translate(0, 0, -t / 2);
    return g;
  }, [w, h, t, JSON.stringify(holes)]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh geometry={geo} material={mat} castShadow receiveShadow />
      {trim
        ? holes.map((o, i) => <ArchTrim key={i} x={o.x} w={o.w} spring={o.spring} y0={o.y0 ?? 0} t={t} mat={trim} />)
        : null}
    </group>
  );
};

/** Voussoir stones around an arch + jamb blocks. */
export const ArchTrim: React.FC<{ x: number; w: number; spring: number; y0?: number; t: number; mat: THREE.Material; n?: number }> = ({ x, w, spring, y0 = 0, t, mat, n = 9 }) => {
  const r = w / 2;
  const depth = t + 0.12;
  const jambs = Math.max(1, Math.round((spring - y0) / 0.6));
  return (
    <group position={[x, 0, 0]}>
      {Array.from({ length: n }, (_, i) => {
        const a = (Math.PI * (i + 0.5)) / n;
        const rr = r + 0.17;
        return (
          <mesh key={i} position={[Math.cos(a) * rr, spring + Math.sin(a) * rr, 0]} rotation={[0, 0, a - Math.PI / 2]} material={mat} castShadow receiveShadow>
            <boxGeometry args={[(Math.PI * rr) / n - 0.03, 0.36, depth]} />
          </mesh>
        );
      })}
      {[-1, 1].map((s) =>
        Array.from({ length: jambs }, (_, j) => (
          <mesh key={`${s}${j}`} position={[s * (r + 0.14 + (j % 2) * 0.05), y0 + ((spring - y0) / jambs) * (j + 0.5), 0]} material={mat} castShadow receiveShadow>
            <boxGeometry args={[0.32 + (j % 2) * 0.1, (spring - y0) / jambs - 0.03, depth]} />
          </mesh>
        )),
      )}
    </group>
  );
};

/** Pillar made of stacked drums with chamfered rims. */
export const Pillar: React.FC<{ p: V3; r?: number; h: number; drum?: number; mat: THREE.Material }> = ({ p, r = 0.6, h, drum = 0.55, mat }) => {
  const n = Math.ceil(h / drum);
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} position={[0, i * drum + drum / 2, 0]} rotation={[0, i * 0.7, 0]}>
          <mesh material={mat} castShadow receiveShadow>
            <cylinderGeometry args={[r, r, drum - 0.025, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** One wedge-shaped stair tread (annular sector), extruded thick with a bevel. */
const useTread = (r0: number, r1: number, da: number, thick: number) =>
  useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(r0, 0);
    s.lineTo(r1, 0);
    s.absarc(0, 0, r1, 0, da, false);
    s.lineTo(Math.cos(da) * r0, Math.sin(da) * r0);
    s.absarc(0, 0, r0, da, 0, true);
    const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 10 });
    g.rotateX(-Math.PI / 2); // shape XY -> XZ plane, extrude along +y
    g.translate(0, -thick, 0); // top face at y = 0
    return g;
  }, [r0, r1, da, thick]);

/** Spiral staircase around a centre (cx, cz): `steps` treads, each rotated `da` and raised `rise`. */
export const SpiralStair: React.FC<{ c: V3; r0?: number; r1?: number; steps: number; rise?: number; da?: number; a0?: number; mat: THREE.Material; pillar?: THREE.Material }> = ({
  c,
  r0 = 0.55,
  r1 = 2.6,
  steps,
  rise = 0.22,
  da = Math.PI / 9,
  a0 = 0,
  mat,
  pillar,
}) => {
  const tread = useTread(r0, r1, da * 1.08, 0.24);
  return (
    <group position={c}>
      {Array.from({ length: steps }, (_, i) => (
        <mesh key={i} geometry={tread} material={mat} position={[0, (i + 1) * rise, 0]} rotation={[0, -(a0 + i * da), 0]} castShadow receiveShadow />
      ))}
      {/* the first turn is built solid down to the floor */}
      {Array.from({ length: Math.min(steps, 9) }, (_, i) =>
        Array.from({ length: Math.max(0, Math.ceil(((i + 1) * rise - 0.24) / 0.24)) }, (_, k) => (
          <mesh key={`b${i}_${k}`} geometry={tread} material={mat} position={[0, (i + 1) * rise - 0.24 * (k + 1), 0]} rotation={[0, -(a0 + i * da), 0]} castShadow receiveShadow />
        )),
      )}
      {pillar ? <Pillar p={[0, 0, 0]} r={r0 + 0.08} h={(steps + 4) * rise} mat={pillar} /> : null}
    </group>
  );
};

/** Height of the spiral stair top surface at a given step index. */
export const stairPoint = (c: V3, i: number, rad = 1.6, rise = 0.22, da = Math.PI / 9, a0 = 0): [number, number, number] => {
  const a = a0 + (i + 0.5) * da;
  return [c[0] + Math.cos(a) * rad, c[1] + (i + 1) * rise, c[2] - Math.sin(a) * rad];
};

/* --------------------------------- props --------------------------------- */
/** Wall torch: iron bracket, wooden stick, flickering flame + warm light. */
export const Torch: React.FC<{ p: V3; ry?: number; intensity?: number; seed?: number }> = ({ p, ry = 0, intensity = 3.2, seed = 0 }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 0.9 + seed) * 0.08 + Math.sin(f * 2.3 + seed * 2) * 0.06;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[0.1, 0.18, 0.06]} />
        <meshStandardMaterial color="#2A2420" metalness={0.6} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.12, 0.2]} rotation={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.025, 0.42, 8]} />
        <meshStandardMaterial color="#5A3A20" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.3, 0.3]} rotation={[0.45, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.04, 0.1, 10]} />
        <meshStandardMaterial color="#2A2420" metalness={0.6} roughness={0.5} />
      </mesh>
      <group position={[0, 0.42, 0.34]} scale={[1, fl, 1]}>
        <mesh position={[0, 0.06, 0]}>
          <coneGeometry args={[0.07, 0.24, 10]} />
          <meshBasicMaterial color="#FFB040" toneMapped={false} transparent opacity={0.92} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <coneGeometry args={[0.04, 0.14, 10]} />
          <meshBasicMaterial color="#FFF0B0" toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0, 0.5, 0.45]} color="#FF9A40" intensity={intensity * fl} distance={7} decay={1.6} />
    </group>
  );
};

/** Hanging banner with heraldry; cloth ripples. */
export const Banner: React.FC<{ p: V3; ry?: number; w?: number; h?: number; kind?: "england" | "france" | "tower"; seed?: number }> = ({ p, ry = 0, w = 0.9, h = 2.0, kind = "england", seed = 0 }) => {
  const f = useCurrentFrame();
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 560;
    const x = c.getContext("2d")!;
    const bg = kind === "england" ? "#A8222A" : kind === "france" ? "#1F3E8E" : "#1E3A5E";
    x.fillStyle = bg;
    x.fillRect(0, 0, 256, 560);
    x.fillStyle = "#E2B23C";
    x.fillRect(0, 0, 256, 18);
    // swallow-tail bottom handled by geometry alpha: draw border
    x.strokeStyle = "#E2B23C";
    x.lineWidth = 10;
    x.strokeRect(14, 24, 228, 470);
    x.fillStyle = "#E2B23C";
    x.textAlign = "center";
    x.textBaseline = "middle";
    if (kind === "england") {
      x.font = `120px ${FONT}`;
      for (let i = 0; i < 3; i++) {
        // stylised lion: body + head + tail
        const y = 120 + i * 130;
        x.beginPath();
        x.ellipse(128, y, 62, 24, 0, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.arc(70, y - 14, 22, 0, Math.PI * 2);
        x.fill();
        x.fillRect(176, y - 40, 10, 40);
        x.fillRect(90, y + 10, 10, 30);
        x.fillRect(160, y + 10, 10, 30);
      }
    } else if (kind === "france") {
      const fleur = (cx: number, cy: number, s: number) => {
        x.beginPath();
        x.ellipse(cx, cy - s * 0.4, s * 0.18, s * 0.5, 0, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.ellipse(cx - s * 0.38, cy - s * 0.1, s * 0.14, s * 0.4, -0.7, 0, Math.PI * 2);
        x.fill();
        x.beginPath();
        x.ellipse(cx + s * 0.38, cy - s * 0.1, s * 0.14, s * 0.4, 0.7, 0, Math.PI * 2);
        x.fill();
        x.fillRect(cx - s * 0.45, cy + s * 0.08, s * 0.9, s * 0.12);
        x.fillRect(cx - s * 0.06, cy + s * 0.08, s * 0.12, s * 0.4);
      };
      [[80, 110], [176, 110], [128, 250], [80, 390], [176, 390]].forEach(([cx, cy]) => fleur(cx, cy, 70));
    } else {
      x.beginPath();
      x.arc(128, 240, 70, Math.PI, 0);
      x.lineTo(198, 330);
      x.lineTo(58, 330);
      x.closePath();
      x.lineWidth = 16;
      x.stroke();
    }
    // swallow-tail: clear a triangle at the bottom
    x.globalCompositeOperation = "destination-out";
    x.beginPath();
    x.moveTo(0, 560);
    x.lineTo(128, 500);
    x.lineTo(256, 560);
    x.closePath();
    x.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [kind]);
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 8, 16), [w, h]);
  useMemo(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = (h / 2 - pos.getY(i)) / h;
      pos.setZ(i, Math.sin(pos.getX(i) * 5 + f * 0.08 + seed) * 0.04 * y + Math.sin(y * 6 - f * 0.06 + seed) * 0.03 * y);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, f, h, seed]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh position={[0, h / 2 + 0.05, 0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, w + 0.25, 8]} />
        <meshStandardMaterial color="#3A2A1A" roughness={0.7} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 + 0.13), h / 2 + 0.05, 0.02]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshStandardMaterial color="#C99A3E" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <mesh geometry={geo} position={[0, 0, 0.06]} castShadow>
        <meshStandardMaterial map={tex} transparent alphaTest={0.5} side={THREE.DoubleSide} roughness={0.85} />
      </mesh>
    </group>
  );
};

export const Barrel: React.FC<{ p: V3; s?: number; ry?: number }> = ({ p, s = 1, ry = 0 }) => (
  <group position={p} scale={s} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.32, 0.27, 0.84, 18]} />
      <meshStandardMaterial color="#8A5A30" roughness={0.85} />
    </mesh>
    <mesh position={[0, 0.42, 0]} scale={[1.04, 0.5, 1.04]}>
      <sphereGeometry args={[0.33, 18, 10]} />
      <meshStandardMaterial color="#8A5A30" roughness={0.85} />
    </mesh>
    {[0.1, 0.42, 0.74].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[y === 0.42 ? 0.345 : 0.3, 0.015, 6, 24]} />
        <meshStandardMaterial color="#3A3430" metalness={0.6} roughness={0.5} />
      </mesh>
    ))}
  </group>
);

/** Iron brazier with glowing coals. */
export const Brazier: React.FC<{ p: V3 }> = ({ p }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 0.7) * 0.1;
  return (
    <group position={p}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI * 2) / 3) * 0.16, 0.3, Math.sin((i * Math.PI * 2) / 3) * 0.16]} rotation={[0, 0, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
          <meshStandardMaterial color="#2A2420" metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.16, 0.18, 16, 1, true]} />
        <meshStandardMaterial color="#2A2420" metalness={0.6} roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <sphereGeometry args={[0.22, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color="#FF7A2A" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.0, 0]} color="#FF8A3A" intensity={4 * fl} distance={6} decay={1.5} />
    </group>
  );
};

/** Soft round hills + far castle on the horizon (seen through windows). */
export const Hills: React.FC<{ p?: V3; ry?: number; tint?: string }> = ({ p = [0, 0, -60], ry = 0, tint = "#7FA65A" }) => {
  const r = rng(5);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[(i - 4) * 22 + r() * 8, -2, -r() * 30]} scale={[18 + r() * 10, 7 + r() * 6, 14]}>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color={shade(tint, (i % 3) * 0.06 - 0.06)} roughness={0.95} />
        </mesh>
      ))}
      {/* distant castle */}
      <group position={[18, 4, -10]} scale={1.2}>
        {[[-3, 6], [0, 9], [3, 6]].map(([x, h], i) => (
          <group key={i} position={[x, 0, 0]}>
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[1, 1, h, 12]} />
              <meshStandardMaterial color="#C8B49A" roughness={0.9} />
            </mesh>
            <mesh position={[0, h + 1, 0]}>
              <coneGeometry args={[1.25, 2, 12]} />
              <meshStandardMaterial color="#5A6E9A" roughness={0.8} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 2, 0]}>
          <boxGeometry args={[6, 4, 1]} />
          <meshStandardMaterial color="#C8B49A" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
};

/** Grass tufts scattered in a rectangle (instanced blades). */
export const Grass: React.FC<{ area: [number, number, number, number]; count?: number; color?: string; seed?: number; avoid?: (x: number, z: number) => boolean }> = ({ area, count = 600, color = "#6E9A3E", seed = 3, avoid }) => {
  const ref = React.useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => {
    const r = rng(seed);
    const out: [number, number, number, number][] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 6) {
      const x = area[0] + r() * (area[2] - area[0]);
      const z = area[1] + r() * (area[3] - area[1]);
      if (avoid && avoid(x, z)) continue;
      out.push([x, z, 0.12 + r() * 0.18, r() * Math.PI]);
    }
    return out;
  }, [area, count, seed, avoid]);
  React.useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    items.forEach(([x, z, s, a], i) => {
      o.position.set(x, s / 2, z);
      o.rotation.set(0, a, 0);
      o.scale.set(s * 0.6, s, s * 0.6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow>
      <coneGeometry args={[0.35, 1, 4]} />
      <meshStandardMaterial color={color} roughness={0.9} flatShading />
    </instancedMesh>
  );
};
