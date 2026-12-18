import React from "react";
import { CrownSE, Pouch3 } from "../blood3d/props3d";
import { inkBack, matCast as mat } from "../blood3d/rig";
import { Apple3, Flower3, Lantern3, Rock3, Sword3 } from "../edin/actor";
import { Goblet } from "../every3d/gold";
import { Nugget3, Staff3 } from "../musa3d/sets";

/* ======================================================================== *
 *  3D hand props for the 3D cast. Drawn in hand space: origin at the hand, *
 *  +y along the forearm (the rig aligns +y with the forearm direction).    *
 * ======================================================================== */

const WOOD = "#6E4A2A", STEEL = "#B8BEC8";
const C: React.FC<{ y: number; r: number; h: number; c: string; r2?: number; x?: number; rot?: [number, number, number]; ink?: boolean; rough?: number; metal?: number }> = ({ y, r, h, c, r2, x = 0, rot = [0, 0, 0], ink = true, rough = 0.8, metal = 0 }) => (
  <group position={[x, y, 0]} rotation={rot}>
    <mesh material={mat(c, { rough, metal })} castShadow><cylinderGeometry args={[r, r2 ?? r, h, 10]} /></mesh>
    {ink && <mesh material={inkBack} scale={[1.35, 1.02, 1.35]}><cylinderGeometry args={[r, r2 ?? r, h, 10]} /></mesh>}
  </group>
);
const B: React.FC<{ p: [number, number, number]; s: [number, number, number]; c: string; rot?: [number, number, number]; metal?: number; rough?: number }> = ({ p, s, c, rot = [0, 0, 0], metal = 0, rough = 0.8 }) => (
  <group position={p} rotation={rot}>
    <mesh material={mat(c, { metal, rough })} castShadow><boxGeometry args={s} /></mesh>
    <mesh material={inkBack} scale={[1 + 0.012 / s[0], 1 + 0.012 / s[1], 1 + 0.012 / s[2]]}><boxGeometry args={s} /></mesh>
  </group>
);

const Knife3: React.FC = () => <group><C y={0.03} r={0.013} h={0.1} c="#4A2E1A" /><B p={[0, 0.16, 0]} s={[0.03, 0.17, 0.006]} c={STEEL} metal={0.7} rough={0.3} /></group>;
const Spear3: React.FC = () => <group><C y={0.25} r={0.012} h={1.45} c={WOOD} /><group position={[0, 1.02, 0]}><mesh material={mat("#8A929C", { metal: 0.6, rough: 0.35 })} castShadow><coneGeometry args={[0.03, 0.14, 6]} /></mesh></group></group>;
const Axe3: React.FC = () => <group><C y={0.16} r={0.014} h={0.56} c={WOOD} /><B p={[0.055, 0.4, 0]} s={[0.12, 0.08, 0.022]} c="#7A828C" metal={0.6} rough={0.4} /></group>;
const Paddle3: React.FC = () => <group><C y={0.2} r={0.014} h={1.0} c="#8A6038" /><B p={[0, 0.82, 0]} s={[0.12, 0.3, 0.02]} c="#8A6038" /></group>;
const Stick3: React.FC = () => <C y={0.25} r={0.016} h={1.15} c="#7A5A3A" r2={0.02} />;
const Scroll3D: React.FC = () => <C y={0.03} r={0.03} h={0.26} c="#F2E6C4" rot={[0, 0, Math.PI / 2]} />;
const Map3: React.FC = () => <B p={[0, 0.08, 0.02]} s={[0.22, 0.15, 0.006]} c="#E8D8A8" />;
const Coconut3: React.FC = () => <mesh position={[0, 0.07, 0.02]} material={mat("#6A4426", { rough: 0.95 })} castShadow><sphereGeometry args={[0.07, 14, 10]} /></mesh>;
const Fish3: React.FC = () => <group position={[0, 0.06, 0.02]} rotation={[0, 0, Math.PI / 2]}><mesh scale={[1, 0.4, 0.22]} material={mat("#7A9AAA", { rough: 0.5, metal: 0.2 })} castShadow><sphereGeometry args={[0.1, 14, 10]} /></mesh><mesh position={[-0.11, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#6A8A9A")}><coneGeometry args={[0.045, 0.06, 4]} /></mesh></group>;
const Rope3: React.FC = () => <mesh position={[0, 0.02, 0.06]} rotation={[0.3, 0, 0]} material={mat("#A88048", { rough: 0.95 })} castShadow><torusGeometry args={[0.08, 0.018, 8, 24]} /></mesh>;
const Canteen3: React.FC = () => <C y={0.06} r={0.045} h={0.14} c="#5A6A4A" />;
const Bottle3: React.FC = () => <group><C y={0.06} r={0.035} h={0.13} c="#3A6A4A" rough={0.3} /><C y={0.15} r={0.012} h={0.05} c="#3A6A4A" ink={false} /></group>;
const Compass3: React.FC = () => <C y={0.03} r={0.04} h={0.018} c="#C8A040" metal={0.6} rough={0.35} rot={[Math.PI / 2, 0, 0]} />;
const Flare3: React.FC = () => <group><C y={0.08} r={0.016} h={0.2} c="#C8282E" /><mesh position={[0, 0.2, 0]} material={mat("#FF8A40", { emissive: "#FF6020", ei: 4 })}><sphereGeometry args={[0.03, 8, 6]} /></mesh><pointLight position={[0, 0.25, 0]} color="#FF7040" intensity={3} distance={4} /></group>;
const Binos3: React.FC = () => <group position={[0, 0.05, 0.04]}>{[-1, 1].map((s) => <C key={s} x={s * 0.03} y={0} r={0.022} h={0.1} c="#2A2A2A" rot={[Math.PI / 2, 0, 0]} />)}</group>;
const Match3: React.FC = () => <group><C y={0.03} r={0.003} h={0.05} c="#E8D8B0" ink={false} /><mesh position={[0, 0.065, 0]} material={mat("#FFB040", { emissive: "#FF8A20", ei: 3 })}><sphereGeometry args={[0.008, 6, 4]} /></mesh></group>;
const Torch3: React.FC = () => <group><C y={0.15} r={0.02} r2={0.025} h={0.45} c="#5A3A1C" /><mesh position={[0, 0.42, 0]} material={mat("#FFB040", { emissive: "#FF8A20", ei: 3 })}><sphereGeometry args={[0.06, 10, 8]} /></mesh><pointLight position={[0, 0.5, 0]} color="#FFA050" intensity={3} distance={5} decay={1.6} /></group>;
/** a brass sextant: a 60-degree arc, the index arm and a small telescope */
const Sextant3: React.FC = () => (
  <group position={[0, 0.08, 0.03]} rotation={[0, 0, 0]}>
    <mesh rotation={[0, 0, -Math.PI / 2 - Math.PI / 6]} material={mat("#C8A040", { metal: 0.7, rough: 0.3 })}><torusGeometry args={[0.1, 0.008, 6, 20, Math.PI / 3]} /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.025, -0.045, 0]} rotation={[0, 0, sd * 0.52]} material={mat("#C8A040", { metal: 0.7, rough: 0.3 })}><boxGeometry args={[0.008, 0.1, 0.006]} /></mesh>)}
    <mesh position={[0.01, -0.04, 0]} rotation={[0, 0, -0.15]} material={mat("#8A8A90", { metal: 0.6, rough: 0.35 })}><boxGeometry args={[0.01, 0.11, 0.008]} /></mesh>
    <C x={0} y={0.0} r={0.012} h={0.08} c="#2A2A2A" rot={[0, 0, Math.PI / 2]} />
  </group>
);

export const HAND3: Record<string, React.FC> = {
  sextant: Sextant3,
  knife: Knife3, spear: Spear3, axe: Axe3, paddle: Paddle3, stick: Stick3, scroll: Scroll3D, map: Map3, coconut: Coconut3,
  fish: Fish3, rope: Rope3, canteen: Canteen3, bottle: Bottle3, compass: Compass3, flare: Flare3, binoculars: Binos3, match: Match3, torch: Torch3,
  sword: Sword3, apple: Apple3, rock: Rock3, lantern: Lantern3, flower: Flower3, staff: () => <Staff3 />, gold: () => <Nugget3 />,
  goblet: () => <Goblet p={[0, 0, 0]} s={1} />, pouch: () => <Pouch3 />, crown: () => <CrownSE s={0.5} />,
};
