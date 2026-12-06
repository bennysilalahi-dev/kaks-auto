import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Snow } from "../ice/sets";
import { Dust, FONT, Lights, rng, shade, useCanvasTexture, usePlanks, V3 } from "../three/common";
import { Sky } from "../three/sea";
import { Beam } from "../mail/look";
import { ArchTrim, ArchWall, Banner, Barrel, Brazier, FLAG, GREY, Grass, Hills, Pillar, SAND, SAND_DARK, SpiralStair, Torch, useStone, useStoneCyl } from "./stone";

/* ------------------------------------------------------------------------ *
 *  STAIR TOWER — the reference's hero room: a big spiral stair round a      *
 *  drum pillar, sandstone walls, arched window onto hills, torches.         *
 *  Room x,z in [-4.2, 4.2]. Stair centre STAIR_C.                           *
 * ------------------------------------------------------------------------ */
export const STAIR_C: V3 = [1.6, 0, -2.0];
export const STAIR = { r0: 0.6, r1: 2.7, rise: 0.22, da: Math.PI / 9, a0: -0.35 };

const WoodDoor: React.FC<{ p: V3; w: number; spring: number; ry?: number; open?: number }> = ({ p, w, spring, ry = 0, open = 0 }) => {
  const planks = usePlanks("#8A5A2E", "#4A2E16", 6, [1, 1]);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const r = w / 2;
    s.moveTo(-r, 0);
    s.lineTo(r, 0);
    s.lineTo(r, spring);
    s.absarc(0, spring, r, 0, Math.PI, false);
    s.lineTo(-r, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false, curveSegments: 16 });
    g.translate(r, 0, 0); // hinge at x = 0
    return g;
  }, [w, spring]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <group position={[-w / 2, 0, 0]} rotation={[0, -open, 0]}>
        <mesh geometry={geo} castShadow receiveShadow>
          <meshStandardMaterial map={planks} roughness={0.8} />
        </mesh>
        {[0.5, spring - 0.1].map((y) => (
          <mesh key={y} position={[w * 0.45, y, 0.09]}>
            <boxGeometry args={[w * 0.8, 0.07, 0.02]} />
            <meshStandardMaterial color="#2A2420" metalness={0.6} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[w * 0.82, spring * 0.5, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.07, 0.012, 6, 16]} />
          <meshStandardMaterial color="#2A2420" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
};

/** Spear / weapon rack against a wall. */
const SpearRack: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.9, 0]} castShadow>
      <boxGeometry args={[1.2, 0.08, 0.2]} />
      <meshStandardMaterial color="#6B4428" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.15, 0]} castShadow>
      <boxGeometry args={[1.2, 0.08, 0.3]} />
      <meshStandardMaterial color="#6B4428" roughness={0.8} />
    </mesh>
    {[-0.45, -0.15, 0.15, 0.45].map((x, i) => (
      <group key={x} position={[x, 0, 0.02]} rotation={[0.08, 0, (i - 1.5) * 0.03]}>
        <mesh position={[0, 1.1, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.02, 2.2, 6]} />
          <meshStandardMaterial color="#7A5232" roughness={0.8} />
        </mesh>
        <mesh position={[0, 2.3, 0]} castShadow>
          <coneGeometry args={[0.05, 0.25, 4]} />
          <meshStandardMaterial color="#B8BEC6" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
    ))}
  </group>
);

export const StairTower: React.FC<{ shadowAt?: V3; dusk?: boolean }> = ({ shadowAt = [0, 0, 0], dusk }) => {
  const wall = useStone(SAND, 2.6);
  const trim = useStone(SAND_DARK, 1.4);
  const step = useStone({ base: "#D2A868", rows: 3, seed: 21, vary: 0.12 }, 1.6, 0.8);
  const pillar = useStone({ base: "#C9A06A", rows: 1, seed: 23, vary: 0.06 }, 6, 0.8);
  const floor = useStone(FLAG, 3.2, 0.8);
  const H = 10;
  return (
    <>
      {dusk ? (
        <>
          <Lights bg="#E89A6A" fog={["#3A2A30", 14, 60]} sun={2.4} keyPos={[-5, 3.2, -9]} keyColor="#FF9A5A" hemi={0.45} sky="#7A6AA8" ground="#3A2418" shadowAt={shadowAt} shadowSize={6} />
          <Sky top="#2E3466" horizon="#FF9A62" glow="#FFD08A" glowX={0.3} clouds={0.5} cloudColor="#F08A6A" />
        </>
      ) : (
        <>
          <Lights bg="#BFD8F2" fog={["#C8D8E8", 20, 90]} sun={5.8} keyPos={[-5, 5.5, -9]} keyColor="#FFE2B0" hemi={0.38} sky="#A8C4F0" ground="#6A4A30" shadowAt={shadowAt} shadowSize={6} />
          <Sky top="#3F86D8" horizon="#DDEBF6" glow="#FFF6E0" glowX={0.3} clouds={0.4} cloudColor="#FFFFFF" />
        </>
      )}
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor}>
        <planeGeometry args={[11, 11]} />
      </mesh>
      {/* walls (room x,z in [-5.5, 5.5]) */}
      <ArchWall p={[0, 0, -5.75]} w={12} h={H} t={0.5} mat={wall} trim={trim} holes={[{ x: -2.6, w: 1.6, spring: 3.4, y0: 1.3 }, { x: 3.6, w: 1.4, spring: 2.1, y0: 0 }]} />
      <ArchWall p={[-5.75, 0, 0]} ry={Math.PI / 2} w={12} h={H} t={0.5} mat={wall} trim={trim} holes={[{ x: 1.6, w: 1.4, spring: 6.6, y0: 5.0 }, { x: -2.6, w: 1.3, spring: 2.7, y0: 1.2 }]} />
      <ArchWall p={[5.75, 0, 0]} ry={-Math.PI / 2} w={12} h={H} t={0.5} mat={wall} trim={trim} holes={[{ x: -1.0, w: 1.3, spring: 7.2, y0: 5.8 }]} />
      <ArchWall p={[0, 0, 5.75]} ry={Math.PI} w={12} h={H} t={0.5} mat={wall} trim={trim} holes={[{ x: 2.2, w: 1.5, spring: 3.3, y0: 1.3 }]} />
      {/* string course + roof beams */}
      {[[0, -5.47, 0], [-5.47, 0, Math.PI / 2], [5.47, 0, -Math.PI / 2]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 4.6, z]} rotation={[0, r, 0]} material={trim} castShadow receiveShadow>
          <boxGeometry args={[11, 0.22, 0.14]} />
        </mesh>
      ))}
      {[-3.3, 0, 3.3].map((z) => (
        <mesh key={z} position={[0, H - 0.4, z]} castShadow>
          <boxGeometry args={[11.4, 0.35, 0.3]} />
          <meshStandardMaterial color="#4A2E18" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#3A2414" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[0, 3.2, 2.5]} color="#FFC890" intensity={2.2} distance={12} decay={1.2} />
      {/* the spiral stair */}
      <SpiralStair c={STAIR_C} r0={STAIR.r0} r1={STAIR.r1} steps={30} rise={STAIR.rise} da={STAIR.da} a0={STAIR.a0} mat={step} pillar={pillar} />
      {/* door + props */}
      <WoodDoor p={[3.6, 0, -5.65]} w={1.4} spring={2.1} open={0.35} />
      <mesh position={[3.6, 1.3, -6.05]}>
        <planeGeometry args={[1.4, 2.8]} />
        <meshBasicMaterial color="#FFC07A" toneMapped={false} />
      </mesh>
      <Torch p={[0.4, 2.1, -5.5]} seed={1} />
      <Torch p={[-5.5, 2.1, -4.0]} ry={Math.PI / 2} seed={2} />
      <Torch p={[5.5, 2.1, 2.0]} ry={-Math.PI / 2} seed={3} />
      <Torch p={[-5.5, 2.1, 3.2]} ry={Math.PI / 2} seed={4} />
      <Torch p={[5.5, 2.1, -3.4]} ry={-Math.PI / 2} seed={5} />
      <Banner p={[-0.8, 3.2, -5.48]} kind="england" w={0.85} h={1.9} seed={1} />
      <Banner p={[5.48, 3.7, -0.6]} ry={-Math.PI / 2} kind="tower" w={0.85} h={1.9} seed={2} />
      <Banner p={[-5.48, 3.7, 0.4]} ry={Math.PI / 2} kind="england" w={0.85} h={1.9} seed={3} />
      <Barrel p={[-4.8, 0, -5.0]} />
      <Barrel p={[-4.1, 0, -5.15]} s={0.9} ry={0.6} />
      <Barrel p={[-4.8, 0.84, -5.05]} s={0.8} ry={1.2} />
      <Barrel p={[4.9, 0, 4.6]} s={0.95} />
      <Brazier p={[-3.0, 0, 1.0]} />
      <SpearRack p={[-5.45, 0, -1.2]} ry={Math.PI / 2} />
      {/* sun beams through the arches */}
      <Beam from={[-2.6, 3.0, -5.9]} dir={[5, -5.5, 9]} len={8} w={1.4} h={2.1} opacity={dusk ? 0.1 : 0.15} color={dusk ? "#FFB070" : "#FFE8C0"} />
      <Beam from={[-5.9, 6.0, 1.6]} dir={[9, -5.5, 5]} len={8} w={1.2} h={1.6} opacity={dusk ? 0.06 : 0.1} color={dusk ? "#FFB070" : "#FFE8C0"} />
      {/* outside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, -40]}>
        <planeGeometry args={[200, 70]} />
        <meshStandardMaterial color="#7FA65A" roughness={0.95} />
      </mesh>
      <Hills p={[0, -2, -55]} />
      <Hills p={[-55, -2, 0]} ry={Math.PI / 2} />
      <Dust count={220} area={[9, 5, 9]} center={[0, 2.5, -0.5]} color={dusk ? "#FFC890" : "#FFF2D8"} size={0.025} />
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  CASTLE EXTERIOR — Château Gaillard on its cliff: round keep, curtain     *
 *  walls with crenellations, gate, the latrine chute; siege camp optional. *
 *  Curtain wall front face at z = 0 (facing +z). Gate at x = 0.             *
 * ------------------------------------------------------------------------ */
const Merlons: React.FC<{ len: number; p: V3; ry?: number; mat: THREE.Material; t?: number }> = ({ len, p, ry = 0, mat, t = 0.9 }) => {
  const n = Math.floor(len / 0.9);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {Array.from({ length: n }, (_, i) =>
        i % 2 === 0 ? (
          <mesh key={i} position={[-len / 2 + 0.45 + i * 0.9, 0.4, 0]} material={mat} castShadow receiveShadow>
            <boxGeometry args={[0.86, 0.8, t]} />
          </mesh>
        ) : null,
      )}
    </group>
  );
};

const RoundTower: React.FC<{ p: V3; r: number; h: number; mat?: THREE.Material; top: THREE.Material; roof?: boolean; banner?: "england" | "france" | null; slits?: number }> = ({ p, r, h, top, roof, banner, slits = 3 }) => {
  const cyl = useStoneCyl(GREY, r, h, 2.0);
  return (
  <group position={p}>
    <mesh position={[0, h / 2, 0]} material={cyl} castShadow receiveShadow>
      <cylinderGeometry args={[r, r * 1.04, h, 28]} />
    </mesh>
    <mesh position={[0, h + 0.15, 0]} material={top} castShadow receiveShadow>
      <cylinderGeometry args={[r + 0.25, r, 0.3, 28]} />
    </mesh>
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.sin(a) * (r + 0.1), h + 0.7, Math.cos(a) * (r + 0.1)]} rotation={[0, a, 0]} material={top} castShadow>
          <boxGeometry args={[(Math.PI * 2 * r) / 24, 0.8, 0.5]} />
        </mesh>
      );
    })}
    {roof ? (
      <mesh position={[0, h + 2.3, 0]} castShadow>
        <coneGeometry args={[r + 0.4, 3.2, 28]} />
        <meshStandardMaterial color="#4A5E8A" roughness={0.8} />
      </mesh>
    ) : null}
    {Array.from({ length: slits }, (_, i) => (
      <mesh key={`s${i}`} position={[Math.sin(0.25 * (i - 1)) * (r + 0.01), h * (0.35 + i * 0.2), Math.cos(0.25 * (i - 1)) * (r + 0.01)]} rotation={[0, 0.25 * (i - 1), 0]}>
        <planeGeometry args={[0.16, 0.8]} />
        <meshStandardMaterial color="#1A1410" roughness={1} />
      </mesh>
    ))}
    {banner ? <Banner p={[0, h * 0.62, r + 0.08]} kind={banner} w={1.2} h={2.6} seed={p[0]} /> : null}
  </group>
  );
};

const Tent: React.FC<{ p: V3; s?: number; c?: string; ry?: number }> = ({ p, s = 1, c = "#2E4E9E", ry = 0 }) => {
  const stripes = useCanvasTexture(
    256,
    64,
    (ctx) => {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? "#F2E6C8" : c;
        ctx.fillRect(i * 32, 0, 32, 64);
      }
    },
    [c],
  );
  return (
    <group position={p} scale={s} rotation={[0, ry, 0]}>
      <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.5, 1.6, 2.0, 16]} />
        <meshStandardMaterial map={stripes} roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow>
        <coneGeometry args={[1.75, 1.3, 16]} />
        <meshStandardMaterial map={stripes} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.45, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.6, 6]} />
        <meshStandardMaterial color="#3A2A1A" />
      </mesh>
      <mesh position={[0.12, 3.6, 0]}>
        <planeGeometry args={[0.25, 0.16]} />
        <meshStandardMaterial color="#E2B23C" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.8, 1.56]}>
        <planeGeometry args={[0.7, 1.6]} />
        <meshStandardMaterial color="#1A1410" />
      </mesh>
    </group>
  );
};

const Trebuchet: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => {
  const f = useCurrentFrame();
  const arm = -0.6 + Math.sin(f * 0.02) * 0.05;
  const wood = <meshStandardMaterial color="#7A5232" roughness={0.85} />;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {[-0.8, 0.8].map((z) => (
        <group key={z}>
          <mesh position={[-1.0, 1.5, z]} rotation={[0, 0, -0.35]} castShadow>
            <boxGeometry args={[0.2, 3.4, 0.2]} />
            {wood}
          </mesh>
          <mesh position={[1.0, 1.5, z]} rotation={[0, 0, 0.35]} castShadow>
            <boxGeometry args={[0.2, 3.4, 0.2]} />
            {wood}
          </mesh>
          <mesh position={[0, 0.1, z]} castShadow>
            <boxGeometry args={[3.2, 0.2, 0.25]} />
            {wood}
          </mesh>
        </group>
      ))}
      <group position={[0, 3.0, 0]} rotation={[0, 0, arm]}>
        <mesh position={[0.8, 0, 0]} castShadow>
          <boxGeometry args={[5, 0.18, 0.18]} />
          {wood}
        </mesh>
        <mesh position={[-1.5, -0.5, 0]} castShadow>
          <boxGeometry args={[0.8, 0.8, 0.8]} />
          <meshStandardMaterial color="#5A3A20" roughness={0.9} />
        </mesh>
      </group>
      <mesh position={[0, 3.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 1.8, 8]} />
        <meshStandardMaterial color="#3A3430" metalness={0.5} />
      </mesh>
    </group>
  );
};

export const Ladder: React.FC<{ p: V3; h: number; ry?: number; lean?: number }> = ({ p, h, ry = 0, lean = 0.22 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <group rotation={[-lean, 0, 0]}>
      {[-0.25, 0.25].map((x) => (
        <mesh key={x} position={[x, h / 2, 0]} castShadow>
          <boxGeometry args={[0.07, h, 0.07]} />
          <meshStandardMaterial color="#8A6440" roughness={0.85} />
        </mesh>
      ))}
      {Array.from({ length: Math.floor(h / 0.35) }, (_, i) => (
        <mesh key={i} position={[0, 0.3 + i * 0.35, 0]} castShadow>
          <boxGeometry args={[0.5, 0.05, 0.05]} />
          <meshStandardMaterial color="#8A6440" roughness={0.85} />
        </mesh>
      ))}
    </group>
  </group>
);

/** The castle exterior. `phase`: day | siege | winter (night snow) | dawn (white flag). */
export const CastleExt: React.FC<{ phase?: "day" | "siege" | "winter" | "dawn"; shadowAt?: V3; shadowSize?: number; gateOpen?: number }> = ({ phase = "day", shadowAt = [0, 0, 3], shadowSize = 9, gateOpen = 0 }) => {
  const f = useCurrentFrame();
  const wall = useStone(GREY, 2.4);
  const top = useStone({ ...GREY, base: "#8E8A82", seed: 15 }, 1.6);
  const cob = useStone({ base: "#9A9488", rows: 8, seed: 17, flag: true, vary: 0.25 }, 3.0);
  const rock = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8A8478", roughness: 0.95, flatShading: true }), []);
  const winter = phase === "winter";
  const siege = phase !== "day";
  const W = 22, WH = 8.5;
  const grassCol = winter ? "#DDE6EE" : "#6E9A3E";
  return (
    <>
      {phase === "winter" ? (
        <>
          <Lights bg="#1A2238" fog={["#1E2840", 25, 120]} sun={1.4} keyPos={[-8, 10, 6]} keyColor="#9FB8FF" hemi={0.55} sky="#5A6A9A" ground="#2A2A38" shadowAt={shadowAt} shadowSize={shadowSize} />
          <Sky top="#0E1430" horizon="#3A4A78" glow="#8FA8E0" glowX={0.7} clouds={0.5} cloudColor="#5A6A8A" />
        </>
      ) : phase === "dawn" ? (
        <>
          <Lights bg="#F2B48A" fog={["#E8A884", 30, 140]} sun={3.6} keyPos={[12, 3.5, 10]} keyColor="#FFB070" hemi={0.7} sky="#C8A8C8" ground="#4A3A30" shadowAt={shadowAt} shadowSize={shadowSize} />
          <Sky top="#4A5A9A" horizon="#FFB880" glow="#FFE0A8" glowX={0.75} clouds={0.5} cloudColor="#F6B090" />
        </>
      ) : (
        <>
          <Lights bg="#BFD8F2" fog={["#CFE0EE", 40, 180]} sun={4.0} keyPos={[-10, 8, 12]} keyColor="#FFE6C0" hemi={0.95} sky="#BFD8FF" ground="#6A7A4A" shadowAt={shadowAt} shadowSize={shadowSize} />
          <Sky top="#3F86D8" horizon="#DDEBF6" glow="#FFF6E0" glowX={0.25} clouds={0.45} cloudColor="#FFFFFF" />
        </>
      )}
      {/* ground: meadow, cobbled path, rocky plateau edges */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 20]} receiveShadow>
        <planeGeometry args={[200, 60]} />
        <meshStandardMaterial color={winter ? "#E2EAF0" : "#7FA65A"} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 6]} receiveShadow material={cob}>
        <planeGeometry args={[3.2, 12]} />
      </mesh>
      <Grass area={[-20, 1, 20, 26]} count={900} color={grassCol} avoid={(x, z) => Math.abs(x) < 1.9 && z < 12} />
      {[-14, -9, 9, 15].map((x, i) => (
        <mesh key={x} position={[x, -0.6, 1.4 + (i % 2)]} scale={[3.2, 1.6, 2]} material={rock} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
        </mesh>
      ))}
      {/* curtain wall with gate */}
      <ArchWall p={[0, 0, -0.5]} w={W} h={WH} t={1.0} mat={wall} trim={top} holes={[{ x: 0, w: 2.4, spring: 3.0, y0: 0 }]} />
      <Merlons len={W} p={[0, WH, -0.2]} mat={top} />
      <mesh position={[0, WH - 0.15, -0.5]} material={top} castShadow receiveShadow>
        <boxGeometry args={[W, 0.3, 1.3]} />
      </mesh>
      {/* gate leaves */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.2, 0, -0.55]} rotation={[0, s * gateOpen * 1.3, 0]}>
          <mesh position={[-s * 0.6, 1.9, 0]} castShadow>
            <boxGeometry args={[1.2, 3.8, 0.12]} />
            <meshStandardMaterial color="#6B4228" roughness={0.85} />
          </mesh>
          {[0.8, 2.8].map((y) => (
            <mesh key={y} position={[-s * 0.6, y, 0.07]}>
              <boxGeometry args={[1.1, 0.1, 0.03]} />
              <meshStandardMaterial color="#2A2420" metalness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 2.0, -1.1]}>
        <planeGeometry args={[2.4, 4.2]} />
        <meshStandardMaterial color={gateOpen > 0.1 ? "#C8A87A" : "#1A1410"} roughness={1} />
      </mesh>
      {/* towers */}
      <RoundTower p={[-11.5, 0, -0.2]} r={2.4} h={11} mat={wall} top={top} banner={phase === "dawn" ? null : "england"} />
      <RoundTower p={[11.5, 0, -0.2]} r={2.4} h={11} mat={wall} top={top} banner={phase === "dawn" ? null : "england"} />
      <RoundTower p={[-2.6, 0, 0.1]} r={1.5} h={10} mat={wall} top={top} slits={2} />
      <RoundTower p={[2.6, 0, 0.1]} r={1.5} h={10} mat={wall} top={top} slits={2} />
      {/* the keep behind */}
      <RoundTower p={[0, 2, -12]} r={4.4} h={20} mat={wall} top={top} banner={phase === "dawn" ? null : "england"} slits={4} />
      {phase === "dawn" ? (
        <group position={[0, 24.5, -12]}>
          <mesh position={[0, -1.5, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 4, 8]} />
            <meshStandardMaterial color="#3A2A1A" />
          </mesh>
          <mesh position={[0.9, 0, 0]} rotation={[0, Math.sin(f * 0.1) * 0.15, 0]}>
            <planeGeometry args={[1.8, 1.1, 6, 2]} />
            <meshStandardMaterial color="#F4F2EC" side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        </group>
      ) : null}
      {/* the latrine: a corbelled box high on the wall at x = 6.5, with the chute opening below */}
      <group position={[6.5, 0, -0.5]}>
        <mesh position={[0, 6.4, 0.85]} material={top} castShadow receiveShadow>
          <boxGeometry args={[1.4, 1.6, 1.0]} />
        </mesh>
        {[-0.5, 0, 0.5].map((x) => (
          <mesh key={x} position={[x, 5.45, 0.85]} material={top} castShadow>
            <boxGeometry args={[0.22, 0.35, 0.9]} />
          </mesh>
        ))}
        <mesh position={[0, 5.36, 0.85]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 0.6]} />
          <meshStandardMaterial color="#120E0A" side={THREE.DoubleSide} />
        </mesh>
        {/* the stain */}
        <mesh position={[0, 3.0, 0.505]}>
          <planeGeometry args={[0.8, 4.6]} />
          <meshStandardMaterial color="#5A4A2A" transparent opacity={0.45} roughness={1} />
        </mesh>
      </group>
      {/* siege camp */}
      {siege && phase !== "dawn" ? (
        <group>
          {[[-6.5, 15], [-3, 19], [3.5, 17.5], [7, 14.5], [-8, 22], [8, 21.5], [0.5, 23]].map(([x, z], i) => (
            <Tent key={i} p={[x, 0, z]} s={1 + (i % 3) * 0.2} c={i % 2 ? "#2E4E9E" : "#C8402F"} ry={i} />
          ))}
          <Trebuchet p={[-4.5, 0, 11]} ry={Math.PI / 2 + 0.3} />
          <Trebuchet p={[5, 0, 12]} ry={Math.PI / 2 - 0.3} />
          {[[-4, 12], [4.5, 11.5], [-10, 21], [10, 22]].map(([x, z], i) => (
            <Banner key={i} p={[x, 2.4, z]} kind="france" w={0.8} h={1.6} seed={i} />
          ))}
          {[[-4, 12], [4.5, 11.5], [-10, 21], [10, 22]].map(([x, z], i) => (
            <mesh key={`p${i}`} position={[x, 1.6, z - 0.02]}>
              <cylinderGeometry args={[0.04, 0.04, 3.2, 6]} />
              <meshStandardMaterial color="#3A2A1A" />
            </mesh>
          ))}
          <Ladder p={[-5.5, 0, 0.35]} h={5.2} />
          <Ladder p={[-7.5, 0, 0.35]} h={5.0} />
        </group>
      ) : null}
      {winter ? <Snow count={700} area={[40, 20, 30]} center={[0, 8, 8]} speed={0.008} size={0.1} /> : null}
      <Hills p={[0, -2, -70]} tint={winter ? "#C8D2DE" : "#7FA65A"} />
      <Dust count={120} area={[16, 8, 10]} center={[0, 3, 6]} color={phase === "winter" ? "#C8D8FF" : "#FFF2D8"} size={0.03} />
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  CHAPEL + GARDEROBE — barrel vault, stained glass, altar and candles;     *
 *  the toilet alcove in the right wall (x = 2.4).                           *
 * ------------------------------------------------------------------------ */
const Candle: React.FC<{ p: V3; h?: number; seed?: number }> = ({ p, h = 0.3, seed = 0 }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 0.8 + seed) * 0.1;
  return (
    <group position={p}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.035, 0.04, h, 10]} />
        <meshStandardMaterial color="#F2EAD6" roughness={0.6} />
      </mesh>
      <mesh position={[0, h + 0.04, 0]} scale={[1, 1.7 * fl, 1]}>
        <sphereGeometry args={[0.022, 8, 6]} />
        <meshBasicMaterial color="#FFD27A" toneMapped={false} />
      </mesh>
    </group>
  );
};

export const Chapel: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0.8, 0, -1] }) => {
  const f = useCurrentFrame();
  const wall = useStone(SAND, 2.4);
  const trim = useStone(SAND_DARK, 1.2);
  const floor = useStone(FLAG, 2.6, 0.8);
  const vaultGeo = useMemo(() => new THREE.CylinderGeometry(2.6, 2.6, 9, 32, 1, true, Math.PI / 2, Math.PI), []);
  const glass = useCanvasTexture(
    512,
    1024,
    (ctx) => {
      const r = rng(4);
      const cols = ["#C8302A", "#2E5AC8", "#E8B83A", "#3AA05A", "#8A3AC8", "#E86A2A"];
      for (let y = 0; y < 1024; y += 64)
        for (let x = 0; x < 512; x += 64) {
          ctx.fillStyle = cols[Math.floor(r() * cols.length)];
          ctx.beginPath();
          ctx.moveTo(x + r() * 20, y);
          ctx.lineTo(x + 64, y + r() * 20);
          ctx.lineTo(x + 64 - r() * 20, y + 64);
          ctx.lineTo(x, y + 64 - r() * 20);
          ctx.closePath();
          ctx.fill();
        }
      ctx.strokeStyle = "#1A1410";
      ctx.lineWidth = 6;
      for (let y = 0; y < 1024; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y + 30);
        ctx.stroke();
      }
      for (let x = 0; x < 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 20, 1024);
        ctx.stroke();
      }
      // a cross in the middle
      ctx.fillStyle = "#FFF0B0";
      ctx.fillRect(236, 300, 40, 360);
      ctx.fillRect(150, 400, 212, 40);
    },
    [],
  );
  const flick = 1 + Math.sin(f * 0.7) * 0.06;
  return (
    <>
      <Lights bg="#2A1E1A" fog={["#2A1E1A", 9, 24]} sun={4.5} keyPos={[1, 4, -8]} keyColor="#FFD8A8" hemi={0.8} sky="#C8B8E8" ground="#5A3A24" shadowAt={shadowAt} shadowSize={4} />
      <pointLight position={[0.3, 2.6, 1.2]} color="#FFC890" intensity={3.2} distance={9} decay={1.2} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={floor}>
        <planeGeometry args={[5.2, 9]} />
      </mesh>
      {/* side walls */}
      <ArchWall p={[-2.6, 0, 0]} ry={Math.PI / 2} w={9} h={3.2} t={0.4} mat={wall} />
      {/* right wall with the garderobe alcove (arched niche) */}
      <ArchWall p={[2.6, 0, 0]} ry={-Math.PI / 2} w={9} h={3.2} t={0.4} mat={wall} trim={trim} holes={[{ x: 1.0, w: 1.1, spring: 1.9, y0: 0 }]} />
      {/* barrel vault */}
      <mesh geometry={vaultGeo} position={[0, 3.2, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow castShadow>
        <meshStandardMaterial attach="material" side={THREE.BackSide} map={(wall as THREE.MeshStandardMaterial).map} normalMap={(wall as THREE.MeshStandardMaterial).normalMap} roughness={0.9} />
      </mesh>
      {[-3, -1, 1, 3].map((z) => (
        <mesh key={z} position={[0, 3.2, z]} rotation={[0, 0, 0]} material={trim} castShadow>
          <torusGeometry args={[2.55, 0.12, 6, 24, Math.PI]} />
        </mesh>
      ))}
      {/* back wall with the stained-glass window */}
      <ArchWall p={[0, 0, -4.5]} w={5.4} h={6} t={0.5} mat={wall} trim={trim} holes={[{ x: 0, w: 1.2, spring: 3.4, y0: 1.6 }]} />
      <mesh position={[0, 3.0, -4.52]}>
        <planeGeometry args={[1.25, 3.4]} />
        <meshStandardMaterial map={glass} emissive="#FFFFFF" emissiveMap={glass} emissiveIntensity={1.4} transparent opacity={0.92} side={THREE.DoubleSide} />
      </mesh>
      <Beam from={[0, 3.0, -4.4]} dir={[-0.4, -3, 6]} len={5} w={1.1} h={1.4} opacity={0.12} color="#FFD0C0" />
      {/* altar + candles + cross */}
      <mesh position={[0, 0.5, -3.6]} material={trim} castShadow receiveShadow>
        <boxGeometry args={[1.8, 1.0, 0.8]} />
      </mesh>
      <mesh position={[0, 1.02, -3.58]}>
        <boxGeometry args={[1.86, 0.04, 0.86]} />
        <meshStandardMaterial color="#F4EEE2" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.04, -3.2]}>
        <planeGeometry args={[0.5, 0.42]} />
        <meshStandardMaterial color="#B8282E" side={THREE.DoubleSide} />
      </mesh>
      {[-0.65, -0.4, 0.4, 0.65].map((x, i) => (
        <Candle key={x} p={[x, 1.04, -3.7]} h={0.22 + (i % 2) * 0.12} seed={i} />
      ))}
      <group position={[0, 1.6, -3.8]}>
        <mesh>
          <boxGeometry args={[0.06, 0.6, 0.04]} />
          <meshStandardMaterial color="#E2B23C" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <boxGeometry args={[0.36, 0.06, 0.04]} />
          <meshStandardMaterial color="#E2B23C" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      <pointLight position={[0, 1.6, -3.2]} color="#FFC070" intensity={2.4 * flick} distance={6} decay={1.4} />
      {/* pews */}
      {[-1.5, 0.0, 1.5].map((z) => (
        <group key={z}>
          {(z > 1 ? [-1.3] : [-1.3, 1.3]).map((x) => (
            <group key={x} position={[x, 0, z]}>
              <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.4, 0.06, 0.45]} />
                <meshStandardMaterial color="#6B4428" roughness={0.8} />
              </mesh>
              <mesh position={[0, 0.75, 0.22]} castShadow>
                <boxGeometry args={[1.4, 0.6, 0.05]} />
                <meshStandardMaterial color="#6B4428" roughness={0.8} />
              </mesh>
              {[-0.65, 0.65].map((dx) => (
                <mesh key={dx} position={[dx, 0.22, 0]}>
                  <boxGeometry args={[0.06, 0.44, 0.45]} />
                  <meshStandardMaterial color="#5A3820" />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      ))}
      {/* the garderobe niche behind the right wall: stone seat with a hole */}
      <group position={[3.3, 0, 1.0]}>
        <mesh position={[0.5, 1.6, 0]} material={wall}>
          <boxGeometry args={[0.2, 3.2, 1.6]} />
        </mesh>
        {[-0.75, 0.75].map((z) => (
          <mesh key={z} position={[0, 1.6, z]} material={wall}>
            <boxGeometry args={[1.2, 3.2, 0.15]} />
          </mesh>
        ))}
        <mesh position={[0, 2.6, 0]} material={wall}>
          <boxGeometry args={[1.2, 0.2, 1.6]} />
        </mesh>
        <mesh position={[0.05, 0.25, 0]} material={trim} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.5, 1.2]} />
        </mesh>
        <mesh position={[0.05, 0.505, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2, 24]} />
          <meshBasicMaterial color="#0A0806" />
        </mesh>
        <mesh position={[0.05, 0.506, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2, 0.26, 24]} />
          <meshStandardMaterial color="#6B4428" roughness={0.6} />
        </mesh>
        <pointLight position={[-0.3, 1.6, 0]} color="#FFC890" intensity={1.0} distance={3} />
      </group>
      {/* locked chapel door at the front (behind camera) */}
      <ArchWall p={[0, 0, 4.5]} ry={Math.PI} w={5.4} h={6} t={0.5} mat={wall} trim={trim} holes={[{ x: 0, w: 1.4, spring: 2.0, y0: 0 }]} />
      <WoodDoor p={[0, 0, 4.4]} w={1.4} spring={2.0} ry={Math.PI} />
      <Dust count={120} area={[4, 3, 6]} center={[0, 1.6, -1]} color="#FFE6C8" size={0.022} />
      <Torch p={[-2.38, 1.9, -2.2]} ry={Math.PI / 2} intensity={2.4} seed={5} />
      <Torch p={[-2.38, 1.9, 1.8]} ry={Math.PI / 2} intensity={2.0} seed={6} />
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  WAR TENT — canvas tent, war table with a castle model (three rings).     *
 * ------------------------------------------------------------------------ */
export const WarTent: React.FC<{ rings?: number; french?: number; side?: "england" | "france" }> = ({ rings = 3, french = 0, side = "france" }) => {
  const canvas = useCanvasTexture(
    512,
    256,
    (ctx) => {
      for (let i = 0; i < 16; i++) {
        ctx.fillStyle = i % 2 ? "#E8D8B0" : "#2E4E9E";
        ctx.fillRect(i * 32, 0, 32, 256);
      }
      ctx.globalAlpha = 0.15;
      ctx.fillStyle = "#000";
      for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 512, 2);
      ctx.globalAlpha = 1;
    },
    [],
  );
  const table = usePlanks("#7A4E2A", "#3A2414", 6, [2, 1]);
  const stone = useStone({ ...GREY, rows: 4 }, 0.8);
  const map = useCanvasTexture(
    1024,
    640,
    (ctx) => {
      ctx.fillStyle = "#E8D8B0";
      ctx.fillRect(0, 0, 1024, 640);
      ctx.strokeStyle = "#8A6A3A";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.bezierCurveTo(300, 420, 600, 640, 1024, 500);
      ctx.stroke();
      ctx.fillStyle = "#5A7AA8";
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 540);
      ctx.bezierCurveTo(300, 450, 600, 660, 1024, 530);
      ctx.lineTo(1024, 640);
      ctx.lineTo(0, 640);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#5A3A20";
      ctx.font = `46px ${FONT}`;
      ctx.fillText("NORMANDY", 60, 80);
      ctx.fillText("SEINE", 760, 600);
    },
    [],
  );
  const f = useCurrentFrame();
  return (
    <>
      <Lights bg="#3A2A1E" fog={["#3A2A1E", 6, 16]} sun={2.2} keyPos={[3, 6, 4]} keyColor="#FFD8A8" hemi={0.55} sky="#E8D0A8" ground="#3A2414" shadowAt={[0, 0.9, -0.6]} shadowSize={2.4} />
      {/* tent walls */}
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[4, 4, 3.2, 32, 1, true]} />
        <meshStandardMaterial map={canvas} side={THREE.BackSide} roughness={0.9} emissive="#3A2A1A" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 4.2, 0]}>
        <coneGeometry args={[4, 2.0, 32, 1, true]} />
        <meshStandardMaterial map={canvas} side={THREE.BackSide} roughness={0.9} emissive="#3A2A1A" emissiveIntensity={0.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[4, 32]} />
        <meshStandardMaterial color="#5A4A30" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 5.2, 8]} />
        <meshStandardMaterial color="#5A3A20" />
      </mesh>
      {/* war table */}
      <mesh position={[0, 0.88, -0.6]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 0.08, 1.6]} />
        <meshStandardMaterial map={table} roughness={0.7} />
      </mesh>
      {[[-1.15, -1.3], [1.15, -1.3], [-1.15, 0.1], [1.15, 0.1]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.42, z]} castShadow>
          <boxGeometry args={[0.12, 0.84, 0.12]} />
          <meshStandardMaterial color="#5A3A20" />
        </mesh>
      ))}
      <mesh position={[0, 0.925, -0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.3, 1.4]} />
        <meshStandardMaterial map={map} roughness={0.9} />
      </mesh>
      {/* castle model: three rings rising */}
      <group position={[0.1, 0.93, -0.75]} scale={0.32}>
        <mesh position={[0, 0.25, 0]} material={stone} castShadow receiveShadow>
          <cylinderGeometry args={[0.9, 1.0, 0.5, 20]} />
        </mesh>
        {[1.4, 2.1, 2.8].map((rr, i) => {
          const k = Math.min(1, Math.max(0, rings - i));
          return (
            <group key={rr} scale={[1, Math.max(0.001, k), 1]}>
              <mesh position={[0, 0.35, 0]} material={stone} castShadow>
                <cylinderGeometry args={[rr, rr, 0.7, 40, 1, true]} />
              </mesh>
              {Array.from({ length: 8 }, (_, t) => {
                const a = (t / 8) * Math.PI * 2;
                return (
                  <mesh key={t} position={[Math.cos(a) * rr, 0.5, Math.sin(a) * rr]} material={stone} castShadow>
                    <cylinderGeometry args={[0.18, 0.18, 1.0, 10]} />
                  </mesh>
                );
              })}
            </group>
          );
        })}
        <mesh position={[0, 1.1, 0]} material={stone} castShadow>
          <cylinderGeometry args={[0.45, 0.5, 1.4, 16]} />
        </mesh>
        <mesh position={[0.25, 2.1, 0]}>
          <planeGeometry args={[0.5, 0.3]} />
          <meshStandardMaterial color="#A8222A" side={THREE.DoubleSide} />
        </mesh>
        {/* little French soldiers ringing the model */}
        {Array.from({ length: 16 }, (_, t) => {
          const a = (t / 16) * Math.PI * 2;
          const k = Math.min(1, Math.max(0, french * 16 - t));
          return k > 0 ? (
            <group key={t} position={[Math.cos(a) * 3.6, 0, Math.sin(a) * 3.6]} scale={k}>
              <mesh position={[0, 0.3, 0]}>
                <cylinderGeometry args={[0.08, 0.12, 0.6, 8]} />
                <meshStandardMaterial color="#2E4E9E" />
              </mesh>
              <mesh position={[0, 0.7, 0]}>
                <sphereGeometry args={[0.13, 10, 8]} />
                <meshStandardMaterial color="#F2E6D6" />
              </mesh>
            </group>
          ) : null;
        })}
      </group>
      {/* candles + goblet */}
      {[[-1.0, -1.15], [1.05, -0.2]].map(([x, z], i) => (
        <group key={i}>
          <Candle p={[x, 0.92, z]} h={0.24} seed={i} />
          <pointLight position={[x, 1.4, z]} color="#FFB868" intensity={1.8 * (1 + Math.sin(f * 0.7 + i) * 0.06)} distance={4} decay={1.4} />
        </group>
      ))}
      <mesh position={[-0.85, 1.0, -0.15]} castShadow>
        <cylinderGeometry args={[0.06, 0.03, 0.16, 12]} />
        <meshStandardMaterial color="#C99A3E" metalness={0.8} roughness={0.3} />
      </mesh>
      <Banner p={[2.2, 1.0, -2.6]} ry={-0.6} kind={side} w={0.8} h={1.8} seed={3} />
      <Banner p={[-2.2, 1.0, -2.6]} ry={0.6} kind={side} w={0.8} h={1.8} seed={4} />
      <Dust count={80} area={[3, 2, 3]} center={[0, 1.6, -0.5]} color="#FFE2B8" size={0.02} />
    </>
  );
};

export { Pillar, ArchTrim, Barrel, shade };
