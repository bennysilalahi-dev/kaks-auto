import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Lights, rng, type V3 } from "../three/common";
import { Ocean, Rain, Sky, seaHeight, type Wall } from "../three/sea";
import { SeaMood, type Mood } from "../violet/sets";

/* ======================================================================== *
 *  yacht set: a 44-ft sailing yacht that floats on the swell.              *
 *  Local frame: bow towards +x, deck top at y = DECK (children stand on    *
 *  it and ride every heave, pitch and roll with the hull).                 *
 *  setProps: mood day | sunset | night | dawn | storm; rig full | reefed | *
 *  broken | jury; tether (a harness line trailing over the side);          *
 *  wave (a rogue wall of water rolls in and knocks the boat flat);         *
 *  island (Hawaii on the horizon); ship (a research vessel standing by).   *
 * ======================================================================== */

export const YDECK = 1.05;
const L = 13.4, HALF = L / 2;
export type YachtMood = "day" | "sunset" | "night" | "dawn" | "storm";
export type YachtRig = "full" | "reefed" | "broken" | "jury";

/** deck outline: half-beam along the length (transom at -x, sharp bow at +x) */
const beamAt = (x: number) => {
  const u = (x + HALF) / L; // 0 stern .. 1 bow
  if (u > 0.62) return 2.05 * Math.sqrt(Math.max(0, 1 - ((u - 0.62) / 0.38) ** 1.6));
  return 1.72 + 0.33 * Math.sin((u / 0.62) * Math.PI * 0.5);
};
const outline = () => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 48; i++) { const x = -HALF + (i / 48) * L; pts.push([x, beamAt(x)]); }
  return pts;
};
const useHull = () => useMemo(() => {
  const o = outline();
  const sh = new THREE.Shape();
  o.forEach(([x, w], i) => (i === 0 ? sh.moveTo(x, w) : sh.lineTo(x, w)));
  for (let i = o.length - 1; i >= 0; i--) sh.lineTo(o[i][0], -o[i][1]);
  sh.closePath();
  const hull = new THREE.ExtrudeGeometry(sh, { depth: 1.55, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 3, curveSegments: 24 });
  hull.rotateX(Math.PI / 2); // shape y -> z, extrusion -> down
  const deck = new THREE.ShapeGeometry(sh, 24);
  deck.rotateX(Math.PI / 2);
  deck.scale(0.97, 1, 0.95);
  // flat shape faces down after rotation: flip to face up
  const idx = deck.index!.array as ArrayLike<number>;
  const flip: number[] = []; for (let k = 0; k < idx.length; k += 3) flip.push(idx[k], idx[k + 2], idx[k + 1]);
  deck.setIndex(flip); deck.computeVertexNormals();
  return { hull, deck };
}, []);
const useTeak = () => useMemo(() => {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d")!; const r = rng(7);
  for (let k = 0; k < 16; k++) { const v = 0.88 + r() * 0.18; x.fillStyle = `rgb(${Math.round(178 * v)},${Math.round(128 * v)},${Math.round(80 * v)})`; x.fillRect(0, k * 16, 256, 16); x.fillStyle = "rgba(40,26,14,0.8)"; x.fillRect(0, k * 16, 256, 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.5, 2.2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}, []);

const Tri: React.FC<{ a: V3; b: V3; c: V3; color: string; sag?: number }> = ({ a, b, c, color, sag = 0.25 }) => {
  const g = useMemo(() => {
    // a slightly bellied sail: subdivided triangle pushed out along z
    const N = 10, pos: number[] = [], idx: number[] = [];
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c);
    const id = (i: number, j: number) => (i * (i + 1)) / 2 + j;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= i; j++) {
      const u = i / N, v = i ? j / i : 0;
      const p = A.clone().lerp(B, u).lerp(A.clone().lerp(C, u), v);
      const belly = Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v + 0.001)) * sag;
      pos.push(p.x, p.y, p.z + belly);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j <= i; j++) { idx.push(id(i, j), id(i + 1, j), id(i + 1, j + 1)); if (j < i) idx.push(id(i, j), id(i + 1, j + 1), id(i, j + 1)); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    return geo;
  }, [a, b, c, sag]);
  return <mesh geometry={g} castShadow receiveShadow><meshStandardMaterial color={color} roughness={0.85} side={THREE.DoubleSide} /></mesh>;
};
const Rod: React.FC<{ a: V3; b: V3; r?: number; color?: string }> = ({ a, b, r = 0.012, color = "#3A3A3A" }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().add(B).multiplyScalar(0.5), len = A.distanceTo(B);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  return <mesh position={mid} quaternion={q} castShadow><cylinderGeometry args={[r, r, len, 8]} /><meshStandardMaterial color={color} roughness={0.5} metalness={0.4} /></mesh>;
};

const MAST_X = 2.0, MAST_H = 15.5;
export const YachtModel: React.FC<{ rig: YachtRig; tether?: boolean; frame: number }> = ({ rig, tether = false, frame }) => {
  const { hull, deck } = useHull();
  const teak = useTeak();
  const D = YDECK;
  const st = useMemo(() => { const out: V3[] = []; for (let i = 0; i < 9; i++) { const x = -HALF + 0.5 + i * 1.45; for (const sd of [-1, 1]) out.push([x, D, sd * (beamAt(x) - 0.12)]); } return out; }, [D]);
  const flap = Math.sin(frame * 0.45) * 0.08;
  return (
    <group>
      {/* hull: white topsides, navy boot stripe, red bottom */}
      <mesh geometry={hull} position={[0, D - 0.13, 0]} castShadow receiveShadow><meshStandardMaterial color="#F4F2EC" roughness={0.35} /></mesh>
      <mesh geometry={hull} position={[0, D - 1.05, 0]} scale={[1.004, 0.09, 1.01]} castShadow><meshStandardMaterial color="#1E3A6A" roughness={0.4} /></mesh>
      <mesh geometry={hull} position={[0, D - 1.25, 0]} scale={[1.002, 0.28, 1.005]}><meshStandardMaterial color="#A8382A" roughness={0.6} /></mesh>
      <mesh geometry={deck} position={[0, D + 0.005, 0]} receiveShadow><meshStandardMaterial map={teak} color="#E8D2B0" roughness={0.8} /></mesh>
      {/* cabin top with portholes and the companionway hatch facing the cockpit */}
      <group position={[0.1, D, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow><boxGeometry args={[3.2, 0.6, 2.3]} /><meshStandardMaterial color="#F2F0EA" roughness={0.4} /></mesh>
        <mesh position={[0, 0.61, 0]} castShadow receiveShadow><boxGeometry args={[3.0, 0.04, 2.1]} /><meshStandardMaterial color="#DAD6CC" roughness={0.6} /></mesh>
        {[-0.9, 0, 0.9].map((x) => [-1, 1].map((sd) => <mesh key={`${x}${sd}`} position={[x, 0.34, sd * 1.155]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.03, 18]} /><meshStandardMaterial color="#1A2A38" roughness={0.1} metalness={0.3} /></mesh>))}
        <mesh position={[-1.61, 0.26, 0]}><boxGeometry args={[0.02, 0.5, 0.7]} /><meshStandardMaterial color="#1A120C" roughness={0.9} /></mesh>
        <mesh position={[-1.2, 0.64, 0]} castShadow><boxGeometry args={[0.8, 0.06, 0.78]} /><meshStandardMaterial color="#C89A5E" roughness={0.6} /></mesh>
      </group>
      {/* cockpit: teak benches and the wheel on its pedestal */}
      {[-1, 1].map((sd) => <mesh key={sd} position={[-3.4, D + 0.2, sd * 1.15]} castShadow receiveShadow><boxGeometry args={[3.4, 0.4, 0.5]} /><meshStandardMaterial map={teak} color="#E0C49C" roughness={0.75} /></mesh>)}
      <mesh position={[-5.5, D + 0.4, 0]} castShadow><cylinderGeometry args={[0.07, 0.1, 0.8, 10]} /><meshStandardMaterial color="#B8BCC4" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[-5.42, D + 0.95, 0]} rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.5, 0.03, 8, 32]} /><meshStandardMaterial color="#B8BCC4" metalness={0.7} roughness={0.25} /></mesh>
      {/* lifelines */}
      {st.map((p, i) => <Rod key={i} a={p} b={[p[0], p[1] + 0.62, p[2]]} r={0.014} color="#C8CCD2" />)}
      {[-1, 1].map((sd) => st.filter((p) => Math.sign(p[2]) === sd).slice(0, -1).map((p, i, arr) => { const q = st.filter((s) => Math.sign(s[2]) === sd)[i + 1]; return <Rod key={`${sd}${i}`} a={[p[0], p[1] + 0.6, p[2]]} b={[q[0], q[1] + 0.6, q[2]]} r={0.006} color="#C8CCD2" />; }))}
      {/* the rig */}
      {(rig === "full" || rig === "reefed") && (
        <group>
          <Rod a={[MAST_X, D, 0]} b={[MAST_X, D + MAST_H, 0]} r={0.1} color="#C8CCD4" />
          <Rod a={[MAST_X, D + 1.5, 0]} b={[-3.6, D + 1.55, 0]} r={0.065} color="#B8BCC4" />
          <Rod a={[MAST_X, D + MAST_H - 0.3, 0]} b={[HALF - 0.2, D + 0.2, 0]} r={0.008} />
          <Rod a={[MAST_X, D + MAST_H - 0.3, 0]} b={[-HALF + 0.3, D + 0.2, 0]} r={0.008} />
          {[-1, 1].map((sd) => <Rod key={sd} a={[MAST_X, D + MAST_H * 0.62, 0]} b={[MAST_X - 0.4, D + 0.1, sd * 1.9]} r={0.008} />)}
          <Tri a={[MAST_X - 0.05, D + 1.6, 0.02]} b={[MAST_X - 0.05, D + (rig === "reefed" ? 6.5 : MAST_H - 0.5), 0.02]} c={[-3.5, D + 1.62, 0.02 + flap]} color="#F4F0E4" sag={rig === "reefed" ? 0.15 : 0.35} />
          {rig === "full" && <Tri a={[HALF - 0.4, D + 0.3, 0]} b={[MAST_X + 0.1, D + MAST_H - 1.2, 0]} c={[MAST_X + 0.4, D + 0.6, 1.4]} color="#EEF2F4" sag={0.3} />}
        </group>
      )}
      {(rig === "broken" || rig === "jury") && (
        <group>
          {/* the mast snapped just above the deck; the rest lies over the side with its torn sail */}
          <Rod a={[MAST_X, D, 0]} b={[MAST_X, D + 0.9, 0]} r={0.1} color="#C8CCD4" />
          <mesh position={[MAST_X, D + 1.0, 0]} rotation={[0.3, 0, 0.2]}><coneGeometry args={[0.1, 0.25, 6]} /><meshStandardMaterial color="#9AA0AA" metalness={0.5} roughness={0.4} /></mesh>
          {rig === "broken" && <><Rod a={[MAST_X + 0.3, D + 0.3, 0.4]} b={[MAST_X + 5.5, D - 1.6, 4.6]} r={0.09} color="#B8BCC4" />
          <mesh position={[MAST_X + 2.6, D - 0.4, 2.4]} rotation={[0.9, 0.7, 0.2]} castShadow><planeGeometry args={[3.2, 1.6, 6, 3]} /><meshStandardMaterial color="#E8E2D2" roughness={0.9} side={THREE.DoubleSide} /></mesh></>}
          {rig === "jury" && (
            <group>
              {/* jury rig: the spinnaker pole stood up as a stub mast with a small storm sail */}
              <Rod a={[MAST_X - 0.2, D, 0]} b={[MAST_X - 0.2, D + 4.6, 0]} r={0.06} color="#D0D4DA" />
              <Rod a={[MAST_X - 0.2, D + 4.5, 0]} b={[HALF - 0.4, D + 0.2, 0]} r={0.007} />
              <Rod a={[MAST_X - 0.2, D + 4.5, 0]} b={[-HALF + 0.4, D + 0.2, 0]} r={0.007} />
              <Tri a={[MAST_X - 0.15, D + 0.5, 0.03]} b={[MAST_X - 0.15, D + 4.3, 0.03]} c={[-1.6, D + 0.7, 0.05 + flap]} color="#F0C84A" sag={0.25} />
            </group>
          )}
        </group>
      )}
      {tether && (
        <group>
          {/* the harness line, still clipped on, hanging over the side with its broken end */}
          <mesh position={[-4.6, D + 0.08, 1.55]} castShadow><boxGeometry args={[0.16, 0.08, 0.1]} /><meshStandardMaterial color="#B8BCC4" metalness={0.6} roughness={0.3} /></mesh>
          <Rod a={[-4.6, D + 0.1, 1.55]} b={[-4.9, D + 0.55, 1.85]} r={0.022} color="#F2C230" />
          <Rod a={[-4.9, D + 0.55, 1.85]} b={[-5.3, D - 0.6, 2.25]} r={0.022} color="#F2C230" />
          <mesh position={[-5.32, D - 0.66, 2.27]} rotation={[0.4, 0, 0.3]}><torusGeometry args={[0.05, 0.012, 6, 12, Math.PI * 1.3]} /><meshStandardMaterial color="#9AA0AA" metalness={0.7} roughness={0.3} /></mesh>
        </group>
      )}
    </group>
  );
};

/* storm sky, light, rain and lightning */
const Storm: React.FC<{ frame: number }> = ({ frame }) => {
  const flash = [37, 101, 158, 226, 300].some((t) => frame % 330 >= t && frame % 330 < t + 3) ? 1 : 0;
  return (
    <>
      <Lights bg="#2A323C" fog={["#3A444E", 18, 260]} sun={0.9 + flash * 5} keyPos={[-20, 40, -30]} keyColor={flash ? "#E8F0FF" : "#A8B4C4"} hemi={0.75} sky="#6A7686" ground="#10161C" shadowAt={[0, 0, 0]} shadowSize={16} />
      <Sky top={flash ? "#5A6678" : "#1E262E"} horizon={flash ? "#B8C4D4" : "#5A6672"} radius={800} clouds={0.7} cloudColor={flash ? "#C8D0DC" : "#3A444E"} />
      <Rain count={900} area={[40, 24, 40]} center={[0, 10, 0]} color="#A8B8C8" speed={1.6} />
    </>
  );
};

const Island: React.FC = () => (
  <group position={[-30, 0, -280]}>
    {[[0, 0, 60, 120], [80, 30, 40, 80], [-70, 20, 34, 70]].map(([x, z, h, r], i) => (
      <mesh key={i} position={[x, h / 2 - 4, z]}><coneGeometry args={[r, h, 24]} /><meshStandardMaterial color={i ? "#3E6A3A" : "#4A7A42"} roughness={0.95} /></mesh>
    ))}
    <mesh position={[0, 0.5, 70]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[240, 20]} /><meshStandardMaterial color="#D8C8A0" roughness={1} /></mesh>
  </group>
);
const ResearchShip: React.FC<{ frame: number }> = ({ frame }) => (
  <group position={[14, -0.2 + Math.sin(frame * 0.05) * 0.15, -32]} rotation={[0, 0.25, 0]}>
    <mesh position={[0, 1.6, 0]} castShadow><boxGeometry args={[34, 4.2, 7]} /><meshStandardMaterial color="#F2F2EE" roughness={0.4} /></mesh>
    <mesh position={[0, 0.2, 0]}><boxGeometry args={[34.2, 1.2, 7.1]} /><meshStandardMaterial color="#1E4A8A" roughness={0.5} /></mesh>
    <mesh position={[4, 5.4, 0]} castShadow><boxGeometry args={[10, 3.6, 6]} /><meshStandardMaterial color="#F6F6F2" roughness={0.4} /></mesh>
    <mesh position={[4, 6.0, 3.02]}><boxGeometry args={[9, 0.8, 0.05]} /><meshStandardMaterial color="#1A2430" roughness={0.1} /></mesh>
    <mesh position={[6, 9.5, 0]}><cylinderGeometry args={[0.15, 0.15, 5, 8]} /><meshStandardMaterial color="#D8D8D8" /></mesh>
    <mesh position={[-8, 5.2, 0]}><cylinderGeometry args={[0.9, 1.1, 3, 12]} /><meshStandardMaterial color="#C8302A" roughness={0.5} /></mesh>
  </group>
);

const ROUGH: Record<YachtMood, number> = { day: 0.55, sunset: 0.45, night: 0.25, dawn: 0.35, storm: 1.55 };
const SEA: Record<Exclude<YachtMood, "storm" | "day">, Mood> = { night: "night", dawn: "dawn", sunset: "dawn" };

/** how high the hull rides at this frame (the camera rides with it) */
export const yachtLift = (frame: number, mood: YachtMood, wave: boolean, f: number, dur: number) => {
  const k = wave ? Math.min(1, Math.max(0, f / Math.max(1, dur))) : 0;
  const wall: Wall | undefined = wave ? { amp: 6.5 * Math.min(1, k * 1.6), z: -40 + 46 * k, width: 7, xSpan: 50 } : undefined;
  return seaHeight(0, 0, frame / 30, ROUGH[mood], wall) - 0.35;
};

/** the yacht floating on the swell; children stand on its deck (local coordinates, deck top at y = YDECK) */
export const Yacht: React.FC<{ mood?: YachtMood; rig?: YachtRig; tether?: boolean; wave?: boolean; island?: boolean; ship?: boolean; f: number; dur: number; children?: React.ReactNode }> = ({ mood = "day", rig = "full", tether = false, wave = false, island = false, ship = false, f, dur, children }) => {
  const frame = useCurrentFrame();
  const rough = ROUGH[mood], t = frame / 30;
  // the rogue wave: a wall of water rolls in from -z and knocks the boat flat at the end of the shot
  const k = wave ? Math.min(1, Math.max(0, f / Math.max(1, dur))) : 0;
  const wall: Wall | undefined = wave ? { amp: 6.5 * Math.min(1, k * 1.6), z: -40 + 46 * k, width: 7, xSpan: 50 } : undefined;
  const at = (x: number, z: number) => seaHeight(x, z, t, rough, wall);
  const h0 = at(0, 0);
  const pitch = Math.atan2(at(HALF * 0.7, 0) - at(-HALF * 0.7, 0), L * 0.7) * 0.6;
  const roll = Math.atan2(at(0, -1.6) - at(0, 1.6), 3.2) * 0.5 + (wave ? Math.max(0, (k - 0.72) / 0.28) ** 2 * 1.35 : 0);
  return (
    <>
      {mood === "storm" ? <><Storm frame={frame} /><Ocean deep="#0E1C24" crest="#33505C" foam="#DCE4E8" rough={rough} size={420} seg={240} gloss={0.8} wall={wall} /></>
        : mood === "day" ? <SunSea mood={mood} rough={rough} wall={wall} />
        : <SeaMood mood={SEA[mood]} rough={rough} shadowAt={[0, 0, 0]} shadowSize={16} />}
      {island && <Island />}
      {ship && <ResearchShip frame={frame} />}
      <group position={[0, h0 - 0.35, 0]} rotation={[roll, 0, pitch]}>
        <YachtModel rig={rig} tether={tether} frame={frame} />
        {children}
      </group>
    </>
  );
};

/* open-ocean day and sunset with the sun low enough to model the cast */
const SunSea: React.FC<{ mood: "day" | "sunset"; rough: number; wall?: Wall }> = ({ mood, rough, wall }) => {
  const P = mood === "sunset"
    ? { bg: "#E8A07A", fog: ["#E8A888", 220, 1000], sun: 2.6, key: [-60, 16, -70], kc: "#FFB070", hemi: 0.8, sky: "#C8A8F0", gr: "#3A2A30", deep: "#141C3A", crest: "#5A4A68", foam: "#FFE4CC", top: "#5A5AA0", hor: "#F8A880" }
    : { bg: "#C4DCEE", fog: ["#C8DEEE", 120, 800], sun: 3.0, key: [30, 42, 30], kc: "#FFF2DC", hemi: 0.95, sky: "#BFD8FF", gr: "#2A3A44", deep: "#0C3A56", crest: "#2A7A92", foam: "#F2F8FA", top: "#3A7AC8", hor: "#DCEEF8" };
  return (
    <>
      <Lights bg={P.bg} fog={P.fog as [string, number, number]} sun={P.sun} keyPos={P.key as V3} keyColor={P.kc} hemi={P.hemi} sky={P.sky} ground={P.gr} shadowAt={[0, 0, 0]} shadowSize={16} />
      <Sky top={P.top} horizon={P.hor} glow={mood === "sunset" ? "#FFD89A" : "#FFFBEA"} glowX={mood === "sunset" ? 0.92 : 0.6} radius={800} clouds={mood === "sunset" ? 0.45 : 0.35} cloudColor={mood === "sunset" ? "#F8C0A8" : "#FFFFFF"} />
      <Ocean deep={P.deep} crest={P.crest} foam={P.foam} rough={rough} size={420} seg={240} gloss={mood === "sunset" ? 0.55 : 0.9} wall={wall} />
    </>
  );
};

/* ------------------------------- the cabin ------------------------------- */
/** the yacht's saloon below deck, open towards the camera (+z); flooded = knee-deep water and debris */
export const YachtCabin: React.FC<{ flooded?: boolean; storm?: boolean; children?: React.ReactNode }> = ({ flooded = false, storm = false, children }) => {
  const frame = useCurrentFrame();
  const r = useMemo(() => rng(17), []);
  const debris = useMemo(() => Array.from({ length: 16 }, () => [r() * 2.6 - 1.3, r() * 4.4 - 2.6, r() * 6, r()]), [r]);
  const sway = Math.sin(frame * 0.06) * (storm ? 0.05 : 0.015);
  const wood = "#8A5A34", woodD = "#6A4224";
  return (
    <>
      <Lights bg="#1A140E" fog={["#20180F", 6, 24]} sun={storm ? 0.4 : 0.9} keyPos={[-2, 6, -3]} keyColor={storm ? "#A8B8D0" : "#FFE2B8"} hemi={0.55} sky="#A89A88" ground="#2A1E14" shadowAt={[0, 0, 0]} shadowSize={6} />
      <group rotation={[0, 0, sway]}>
        {/* floor, sides, ceiling; open towards the lens */}
        <mesh position={[0, 0, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[3.2, 8]} /><meshStandardMaterial color="#B08050" roughness={0.8} /></mesh>
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * 1.6, 1.0, 0.6]} rotation={[0, -sd * Math.PI / 2, 0]} receiveShadow><planeGeometry args={[8, 2.0]} /><meshStandardMaterial color={wood} roughness={0.7} side={THREE.DoubleSide} /></mesh>
            {/* settee berths along the hull */}
            <mesh position={[sd * 1.25, 0.24, -0.9]} castShadow receiveShadow><boxGeometry args={[0.6, 0.48, 3.4]} /><meshStandardMaterial color="#2E5A8A" roughness={0.9} /></mesh>
            {[-1.8, -0.6, 0.6].map((z) => <mesh key={z} position={[sd * 1.585, 1.35, z]} rotation={[0, sd * Math.PI / 2, 0]}><circleGeometry args={[0.12, 20]} /><meshBasicMaterial color={storm ? "#7A8AA0" : "#FFF2D0"} toneMapped={false} /></mesh>)}
          </group>
        ))}
        <mesh position={[0, 1.95, 0.6]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[3.2, 8]} /><meshStandardMaterial color="#EDE6D8" roughness={0.9} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 1.0, -3.4]} receiveShadow><planeGeometry args={[3.2, 2.0]} /><meshStandardMaterial color={woodD} roughness={0.75} /></mesh>
        {/* companionway ladder up to a grey slit of sky */}
        <mesh position={[0, 1.55, -3.38]}><planeGeometry args={[0.7, 0.8]} /><meshBasicMaterial color={storm ? "#5A6676" : "#D8E6F2"} toneMapped={false} /></mesh>
        {[0.2, 0.5, 0.8, 1.1].map((y, i) => <mesh key={i} position={[0, y, -3.2 + i * 0.05]} castShadow><boxGeometry args={[0.6, 0.04, 0.16]} /><meshStandardMaterial color="#C89A5E" roughness={0.6} /></mesh>)}
        {/* table on its post (Tami clipped her tether to it) */}
        <mesh position={[0, 0.36, -1.5]} castShadow><cylinderGeometry args={[0.05, 0.05, 0.72, 10]} /><meshStandardMaterial color="#B8BCC4" metalness={0.6} roughness={0.3} /></mesh>
        <mesh position={[0, 0.73, -1.5]} rotation={[0, 0, flooded ? 0.18 : 0]} castShadow receiveShadow><boxGeometry args={[0.9, 0.05, 1.3]} /><meshStandardMaterial color="#B07A48" roughness={0.6} /></mesh>
        <pointLight position={[0, 1.2, -1.8]} color={storm ? "#9AB0D0" : "#FFD8A0"} intensity={storm ? 1.6 : 2.2} distance={7} decay={1.4} />
        {flooded && (
          <>
            <mesh position={[0, 0.22 + Math.sin(frame * 0.08) * 0.02, 0.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.18, 7.98, 8, 8]} /><meshStandardMaterial color="#3A6A7A" roughness={0.4} metalness={0} transparent opacity={0.75} /></mesh>
            {debris.map(([x, z, ry, k], i) => (
              <mesh key={i} position={[x, 0.24 + Math.sin(frame * 0.07 + i) * 0.015, z]} rotation={[0.1, ry, 0]} castShadow>
                {k < 0.35 ? <cylinderGeometry args={[0.05, 0.05, 0.11, 10]} /> : k < 0.7 ? <boxGeometry args={[0.22, 0.04, 0.3]} /> : <boxGeometry args={[0.4, 0.12, 0.4]} />}
                <meshStandardMaterial color={k < 0.35 ? "#C8C8C0" : k < 0.7 ? ["#A83A2A", "#2A5A8A", "#E8C84A"][i % 3] : "#2E5A8A"} roughness={0.7} metalness={k < 0.35 ? 0.5 : 0} />
              </mesh>
            ))}
          </>
        )}
        {children}
      </group>
    </>
  );
};

