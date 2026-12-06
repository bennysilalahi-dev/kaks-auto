import React, { useMemo } from "react";
import * as THREE from "three";
import { Dust, Lights, rng, V3 } from "../three/common";
import { Sky } from "../three/sea";
import { glow, mudBrick } from "./textures";
import { IceWall } from "./ice";

/* ------------------------------------------------------------------ *
 *  Desert summer: golden dunes, a mud-brick cone dome (ice house),    *
 *  a stepped shade wall with freezing channels, shrubs and rocks.     *
 *  Exports desertHeight() so actors and props sit on the sand, and    *
 *  DESERT_MARKS: named standing spots for staging.                    *
 * ------------------------------------------------------------------ */

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export const DOME: V3 = [0, 0, -34];
export const DOME_R = 9.5;
export const DOME_H = 22;
const WALL_Z = -24;

/** Sand height. The yard around the dome and wall is flat; dunes roll beyond. */
export const desertHeight = (x: number, z: number) => {
  const yard = smooth(26, 55, Math.hypot(x - DOME[0] + 8, (z - DOME[2] - 6) * 0.8));
  const dunes = 3.2 * Math.sin(x * 0.03 + 1.2 * Math.sin(z * 0.017)) + 2.2 * Math.sin(z * 0.025 - x * 0.012) + 2.4 * vnoise(x * 0.04, z * 0.04);
  return yard * Math.max(0, dunes + 2) + 0.25 * vnoise(x * 0.3, z * 0.3);
};

/** Named staging spots (x, z). Feet height comes from desertHeight. */
export const DESERT_MARKS = {
  doorway: [0, DOME[2] + DOME_R + 2.5] as [number, number],
  yard: [6, -12] as [number, number],
  wallBase: [-20, WALL_Z + 3] as [number, number],
  pools: [-20, WALL_Z + 7] as [number, number],
  duneTop: [34, 18] as [number, number],
  approachStart: [26, 14] as [number, number],
};

const Sand: React.FC = () => {
  const geo = useMemo(() => {
    const size = 420, seg = 220;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, desertHeight(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const col = new Float32Array(p.count * 3);
    const a = new THREE.Color("#EC9A36"), b = new THREE.Color("#C9722A"), c = new THREE.Color("#F4B85A");
    for (let i = 0; i < p.count; i++) {
      const n = vnoise(p.getX(i) * 0.08, p.getZ(i) * 0.08) * 0.7 + vnoise(p.getX(i) * 0.6, p.getZ(i) * 0.6) * 0.3;
      const k = a.clone().lerp(b, n * 0.7).lerp(c, Math.max(0, p.getY(i) - 3) * 0.08);
      col.set([k.r, k.g, k.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
};

/** The cone-shaped ice house (yakhchal style), mud brick, small arched door. */
const Dome: React.FC = () => {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      pts.push(new THREE.Vector2(DOME_R * Math.pow(1 - t, 0.72) + 0.02, 1.4 + t * (DOME_H - 1.4)));
    }
    return new THREE.LatheGeometry(pts, 64);
  }, []);
  const tex = useMemo(() => mudBrick("#D08E44", [14, 10]), []);
  const baseTex = useMemo(() => mudBrick("#B97C3C", [16, 1]), []);
  return (
    <group position={DOME}>
      <mesh geometry={geo}>
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[DOME_R + 0.4, DOME_R + 0.7, 1.4, 64]} />
        <meshStandardMaterial map={baseTex} roughness={0.95} />
      </mesh>
      {/* arched doorway */}
      <group position={[0, 0, DOME_R + 0.45]}>
        <mesh position={[0, 1.15, 0]}>
          <planeGeometry args={[1.3, 2.3]} />
          <meshBasicMaterial color="#2A170C" toneMapped={false} />
        </mesh>
        <mesh position={[0, 2.3, 0.001]}>
          <circleGeometry args={[0.65, 24, 0, Math.PI]} />
          <meshBasicMaterial color="#2A170C" toneMapped={false} />
        </mesh>
      </group>
      {/* vent holes near the top */}
      {new Array(8).fill(0).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const y = DOME_H * 0.72;
        const r = DOME_R * Math.pow(1 - (y - 1.4) / (DOME_H - 1.4), 0.72) + 0.05;
        return (
          <mesh key={i} position={[Math.sin(a) * r, y, Math.cos(a) * r]} rotation={[0, a, 0]}>
            <circleGeometry args={[0.18, 12]} />
            <meshBasicMaterial color="#3A2212" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Long stepped shade wall with buttresses, and the freezing channels in its shadow. */
const ShadeWall: React.FC<{ night?: boolean; ice?: boolean }> = ({ night, ice }) => {
  const tex = useMemo(() => mudBrick("#C88A44", [10, 2]), []);
  const steps = [-46, -38, -30, -22, -14];
  return (
    <group position={[0, 0, WALL_Z]}>
      {steps.map((x, i) => (
        <mesh key={i} position={[x, (9 - i * 0.6) / 2, 0]}>
          <boxGeometry args={[8.2, 9 - i * 0.6, 1.6]} />
          <meshStandardMaterial map={tex} roughness={0.95} />
        </mesh>
      ))}
      {new Array(9).fill(0).map((_, i) => (
        <mesh key={i} position={[-49 + i * 4.3, 2.6, 1.6]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[0.9, 5.4, 1.6]} />
          <meshStandardMaterial map={tex} roughness={0.95} />
        </mesh>
      ))}
      {/* channels: dry in summer, iced at night */}
      {[5, 8.5].map((z) => (
        <group key={z} position={[-30, 0, z]}>
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[34, 2.2]} />
            <meshStandardMaterial color={night ? "#5C8FB8" : "#B98A4A"} roughness={night ? 0.15 : 1} metalness={0} />
          </mesh>
          {[-1.25, 1.25].map((e) => (
            <mesh key={e} position={[0, 0.15, e]}>
              <boxGeometry args={[34.4, 0.3, 0.3]} />
              <meshStandardMaterial map={tex} roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
      {ice ? (
        <group position={[-12, 0, 6.8]}>
          <IceWall cols={6} rows={1} block={[1.2, 0.7, 0.9]} gap={0.9} />
        </group>
      ) : null}
    </group>
  );
};

/** Seeded scrub bushes and rocks across the sand. */
const Scrub: React.FC = () => {
  const items = useMemo(() => {
    const r = rng(404);
    return new Array(46).fill(0).map(() => {
      const x = (r() - 0.5) * 160, z = (r() - 0.5) * 140 - 10;
      return { x, z, s: 0.5 + r() * 0.9, rock: r() > 0.7, rot: r() * 6 };
    }).filter((it) => Math.hypot(it.x - DOME[0], it.z - DOME[2]) > DOME_R + 4 && !(it.z > WALL_Z - 2 && it.z < WALL_Z + 11 && it.x < -8 && it.x > -52));
  }, []);
  return (
    <>
      {items.map((it, i) =>
        it.rock ? (
          <mesh key={i} position={[it.x, desertHeight(it.x, it.z) + it.s * 0.25, it.z]} rotation={[0, it.rot, 0]} scale={[it.s, it.s * 0.55, it.s * 0.8]}>
            <dodecahedronGeometry args={[0.6, 0]} />
            <meshStandardMaterial color="#9A7650" roughness={1} flatShading />
          </mesh>
        ) : (
          <group key={i} position={[it.x, desertHeight(it.x, it.z), it.z]} rotation={[0, it.rot, 0]} scale={it.s}>
            {[[0, 0.3, 0, 0.5], [0.35, 0.22, 0.1, 0.35], [-0.3, 0.2, -0.1, 0.38]].map(([x, y, z, s], k) => (
              <mesh key={k} position={[x, y, z]} scale={[s, s * 0.7, s]}>
                <icosahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color={k ? "#8C8A42" : "#7A7A38"} roughness={1} flatShading />
              </mesh>
            ))}
          </group>
        ),
      )}
    </>
  );
};

/** Big bright sun disc + halo, placed far along the key-light direction. */
const Sun: React.FC<{ dir: V3; color?: string; size?: number }> = ({ dir, color = "#FFF7DD", size = 9 }) => {
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(260);
  const halo = useMemo(() => glow(), []);
  return (
    <group position={[d.x, d.y, d.z]}>
      <mesh>
        <sphereGeometry args={[size, 24, 12]} />
        <meshBasicMaterial color={color} toneMapped={false} fog={false} />
      </mesh>
      <sprite scale={[size * 9, size * 9, 1]}>
        <spriteMaterial map={halo} color={color} transparent opacity={0.65} depthWrite={false} fog={false} toneMapped={false} />
      </sprite>
    </group>
  );
};

export const DesertSummer: React.FC<{ night?: boolean; sunDir?: V3; iceRow?: boolean }> = ({ night, sunDir = [40, 34, -70], iceRow }) => (
  <>
    {night ? (
      <>
        <Lights bg="#0B1630" fog={["#14244A", 80, 320]} sun={2.2} keyPos={sunDir} keyColor="#AFC6FF" hemi={1.0} sky="#4A6EB8" ground="#2A2A44" />
        <Sky top="#050B1E" horizon="#1C2E5A" clouds={0.15} cloudColor="#2A3C6A" />
        <Sun dir={sunDir} color="#E8F0FF" size={5} />
      </>
    ) : (
      <>
        <Lights bg="#BFE2FF" fog={["#EBCB94", 140, 460]} sun={2.4} keyPos={sunDir} keyColor="#FFE6BC" hemi={0.6} sky="#D6E6FF" ground="#C07A30" />
        <Sky top="#1E7FD8" horizon="#BEE3FF" clouds={0.06} cloudColor="#FFFFFF" />
        <Sun dir={sunDir} />
      </>
    )}
    <Sand />
    <Dome />
    <ShadeWall night={night} ice={iceRow} />
    <Scrub />
    <Dust count={180} area={[70, 14, 70]} center={[0, 3, -5]} color={night ? "#BFD0FF" : "#FFF3D6"} size={0.1} />
  </>
);
