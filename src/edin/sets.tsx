import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { softTex } from "../alps/fx";
import { Inst, merlonsAlong, SBox, WaveFlag, lionBannerTex, worldCyl } from "../blood3d/kit3d";
import { mat } from "../blood3d/rig";
import { Barrel, GREY, Torch, useStone, useStoneCyl } from "../castle/stone";
import { Lights, rng, V3 } from "../three/common";
import { Sky } from "../three/sea";

/* ======================================================================== *
 *  3D sets for "Edinburgh 1314": Castle Rock (crag + castle + town) by     *
 *  night and day, the north cliff face with its ledge and the wall-walk    *
 *  on top, the castle courtyard, and the flashback town lane. Built with   *
 *  the chunky bevelled stone kit made after the reference Short.          *
 * ======================================================================== */

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SPH = new THREE.SphereGeometry(1, 16, 12);
const DODE = new THREE.DodecahedronGeometry(1, 0);
const BOXG = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 12);
const CONE6 = new THREE.ConeGeometry(1, 1, 6);
const ROOF = (() => { const g = new THREE.CylinderGeometry(0.0001, 0.75, 1, 4, 1); g.rotateY(Math.PI / 4); return g; })();

/* ------------------------------- skies & light ------------------------------- */
export const MOON: V3 = [-40, 150, -420];
export const NightSky: React.FC<{ moon?: V3; stars?: boolean }> = ({ moon = MOON, stars = true }) => {
  const pts = useMemo(() => {
    const r = rng(17); const a: number[] = [];
    for (let i = 0; i < 900; i++) { const th = r() * Math.PI * 2, ph = 0.08 + r() * 1.3; a.push(Math.cos(th) * Math.cos(ph) * 900, Math.sin(ph) * 900, Math.sin(th) * Math.cos(ph) * 900); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return g;
  }, []);
  return (
    <>
      <Sky top="#0C1430" horizon="#3A4A78" glow="#6A7AB0" glowX={0.42} radius={950} clouds={0.25} cloudColor="#4A5888" />
      {stars && <points geometry={pts}><pointsMaterial color="#DCE6FF" size={2.2} sizeAttenuation={false} fog={false} toneMapped={false} /></points>}
      <mesh position={moon}><circleGeometry args={[22, 48]} /><meshBasicMaterial color="#F6F2DC" toneMapped={false} fog={false} /></mesh>
      <sprite position={moon} scale={[180, 180, 1]}><spriteMaterial map={softTex()} color="#9AB0E8" transparent opacity={0.5} depthWrite={false} fog={false} toneMapped={false} /></sprite>
    </>
  );
};
/** moonlit night lighting (moon behind the castle, cool fill from the front) */
export const NightLights: React.FC<{ shadowAt?: V3; shadowSize?: number; fog?: [number, number]; keyPos?: V3; key?: number }> = ({ shadowAt = [0, 0, 0], shadowSize = 20, fog = [40, 420], keyPos = [-30, 45, 40], key = 2.3 }) => (
  <>
    <Lights bg="#141C38" fog={["#1A2446", fog[0], fog[1]]} sun={key} keyPos={keyPos} keyColor="#C4D2FF" hemi={0.7} sky="#5A6AA8" ground="#1A1622" shadowAt={shadowAt} shadowSize={shadowSize} />
    <directionalLight position={[30, 10, -40]} intensity={0.6} color="#6A7AC0" />
  </>
);
export const DayLights: React.FC<{ shadowAt?: V3; shadowSize?: number; keyPos?: V3 }> = ({ shadowAt = [0, 0, 0], shadowSize = 40, keyPos = [60, 70, 50] }) => (
  <>
    <Lights bg="#BFD6F0" fog={["#C8DCF2", 120, 700]} sun={3.0} keyPos={keyPos} keyColor="#FFF0D8" hemi={0.9} sky="#C8DCF8" ground="#5A6A3A" shadowAt={shadowAt} shadowSize={shadowSize} />
    <Sky top="#3E82D0" horizon="#DCEAF6" glow="#FFF6E0" glowX={0.65} radius={950} clouds={0.55} />
  </>
);

/* ======================================================================== */
/*  A/B. Castle Rock: crag-and-tail with the castle on top and the town     */
/* ======================================================================== */
/** height of the crag (north face toward +z, the town tail running east, +x) */
export const rockH = (x: number, z: number) => {
  const r = Math.pow(Math.pow(Math.abs(x) / 40, 4) + Math.pow(Math.abs(z) / 24, 4), 0.25);
  const cliff = 1 - smooth(0.8, 1.1, r);
  let h = 44 * cliff;
  const tail = x > 20 ? 30 * Math.max(0, 1 - (x - 30) / 160) * (1 - smooth(0.55, 1, Math.abs(z) / 22)) * smooth(20, 34, x) : 0;
  h = Math.max(h, tail);
  const n = Math.sin(x * 0.35 + z * 0.12) * 1.4 + Math.sin(z * 0.55 - x * 0.2) * 0.9 + Math.sin(x * 1.3 + z * 0.7) * 0.45;
  const c2 = cliff * (1 - cliff) * 4;
  h += n * (0.25 + c2);
  // vertical ribs / gullies and horizontal strata on the steep faces
  h += c2 * (Math.sin(x * 0.9 + z * 0.3) * 0.9 + Math.abs(Math.sin(x * 0.45 + z * 0.62)) * 1.6 - 0.8);
  h += c2 * 0.9 * Math.sin(h * 1.7);
  return h;
};
const RSEG = 360, RSZ = 520, RST = RSZ / RSEG;
/** height as the mesh actually draws it (bilinear between grid nodes) */
export const rockHM = (x: number, z: number) => {
  const i = (x + RSZ / 2) / RST, j = (z + RSZ / 2) / RST;
  const i0 = Math.floor(i), j0 = Math.floor(j), fx = i - i0, fz = j - j0;
  const X = (k: number) => -RSZ / 2 + k * RST;
  const a = rockH(X(i0), X(j0)), b = rockH(X(i0 + 1), X(j0)), c = rockH(X(i0), X(j0 + 1)), d = rockH(X(i0 + 1), X(j0 + 1));
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
};
/** z of the north face at height y for a given x (bisection) */
export const faceZ = (x: number, y: number) => {
  let a = 0, b = 40;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (rockHM(x, m) > y) a = m; else b = m; }
  return (a + b) / 2;
};
/** south-face counterpart of faceZ */
export const faceZS = (x: number, y: number) => {
  let a = 0, b = -40;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (rockHM(x, m) > y) a = m; else b = m; }
  return (a + b) / 2;
};
/** body-centre z for a climber on the north face of the crag: clear of the rock over its whole height */
export const rockClimbZ = (x: number, y: number) => { let m = -99; for (let k = 0; k <= 8; k++) for (const dx of [-0.2, 0, 0.2]) m = Math.max(m, faceZ(x + dx, y + (1.6 * k) / 8)); return m + 0.3; };
export const CASTLE_Y = 44;

const CastleTop: React.FC<{ night: boolean }> = ({ night }) => {
  const stone = useStone(GREY, 2.4);
  const tower = useStoneCyl(GREY, 3, 12, 2.4);
  const merlons = useMemo(() => {
    const out: number[][] = [];
    const y = CASTLE_Y + 6.4;
    merlonsAlong([-30, 17], [27, 17], y, 1.8, out);
    merlonsAlong([-30, -15], [27, -15], y, 1.8, out);
    merlonsAlong([-30, -15], [-30, 17], y, 1.8, out);
    merlonsAlong([27, -15], [27, 17], y, 1.8, out);
    return out;
  }, []);
  const win = useMemo(() => {
    const r = rng(4); const out: number[][] = [];
    for (let i = 0; i < 26; i++) out.push([-26 + r() * 50, CASTLE_Y + 2 + r() * 12, 17.6, 0, 0.6, 1.0, 1]);
    return out;
  }, []);
  const Y = CASTLE_Y;
  return (
    <group>
      {/* curtain walls */}
      <SBox p={[-1.5, Y - 1, 17]} size={[57, 14, 1.4]} m={stone} />
      <SBox p={[-1.5, Y - 1, -15]} size={[57, 14, 1.4]} m={stone} />
      <SBox p={[-30, Y - 1, 1]} size={[1.4, 14, 32]} m={stone} />
      <SBox p={[27, Y - 1, 1]} size={[1.4, 14, 32]} m={stone} />
      <Inst geo={BOXG} m={stone} items={merlons.map(([x, y, z, ry]) => [x, y, z, ry, 0.9, 0.9, 1.3])} />
      {/* corner towers */}
      {[[-30, 17], [27, 17], [-30, -15], [27, -15], [0, 17]].map(([x, z], i) => (
        <group key={i} position={[x, Y, z]}>
          <mesh position={[0, 6, 0]} geometry={worldCyl(3, 12)} material={tower} castShadow receiveShadow />
          <mesh position={[0, -4, 0]} geometry={worldCyl(3, 8)} material={tower} castShadow receiveShadow />
          <mesh position={[0, 12.9, 0]} scale={[3.3, 1.8, 3.3]} geometry={CYL} material={stone} castShadow />
          {Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * Math.PI * 2; return <mesh key={k} position={[Math.sin(a) * 3.1, 14.2, Math.cos(a) * 3.1]} rotation={[0, a, 0]} scale={[1, 0.9, 0.7]} geometry={BOXG} material={stone} castShadow />; })}
        </group>
      ))}
      {/* the keep and the little chapel */}
      <SBox p={[-9, Y + 5, 2]} size={[16, 26, 12]} m={stone} />
      <Inst geo={BOXG} m={stone} items={merlonsAlong([-17, 8], [-1, 8], Y + 18.5, 1.8).map(([x, y, z, ry]) => [x, y, z, ry, 0.9, 1, 1])} />
      <SBox p={[16, Y, -4]} size={[10, 16, 8]} m={stone} />
      <mesh position={[16, Y + 9.6, -4]} scale={[7.5, 3.2, 11.5]} rotation={[0, 0, 0]} geometry={ROOF} material={mat("#4A4A52", { rough: 0.85 })} castShadow />
      <WaveFlag p={[-9, Y + 22.5, 2]} w={4.2} h={2.6} tex={lionBannerTex()} ry={-0.3} pole={4} amp={0.1} />
      <WaveFlag p={[27, Y + 18.5, 17]} w={3} h={1.9} tex={lionBannerTex()} ry={-0.2} pole={3} amp={0.1} />
      {night && <Inst geo={BOXG} m={mat("#FFC870", { emissive: "#FFB050", ei: 2.2 })} items={win} shadow={false} />}
    </group>
  );
};

/** small town on the tail and below the rock */
const Town: React.FC<{ night: boolean; area?: "tail" | "north" }> = ({ night, area = "tail" }) => {
  const { houses, roofs, wins } = useMemo(() => {
    const r = rng(area === "tail" ? 8 : 9);
    const houses: number[][] = [], roofs: number[][] = [], wins: number[][] = [];
    const N = area === "tail" ? 70 : 90;
    for (let i = 0; i < N; i++) {
      let x: number, z: number, y: number;
      if (area === "tail") { x = 40 + r() * 140; z = (r() > 0.5 ? 1 : -1) * (5 + r() * 9); y = rockH(x, z) - 0.5; }
      else { x = -150 + r() * 300; z = 70 + r() * 160; y = 0; }
      const w = 4 + r() * 3, d = 5 + r() * 3, h = 5 + r() * 4, ry = (r() - 0.5) * 0.3;
      houses.push([x, y + h / 2, z, ry, w, h, d]);
      roofs.push([x, y + h + 1.4, z, ry, w * 1.0, 2.8, d * 1.0]);
      if (night) for (let k = 0; k < 2; k++) if (r() > 0.3) wins.push([x + (r() - 0.5) * w * 0.6, y + 1.5 + r() * (h - 2.5), z + d / 2 + 0.05, ry, 0.6, 0.8, 0.1]);
    }
    return { houses, roofs, wins };
  }, [night, area]);
  return (
    <group>
      <Inst geo={BOXG} m={mat(night ? "#6A6460" : "#B8AC98", { rough: 0.95 })} items={houses} />
      <Inst geo={ROOF} m={mat(night ? "#2E2C34" : "#5A5660", { rough: 0.9 })} items={roofs} />
      {night && <Inst geo={BOXG} m={mat("#FFC870", { emissive: "#FFB050", ei: 2.4 })} items={wins} shadow={false} />}
    </group>
  );
};

export const CastleRock3: React.FC<{ night?: boolean; mist?: boolean }> = ({ night = true, mist = true }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(RSZ, RSZ, RSEG, RSEG);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, rockH(pos.getX(i), pos.getZ(i)));
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    const col: number[] = [];
    const grass = new THREE.Color(night ? "#2E4A30" : "#5E8A42"), rock = new THREE.Color(night ? "#5A5866" : "#8A8680"), dark = new THREE.Color(night ? "#2E2C38" : "#55504C");
    const r = rng(3);
    for (let i = 0; i < pos.count; i++) {
      const slope = 1 - nrm.getY(i);
      const y = pos.getY(i), x = pos.getX(i);
      const band = 0.5 + 0.5 * Math.sin(y * 0.85 + Math.sin(x * 0.18) * 2.2);
      const c = grass.clone().lerp(rock, smooth(0.25, 0.5, slope)).lerp(dark, smooth(0.55, 0.85, slope) * (0.25 + 0.55 * band));
      c.offsetHSL(0, 0, (r() - 0.5) * 0.04);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [night]);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }), []);
  const outcrops = useMemo(() => {
    const r = rng(77); const out: number[][] = [];
    for (let i = 0; i < 220; i++) {
      const x = -38 + r() * 76, y = 3 + r() * 36, north = r() > 0.35;
      if (north && Math.abs(x) < 5 && y > 11 && y < 26) continue; // keep the climbers' route clear
      const z = north ? faceZ(x, y) - 0.4 : faceZS(x, y) + 0.4;
      out.push([x, y, z, r() * 6, 1.0 + r() * 2.4, 0.6 + r() * 1.4, 0.7 + r() * 1.1]);
    }
    return out;
  }, []);
  const f = useCurrentFrame();
  return (
    <group>
      <mesh geometry={geo} material={m} receiveShadow castShadow />
      <Inst geo={DODE} m={mat(night ? "#4E4C5A" : "#7E7A74", { rough: 0.95 })} items={outcrops} />
      <CastleTop night={night} />
      <Town night={night} area="tail" />
      <Town night={night} area="north" />
      {mist && night && Array.from({ length: 16 }, (_, i) => { const r = rng(i + 30); const a = r() * Math.PI * 2; return <sprite key={i} position={[Math.cos(a) * (50 + r() * 30) + Math.sin(f * 0.004 + i) * 4, 4 + r() * 6, Math.sin(a) * (34 + r() * 24)]} scale={[60, 14, 1]}><spriteMaterial map={softTex()} color={night ? "#5A6A98" : "#F4F6F8"} transparent opacity={0.16} depthWrite={false} /></sprite>; })}
    </group>
  );
};

/* ======================================================================== */
/*  C/D. The north face close up: cliff, ledge (y 0), castle wall on top,   */
/*  wall-walk (floor y 21.5), the base of the rock (y -30)                   */
/* ======================================================================== */
export const LEDGE_Y = 0.18, BASE_Y = -30, WALK_Y = 21.5;
/** surface z of the close-up cliff at (x, y) */
export const cliffZ = (x: number, y: number) => -0.07 * (y + 30) + Math.sin(x * 0.9 + y * 0.4) * 0.22 + Math.sin(y * 1.3 - x * 0.3) * 0.18;
export const WALL_Z = -3.6; // outer face of the curtain wall
/* the exact surface the close-up cliff mesh draws (same terms as NorthFace3) */
const bigB = (x: number, y: number) => Math.sin(x * 0.55 + y * 0.31) * 0.22 + Math.sin(x * 0.23 - y * 0.47 + 1) * 0.18;
const crackB = (x: number, y: number) => Math.pow(Math.abs(Math.sin(y * 0.8 + Math.sin(x * 0.7) * 0.8)), 6) * -0.22;
const fineB = (x: number, y: number) => Math.sin(x * 2.1 + y * 1.7) * 0.06 + Math.sin(x * 4.3 - y * 3.1) * 0.03;
/** z of whatever is in front at (x, y): the rock below, the curtain wall above */
export const surfZ = (x: number, y: number) => {
  const rock = cliffZ(x, y) + bigB(x, y) + crackB(x, y) + fineB(x, y);
  if (y > 16) return WALL_Z;
  return y > 14 ? Math.max(rock, WALL_Z) : rock;
};
/** body-centre z for a climber whose feet are at y: just clear of the rock over its whole height */
export const climbZ = (x: number, y: number, h = 1.6) => { let m = -99; for (let k = 0; k <= 10; k++) for (const dx of [-0.18, 0, 0.18]) m = Math.max(m, surfZ(x + dx, y + (h * k) / 10)); return m + 0.27; };
/** where people stand on the ledge */
export const ledgeZ = (x: number) => climbZ(x, 0.18) + 0.02;
/** a rope / ladder rail that drapes down over the wall and the rock from (x, yTop) */
const drape = (x: number, yTop: number, len: number, off: number, z0?: number) => {
  const pts: THREE.Vector3[] = [];
  const n = Math.max(2, Math.ceil(len / 0.2));
  for (let k = 0; k <= n; k++) { const y = yTop - (len * k) / n; let z = -99; for (const dx of [-0.1, 0, 0.1]) for (const dy of [0, 0.1, 0.2]) z = Math.max(z, surfZ(x + dx, y + dy)); pts.push(new THREE.Vector3(x, y, (k === 0 && z0 !== undefined ? z0 : z) + off)); }
  return pts;
};
const tube = (pts: THREE.Vector3[], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, pts.length * 2), r, 6, false);
const ROPE_M = new THREE.MeshStandardMaterial({ color: "#B8925A", roughness: 0.9 });
export const WIN: V3 = [5.5, 17.5, -3.6];
export const SILL_Y = WIN[1] - 0.82;
export const PARA_Y = WALK_Y + 0.45; // top of the (low) parapet
export const WALK_Z = -4.45; // standing spot just inside the parapet
/** crenel (gap) centres along the parapet are at x = k * 1.7; merlons sit in between */
export const GAP = 1.7;
const MERL_X = Array.from({ length: 24 }, (_, j) => (j - 12 + 0.5) * GAP);

const Distant: React.FC<{ night: boolean }> = ({ night }) => {
  const items = useMemo(() => { const r = rng(41); return Array.from({ length: 14 }, (_, i) => [-520 + i * 80 + r() * 30, -40, 330 + r() * 160, r() * 3, 70 + r() * 60, 30 + r() * 40, 50 + r() * 30]); }, []);
  const lights = useMemo(() => { const r = rng(42); return Array.from({ length: 60 }, () => [-300 + r() * 600, -28 + r() * 8, 240 + r() * 120, 0, 0.9, 0.9, 0.9]); }, []);
  return (
    <group>
      <Inst geo={SPH} m={mat(night ? "#1C2440" : "#7A9A6A", { rough: 1 })} items={items} shadow={false} />
      {night && <Inst geo={BOXG} m={mat("#FFC870", { emissive: "#FFB050", ei: 3 })} items={lights} shadow={false} />}
    </group>
  );
};

export const NorthFace3: React.FC<{ night?: boolean; ladder?: number; windowLit?: boolean }> = ({ night = true, ladder = 0, windowLit = false }) => {
  const stone = useStone(GREY, 1.8);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(40, 52, 160, 210);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const a = new THREE.Color("#6E6C7A"), b = new THREE.Color("#8E8A98"), dark = new THREE.Color("#3E3C48"), moss = new THREE.Color("#4E6A48");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i) - 10; // y from -36 to 16
      const big = Math.sin(x * 0.55 + y * 0.31) * 0.22 + Math.sin(x * 0.23 - y * 0.47 + 1) * 0.18;
      const crack = Math.pow(Math.abs(Math.sin(y * 0.8 + Math.sin(x * 0.7) * 0.8)), 6) * -0.22;
      const fine = Math.sin(x * 2.1 + y * 1.7) * 0.06 + Math.sin(x * 4.3 - y * 3.1) * 0.03;
      pos.setXYZ(i, x, y, cliffZ(x, y) + big + crack + fine);
      const t = 0.5 + 0.5 * Math.sin(x * 1.1 + y * 0.9) * Math.sin(y * 0.37 - x * 0.2);
      const c = a.clone().lerp(b, t).lerp(dark, Math.min(1, -crack * 4)).lerp(moss, Math.max(0, Math.sin(y * 0.6 + x * 0.45) - 0.55) * 1.6);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const m = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, flatShading: true }), []);
  const rocks = useMemo(() => {
    const r = rng(12); const out: number[][] = [];
    for (let i = 0; i < 170; i++) { const x = -18 + r() * 36, y = -30 + r() * 44; if (Math.abs(y) < 0.8 && Math.abs(x) < 5) continue; if ((x > -1.5 && x < 2.3) || (x > 4.8 && x < 6.3)) continue; out.push([x, y, cliffZ(x, y) + 0.2, r() * 6, 0.35 + r() * 0.9, 0.2 + r() * 0.35, 0.3 + r() * 0.35]); }
    return out;
  }, []);
  const bushes = useMemo(() => { const r = rng(15); return Array.from({ length: 26 }, () => { const x = -18 + r() * 36, y = -28 + r() * 40; return [x, y, cliffZ(x, y) + 0.3, 0, 0.35 + r() * 0.4, 0.3 + r() * 0.3, 0.3 + r() * 0.3]; }).filter(([x]) => !((x > -1.5 && x < 2.3) || (x > 4.8 && x < 6.3))); }, []);
  const ledgeGeo = useMemo(() => {
    const sh = new THREE.Shape();
    const xs = Array.from({ length: 41 }, (_, i) => -5 + i * 0.25);
    const back = (x: number) => surfZ(x, 0.1) - 0.25;
    const front = (x: number) => { const t = smooth(4.0, 5.0, Math.abs(x)); const f0 = ledgeZ(x) + 0.36 + 0.07 * Math.sin(x * 3.1) + 0.04 * Math.sin(x * 7.3); return f0 * (1 - t) + (back(x) + 0.3) * t; };
    sh.moveTo(xs[0], back(xs[0]));
    for (const x of xs) sh.lineTo(x, back(x));
    for (const x of [...xs].reverse()) sh.lineTo(x, front(x));
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.42, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1, steps: 1 });
    g.rotateX(Math.PI / 2);
    g.translate(0, -0.05, 0);
    return g;
  }, []);
  const ledgeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8A8694", roughness: 0.95, flatShading: true }), []);
  const underLedge = useMemo(() => { const r = rng(31); return Array.from({ length: 18 }, (_, i) => { const x = -4.4 + i * 0.52 + r() * 0.2; return [x, -0.5 - r() * 0.2, surfZ(x, -0.4) + 0.12, r() * 6, 0.3 + r() * 0.15, 0.25 + r() * 0.12, 0.28]; }); }, []);
  const merl = useMemo(() => MERL_X.map((x) => [x, PARA_Y + 0.45, WALL_Z - 0.25, 0, 0.9, 0.9, 0.5]), []);
  const groundGrass = useMemo(() => { const r = rng(21); return Array.from({ length: 160 }, () => [-22 + r() * 44, BASE_Y + 0.15, 0.5 + r() * 16, r() * 6, 0.25 + r() * 0.35, 0.2 + r() * 0.35, 0.25 + r() * 0.3]); }, []);
  const trees = useMemo(() => { const r = rng(23); return Array.from({ length: 22 }, () => { const x = -24 + r() * 48, z = 7 + r() * 22; return [x, BASE_Y + 1.6, z, 0, 1.3 + r() * 0.8, 2.0 + r() * 1.0, 1.3 + r() * 0.8]; }).filter(([x, , z]) => !(Math.abs(x) < 4 && z < 12)); }, []);
  const keepWin = useMemo(() => { const r = rng(5); return Array.from({ length: 9 }, () => [-9 + r() * 12, 24 + r() * 14, -12.95, 0, 0.6, 1.0, 0.1]); }, []);
  return (
    <group>
      <mesh geometry={geo} material={m} receiveShadow castShadow />
      <Inst geo={DODE} m={mat("#7A7684", { rough: 0.95 })} items={rocks} />
      <Inst geo={SPH} m={mat("#3A5A36", { rough: 0.95 })} items={bushes} shadow={false} />
      {/* the narrow ledge halfway up */}
      <mesh position={[0, LEDGE_Y, 0]} geometry={ledgeGeo} material={ledgeMat} castShadow receiveShadow />
      <Inst geo={DODE} m={mat("#6A6674", { rough: 0.95 })} items={underLedge} />
      {/* curtain wall on top of the rock + wall-walk + low parapet with merlons */}
      <SBox p={[0, (14 + WALK_Y) / 2, WALL_Z - 1.6]} size={[44, WALK_Y - 14, 3.2]} m={stone} />
      <SBox p={[0, WALK_Y + 0.225, WALL_Z - 0.25]} size={[44, 0.45, 0.5]} m={stone} />
      <Inst geo={BOXG} m={stone} items={merl} />
      {/* castle behind: keep + tower */}
      <SBox p={[-3, 30, -18]} size={[14, 22, 10]} m={stone} />
      <Inst geo={BOXG} m={stone} items={merlonsAlong([-10, -13], [4, -13], 41.4, 1.7).map(([x, y, z, ry]) => [x, y, z, ry, 0.9, 1, 0.8])} />
      {night && <Inst geo={BOXG} m={mat("#FFC870", { emissive: "#FFB050", ei: 2.4 })} items={keepWin} shadow={false} />}
      <group position={[12, 14, -10]}><mesh position={[0, 11, 0]} geometry={worldCyl(3, 22)} material={stone} castShadow receiveShadow /></group>
      <WaveFlag p={[-3, 44, -18]} w={3.4} h={2.2} tex={lionBannerTex()} ry={0.2} pole={3} amp={0.1} />
      {[-2.55, 2.55, -6, 6].map((x, i) => <Torch key={x} p={[x, PARA_Y + 0.55, WALL_Z - 0.52]} ry={Math.PI} intensity={night ? 4 : 0} seed={i} />)}
      <Window lit={windowLit} />
      {windowLit && <WindowRope />}
      {ladder > 0 && <><Hook3 /><RopeLadder x={GAP} top={PARA_Y} len={ladder} /></>}
      {/* base of the rock: grass, boulders, trees */}
      <mesh position={[0, BASE_Y, 30]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 70]} /><meshStandardMaterial color={night ? "#2A4030" : "#4E7A3A"} roughness={1} /></mesh>
      <Inst geo={DODE} m={mat("#6A6674", { rough: 0.95 })} items={[[-6, BASE_Y + 0.4, 1.8, 0, 1.2, 0.8, 1], [7, BASE_Y + 0.5, 2.6, 1, 1.6, 1, 1.2], [-11, BASE_Y + 0.3, 5, 2, 0.9, 0.6, 0.8], [11, BASE_Y + 0.3, 6.5, 3, 1, 0.7, 0.9], [-3.4, BASE_Y + 0.25, 4.6, 1, 0.6, 0.45, 0.5], [3.6, BASE_Y + 0.2, 5.2, 2, 0.5, 0.4, 0.5]]} />
      <Inst geo={SPH} m={mat("#3A5A3A", { rough: 0.95 })} items={groundGrass} shadow={false} />
      <Inst geo={SPH} m={mat("#2E4A34", { rough: 0.95 })} items={trees} />
      <group position={[0, BASE_Y, 0]}><Town night={night} area="north" /></group>
      <Distant night={night} />
    </group>
  );
};


/** iron grappling hook: shaft lying across the parapet, three prongs biting over its inner edge */
export const Hook3: React.FC = () => {
  const iron = mat("#3A3A42", { metal: 0.75, rough: 0.35 });
  return (
    <group position={[GAP, PARA_Y + 0.035, WALL_Z - 0.25]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={iron} castShadow><cylinderGeometry args={[0.028, 0.028, 0.62, 8]} /></mesh>
      {[-0.55, 0, 0.55].map((a) => (
        <group key={a} position={[0, 0, -0.3]} rotation={[0, a, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]} position={[0, -0.1, 0]} material={iron} castShadow><torusGeometry args={[0.1, 0.022, 8, 14, Math.PI]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0, 0.31]} rotation={[0, Math.PI / 2, 0]} material={iron}><torusGeometry args={[0.045, 0.014, 6, 12]} /></mesh>
    </group>
  );
};
/** rope ladder hanging from the parapet top at x, draped over wall and rock */
export const RopeLadder: React.FC<{ x: number; top: number; len: number }> = ({ x, top, len }) => {
  const L = Math.round(len * 4) / 4;
  const { rails, rungs } = useMemo(() => {
    const rails = [-0.22, 0.22].map((dx) => tube(drape(x + dx, top + 0.02, L, 0.06, WALL_Z + 0.02), 0.02));
    const rungs: number[][] = [];
    for (let y = top - 0.3; y > top - L + 0.1; y -= 0.4) { let z = -99; for (const dx of [-0.22, 0, 0.22]) for (const dy of [0, 0.15]) z = Math.max(z, surfZ(x + dx, y + dy)); rungs.push([x, y, z + 0.08, 0, 1, 1, 1]); }
    return { rails, rungs };
  }, [x, top, L]);
  const wood = mat("#8A6238", { rough: 0.85 });
  return (
    <group>
      {rails.map((g, i) => <mesh key={i} geometry={g} material={ROPE_M} castShadow />)}
      {rungs.map(([rx, ry, rz], i) => <mesh key={i} position={[rx, ry, rz]} rotation={[0, 0, Math.PI / 2]} material={wood} castShadow><cylinderGeometry args={[0.022, 0.022, 0.48, 8]} /></mesh>)}
    </group>
  );
};
/** the stone-framed window Francis used to slip out of */
const Window: React.FC<{ lit: boolean }> = ({ lit }) => {
  const stone = mat("#8A8478", { rough: 0.9 });
  const wood = mat("#5A3A20", { rough: 0.85 });
  const [x, y, z] = WIN;
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0, 0.004]}><planeGeometry args={[1.1, 1.5]} /><meshBasicMaterial color={lit ? "#FFC878" : "#1A1418"} toneMapped={false} /></mesh>
      {lit && <mesh position={[0.18, -0.45, 0.006]}><planeGeometry args={[0.5, 0.6]} /><meshBasicMaterial color="#E8A050" toneMapped={false} /></mesh>}
      <mesh position={[0, 0, 0.01]} material={mat("#2A1A10")}><boxGeometry args={[0.05, 1.5, 0.03]} /></mesh>
      {[-0.64, 0.64].map((sx) => <mesh key={sx} position={[sx, 0, 0.08]} material={stone} castShadow receiveShadow><boxGeometry args={[0.2, 1.8, 0.18]} /></mesh>)}
      <mesh position={[0, 0.88, 0.09]} material={stone} castShadow receiveShadow><boxGeometry args={[1.6, 0.24, 0.2]} /></mesh>
      <mesh position={[0, -0.82, 0.14]} material={stone} castShadow receiveShadow><boxGeometry args={[1.6, 0.14, 0.3]} /></mesh>
      {[-1, 1].map((sd) => <group key={sd} position={[sd * 0.74, 0, 0.16]} rotation={[0, sd * 1.9, 0]}><mesh position={[-sd * 0.27, 0, 0]} material={wood} castShadow><boxGeometry args={[0.54, 1.45, 0.05]} /></mesh></group>)}
      {lit && <pointLight position={[0, 0, 0.9]} color="#FFB060" intensity={4} distance={7} decay={1.5} />}
    </group>
  );
};
/** the rope tied off at the window sill and draped down the wall and rock */
const WindowRope: React.FC = () => {
  const g = useMemo(() => {
    const pts = [new THREE.Vector3(WIN[0], SILL_Y + 0.08, WIN[2] + 0.05), new THREE.Vector3(WIN[0], SILL_Y + 0.06, WIN[2] + 0.3), ...drape(WIN[0], SILL_Y - 0.05, 18, 0.05).map((v, i) => (i === 0 ? new THREE.Vector3(v.x, v.y, WIN[2] + 0.3) : v))];
    return tube(pts, 0.022);
  }, []);
  return (
    <group>
      <mesh geometry={g} material={ROPE_M} castShadow />
      <mesh position={[WIN[0], SILL_Y + 0.08, WIN[2] + 0.12]} rotation={[Math.PI / 2, 0, 0]} material={ROPE_M}><torusGeometry args={[0.06, 0.022, 6, 14]} /></mesh>
    </group>
  );
};

/* ======================================================================== */
/*  E. The castle courtyard at night                                         */
/* ======================================================================== */
const saltireTex = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = 512; c.height = 320; const x = c.getContext("2d")!; x.fillStyle = "#1E5AB8"; x.fillRect(0, 0, 512, 320); x.strokeStyle = "#FFFFFF"; x.lineWidth = 56; x.beginPath(); x.moveTo(0, 0); x.lineTo(512, 320); x.moveTo(512, 0); x.lineTo(0, 320); x.stroke(); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
export const Courtyard3: React.FC<{ flag?: number }> = ({ flag = 0 }) => {
  const stone = useStone(GREY, 1.8);
  const floor = useStone({ base: "#8A8274", rows: 5, seed: 13, flag: true, vary: 0.2 }, 2.2);
  const merl = useMemo(() => { const out: number[][] = []; merlonsAlong([-12, -12], [12, -12], 8.45, 1.7, out); merlonsAlong([-12, -12], [-12, 12], 8.45, 1.7, out); merlonsAlong([12, -12], [12, 12], 8.45, 1.7, out); return out.map(([x, y, z, ry]) => [x, y, z, ry, 0.9, 0.9, 0.6]); }, []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow geometry={useMemo(() => { const g = new THREE.PlaneGeometry(30, 30); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 30, uv.getY(i) * 30); return g; }, [])} material={floor} />
      <SBox p={[0, 4, -12.5]} size={[26, 8, 1]} m={stone} />
      <SBox p={[-12.5, 4, 0]} size={[1, 8, 26]} m={stone} />
      <SBox p={[12.5, 4, 0]} size={[1, 8, 26]} m={stone} />
      <Inst geo={BOXG} m={stone} items={merl} />
      {/* keep door + arch */}
      <mesh position={[-3, 1.6, -11.98]}><planeGeometry args={[2.4, 3.2]} /><meshStandardMaterial color="#1A120C" /></mesh>
      <mesh position={[-3, 3.2, -11.98]}><circleGeometry args={[1.2, 20, 0, Math.PI]} /><meshStandardMaterial color="#1A120C" /></mesh>
      {[[-7, -11.9, 0], [3, -11.9, 0], [-11.9, 3, Math.PI / 2], [11.9, -3, -Math.PI / 2]].map(([x, z, ry], i) => <Torch key={i} p={[x, 3.2, z]} ry={ry} intensity={6} seed={i} />)}
      {[[-8, -9], [-7.2, -9.6], [8.5, -8], [9.2, -7.2], [8.8, -9.1]].map(([x, z], i) => <Barrel key={i} p={[x, 0, z]} s={1.1} ry={i} />)}
      {/* spear rack */}
      <group position={[6, 0, -11.5]}>
        <mesh position={[0, 0.9, 0]} scale={[2.4, 0.08, 0.3]} geometry={BOXG} material={mat("#5A3A20")} />
        {Array.from({ length: 6 }, (_, i) => <group key={i} position={[-1 + i * 0.4, 1.2, 0]} rotation={[0.08, 0, 0]}><mesh scale={[0.025, 2.4, 0.025]} geometry={CYL} material={mat("#6A4A2A")} /><mesh position={[0, 1.3, 0]} scale={[0.05, 0.25, 0.05]} geometry={CONE6} material={mat("#B8C0C8", { metal: 0.7, rough: 0.3 })} /></group>)}
      </group>
      {/* flag pole: the Scottish saltire goes up */}
      <mesh position={[3, 5, -4]} scale={[0.07, 10, 0.07]} geometry={CYL} material={mat("#3A2A1A")} castShadow />
      <WaveFlag p={[3.05, 2 + flag * 6.8, -4]} w={2.6} h={1.6} tex={saltireTex()} ry={-0.3} amp={0.12} />
    </group>
  );
};

/* ======================================================================== */
/*  F. The flashback town lane (years earlier)                               */
/* ======================================================================== */
const timberTex = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = 256; c.height = 256; const x = c.getContext("2d")!; x.fillStyle = "#E8DCC2"; x.fillRect(0, 0, 256, 256); x.fillStyle = "#4A3020"; x.fillRect(0, 0, 256, 18); x.fillRect(0, 238, 256, 18); x.fillRect(0, 0, 18, 256); x.fillRect(238, 0, 18, 256); x.fillRect(119, 0, 18, 256); x.save(); x.translate(64, 128); x.rotate(0.9); x.fillRect(-100, -8, 200, 16); x.restore(); x.save(); x.translate(192, 128); x.rotate(-0.9); x.fillRect(-100, -8, 200, 16); x.restore(); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }; })();
export const SWEET_WIN: V3 = [2.85, 3.9, -2.0];
export const TownLane3: React.FC = () => {
  const stone = useStone({ base: "#8A8478", rows: 6, seed: 21, vary: 0.25 }, 1.6);
  const cob = useStone({ base: "#6E6860", rows: 9, seed: 24, flag: true, vary: 0.3 }, 1.4);
  const timber = useMemo(() => { const t = timberTex().clone(); t.repeat.set(2, 1); t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); }, []);
  const houses = [-1, 1].flatMap((sd) => [0, 1, 2, 3, 4].map((k) => ({ sd, z: 1 - k * 6.2, h: 3 + (k % 2) * 0.5, seed: k + (sd > 0 ? 10 : 0) })));
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]} receiveShadow geometry={useMemo(() => { const g = new THREE.PlaneGeometry(9, 40); const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9, uv.getY(i) * 40); return g; }, [])} material={cob} />
      {houses.map(({ sd, z, h, seed }) => (
        <group key={`${sd}${z}`} position={[sd * 4.6, 0, z]}>
          <SBox p={[0, h / 2, 0]} size={[3.2, h, 6]} m={stone} />
          <mesh position={[-sd * 0.15, h + 1.3, 0]} scale={[3.5, 2.6, 6.2]} geometry={BOXG} material={timber} castShadow receiveShadow />
          <mesh position={[-sd * 0.15, h + 3.4, 0]} rotation={[0, 0, 0]} scale={[3.0, 1.8, 4.6]} geometry={ROOF} material={mat("#3A3A44", { rough: 0.9 })} castShadow />
          <mesh position={[sd * 0.6, h + 4.4, 1.6]} scale={[0.5, 1.4, 0.5]} geometry={BOXG} material={stone} castShadow />
          {seed % 3 !== 1 && <mesh position={[-sd * 1.92, h + 1.2, -1.2]} rotation={[0, -sd * Math.PI / 2, 0]}><planeGeometry args={[0.7, 0.9]} /><meshBasicMaterial color={seed % 2 ? "#FFC870" : "#3A3030"} toneMapped={false} /></mesh>}
        </group>
      ))}
      {/* her little timber balcony under the window */}
      <group position={[SWEET_WIN[0] - 0.42, SWEET_WIN[1] - 1.1, SWEET_WIN[2]]}>
        <mesh material={mat("#6A4424")} castShadow receiveShadow><boxGeometry args={[0.9, 0.1, 1.5]} /></mesh>
        {[-0.7, -0.23, 0.23, 0.7].map((z) => <mesh key={z} position={[-0.42, 0.42, z]} material={mat("#5A3A20")} castShadow><boxGeometry args={[0.05, 0.8, 0.05]} /></mesh>)}
        <mesh position={[-0.42, 0.82, 0]} material={mat("#5A3A20")} castShadow><boxGeometry args={[0.07, 0.06, 1.5]} /></mesh>
        {[-0.55, 0.55].map((z) => <mesh key={z} position={[0.2, -0.32, z]} rotation={[0, 0, 0.75]} material={mat("#5A3A20")} castShadow><boxGeometry args={[0.07, 0.75, 0.07]} /></mesh>)}
      </group>
      {/* the sweetheart's window: candle glow + flower box */}
      <group position={SWEET_WIN}>
        <mesh rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.3, 1.2]} /><meshBasicMaterial color="#FFCB7A" toneMapped={false} /></mesh>
        <pointLight position={[-0.8, 0, 0]} color="#FFB060" intensity={5} distance={8} decay={1.5} />
        <mesh position={[-0.2, -0.72, 0]} scale={[0.4, 0.22, 1.4]} geometry={BOXG} material={mat("#6A4424")} />
        {[-0.45, -0.15, 0.15, 0.45].map((zz, i) => <mesh key={zz} position={[-0.25, -0.5, zz]} scale={0.12} geometry={SPH} material={mat(["#E85A8A", "#F2C440", "#E85A8A", "#FFFFFF"][i], { rough: 0.6 })} />)}
      </group>
      {/* the castle on its rock at the end of the lane */}
      <mesh position={[0, 0, -120]} scale={[60, 46, 30]} geometry={SPH} material={mat("#2A2A34", { rough: 1 })} />
      <SBox p={[-6, 50, -118]} size={[30, 10, 10]} m={stone} />
      <SBox p={[-10, 58, -118]} size={[8, 12, 8]} m={stone} />
    </group>
  );
};

export const Pebbles: React.FC<{ at: V3; t: number; n?: number }> = ({ at, t, n = 14 }) => {
  if (t <= 0 || t >= 1.3) return null;
  return (
    <group position={at}>
      {Array.from({ length: n }, (_, i) => { const r = rng(i + 5); const a = r() * Math.PI * 2, v = 1 + r() * 2.2; return <mesh key={i} position={[Math.cos(a) * v * t, 1.6 * t - 4.9 * t * t, Math.abs(Math.sin(a)) * v * t * 0.6]} scale={0.05 + r() * 0.07} geometry={DODE} material={mat("#4A4850")} />; })}
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <sprite key={`d${i}`} position={[Math.cos(a) * t * 1.1, 0.2 + t * 0.5, Math.abs(Math.sin(a)) * t * 0.7]} scale={[0.8 + t, 0.8 + t, 1]}><spriteMaterial map={softTex()} color="#9A96A0" transparent opacity={(1 - t / 1.3) * 0.7} depthWrite={false} /></sprite>; })}
    </group>
  );
};
export const Stone3: React.FC<{ p: V3; s?: number }> = ({ p, s = 0.22 }) => <mesh position={p} scale={s} rotation={[p[1], p[0], 0.4]} geometry={DODE} material={mat("#5A5860", { rough: 0.9 })} castShadow />;
