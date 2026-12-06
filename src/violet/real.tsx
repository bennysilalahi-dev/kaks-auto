import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { rng, useCanvasTexture, V3 } from "../three/common";
import { Beam } from "../mail/look";
import { RealLiner } from "../eiffel/sets2";

/* ======================================================================== *
 *  Second-pass realism for the Violet Short: HMS Hawke as a proper 3D       *
 *  protected cruiser, a realistic iceberg, a clinker-built lifeboat and     *
 *  the stern of a liner seen from underwater with its bronze screws.        *
 * ======================================================================== */

/* -------------------------------- noise -------------------------------- */
const hash = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash(xi + dx, yi + dy, zi + dz);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
};
const ridged = (x: number, y: number, z: number, oct = 5) => {
  let a = 0.5, f = 1, sum = 0;
  for (let i = 0; i < oct; i++) { sum += a * (1 - Math.abs(vnoise(x * f, y * f, z * f) * 2 - 1)); a *= 0.5; f *= 2.1; }
  return sum;
};

/* ------------------------------ the iceberg ------------------------------ */
/** Jagged tabular-pinnacle iceberg: ridged-noise cliffs, snow-white tops, blue crevasses,
 *  turquoise ice at the waterline and the pale mass below the surface. */
export const RealIceberg: React.FC<{ p: V3; s?: number; seed?: number; ry?: number }> = ({ p, s = 1, seed = 1, ry = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 6);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const o = seed * 3.7;
    const white = new THREE.Color("#F4F8FB"), blue = new THREE.Color("#7FB4D6"), deep = new THREE.Color("#3E86B0"), turq = new THREE.Color("#5CC4CC"), tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const r = ridged(v.x * 1.6 + o, v.y * 1.6, v.z * 1.6 - o);
      let k = 0.75 + r * 0.55;
      // twin pinnacles and a flat-ish shoulder
      const peak = Math.max(0, Math.cos((v.x + 0.35) * 2.2)) * Math.max(0, v.y) * 0.9 + Math.max(0, Math.cos((v.x - 0.55) * 3.0)) * Math.max(0, v.y) * 0.5;
      v.multiplyScalar(k);
      if (v.y > 0) v.y = v.y * (1.15 + peak) ; else v.y *= 0.55;
      // steep cliff faces: push the upper flanks outward
      if (v.y > 0.1) { v.x *= 1 + 0.12 * Math.sign(v.x); v.z *= 1 + 0.08 * Math.sign(v.z); }
      pos.setXYZ(i, v.x, v.y, v.z);
      // colour: crevasses (low ridged value) bluer, tops white, waterline turquoise
      const crev = Math.max(0, 0.62 - r) * 2.2;
      tmp.copy(white).lerp(blue, Math.min(1, crev));
      if (v.y < 0.35) tmp.lerp(turq, Math.min(1, (0.35 - v.y) * 1.8));
      if (v.y < 0) tmp.lerp(deep, Math.min(1, -v.y * 2.5));
      col.set([tmp.r, tmp.g, tmp.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [seed]);
  const chunks = useMemo(() => { const r = rng(seed + 20); return Array.from({ length: 9 }, () => [(r() - 0.5) * 5, (r() - 0.5) * 5, 0.06 + r() * 0.18, r() * 6] as const); }, [seed]);
  return (
    <group position={p} scale={s} rotation={[0, ry, 0]}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial vertexColors roughness={0.42} metalness={0} clearcoat={0.5} clearcoatRoughness={0.25} sheen={0.4} sheenColor="#BFE8FF" emissive="#9ABADA" emissiveIntensity={0.22} />
      </mesh>
      {/* translucent skirt under the surface */}
      <mesh geometry={geo} scale={[1.25, 0.6, 1.25]} position={[0, -0.25, 0]}>
        <meshStandardMaterial color="#4FB0C4" transparent opacity={0.28} roughness={0.2} depthWrite={false} />
      </mesh>
      {chunks.map(([x, z, sz, rot], i) => (
        <mesh key={i} position={[x, 0, z]} rotation={[rot, rot * 2, 0]} scale={[sz, sz * 0.6, sz]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#EAF4FA" roughness={0.4} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/* -------------------------------- HMS Hawke -------------------------------- */
/** Edgar-class protected cruiser: ram bow, tumblehome hull, two raked funnels, fighting tops,
 *  9.2-inch guns fore and aft behind shields, 6-inch casemates, boats, white ensign. */
export const RealHawke: React.FC<{ p?: V3; ry?: number; s?: number }> = ({ p = [0, 0, 0], ry = 0, s = 1 }) => {
  const frame = useCurrentFrame();
  const L = 44, B = 7, D = 6.2;
  const hull = useMemo(() => {
    const NX = 120, NS = 24;
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, x = -L / 2 + u * L;
      const bow = u > 0.7 ? Math.pow(Math.max(0, 1 - (u - 0.7) / 0.3), 0.85) : 1;
      const stern = u < 0.1 ? 0.35 + 0.65 * Math.sqrt(u / 0.1) : 1;
      const hb = (B / 2) * Math.min(bow, stern);
      const sheer = D + (u > 0.75 ? (u - 0.75) * 4 * 1.2 : 0); // raised forecastle
      for (let j = 0; j <= NS; j++) {
        const v = j / NS;
        const y = v * sheer;
        const bilge = Math.sin(Math.min(1, v * 2.4) * Math.PI / 2);
        const tumble = 1 - Math.max(0, v - 0.65) * 0.35; // tumblehome above the waterline
        const ram = u > 0.93 ? (u - 0.93) / 0.07 * 1.6 * (1 - v) : 0; // the underwater ram juts forward
        pos.push(x + ram, y, hb * bilge * tumble);
      }
    }
    const row = NS + 1;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const n = pos.length / 3, pos2 = pos.slice(), idx2 = idx.slice();
    for (let k = 0; k < n; k++) pos2.push(pos[k * 3], pos[k * 3 + 1], -pos[k * 3 + 2]);
    for (let k = 0; k < idx.length; k += 3) idx2.push(idx[k] + n, idx[k + 2] + n, idx[k + 1] + n);
    const uv: number[] = [];
    for (let k = 0; k < 2; k++) for (let i = 0; i <= NX; i++) for (let j = 0; j <= NS; j++) uv.push(i / NX, j / NS);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos2, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx2);
    g.computeVertexNormals();
    return g;
  }, []);
  const hullTex = useCanvasTexture(1024, 128, (ctx) => {
    ctx.fillStyle = "#2E2A28";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = "#6E767C";
    ctx.fillRect(0, 0, 1024, 128 * 0.6);
    for (let y = 8; y < 77; y += 9) { ctx.fillStyle = "rgba(0,0,0,0.1)"; ctx.fillRect(0, y, 1024, 1); }
    for (let x = 80; x < 900; x += 15) { ctx.fillStyle = "#24282C"; ctx.beginPath(); ctx.arc(x, 30, 2.6, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 40; i++) { ctx.fillStyle = "rgba(90,60,40,0.18)"; ctx.fillRect((i * 97) % 1024, 34, 2, 30); }
  }, []);
  const grey = "#767E84", dark = "#2A2E32";
  const box = (l: number, h: number, d: number, r = 0.15) => new RoundedBoxGeometry(l, h, d, 2, r);
  const smoke = Array.from({ length: 10 }, (_, i) => i);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh geometry={hull} position={[0, -2.6, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={hullTex} roughness={0.55} metalness={0.25} side={THREE.DoubleSide} />
      </mesh>
      {/* decks */}
      <mesh position={[-1, D - 2.58, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[L * 0.84, B * 0.86]} />
        <meshStandardMaterial color="#9A8A70" roughness={0.85} />
      </mesh>
      {/* central superstructure, conning tower, bridge */}
      <mesh geometry={box(16, 2.2, 4.6)} position={[-1, 4.7, 0]} castShadow>
        <meshStandardMaterial color={grey} roughness={0.6} metalness={0.25} />
      </mesh>
      <mesh position={[8.4, 4.9, 0]} castShadow>
        <cylinderGeometry args={[1.1, 1.2, 2.4, 18]} />
        <meshStandardMaterial color={grey} roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh geometry={box(3.4, 1.2, 6.4, 0.1)} position={[7.8, 6.7, 0]} castShadow>
        <meshStandardMaterial color="#8A9298" roughness={0.6} />
      </mesh>
      <mesh position={[7.8, 6.8, 3.21]}>
        <planeGeometry args={[3.0, 0.4]} />
        <meshStandardMaterial color="#1A2026" roughness={0.2} metalness={0.4} />
      </mesh>
      {/* two raked oval funnels with black tops, and steam pipes */}
      {[-4.5, 1.5].map((x, i) => (
        <group key={x} position={[x, 8.4, 0]} rotation={[0, 0, 0.1]}>
          <mesh scale={[1.25, 1, 1]} castShadow>
            <cylinderGeometry args={[1.0, 1.1, 7.0, 22]} />
            <meshStandardMaterial color="#868E94" roughness={0.55} metalness={0.25} />
          </mesh>
          <mesh position={[0, 3.2, 0]} scale={[1.25, 1, 1]}>
            <cylinderGeometry args={[1.02, 1.02, 0.9, 22]} />
            <meshStandardMaterial color="#141414" roughness={0.6} />
          </mesh>
          <mesh position={[-1.1, 0.6, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 6.6, 8]} />
            <meshStandardMaterial color="#5A6066" metalness={0.5} />
          </mesh>
          {smoke.map((k) => {
            const t = ((frame / 30) * 0.45 + k / 10 + i * 0.05) % 1;
            return (
              <mesh key={k} position={[-t * 7, 3.8 + t * 5, (k % 3 - 1) * 0.5]}>
                <sphereGeometry args={[0.8 + t * 2.4, 10, 8]} />
                <meshStandardMaterial color="#4A4A50" transparent opacity={0.4 * (1 - t)} depthWrite={false} roughness={1} />
              </mesh>
            );
          })}
        </group>
      ))}
      {/* ventilator cowls */}
      {[-7.5, -2, 4.5].map((x) => [-1.6, 1.6].map((z) => (
        <group key={`${x}${z}`} position={[x, 6.2, z]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.18, 1.0, 10]} />
            <meshStandardMaterial color="#868E94" />
          </mesh>
          <mesh position={[0, 0.55, 0.12]} rotation={[0.6, z > 0 ? 0.4 : -0.4, 0]}>
            <torusGeometry args={[0.24, 0.1, 8, 12, Math.PI]} />
            <meshStandardMaterial color="#868E94" side={THREE.DoubleSide} />
          </mesh>
        </group>
      )))}
      {/* masts with fighting tops and yards */}
      {[-13, 10].map((x) => (
        <group key={x} position={[x, 3.6, 0]}>
          <mesh position={[0, 7, 0]}>
            <cylinderGeometry args={[0.18, 0.3, 14, 10]} />
            <meshStandardMaterial color="#6A6E72" metalness={0.4} />
          </mesh>
          <mesh position={[0, 9.5, 0]}>
            <cylinderGeometry args={[1.1, 0.9, 0.9, 16]} />
            <meshStandardMaterial color={grey} metalness={0.3} />
          </mesh>
          <mesh position={[0, 12.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 6, 6]} />
            <meshStandardMaterial color="#3A3E42" />
          </mesh>
        </group>
      ))}
      {/* 9.2-inch guns behind curved shields, fore and aft */}
      {[[15.5, 1], [-17, -1]].map(([x, dir]) => (
        <group key={x} position={[x, 4.0 + (dir > 0 ? 0.6 : 0), 0]} rotation={[0, dir > 0 ? 0 : Math.PI, 0]}>
          <mesh>
            <cylinderGeometry args={[1.5, 1.6, 0.4, 20]} />
            <meshStandardMaterial color={dark} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[1.3, 1.4, 1.6, 20, 1, false, -Math.PI * 0.75, Math.PI * 1.5]} />
            <meshStandardMaterial color={grey} metalness={0.3} roughness={0.55} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[2.4, 0.9, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.16, 0.24, 4.2, 12]} />
            <meshStandardMaterial color="#3A3E42" metalness={0.6} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* 6-inch casemate guns along the sides */}
      {[-9, -3, 3].map((x) => [-1, 1].map((sd) => (
        <group key={`${x}${sd}`} position={[x, 2.4, sd * (B / 2 - 0.15)]}>
          <mesh scale={[1, 1, 0.5]}>
            <sphereGeometry args={[0.7, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={grey} metalness={0.3} />
          </mesh>
          <mesh position={[0.4, 0.2, sd * 0.8]} rotation={[sd * Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.12, 2.0, 10]} />
            <meshStandardMaterial color="#3A3E42" metalness={0.6} />
          </mesh>
        </group>
      )))}
      {/* ship's boats on their crutches */}
      {[-6, -1.5, 3].map((x) => [-1, 1].map((sd) => (
        <mesh key={`${x}${sd}`} position={[x, 6.2, sd * 2.0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.5]}>
          <capsuleGeometry args={[0.4, 2.0, 4, 10]} />
          <meshStandardMaterial color="#E8E4DA" roughness={0.6} />
        </mesh>
      )))}
      {/* deck rails */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[-1, D - 1.95, sd * (B / 2 - 0.25)]}>
          <boxGeometry args={[L * 0.82, 0.06, 0.06]} />
          <meshStandardMaterial color="#C8CCD0" />
        </mesh>
      ))}
      {/* white ensign at the stern */}
      <group position={[-22, 5.6, 0]}>
        <mesh position={[0, 1, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 3, 6]} />
          <meshStandardMaterial color="#D8D4CC" />
        </mesh>
        <mesh position={[-0.9, 2.1, 0]} rotation={[0, 0, Math.sin(frame * 0.2) * 0.05]}>
          <planeGeometry args={[1.8, 1.1]} />
          <meshStandardMaterial color="#F4F0E6" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.9, 2.1, 0.01]}>
          <planeGeometry args={[1.8, 0.16]} />
          <meshStandardMaterial color="#C8282E" side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.9, 2.1, 0.012]}>
          <planeGeometry args={[0.16, 1.1]} />
          <meshStandardMaterial color="#C8282E" side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* bow wave */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[18, -2.3, sd * 2.2]} rotation={[-Math.PI / 2, 0, sd * 0.4]}>
          <planeGeometry args={[9, 1.6]} />
          <meshStandardMaterial color="#F2F6F8" transparent opacity={0.6} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

/* ------------------------------- the lifeboat ------------------------------- */
/** A 30-ft clinker-built lifeboat: white planked hull, varnished gunwale and thwarts, ship's name
 *  on the bow, oars stowed along the thwarts (nothing sticking through the people). */
export const RealLifeboat: React.FC<{ p?: V3; ry?: number; s?: number; lantern?: boolean; children?: React.ReactNode; rock?: number; name?: string }> = ({
  p = [0, 0, 0],
  ry = 0,
  s = 1,
  lantern = false,
  children,
  rock = 1,
  name = "TITANIC",
}) => {
  const frame = useCurrentFrame();
  const L = 7, B = 2.3, D = 1.0;
  const hull = useMemo(() => {
    const NX = 48, NS = 18;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, x = -L / 2 + u * L;
      const hb = (B / 2) * Math.pow(Math.sin(Math.PI * u), 0.55);
      const sheer = D + Math.pow(Math.abs(u - 0.5) * 2, 3) * 0.35;
      for (let j = 0; j <= NS; j++) {
        const v = j / NS, a = (v - 0.5) * Math.PI;
        pos.push(x, -Math.cos(a) * sheer + D, Math.sin(a) * hb);
        uv.push(u, v);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  const planks = useCanvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = "#F2EEE4";
    ctx.fillRect(0, 0, 1024, 256);
    for (let y = 0; y < 256; y += 16) {
      const g = ctx.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, "rgba(0,0,0,0.14)");
      g.addColorStop(0.25, "rgba(255,255,255,0.0)");
      g.addColorStop(1, "rgba(0,0,0,0.04)");
      ctx.fillStyle = g;
      ctx.fillRect(0, y, 1024, 16);
    }
    for (let x = 0; x < 1024; x += 3) { ctx.fillStyle = "rgba(0,0,0,0.05)"; ctx.fillRect(x, (x * 7) % 256, 1, 2); }
    ctx.fillStyle = "#2A2E36";
    ctx.font = "bold 22px Georgia, serif";
    ctx.textAlign = "center";
    for (const [x, sc] of [[930, 1], [94, -1]] as const) {
      ctx.save(); ctx.translate(x, 210); ctx.scale(sc, 1); ctx.fillText(name, 0, 0); ctx.restore();
    }
  }, [name]);
  const wood = useCanvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = "#9A6A40";
    ctx.fillRect(0, 0, 512, 256);
    for (let y = 0; y < 256; y += 14) { ctx.fillStyle = "rgba(40,20,10,0.35)"; ctx.fillRect(0, y, 512, 2); }
    for (let i = 0; i < 120; i++) { ctx.strokeStyle = "rgba(70,40,20,0.25)"; ctx.beginPath(); const y = (i * 37) % 256; ctx.moveTo(0, y); ctx.bezierCurveTo(170, y + 4, 340, y - 4, 512, y); ctx.stroke(); }
  }, []);
  const bob = Math.sin(frame * 0.07) * 0.05 * rock;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[Math.sin(frame * 0.05) * 0.025 * rock, ry, Math.sin(frame * 0.06 + 1) * 0.02 * rock]} scale={s}>
      <mesh geometry={hull} castShadow receiveShadow>
        <meshStandardMaterial map={planks} roughness={0.55} side={THREE.FrontSide} />
      </mesh>
      <mesh geometry={hull}>
        <meshStandardMaterial map={wood} roughness={0.7} side={THREE.BackSide} />
      </mesh>
      {/* varnished gunwale, following the sheer */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0, D + 0.02, sd * (B / 2 - 0.02)]} scale={[1, 1, 1]}>
          <boxGeometry args={[L * 0.86, 0.08, 0.1]} />
          <meshStandardMaterial color="#7A4A26" roughness={0.35} />
        </mesh>
      ))}
      {/* floorboards, thwarts, stowed oars, mast and sail bundle */}
      <mesh position={[0, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[5.6, 1.2]} />
        <meshStandardMaterial map={wood} roughness={0.75} />
      </mesh>
      {[-2.2, -0.9, 0.4, 1.7].map((x) => (
        <mesh key={x} position={[x, 0.5, 0]} castShadow>
          <boxGeometry args={[0.28, 0.06, 2.0 * Math.pow(Math.sin(Math.PI * ((x + 3.5) / 7)), 0.55)]} />
          <meshStandardMaterial map={wood} roughness={0.5} />
        </mesh>
      ))}
      {[-0.35, 0.35].map((z) => (
        <mesh key={z} position={[0, 0.58, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 4.6, 6]} />
          <meshStandardMaterial color="#C8A070" roughness={0.6} />
        </mesh>
      ))}
      {lantern ? (
        <group position={[2.85, 1.25, 0]}>
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
            <meshStandardMaterial color="#2A2A2A" />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.08, 0.1, 0.22, 10]} />
            <meshStandardMaterial color="#FFE2A0" emissive="#FFB050" emissiveIntensity={3.2} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <coneGeometry args={[0.12, 0.1, 10]} />
            <meshStandardMaterial color="#1E1E1E" metalness={0.5} />
          </mesh>
          <pointLight color="#FFB060" intensity={7 + Math.sin(frame * 0.7) * 0.6} distance={8} decay={1.4} />
        </group>
      ) : null}
      {children}
    </group>
  );
};

/* --------------------------- underwater, realistic --------------------------- */
const bladeGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.18);
    sh.bezierCurveTo(0.55, -0.3, 1.0, -0.22, 1.08, 0.02);
    sh.bezierCurveTo(1.04, 0.28, 0.5, 0.36, 0, 0.18);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 });
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const tw = 0.9 * (1 - x * 0.55); // pitch twist, steeper at the root
      pos.setXYZ(i, x, y * Math.cos(tw) - z * Math.sin(tw), y * Math.sin(tw) + z * Math.cos(tw));
    }
    geo.computeVertexNormals();
    g = geo;
    return g;
  };
})();

const Screw: React.FC<{ p: V3; blades: number; r: number; spin: number }> = ({ p, blades, r, spin }) => (
  <group position={p} rotation={[spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <sphereGeometry args={[r * 0.2, 18, 14]} />
      <meshStandardMaterial color="#B8863A" metalness={0.75} roughness={0.32} />
    </mesh>
    <mesh position={[r * 0.18, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[r * 0.19, r * 0.35, 18]} />
      <meshStandardMaterial color="#B8863A" metalness={0.75} roughness={0.32} />
    </mesh>
    {Array.from({ length: blades }).map((_, i) => (
      <group key={i} rotation={[(i / blades) * Math.PI * 2, 0, 0]}>
        <mesh geometry={bladeGeo()} scale={[r, r, r]} rotation={[0, Math.PI / 2, Math.PI / 2]} castShadow>
          <meshStandardMaterial color="#C99A48" metalness={0.75} roughness={0.28} side={THREE.DoubleSide} />
        </mesh>
      </group>
    ))}
    <mesh position={[-r * 1.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[r * 0.07, r * 0.09, r * 3.2, 12]} />
      <meshStandardMaterial color="#4A4A4A" metalness={0.6} roughness={0.4} />
    </mesh>
  </group>
);

/** Looking up at a liner's stern from underwater: red antifouling hull, rudder, three bronze screws,
 *  shafts and bossings, god rays, drifting particles, rising bubbles, a lifeboat being drawn in. */
export const RealUnderwater: React.FC<{ boat?: number; livery?: "black" | "hospital" }> = ({ boat = 0, livery = "hospital" }) => {
  const frame = useCurrentFrame();
  const spin = frame * 0.3;
  const specks = useMemo(() => { const r = rng(31); return Array.from({ length: 120 }, () => [(r() - 0.5) * 30, r() * 14, (r() - 0.5) * 20, r()] as const); }, []);
  const bubbles = useMemo(() => { const r = rng(14); return Array.from({ length: 80 }, () => [(r() - 0.5) * 6, r() * 10, (r() - 0.5) * 6, 0.03 + r() * 0.1, r()] as const); }, []);
  const grad = useCanvasTexture(16, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#5ABED8");
    g.addColorStop(0.45, "#1E6E90");
    g.addColorStop(1, "#06243A");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
  }, []);
  return (
    <>
      <mesh>
        <sphereGeometry args={[80, 24, 16]} />
        <meshBasicMaterial map={grad} side={THREE.BackSide} fog={false} />
      </mesh>
      <fog attach="fog" args={["#145E7E", 5, 48]} />
      <hemisphereLight args={["#A8E6F4", "#0A3044", 1.7]} />
      <directionalLight position={[3, 30, 6]} intensity={3.0} color="#D8F8FF" />
      <pointLight position={[-4, 6, 6]} intensity={40} distance={30} color="#AEE8F4" />
      {/* the ship itself, keel above us; the stern sits over the screws */}
      <RealLiner p={[22, 11.4, 0]} ry={0} s={1.0} livery={livery} funnel="#C8903C" smokeOn={false} />
      {/* rudder */}
      <mesh position={[-9.4, 8.2, 0]}>
        <boxGeometry args={[2.4, 4.4, 0.35]} />
        <meshStandardMaterial color="#7A2A22" roughness={0.6} />
      </mesh>
      <Screw p={[-7.8, 7.0, 0]} blades={4} r={2.0} spin={spin} />
      <Screw p={[-4.0, 7.8, 3.0]} blades={3} r={2.5} spin={-spin * 0.9} />
      <Screw p={[-4.0, 7.8, -3.0]} blades={3} r={2.5} spin={spin * 0.9} />
      {[-3, 3].map((z) => (
        <mesh key={z} position={[1, 8.6, z]} rotation={[0, 0, Math.PI / 2 - 0.04]}>
          <cylinderGeometry args={[0.45, 0.8, 9, 14]} />
          <meshStandardMaterial color="#7A2A22" roughness={0.6} />
        </mesh>
      ))}
      {/* the surface overhead and a lifeboat silhouette being dragged toward the screws */}
      <mesh position={[0, 11.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshBasicMaterial color="#9AE0F2" transparent opacity={0.6} side={THREE.DoubleSide} fog={false} />
      </mesh>
      <mesh position={[2 - boat * 8, 10.8, 7]} scale={[3.4, 0.5, 1.1]}>
        <sphereGeometry args={[1, 18, 10]} />
        <meshStandardMaterial color="#20303A" roughness={0.8} />
      </mesh>
      {[-10, -4, 2, 8, 14].map((x, i) => (
        <Beam key={i} from={[x, 11, -6 + i * 2.5]} dir={[0.12, -1, 0.05]} len={18} w={2.2} h={2.2} opacity={0.07} color="#DDF8FF" />
      ))}
      {specks.map(([x, y, z, ph], i) => (
        <mesh key={i} position={[x + Math.sin(frame * 0.02 + ph * 6) * 0.3, y + Math.sin(frame * 0.03 + ph * 3) * 0.2, z]}>
          <sphereGeometry args={[0.025, 4, 3]} />
          <meshBasicMaterial color="#CFEFF6" transparent opacity={0.55} />
        </mesh>
      ))}
      {bubbles.map(([x, y, z, sz, ph], i) => {
        const t = ((frame / 30) * (0.35 + ph * 0.5) + ph * 5) % 1;
        return (
          <mesh key={`b${i}`} position={[-5 + x + Math.sin(t * 9 + ph * 6) * 0.25, 3 + ((y + t * 9) % 8), z]}>
            <sphereGeometry args={[sz, 10, 8]} />
            <meshPhysicalMaterial color="#EAFBFF" transparent opacity={0.55} roughness={0.05} clearcoat={1} />
          </mesh>
        );
      })}
    </>
  );
};

/* ------------------------------ dock gangway ------------------------------ */
/** A gangway from the quay (a) up to the ship's shell door (b), with rails, stanchions and a landing. */
export const Gangway: React.FC<{ a: V3; b: V3; w?: number }> = ({ a, b, w = 1.4 }) => {
  const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b);
  const d = Bv.clone().sub(A), len = d.length();
  const mid = A.clone().add(Bv).multiplyScalar(0.5);
  const pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  const yaw = Math.atan2(d.x, d.z);
  return (
    <group>
      <group position={mid.toArray()} rotation={[-pitch, yaw, 0, "YXZ"]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, 0.1, len]} />
          <meshStandardMaterial color="#6A5038" roughness={0.8} />
        </mesh>
        {Array.from({ length: Math.floor(len / 0.4) }).map((_, i) => (
          <mesh key={i} position={[0, 0.06, -len / 2 + 0.2 + i * 0.4]}>
            <boxGeometry args={[w * 0.95, 0.025, 0.05]} />
            <meshStandardMaterial color="#4A3626" />
          </mesh>
        ))}
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * w / 2, 0.95, 0]}>
              <boxGeometry args={[0.06, 0.06, len]} />
              <meshStandardMaterial color="#E8E4DA" />
            </mesh>
            <mesh position={[sd * w / 2, 0.5, 0]}>
              <boxGeometry args={[0.04, 0.04, len]} />
              <meshStandardMaterial color="#E8E4DA" />
            </mesh>
            {Array.from({ length: Math.floor(len / 0.9) + 1 }).map((_, i) => (
              <mesh key={i} position={[sd * w / 2, 0.48, -len / 2 + i * 0.9]}>
                <boxGeometry args={[0.05, 0.96, 0.05]} />
                <meshStandardMaterial color="#E8E4DA" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* landing block at the foot so it sits on the quay */}
      <mesh position={[a[0], a[1] + 0.12, a[2] + 0.3]} castShadow receiveShadow>
        <boxGeometry args={[w + 0.3, 0.24, 0.8]} />
        <meshStandardMaterial color="#5A4430" roughness={0.85} />
      </mesh>
      {/* the lit shell door at the top */}
      <mesh position={[b[0], b[1] + 0.9, b[2] - 0.02]}>
        <planeGeometry args={[w + 0.4, 2.0]} />
        <meshStandardMaterial color="#FFD9A0" emissive="#FFB060" emissiveIntensity={0.9} />
      </mesh>
    </group>
  );
};

/** Bunting: triangular flags hanging along a sagging line between two points. */
export const Bunting: React.FC<{ a: V3; b: V3; n?: number; sag?: number }> = ({ a, b, n = 18, sag = 1.2 }) => {
  const frame = useCurrentFrame();
  const colors = ["#C8282E", "#F4F0E6", "#1E3A8A", "#E2B23C", "#2E7A4A"];
  const pt = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  const tri = useMemo(() => { const sh = new THREE.Shape(); sh.moveTo(-0.22, 0); sh.lineTo(0.22, 0); sh.lineTo(0, -0.5); sh.closePath(); return new THREE.ShapeGeometry(sh); }, []);
  return (
    <group>
      {Array.from({ length: 24 }).map((_, i) => {
        const p0 = new THREE.Vector3(...pt(i / 24)), p1 = new THREE.Vector3(...pt((i + 1) / 24));
        const d = p1.clone().sub(p0);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        return (
          <mesh key={i} position={p0.clone().add(p1).multiplyScalar(0.5)} quaternion={q}>
            <cylinderGeometry args={[0.012, 0.012, d.length(), 4]} />
            <meshStandardMaterial color="#2A2A2A" />
          </mesh>
        );
      })}
      {Array.from({ length: n }).map((_, i) => {
        const t = (i + 0.5) / n;
        return (
          <mesh key={`f${i}`} geometry={tri} position={pt(t)} rotation={[Math.sin(frame * 0.15 + i) * 0.25, Math.atan2(b[0] - a[0], b[2] - a[2]) + Math.PI / 2, 0]}>
            <meshStandardMaterial color={colors[i % colors.length]} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        );
      })}
    </group>
  );
};
