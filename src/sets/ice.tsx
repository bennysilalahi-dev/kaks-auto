import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Dust, Lights, rng, V3 } from "../three/common";
import { frost, mudBrick } from "./textures";

/* ------------------------------------------------------------------ *
 *  Ice blocks and the ice-block wall.                                 *
 *  IceBlock: one frosted block (also used as a held prop).            *
 *  IceWall:  staggered courses; `built` lets a wall grow block by     *
 *            block (a block can be "in hand" and land on the wall).   *
 *  IcePit:   the cool interior of the ice house: round mud-brick      *
 *            walls, a light shaft from the opening, dust in the beam. *
 * ------------------------------------------------------------------ */

let iceMat: THREE.MeshPhysicalMaterial | null = null;
const getIceMat = () => {
  if (iceMat) return iceMat;
  iceMat = new THREE.MeshPhysicalMaterial({
    map: frost(),
    color: "#D6F3FF",
    roughness: 0.22,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    emissive: new THREE.Color("#6FBADB"),
    emissiveIntensity: 0.18,
    sheen: 0.4,
    sheenColor: new THREE.Color("#FFFFFF"),
  });
  return iceMat;
};

export const IceBlock: React.FC<{ size?: V3; position?: V3; rotation?: V3 }> = ({ size = [0.42, 0.26, 0.3], position = [0, 0, 0], rotation = [0, 0, 0] }) => {
  const mat = useMemo(() => getIceMat(), []);
  return (
    <mesh position={position} rotation={rotation} material={mat}>
      <boxGeometry args={size} />
    </mesh>
  );
};

/** Slot positions of a staggered wall (local space; wall runs along x, base at y = 0). */
export const iceWallSlots = (cols: number, rows: number, block: V3, gap = 0.04) => {
  const out: V3[] = [];
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? (block[0] + gap) / 2 : 0;
    for (let c = 0; c < cols - (r % 2 ? 1 : 0); c++) out.push([c * (block[0] + gap) + off - ((cols - 1) * (block[0] + gap)) / 2, block[1] / 2 + r * (block[1] + 0.02), 0]);
  }
  return out;
};

export const IceWall: React.FC<{ cols?: number; rows?: number; block?: V3; gap?: number; built?: number }> = ({ cols = 7, rows = 5, block = [0.9, 0.55, 0.7], gap = 0.04, built }) => {
  const slots = useMemo(() => iceWallSlots(cols, rows, block, gap), [cols, rows, block, gap]);
  const jit = useMemo(() => {
    const r = rng(12);
    return slots.map(() => [(r() - 0.5) * 0.04, (r() - 0.5) * 0.05, (r() - 0.5) * 0.06] as V3);
  }, [slots]);
  const n = built === undefined ? slots.length : Math.min(slots.length, Math.max(0, Math.floor(built)));
  return (
    <group>
      {slots.slice(0, n).map((p, i) => (
        <IceBlock key={i} size={block} position={[p[0] + jit[i][0], p[1], p[2] + jit[i][2]]} rotation={[0, jit[i][1], 0]} />
      ))}
    </group>
  );
};

/** Interior of the ice house: dim, cool, a warm shaft of light from above. */
export const IcePit: React.FC<{ wall?: { cols: number; rows: number; built?: number }; beam?: boolean }> = ({ wall = { cols: 7, rows: 5 }, beam = true }) => {
  const frame = useCurrentFrame();
  const walls = useMemo(() => mudBrick("#7A5A3A", [10, 3]), []);
  const floorT = useMemo(() => mudBrick("#5E4630", [6, 6]), []);
  const beamMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: "#FFE6B0", transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }),
    [],
  );
  return (
    <>
      <Lights bg="#0D0A10" fog={["#120E14", 6, 26]} sun={0.35} keyPos={[2, 8, 4]} keyColor="#9FB8E0" hemi={0.35} sky="#5A6E9A" ground="#2A1E16" />
      {/* round brick wall + floor */}
      <mesh position={[0, 6, 0]}>
        <cylinderGeometry args={[8, 8, 12, 48, 1, true]} />
        <meshStandardMaterial map={walls} roughness={1} side={THREE.BackSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[8, 48]} />
        <meshStandardMaterial map={floorT} roughness={1} />
      </mesh>
      {/* the opening and its light shaft */}
      {beam ? (
        <>
          <mesh position={[0.6, 6.5, 0.4]} rotation={[0, 0, 0.06]} material={beamMat}>
            <cylinderGeometry args={[0.9, 2.6, 13, 32, 1, true]} />
          </mesh>
          <spotLight position={[0.9, 12.5, 0.6]} target-position={[0, 0, 0]} angle={0.32} penumbra={0.6} intensity={55} distance={30} decay={1.6} color="#FFE2A8" />
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[2.2, 32]} />
            <meshBasicMaterial color="#FFE2A8" transparent opacity={0.12 + Math.sin(frame * 0.05) * 0.01} depthWrite={false} toneMapped={false} />
          </mesh>
          <Dust count={160} area={[3.4, 9, 3.4]} center={[0.4, 4.5, 0.3]} color="#FFE9C0" size={0.025} />
        </>
      ) : null}
      {/* cool fill from the ice */}
      <pointLight position={[0, 3.5, 1.5]} color="#8FD3F0" intensity={2.2} distance={12} decay={1.4} />
      <group position={[0, 0, -3.2]}>
        <IceWall cols={wall.cols} rows={wall.rows} built={wall.built} />
      </group>
    </>
  );
};
