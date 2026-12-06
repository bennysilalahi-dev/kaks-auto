import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useCanvasTexture } from "../three/common";

/* ------------------------------------------------------------------------ *
 *  The Eiffel Tower, built from ~12k instanced iron beams (1 unit = 1 m).    *
 *  Four lattice legs on stone piers, the decorative arches, two platforms   *
 *  with openwork friezes and pavilions, the upper shaft, top cabin, mast.   *
 * ------------------------------------------------------------------------ */
type P3 = [number, number, number];
type Beam = { a: P3; b: P3; t: number };

export const TOWER_TOP = 312;
/** Envelope half-width (outer corner of the legs) at height y. */
export const towerW = (y: number) => 3 + 59 * Math.exp(-y / 95);
/** Side of one corner column's square cross-section. */
const colS = (y: number) => 0.34 * towerW(y) + 4 * Math.max(0, 1 - y / 57);
const P1 = 57, P2 = 115, PI_ = 196, PT = 276;

const add = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const mix = (a: P3, b: P3, t: number): P3 => add(a, mul(sub(b, a), t));

/** Corners (in ring order) of the corner column (sx, sz) at height y. */
const colCorners = (sx: number, sz: number, y: number, shrink = 0): P3[] => {
  const w = towerW(y) - shrink, s = colS(y) - shrink * 0.5;
  const o = w, i = w - s;
  return [
    [sx * o, y, sz * o],
    [sx * i, y, sz * o],
    [sx * i, y, sz * i],
    [sx * o, y, sz * i],
  ];
};

/** Flat lattice girder from a to b: two chords plus a zigzag web, in the plane spanned by `up`. */
const girder = (out: Beam[], a: P3, b: P3, up: P3, depth: number, n: number, t: number) => {
  const h = mul(up, depth / 2);
  const a1 = add(a, h), a2 = sub(a, h), b1 = add(b, h), b2 = sub(b, h);
  out.push({ a: a1, b: b1, t }, { a: a2, b: b2, t });
  for (let k = 0; k < n; k++) {
    const p = mix(a1, b1, k / n), q = mix(a2, b2, (k + 0.5) / n), r = mix(a1, b1, (k + 1) / n);
    out.push({ a: p, b: q, t: t * 0.5 }, { a: q, b: r, t: t * 0.5 });
  }
};

const buildBeams = (detail: number) => {
  const B: Beam[] = [];
  const corners: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  /* ---- corner columns, ground to the top platform ---- */
  for (const [sx, sz] of corners) {
    let y = 0;
    const levels: number[] = [0];
    while (y < PT) {
      y = Math.min(PT, y + Math.max(2.2, colS(y) * 0.85));
      levels.push(y);
    }
    for (let k = 0; k < levels.length - 1; k++) {
      const c0 = colCorners(sx, sz, levels[k]), c1 = colCorners(sx, sz, levels[k + 1]);
      const s = colS(levels[k]);
      const tc = Math.max(0.28, s * 0.045);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        B.push({ a: c0[i], b: c1[i], t: tc });
        B.push({ a: c0[i], b: c0[j], t: tc * 0.6 });
        B.push({ a: c0[i], b: c1[j], t: tc * 0.42 });
        B.push({ a: c0[j], b: c1[i], t: tc * 0.42 });
        // secondary lattice inside the big lower panels (lattice within lattice)
        if (detail > 0 && s > 3.2) {
          const m0 = mix(c0[i], c0[j], 0.5), m1 = mix(c1[i], c1[j], 0.5);
          const l = mix(c0[i], c1[i], 0.5), r = mix(c0[j], c1[j], 0.5);
          const mm = mix(m0, m1, 0.5);
          B.push({ a: m0, b: m1, t: tc * 0.3 }, { a: l, b: r, t: tc * 0.3 });
          for (const [p, q] of [[c0[i], m1], [m0, c1[i]], [m0, c1[j]], [c0[j], m1]] as [P3, P3][]) B.push({ a: p, b: q, t: tc * 0.2 });
          if (s > 9) {
            // third level: a small X in each quarter panel
            const quads: [P3, P3, P3, P3][] = [[c0[i], m0, mm, l], [m0, c0[j], r, mm], [l, mm, m1, c1[i]], [mm, r, c1[j], m1]];
            for (const [a0, b0, c2, d0] of quads) B.push({ a: a0, b: c2, t: tc * 0.13 }, { a: b0, b: d0, t: tc * 0.13 });
          }
        }
      }
    }
  }
  /* ---- the four decorative arches between the legs ---- */
  const N = 44;
  for (let f = 0; f < 4; f++) {
    const rot = (p: P3): P3 => {
      const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
      return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    };
    const arc = (r: number, k: number): P3 => {
      const th = (k / N) * Math.PI;
      const y = 19 + r * 1.0 * Math.sin(th);
      const x = (r + 0) * Math.cos(th);
      return [x, y, towerW(y) - colS(y) * 0.12];
    };
    for (let k = 0; k < N; k++) {
      const i0 = arc(30.5, k), i1 = arc(30.5, k + 1), o0 = arc(33, k), o1 = arc(33, k + 1);
      B.push({ a: rot(i0), b: rot(i1), t: 0.45 }, { a: rot(o0), b: rot(o1), t: 0.45 });
      B.push({ a: rot(i0), b: rot(o1), t: 0.22 }, { a: rot(i1), b: rot(o1), t: 0.18 });
      if (k % 3 === 0) {
        // radial spokes up to the platform girder
        const top: P3 = [o0[0], P1 - 1, towerW(P1) - 1];
        if (o0[1] < P1 - 3) B.push({ a: rot(o0), b: rot([o0[0] * 1.02, P1 - 1, top[2]]), t: 0.2 });
      }
    }
  }
  /* ---- giant braces on the four outer faces between platforms ---- */
  const faceLevels = [P1, 86, P2, 152, PI_, 236, PT];
  for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    const R = (p: P3): P3 => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
    for (let k = 0; k < faceLevels.length - 1; k++) {
      const y0 = faceLevels[k], y1 = faceLevels[k + 1];
      const g0 = towerW(y0) - colS(y0), g1 = towerW(y1) - colS(y1);
      const z0 = towerW(y0) - 0.3, z1 = towerW(y1) - 0.3;
      const L0: P3 = [-g0, y0, z0], R0: P3 = [g0, y0, z0], L1: P3 = [-g1, y1, z1], R1: P3 = [g1, y1, z1];
      const up: P3 = [0, 1, 0];
      const d = Math.max(0.8, g0 * 0.08);
      girder(B, R(L0), R(R0), up, d * 1.6, Math.max(6, Math.round(g0 / 1.4)), 0.32);
      const n = Math.max(6, Math.round((y1 - y0) / 2.2));
      const dir1 = sub(R1, L0), dir2 = sub(L1, R0);
      const perp = (v: P3): P3 => { const l = Math.hypot(v[0], v[1]) || 1; return [-v[1] / l, v[0] / l, 0]; };
      girder(B, R(L0), R(R1), R(perp(dir1)), d, n, 0.28);
      girder(B, R(R0), R(L1), R(perp(dir2)), d, n, 0.28);
    }
  }
  /* ---- girder grids under the platforms (seen from below instead of a solid slab) ---- */
  for (const [py, half, hole, depth] of [[P1, towerW(P1) + 2.5, 18, 4.2], [P2, towerW(P2) + 1.5, 9, 2.8]] as const) {
    const y = py + 0.2;
    const n = Math.round((half * 2) / 4.5);
    for (let k = 0; k <= n; k++) {
      const u = -half + (k * 2 * half) / n;
      const inHole = Math.abs(u) < hole - 0.5;
      for (const [x0, x1] of inHole ? [[-half, -hole], [hole, half]] : [[-half, half]]) {
        girder(B, [x0, y, u], [x1, y, u], [0, 1, 0], depth, Math.max(3, Math.round((x1 - x0) / 1.6)), 0.26);
        girder(B, [u, y, x0], [u, y, x1], [0, 1, 0], depth, Math.max(3, Math.round((x1 - x0) / 1.6)), 0.26);
      }
    }
  }
  return B;
};

const Beams: React.FC<{ beams: Beam[]; color: string; rust?: number }> = ({ beams, color, rust = 0 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
    const col = new THREE.Color(color), rc = new THREE.Color("#8A4A26"), top = new THREE.Color("#9A7A58"), tmp = new THREE.Color();
    beams.forEach((b, i) => {
      const a = new THREE.Vector3(...b.a), e = new THREE.Vector3(...b.b);
      const d = e.clone().sub(a);
      const len = d.length();
      q.setFromUnitVectors(Y, d.normalize());
      M.compose(a.clone().add(e).multiplyScalar(0.5), q, new THREE.Vector3(b.t, len, b.t));
      m.setMatrixAt(i, M);
      const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const hy = Math.min(1, ((b.a[1] + b.b[1]) / 2) / 300);
      tmp.copy(col).lerp(top, hy * 0.35).lerp(rc, rust * (h > 0.6 ? h : 0.15)).multiplyScalar(0.92 + 0.16 * ((h * 7) % 1));
      m.setColorAt(i, tmp);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [beams, color, rust]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, beams.length]} castShadow receiveShadow frustumCulled={false}>
      <meshStandardMaterial color="#FFFFFF" metalness={0.45} roughness={0.55} />
    </instancedMesh>
  );
};

/** Openwork frieze (row of small arches) used around the platforms. */
const useFrieze = (color: string) =>
  useCanvasTexture(1024, 128, (ctx) => {
    ctx.clearRect(0, 0, 1024, 128);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1024, 18);
    ctx.fillRect(0, 110, 1024, 18);
    for (let i = 0; i < 16; i++) {
      const x = i * 64;
      ctx.fillRect(x, 0, 9, 128);
      ctx.beginPath();
      ctx.lineWidth = 7;
      ctx.strokeStyle = color;
      ctx.arc(x + 32, 70, 22, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + 32, 70, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 4, 110); ctx.lineTo(x + 32, 92); ctx.lineTo(x + 60, 110);
      ctx.stroke();
    }
  }, [color]);

const Platform: React.FC<{ y: number; half: number; hole: number; band: number; color: string; frieze: THREE.Texture; pavilions?: boolean }> = ({ y, half, hole, band, color, frieze, pavilions }) => {
  const sides = [0, 1, 2, 3];
  const ftex = useMemo(() => { const t = frieze.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(Math.round(half / 4), 1); t.needsUpdate = true; return t; }, [frieze, half]);
  return (
    <group position={[0, y, 0]}>
      {sides.map((f) => (
        <group key={f} rotation={[0, (f * Math.PI) / 2, 0]}>
          {/* deck */}
          <mesh position={[0, band + 0.3, (half + hole) / 2]} receiveShadow castShadow>
            <boxGeometry args={[half * 2, 0.22, half - hole]} />
            <meshStandardMaterial color="#4A3424" metalness={0.3} roughness={0.7} />
          </mesh>
          {/* openwork frieze band on the outside */}
          <mesh position={[0, band / 2, half]}>
            <planeGeometry args={[half * 2, band]} />
            <meshStandardMaterial map={ftex} color={color} transparent alphaTest={0.4} side={THREE.DoubleSide} metalness={0.35} roughness={0.6} />
          </mesh>
          {/* railing */}
          <mesh position={[0, band + 1.6, half - 0.2]}>
            <boxGeometry args={[half * 2, 0.15, 0.15]} />
            <meshStandardMaterial color={color} metalness={0.4} roughness={0.5} />
          </mesh>
          {Array.from({ length: Math.round(half / 1.5) }).map((_, i, a) => (
            <mesh key={i} position={[-half + (i + 0.5) * ((half * 2) / a.length), band + 0.9, half - 0.2]}>
              <boxGeometry args={[0.1, 1.4, 0.1]} />
              <meshStandardMaterial color={color} />
            </mesh>
          ))}
          {pavilions ? (
            <group position={[0, band + 0.4, half - 6]}>
              <mesh position={[0, 3, 0]} castShadow>
                <boxGeometry args={[half * 1.1, 6, 7]} />
                <meshStandardMaterial color="#CDBB9A" roughness={0.8} />
              </mesh>
              <mesh position={[0, 6.8, 0]} castShadow>
                <boxGeometry args={[half * 1.14, 1.6, 7.6]} />
                <meshStandardMaterial color="#5E6A74" roughness={0.6} metalness={0.3} />
              </mesh>
              {Array.from({ length: 9 }).map((_, i) => (
                <mesh key={i} position={[(i - 4) * (half * 0.12), 3.2, 3.55]}>
                  <planeGeometry args={[1.8, 3.6]} />
                  <meshStandardMaterial color="#F2C878" emissive="#E8A850" emissiveIntensity={0.35} />
                </mesh>
              ))}
            </group>
          ) : null}
        </group>
      ))}
    </group>
  );
};

const Pier: React.FC<{ sx: number; sz: number }> = ({ sx, sz }) => {
  const w = towerW(0), s = colS(0);
  const c = sx * (w - s / 2), d = sz * (w - s / 2);
  return (
    <group position={[c, 0, d]}>
      <mesh position={[0, 1.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[s + 6, 2.4, s + 6]} />
        <meshStandardMaterial color="#B8AC98" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
        <boxGeometry args={[s + 3, 0.8, s + 3]} />
        <meshStandardMaterial color="#A89C88" roughness={0.9} />
      </mesh>
    </group>
  );
};

export const EiffelTower: React.FC<{ p?: P3; ry?: number; s?: number; color?: string; rust?: number; detail?: number; lit?: number }> = ({
  p = [0, 0, 0],
  ry = 0,
  s = 1,
  color = "#7A5638",
  rust = 0,
  detail = 1,
  lit = 0,
}) => {
  const beams = useMemo(() => buildBeams(detail), [detail]);
  const frieze = useFrieze("#FFFFFF");
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <Beams beams={beams} color={color} rust={rust} />
      {[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z]) => <Pier key={`${x}${z}`} sx={x} sz={z} />)}
      <Platform y={P1} half={towerW(P1) + 2.5} hole={18} band={5.5} color={color} frieze={frieze} pavilions />
      <Platform y={P2} half={towerW(P2) + 1.5} hole={9} band={3.4} color={color} frieze={frieze} />
      <Platform y={PI_} half={towerW(PI_) + 0.8} hole={4} band={1.6} color={color} frieze={frieze} />
      {/* top platform, glazed cabin, lantern and mast */}
      <group position={[0, PT, 0]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[towerW(PT) * 2 + 3, 2.4, towerW(PT) * 2 + 3]} />
          <meshStandardMaterial color={color} metalness={0.4} roughness={0.55} />
        </mesh>
        <mesh position={[0, 5.2, 0]} castShadow>
          <boxGeometry args={[9, 5.6, 9]} />
          <meshStandardMaterial color="#8C6A4A" metalness={0.3} roughness={0.5} emissive="#FFC070" emissiveIntensity={0.05 + lit * 0.6} />
        </mesh>
        <mesh position={[0, 8.6, 0]} castShadow>
          <boxGeometry args={[10.4, 1.2, 10.4]} />
          <meshStandardMaterial color={color} metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 11.5, 0]}>
          <cylinderGeometry args={[2.2, 3, 4.8, 12]} />
          <meshStandardMaterial color={color} metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 15, 0]}>
          <sphereGeometry args={[2.1, 16, 12]} />
          <meshStandardMaterial color="#FFE2A8" emissive="#FFD080" emissiveIntensity={0.3 + lit * 3} />
        </mesh>
        <mesh position={[0, 26, 0]}>
          <cylinderGeometry args={[0.35, 0.9, 22, 8]} />
          <meshStandardMaterial color="#5A4030" metalness={0.5} roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};

/** Close-up girder with rivets and flaking paint, for the "rusty tower" insert. */
export const RustyGirder: React.FC<{ rust?: number }> = ({ rust = 1 }) => {
  const tex = useCanvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = "#7A5638";
    ctx.fillRect(0, 0, 1024, 256);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 220 * rust; i++) {
      const x = r() * 1024, y = r() * 256, rr = 4 + r() * 26;
      const g = ctx.createRadialGradient(x, y, 1, x, y, rr);
      g.addColorStop(0, r() > 0.5 ? "#9A4A1E" : "#6A2E14");
      g.addColorStop(1, "rgba(120,60,20,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rr, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 60 * rust; i++) {
      ctx.fillStyle = `rgba(${200 + r() * 40},${150 + r() * 40},${110 + r() * 30},${0.5 + r() * 0.4})`;
      const x = r() * 1024, y = r() * 256;
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 30; i++) {
      ctx.fillStyle = "rgba(90,40,16,0.55)";
      ctx.fillRect(r() * 1024, 0, 2 + r() * 3, 40 + r() * 200);
    }
  }, [rust]);
  const rivets = useMemo(() => {
    const out: P3[] = [];
    for (let i = 0; i < 22; i++) for (const y of [-0.34, 0.34]) out.push([-2.6 + i * 0.25, y, 0.07]);
    return out;
  }, []);
  return (
    <group>
      {/* I-beam: web + two flanges */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[5.6, 0.8, 0.1]} />
        <meshStandardMaterial map={tex} metalness={0.5} roughness={0.75} />
      </mesh>
      {[-0.42, 0.42].map((y) => (
        <mesh key={y} position={[0, y, 0.08]} castShadow receiveShadow>
          <boxGeometry args={[5.6, 0.06, 0.36]} />
          <meshStandardMaterial map={tex} metalness={0.5} roughness={0.75} />
        </mesh>
      ))}
      {rivets.map((r, i) => (
        <mesh key={i} position={r}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshStandardMaterial color={i % 5 === 0 ? "#8A3E18" : "#6A4A32"} metalness={0.6} roughness={0.5} />
        </mesh>
      ))}
      {/* diagonal lattice straps */}
      {Array.from({ length: 9 }).map((_, i) => (
        <mesh key={i} position={[-2.4 + i * 0.6, 0, 0.16]} rotation={[0, 0, i % 2 ? 0.9 : -0.9]} castShadow>
          <boxGeometry args={[0.07, 1.05, 0.03]} />
          <meshStandardMaterial map={tex} metalness={0.5} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};
