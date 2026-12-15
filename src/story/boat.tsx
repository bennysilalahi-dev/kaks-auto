import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng, type V3 } from "../three/common";
import { seaHeight, type SeaHole } from "../three/sea";
import { Iceberg, SeaMood, type Mood } from "../violet/sets";

/* ======================================================================== *
 *  oceanBoat set: an open wooden lifeboat that really floats.              *
 *  - the hull rides the same swell the Ocean draws (heave, pitch, roll)    *
 *  - the water is cut out inside the hull, so no sea shows in the boat     *
 *  - the floor boards sit above the waterline, the gunwale at knee height  *
 *    of the cartoon cast, so seated characters read from the chest up      *
 * ======================================================================== */

/** hull size (local metres; the boat's length runs along local x) */
export const BOAT = { L: 6.2, B: 2.1, D: 0.62, draft: 0.2, floor: 0.26, ry: -0.2 };
/** per-mood swell: gentle enough that the camera never dips into a crest */
const ROUGH: Record<Mood, number> = { atlantic: 0.38, aegean: 0.26, dawn: 0.24, night: 0.12 };
const SPEED: Record<Mood, number> = { atlantic: 1, aegean: 1, dawn: 1, night: 0.5 };

const EXP_LEN = 0.55; // half-beam along the length: sin(pi u)^EXP_LEN (pointed double-ender)
const EXP_SEC = 0.7; // section fullness: |sin a|^EXP_SEC (a U-shaped, not round, bilge)
const sheer = (u: number) => BOAT.D + 0.16 * (2 * u - 1) ** 2; // gunwale rises towards bow and stern
const halfBeam = (u: number) => (BOAT.B / 2) * Math.max(0, Math.sin(Math.PI * u)) ** EXP_LEN;
/** half-width of the hull at height y (local) at station u */
const widthAt = (u: number, y: number) => {
  const D = sheer(u);
  const c = Math.min(1, Math.max(-1, 1 - y / D));
  return halfBeam(u) * Math.sqrt(Math.max(0, 1 - c * c)) ** EXP_SEC;
};

const useHull = () =>
  useMemo(() => {
    const NX = 64, NS = 24, { L } = BOAT;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const white = new THREE.Color("#F4F0E6"), band = new THREE.Color("#2E4A8A"), bottom = new THREE.Color("#B8402E");
    const tmp = new THREE.Color();
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, x = -L / 2 + u * L, D = sheer(u), hb = halfBeam(u);
      for (let j = 0; j <= NS; j++) {
        const a = (j / NS - 0.5) * Math.PI;
        const y = D * (1 - Math.cos(a));
        pos.push(x, y, Math.sign(a) * Math.abs(Math.sin(a)) ** EXP_SEC * hb);
        // white topsides, a blue sheer stripe under the gunwale, red antifouling below the waterline
        tmp.copy(white);
        if (y > D - 0.11 && y < D - 0.03) tmp.copy(band);
        else if (y < BOAT.draft - 0.02) tmp.copy(bottom);
        col.push(tmp.r, tmp.g, tmp.b);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    let g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // make the front faces point outwards (keel normal pointing down)
    const keel = (NX / 2) * (NS + 1) + NS / 2;
    if ((g.attributes.normal as THREE.BufferAttribute).getY(keel) > 0) {
      const flip: number[] = [];
      for (let k = 0; k < idx.length; k += 3) flip.push(idx[k], idx[k + 2], idx[k + 1]);
      g = g.clone();
      g.setIndex(flip);
      g.computeVertexNormals();
    }
    return g;
  }, []);

/** the two gunwale rails, following the real sheer line */
const useRails = () =>
  useMemo(() => {
    const out: THREE.TubeGeometry[] = [];
    for (const sd of [-1, 1]) {
      const pts: THREE.Vector3[] = [];
      for (let i = 1; i < 40; i++) { const u = i / 40; pts.push(new THREE.Vector3(-BOAT.L / 2 + u * BOAT.L, sheer(u) + 0.015, sd * halfBeam(u))); }
      pts.unshift(new THREE.Vector3(-BOAT.L / 2, sheer(0) + 0.015, 0));
      pts.push(new THREE.Vector3(BOAT.L / 2, sheer(1) + 0.015, 0));
      out.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "centripetal"), 120, 0.045, 10, false));
    }
    return out;
  }, []);

/** floor boards: the inner hull section at floor height, with plank seams */
const useFloor = () =>
  useMemo(() => {
    const sh = new THREE.Shape();
    const N = 60, edge: [number, number][] = [];
    for (let i = 0; i <= N; i++) { const u = 0.04 + (i / N) * 0.92; edge.push([-BOAT.L / 2 + u * BOAT.L, widthAt(u, BOAT.floor) * 0.97]); }
    edge.forEach(([x, w], i) => (i === 0 ? sh.moveTo(x, w) : sh.lineTo(x, w)));
    for (let i = edge.length - 1; i >= 0; i--) sh.lineTo(edge[i][0], -edge[i][1]);
    sh.closePath();
    const g = new THREE.ShapeGeometry(sh, 4);
    g.rotateX(-Math.PI / 2); // shape y -> -z
    return g;
  }, []);
const usePlanks = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256; c.height = 256;
    const x = c.getContext("2d")!;
    const r = rng(41);
    for (let k = 0; k < 8; k++) {
      const v = 0.85 + r() * 0.2;
      x.fillStyle = `rgb(${Math.round(168 * v)},${Math.round(122 * v)},${Math.round(78 * v)})`;
      x.fillRect(0, k * 32, 256, 32);
      x.fillStyle = "rgba(60,36,18,0.55)"; x.fillRect(0, k * 32, 256, 2);
      for (let g = 0; g < 10; g++) { x.fillStyle = `rgba(90,58,30,${0.12 + r() * 0.12})`; x.fillRect(r() * 256, k * 32 + 4 + r() * 24, 30 + r() * 80, 1); }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.35, 1.4);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, []);

const Thwart: React.FC<{ x: number }> = ({ x }) => {
  const u = (x + BOAT.L / 2) / BOAT.L, y = BOAT.floor + 0.2;
  const w = widthAt(u, y + 0.03) * 2 - 0.04;
  return (
    <mesh position={[x, y, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.24, 0.05, w]} />
      <meshStandardMaterial color="#B0814E" roughness={0.75} />
    </mesh>
  );
};

const Oar: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, Math.PI / 2]}>
    <mesh castShadow>
      <cylinderGeometry args={[0.03, 0.03, 2.6, 12]} />
      <meshStandardMaterial color="#C8A070" roughness={0.65} />
    </mesh>
    <mesh position={[0, -1.45, 0]} castShadow>
      <boxGeometry args={[0.16, 0.5, 0.025]} />
      <meshStandardMaterial color="#C8A070" roughness={0.65} />
    </mesh>
  </group>
);

/** a small open lifeboat floating on the swell; children ride in it (local coordinates) */
export const FloatingBoat: React.FC<{ mood: Mood; lantern?: boolean; children?: React.ReactNode }> = ({ mood, lantern = false, children }) => {
  const frame = useCurrentFrame();
  const hull = useHull();
  const rails = useRails();
  const floor = useFloor();
  const planks = usePlanks();
  const rough = ROUGH[mood], t = (frame / 30) * SPEED[mood];
  const { ry, L, draft } = BOAT;
  const c = Math.cos(ry), s = Math.sin(ry);
  const at = (lx: number, lz: number) => seaHeight(lx * c + lz * s, -lx * s + lz * c, t, rough);
  const h0 = at(0, 0);
  const pitch = Math.atan2(at(L * 0.4, 0) - at(-L * 0.4, 0), L * 0.8) * 0.75;
  const roll = Math.atan2(at(0, -0.8) - at(0, 0.8), 1.6) * 0.6;
  return (
    <group position={[0, h0 - draft, 0]} rotation={[0, ry, 0]}>
      <group rotation={[roll, 0, pitch]}>
        <mesh geometry={hull} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.5} side={THREE.FrontSide} />
        </mesh>
        <mesh geometry={hull} receiveShadow>
          <meshStandardMaterial color="#9C6E44" roughness={0.8} side={THREE.BackSide} />
        </mesh>
        {rails.map((g, i) => (
          <mesh key={i} geometry={g} castShadow>
            <meshStandardMaterial color="#7A5030" roughness={0.6} />
          </mesh>
        ))}
        <mesh geometry={floor} position={[0, BOAT.floor, 0]} receiveShadow>
          <meshStandardMaterial map={planks} roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
        {[-1.55, -0.25, 1.05].map((x) => <Thwart key={x} x={x} />)}
        {/* stem and stern posts */}
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * (L / 2 - 0.02), sheer(sd > 0 ? 1 : 0) + 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, 0.22, 12]} />
            <meshStandardMaterial color="#7A5030" roughness={0.6} />
          </mesh>
        ))}
        {/* oars resting on the thwarts along the far side, a coil of rope and a water tin */}
        <Oar p={[-0.4, BOAT.floor + 0.26, -0.5]} />
        <Oar p={[0.1, BOAT.floor + 0.29, -0.62]} ry={Math.PI} />
        <mesh position={[-2.6, BOAT.floor + 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.14, 0.035, 10, 28]} />
          <meshStandardMaterial color="#C8A868" roughness={0.9} />
        </mesh>
        <mesh position={[2.25, BOAT.floor + 0.13, 0.1]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.26, 20]} />
          <meshStandardMaterial color="#8A9298" metalness={0.5} roughness={0.4} />
        </mesh>
        {lantern ? (
          <group position={[-L / 2 + 0.45, sheer(0.07) + 0.45, 0]}>
            <mesh position={[0, -0.25, 0]}>
              <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
              <meshStandardMaterial color="#2A2A2A" />
            </mesh>
            <mesh>
              <boxGeometry args={[0.16, 0.22, 0.16]} />
              <meshStandardMaterial color="#FFE2A0" emissive="#FFB050" emissiveIntensity={3} />
            </mesh>
            <pointLight color="#FFB060" intensity={6 + Math.sin(frame * 0.7) * 0.6} distance={7} decay={1.5} />
          </group>
        ) : null}
        {children}
      </group>
    </group>
  );
};

/** the whole oceanBoat set: sky + swell (cut out inside the hull) + the floating boat */
export const OceanBoat: React.FC<{ mood?: Mood; icebergs?: boolean; children?: React.ReactNode }> = ({ mood = "atlantic", icebergs = false, children }) => {
  const u = (BOAT.draft + 0.02) / BOAT.D;
  const hole: SeaHole = { x: 0, z: 0, ry: BOAT.ry, len: BOAT.L, beam: (BOAT.B / 2) * Math.sqrt(Math.max(0, 1 - (1 - u) ** 2)) ** EXP_SEC * 0.98 };
  return (
    <>
      <SeaMood mood={mood} rough={ROUGH[mood]} hole={hole} shadowAt={[0, 0, 0]} shadowSize={8} />
      {icebergs && <><Iceberg p={[60, -1, -150]} s={10} seed={5} /><Iceberg p={[-50, -1, -110]} s={6} seed={8} /></>}
      <FloatingBoat mood={mood} lantern={mood === "night"}>{children}</FloatingBoat>
    </>
  );
};
