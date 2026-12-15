import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Lights, rng, useCanvasTexture, V3 } from "../three/common";
import { Ocean, Sky, type SeaHole } from "../three/sea";
import { Beam, GlossFloor, useMarble, usePanels, useRepeat } from "../mail/look";
import { Box } from "../mail/props";
import { Chandelier } from "../eiffel/sets";
import { RealLiner } from "../eiffel/sets2";
import { Bunting, Gangway, RealIceberg } from "./real";

/* ======================================================================== *
 *  Violet Jessop: three Olympic-class liners, an iceberg, lifeboats, the    *
 *  grand staircase, Southampton, the Carpathia, a crew cabin, a warship,    *
 *  a mine and the propellers underwater.                                    *
 * ======================================================================== */
const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
export const BUFF = "#C8903C"; // White Star funnel colour

/* --------------------------------- skies ---------------------------------- */
export const Stars: React.FC<{ count?: number; r?: number }> = ({ count = 900, r = 700 }) => {
  const geo = useMemo(() => {
    const rr = rng(77);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rr() * Math.PI * 2, e = 0.05 + Math.pow(rr(), 0.7) * 1.4;
      pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [count, r]);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#FFFFFF" size={2.2} sizeAttenuation={false} transparent opacity={0.9} fog={false} />
    </points>
  );
};

export type Mood = "night" | "atlantic" | "dawn" | "aegean";
/** Sky, light and water for each part of the story. */
export const SeaMood: React.FC<{ mood: Mood; shadowAt?: V3; shadowSize?: number; rough?: number; k?: number; hole?: SeaHole }> = ({ mood, shadowAt, shadowSize = 40, rough, k = 1, hole }) => {
  if (mood === "night")
    return (
      <>
        <Lights bg="#05070F" fog={["#0A0E1A", 80, 700]} sun={1.2} keyPos={[-30, 40, -20]} keyColor="#9FB4FF" hemi={0.55} sky="#3A4A7A" ground="#05060A" shadowAt={shadowAt} shadowSize={shadowSize} />
        <Sky top="#03050C" horizon="#101830" radius={800} clouds={0.05} cloudColor="#1A2238" />
        <Stars />
        <Ocean hole={hole} deep="#03060C" crest="#1A2840" foam="#C8D4E8" rough={rough ?? 0.15} size={420} seg={200} gloss={0.95} speed={0.5} />
      </>
    );
  if (mood === "dawn")
    return (
      <>
        <Lights bg="#F0A88A" fog={["#E8B0A0", 90, 600]} sun={2.4} keyPos={[-40, 8, -60]} keyColor="#FFB890" hemi={0.85} sky="#C8B8FF" ground="#3A3048" shadowAt={shadowAt} shadowSize={shadowSize} />
        <Sky top="#5A6AA8" horizon="#FFC0A0" glow="#FFE0C0" glowX={0.42} radius={800} clouds={0.4} cloudColor="#F8C0B0" />
        <Ocean hole={hole} deep="#2A3050" crest="#7A6A90" foam="#FFE8E0" rough={rough ?? 0.35} size={420} seg={200} gloss={0.9} />
      </>
    );
  if (mood === "aegean")
    return (
      <>
        <Lights bg="#BFE0F4" fog={["#C8E2F2", 120, 800]} sun={3.2 * k} keyPos={[30, 50, 30]} keyColor="#FFF4E0" hemi={1.0 * k} sky="#BFE0FF" ground="#2A6A7A" shadowAt={shadowAt} shadowSize={shadowSize} />
        <Sky top="#2A70C8" horizon="#D0ECF8" glow="#FFFBEA" glowX={0.6} radius={800} clouds={0.25} cloudColor="#FFFFFF" />
        <Ocean hole={hole} deep="#0B3A56" crest="#2A7A92" foam="#F2F8FA" rough={rough ?? 0.6} size={420} seg={240} gloss={0.9} />
        <Islands />
      </>
    );
  return (
    <>
      <Lights bg="#BFD4E8" fog={["#C4D4E4", 110, 700]} sun={3.0} keyPos={[30, 40, 40]} keyColor="#FFF0D8" hemi={0.95} sky="#BFD4FF" ground="#2A3A4A" shadowAt={shadowAt} shadowSize={shadowSize} />
      <Sky top="#4A7AB8" horizon="#D4E2EE" glow="#FFFBEA" glowX={0.55} radius={800} clouds={0.55} cloudColor="#FFFFFF" />
      <Ocean hole={hole} deep="#0E2A40" crest="#2E5A72" foam="#EEF4F8" rough={rough ?? 0.75} size={420} seg={240} gloss={0.88} />
    </>
  );
};

const Islands: React.FC = () => (
  <group>
    {[[-260, -380, 70, 3.2], [-80, -430, 46, 2.4], [140, -400, 58, 3.0], [320, -360, 40, 2.2]].map(([x, z, h, sx], i) => (
      <mesh key={i} position={[x, -2, z]} scale={[sx, 1, 1.2]}>
        <sphereGeometry args={[h, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={i % 2 ? "#A8946A" : "#8E8A5E"} roughness={1} />
      </mesh>
    ))}
  </group>
);

/* -------------------------------- iceberg -------------------------------- */
export const Iceberg: React.FC<{ p: V3; s?: number; seed?: number }> = ({ p, s = 1, seed = 3 }) => {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const pos = g.attributes.position;
    const r = rng(seed);
    const bumps = Array.from({ length: 14 }, () => [r() * 6.28, r() * 6.28, 0.15 + r() * 0.3]);
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      let k = 1;
      for (const [a, b, amp] of bumps) k += Math.sin(v.x * 2.3 + a) * Math.cos(v.z * 2.1 + b) * amp * 0.35;
      v.multiplyScalar(k);
      v.y = v.y > 0 ? v.y * (1.3 + 0.6 * Math.max(0, Math.sin(v.x * 2 + 1))) : v.y * 0.6;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  return (
    <group position={p} scale={s}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#EAF4FA" roughness={0.35} metalness={0.05} flatShading emissive="#8AAAD0" emissiveIntensity={0.3} />
      </mesh>
      <mesh geometry={geo} scale={[1.15, 0.5, 1.15]} position={[0, -0.6, 0]}>
        <meshStandardMaterial color="#5AB0C8" transparent opacity={0.35} roughness={0.2} />
      </mesh>
    </group>
  );
};

/* ------------------------------ HMS Hawke ------------------------------ */
export const Hawke: React.FC<{ p?: V3; ry?: number; s?: number }> = ({ p = [0, 0, 0], ry = 0, s = 1 }) => {
  const hull = useMemo(() => {
    const sh = new THREE.Shape();
    // profile with the underwater ram at the bow (+x)
    sh.moveTo(-22, 0); sh.lineTo(19, 0); sh.lineTo(24, -1.6); sh.lineTo(22.5, 2.5); sh.lineTo(21, 5); sh.lineTo(-22, 5); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 6, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.6, bevelSegments: 2 });
    g.translate(0, 0, -3);
    return g;
  }, []);
  const grey = "#6E767E";
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh geometry={hull} position={[0, -3, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={grey} roughness={0.6} metalness={0.3} />
      </mesh>
      <Box p={[-2, 3, 0]} s={[22, 2.4, 5]} c="#7E868E" metal={0.3} rough={0.6} />
      <Box p={[6, 5, 0]} s={[5, 2.0, 4]} c="#8A9298" metal={0.3} rough={0.6} />
      {[-3, 2].map((x) => (
        <group key={x} position={[x, 7, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[1.0, 1.1, 6, 16]} />
            <meshStandardMaterial color="#5A6066" roughness={0.6} />
          </mesh>
          <mesh position={[0, 3.2, 0]}>
            <cylinderGeometry args={[1.02, 1.02, 0.6, 16]} />
            <meshStandardMaterial color="#1A1A1A" />
          </mesh>
        </group>
      ))}
      {[[14, 0], [-16, 0]].map(([x], i) => (
        <group key={i} position={[x, 2.6, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[1.4, 1.6, 1.4, 14]} />
            <meshStandardMaterial color={grey} metalness={0.3} roughness={0.6} />
          </mesh>
          <mesh position={[x > 0 ? 2 : -2, 0.2, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.2, 0.25, 4, 8]} />
            <meshStandardMaterial color="#3A3E42" metalness={0.5} />
          </mesh>
        </group>
      ))}
      {[-12, 10].map((x) => (
        <mesh key={x} position={[x, 9, 0]}>
          <cylinderGeometry args={[0.15, 0.22, 14, 6]} />
          <meshStandardMaterial color="#4A4E52" />
        </mesh>
      ))}
      <mesh position={[-21.5, 6.5, 0]}>
        <planeGeometry args={[2.4, 1.2]} />
        <meshStandardMaterial color="#F4F0E6" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

/* ------------------------------ lifeboat ------------------------------ */
export const Lifeboat: React.FC<{ p?: V3; ry?: number; s?: number; lantern?: boolean; children?: React.ReactNode; rock?: number }> = ({ p = [0, 0, 0], ry = 0, s = 1, lantern = false, children, rock = 1 }) => {
  const frame = useCurrentFrame();
  const hull = useMemo(() => {
    // half-shell built from sections: pointed both ends (a double-ender like the Titanic's boats)
    const NX = 24, NS = 8, L = 7, B = 2.2, D = 0.9;
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NX; i++) {
      const u = i / NX, x = -L / 2 + u * L;
      const hb = (B / 2) * Math.sin(Math.PI * u) ** 0.6;
      for (let j = 0; j <= NS; j++) {
        const v = j / NS, a = (v - 0.5) * Math.PI;
        pos.push(x, -Math.cos(a) * D + D, Math.sin(a) * hb);
      }
    }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  const bob = Math.sin(frame * 0.07) * 0.06 * rock;
  return (
    <group position={[p[0], p[1] + bob, p[2]]} rotation={[Math.sin(frame * 0.05) * 0.03 * rock, ry, Math.sin(frame * 0.06 + 1) * 0.025 * rock]} scale={s}>
      <mesh geometry={hull} castShadow receiveShadow>
        <meshStandardMaterial color="#F2EEE4" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[3.5, 1.1, 1]}>
        <torusGeometry args={[1, 0.035, 6, 40]} />
        <meshStandardMaterial color="#7A5030" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, 1.4]} />
        <meshStandardMaterial color="#9A7048" roughness={0.8} />
      </mesh>
      {[-2.2, -0.9, 0.4, 1.7].map((x) => <Box key={x} p={[x, 0.45, 0]} s={[0.25, 0.06, 2.0]} c="#A87A4E" rough={0.7} />)}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0.4, 0.9, sd * 1.15]} rotation={[0, 0, 0.35 * sd]}>
          <cylinderGeometry args={[0.035, 0.035, 3.2, 6]} />
          <meshStandardMaterial color="#B8925A" roughness={0.7} />
        </mesh>
      ))}
      {lantern ? (
        <group position={[2.9, 1.3, 0]}>
          <mesh position={[0, -0.25, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.5, 6]} />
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
  );
};

/* --------------------------------- props --------------------------------- */
export const Baby: React.FC = () => (
  <group rotation={[0.2, 0, Math.PI / 2 - 0.2]}>
    <mesh castShadow>
      <capsuleGeometry args={[0.06, 0.12, 4, 10]} />
      <meshStandardMaterial color="#F4EEE2" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.11, 0.025]}>
      <sphereGeometry args={[0.045, 14, 10]} />
      <meshStandardMaterial color="#F2C8A8" roughness={0.7} />
    </mesh>
    {[-0.015, 0.015].map((x) => (
      <mesh key={x} position={[x, 0.115, 0.066]}>
        <sphereGeometry args={[0.006, 6, 6]} />
        <meshStandardMaterial color="#2B1E1A" />
      </mesh>
    ))}
  </group>
);

export const Toothbrush: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <group scale={s} rotation={[0, 0, Math.PI / 2 - 0.4]}>
    <mesh>
      <boxGeometry args={[0.022, 0.2, 0.012]} />
      <meshStandardMaterial color="#EFE6D0" roughness={0.35} />
    </mesh>
    <mesh position={[0, 0.085, 0.012]}>
      <boxGeometry args={[0.018, 0.045, 0.016]} />
      <meshStandardMaterial color="#F8F6F0" roughness={0.9} />
    </mesh>
    {Array.from({ length: 6 }).map((_, i) => (
      <mesh key={i} position={[0, 0.067 + i * 0.007, 0.0205]}>
        <boxGeometry args={[0.019, 0.003, 0.002]} />
        <meshStandardMaterial color="#C8BCA4" />
      </mesh>
    ))}
  </group>
);

/* ---------------------------- grand staircase ---------------------------- */
const useOak = (rx: number, ry: number) => usePanels(rx, ry, "#8A5A30");
const useIronScroll = () =>
  useCanvasTexture(512, 128, (ctx) => {
    ctx.clearRect(0, 0, 512, 128);
    ctx.strokeStyle = "#1A1614";
    ctx.fillStyle = "#1A1614";
    ctx.fillRect(0, 4, 512, 7);
    ctx.fillRect(0, 117, 512, 7);
    ctx.lineWidth = 4;
    for (let x = 0; x < 512; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 10); ctx.lineTo(x, 118); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 32, 44, 18, Math.PI * 0.2, Math.PI * 1.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 32, 84, 18, Math.PI * 1.2, Math.PI * 0.8); ctx.stroke();
      ctx.beginPath(); ctx.arc(x + 32, 64, 6, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x + 6, 20); ctx.quadraticCurveTo(x + 32, 64, x + 58, 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 6, 108); ctx.quadraticCurveTo(x + 32, 64, x + 58, 108); ctx.stroke();
      ctx.lineWidth = 4;
    }
  }, []);

export const STAIR_TOP = 2.6;
/** Height of the grand staircase floor at (x, z): landing at the back, steps toward +z. */
export const stairGround = (x: number, z: number) => {
  if (Math.abs(x) > 2.6) return z < -3 ? STAIR_TOP : 0;
  if (z <= -3) return STAIR_TOP;
  if (z >= 1.2) return 0;
  const k = Math.ceil(((z + 3) / 4.2) * 14);
  return STAIR_TOP * (1 - k / 14);
};

export const GrandStair: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 1, -1] }) => {
  const oak = useOak(6, 1);
  const oak2 = useOak(4, 1);
  const iron = useIronScroll();
  const ironT = useMemo(() => { const t = iron.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(4, 1); t.needsUpdate = true; return t; }, [iron]);
  const floor = useMarble(6, 6, "#EDE4D0", "#8A2A2A");
  const carpet = useCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#8A1E26";
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "#C8963E";
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 0, 236, 256);
    for (let y = 0; y < 256; y += 64) { ctx.beginPath(); ctx.arc(128, y + 32, 16, 0, Math.PI * 2); ctx.stroke(); }
  }, []);
  const clockFace = useCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#F4EEDC";
    ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#2A1E16"; ctx.lineWidth = 6; ctx.stroke();
    ctx.fillStyle = "#2A1E16";
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillRect(128 + Math.cos(a) * 100 - 4, 128 + Math.sin(a) * 100 - 4, 8, 8); }
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(128, 52); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(128, 128); ctx.lineTo(188, 140); ctx.stroke();
  }, []);
  const domeGlass = useCanvasTexture(512, 512, (ctx) => {
    const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
    g.addColorStop(0, "#FFFFFF");
    g.addColorStop(1, "#D8E6F0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = "#5A4A3A";
    ctx.lineWidth = 5;
    for (let k = 1; k < 6; k++) { ctx.beginPath(); ctx.arc(256, 256, k * 46, 0, Math.PI * 2); ctx.stroke(); }
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(256, 256); ctx.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256); ctx.stroke(); }
    ctx.fillStyle = "rgba(220,190,120,0.35)";
    for (let k = 0; k < 24; k += 2) { const a = (k / 24) * Math.PI * 2; ctx.beginPath(); ctx.arc(256 + Math.cos(a) * 160, 256 + Math.sin(a) * 160, 16, 0, Math.PI * 2); ctx.fill(); }
  }, []);
  const steps = 14;
  return (
    <>
      <Lights bg="#2A1E14" sun={1.6} keyPos={[0, 10, 1]} keyColor="#FFF0D8" hemi={0.7} sky="#FFE8C8" ground="#4A2E1E" shadowAt={shadowAt} shadowSize={6} />
      <GlossFloor w={14} d={14} position={[0, 0, 2]} map={floor} gloss={0.14} roughness={0.35} />
      {/* steps with carpet runner */}
      {Array.from({ length: steps }).map((_, k) => {
        const y = STAIR_TOP * (1 - (k + 1) / steps), z = -3 + ((k + 0.5) / steps) * 4.2;
        const flare = k > steps - 4 ? (k - (steps - 4)) * 0.35 : 0;
        return (
          <group key={k}>
            <Box p={[0, Math.max(0.005, y) / 2, z]} s={[5.2 + flare * 2, Math.max(0.01, y), 0.3]} c="#9A6A3A" rough={0.5} />
            <mesh position={[0, y + 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3.0, 0.3]} />
              <meshStandardMaterial map={carpet} roughness={0.95} />
            </mesh>
          </group>
        );
      })}
      {/* upper landing */}
      <Box p={[0, STAIR_TOP / 2, -5]} s={[12, STAIR_TOP, 4]} c="#8A5A30" rough={0.5} />
      <mesh position={[0, STAIR_TOP + 0.002, -5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 4]} />
        <meshStandardMaterial map={floor} roughness={0.4} />
      </mesh>
      {/* balustrades: oak rail, wrought-iron scrollwork, newel posts with bronze lamp-bearing figures */}
      {[-1, 1].map((sd) => {
        const len = Math.hypot(4.2, STAIR_TOP);
        const ang = Math.atan2(STAIR_TOP, 4.2);
        return (
          <group key={sd} position={[sd * 2.7, STAIR_TOP / 2 + 0.55, -0.9]} rotation={[ang, 0, 0]}>
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[0.12, 0.1, len]} />
              <meshStandardMaterial color="#6A4020" roughness={0.4} />
            </mesh>
            <mesh rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[len, 0.95]} />
              <meshStandardMaterial map={ironT} transparent alphaTest={0.5} side={THREE.DoubleSide} metalness={0.5} roughness={0.5} />
            </mesh>
          </group>
        );
      })}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 2.9, 0, 1.5]}>
          <Box p={[0, 0.55, 0]} s={[0.4, 1.1, 0.4]} c="#6A4020" rough={0.4} />
          <mesh position={[0, 1.35, 0]}>
            <capsuleGeometry args={[0.1, 0.3, 4, 10]} />
            <meshStandardMaterial color="#8A6A3A" metalness={0.85} roughness={0.35} />
          </mesh>
          <mesh position={[sd * -0.12, 1.75, 0]} rotation={[0, 0, sd * 0.5]}>
            <cylinderGeometry args={[0.025, 0.025, 0.4, 6]} />
            <meshStandardMaterial color="#8A6A3A" metalness={0.85} roughness={0.35} />
          </mesh>
          <mesh position={[sd * -0.22, 1.98, 0]}>
            <sphereGeometry args={[0.11, 14, 10]} />
            <meshStandardMaterial color="#FFF2D0" emissive="#FFC870" emissiveIntensity={2.4} />
          </mesh>
          <pointLight position={[sd * -0.22, 2.0, 0.2]} color="#FFC880" intensity={3} distance={5} />
        </group>
      ))}
      {/* walls: oak panelling */}
      <mesh position={[0, 4, -7]} receiveShadow>
        <planeGeometry args={[14, 8]} />
        <meshStandardMaterial map={oak} roughness={0.55} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 7, 4, -1]} rotation={[0, -sd * Math.PI / 2, 0]} receiveShadow>
          <planeGeometry args={[14, 8]} />
          <meshStandardMaterial map={oak2} roughness={0.55} />
        </mesh>
      ))}
      {/* the carved clock panel on the landing wall */}
      <group position={[0, STAIR_TOP + 1.6, -6.95]}>
        <Box p={[0, 0, 0]} s={[2.4, 2.6, 0.12]} c="#7A4A24" rough={0.45} />
        <Box p={[0, 1.4, 0.05]} s={[2.8, 0.25, 0.2]} c="#6A3E1C" rough={0.45} />
        <mesh position={[0, 0.3, 0.07]}>
          <circleGeometry args={[0.45, 32]} />
          <meshStandardMaterial map={clockFace} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.3, 0.075]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.47, 0.04, 8, 32]} />
          <meshStandardMaterial color="#C9963E" metalness={0.85} roughness={0.3} />
        </mesh>
        {[-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.85, -0.2, 0.1]}>
            <mesh scale={[0.5, 1, 0.4]}>
              <sphereGeometry args={[0.35, 12, 10]} />
              <meshStandardMaterial color="#6A3E1C" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.45, 0]}>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshStandardMaterial color="#6A3E1C" roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
      {/* upper gallery rail */}
      <Box p={[0, STAIR_TOP + 1.0, -3.05]} s={[12, 0.1, 0.12]} c="#6A4020" rough={0.4} />
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 4.6, STAIR_TOP + 0.5, -3.05]}>
          <planeGeometry args={[3.6, 0.95]} />
          <meshStandardMaterial map={iron} transparent alphaTest={0.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* the glass dome with its iron ribs, and the chandelier hanging under it */}
      <mesh position={[0, 8, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#5A3A20" roughness={0.6} />
      </mesh>
      <mesh position={[0, 7.98, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4.2, 48]} />
        <meshBasicMaterial map={domeGlass} toneMapped={false} />
      </mesh>
      <mesh position={[0, 7.9, -1]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[4.25, 0.18, 8, 48]} />
        <meshStandardMaterial color="#C9963E" metalness={0.8} roughness={0.3} />
      </mesh>
      <Beam from={[0, 7.8, -1]} dir={[0, -1, 0.15]} len={7.5} w={5} h={5} opacity={0.08} color="#FFF4E0" />
      <Chandelier p={[0, 5.6, -1]} s={0.9} />
      {/* wall sconces */}
      {[-6.9, 6.9].map((x) => [-4, 1].map((z) => (
        <group key={`${x}${z}`} position={[x, 3.4, z]}>
          <mesh>
            <sphereGeometry args={[0.13, 12, 10]} />
            <meshStandardMaterial color="#FFF2D0" emissive="#FFC870" emissiveIntensity={2.2} />
          </mesh>
          <pointLight color="#FFC880" intensity={2.5} distance={5} />
        </group>
      )))}
    </>
  );
};

/* ------------------------------ Southampton ------------------------------ */
export const Dock: React.FC<{ shadowAt?: V3; departure?: boolean }> = ({ shadowAt = [0, 0, 6], departure = true }) => {
  const frame = useCurrentFrame();
  const quay = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(4);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const v = 130 + r() * 30;
      ctx.fillStyle = `rgb(${v},${v - 6},${v - 14})`;
      ctx.fillRect(i * 64, j * 64, 64, 64);
      ctx.fillStyle = "rgba(40,36,30,0.5)";
      ctx.fillRect(i * 64, j * 64, 64, 3);
      ctx.fillRect(i * 64, j * 64, 3, 64);
    }
  }, []);
  const q = useRepeat(quay, 20, 10);
  const sign = useCanvasTexture(1024, 160, (ctx) => {
    ctx.fillStyle = "#1E2A3A";
    ctx.fillRect(0, 0, 1024, 160);
    ctx.fillStyle = "#F4F0E6";
    ctx.font = "bold 76px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("WHITE STAR LINE", 512, 100);
    ctx.font = "30px Georgia, serif";
    ctx.fillStyle = "#E2B23C";
    ctx.fillText("SOUTHAMPTON — NEW YORK", 512, 145);
  }, []);
  const flags = ["#C8282E", "#F4F0E6", "#1E3A8A", "#E2B23C", "#2E7A4A"];
  return (
    <>
      <Lights bg="#C8D8E8" fog={["#C8D4E0", 70, 520]} sun={2.8} keyPos={[20, 30, 30]} keyColor="#FFF0D8" hemi={1.0} sky="#BFD4FF" ground="#4A4038" shadowAt={shadowAt} shadowSize={14} />
      <Sky top="#5A88C0" horizon="#DCE6EE" glow="#FFFBEA" glowX={0.5} radius={800} clouds={0.6} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 10]} receiveShadow>
        <planeGeometry args={[200, 60]} />
        <meshStandardMaterial map={q} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.5, -20]}>
        <planeGeometry args={[400, 30]} />
        <meshStandardMaterial color="#2A3A44" roughness={0.2} metalness={0.4} />
      </mesh>
      <Box p={[0, -1.25, -5.2]} s={[200, 2.5, 0.6]} c="#8A8478" rough={0.9} />
      {/* the ship alongside: huge black hull wall, four buff funnels above */}
      <RealLiner p={[6, -2.5, -16]} ry={0} s={2.2} funnel={BUFF} smokeOn={departure} />
      <Gangway a={[2, 0.05, -0.5]} b={[2, 4.2, -6.75]} />
      {/* bollards, trunks, a cart, cranes, the shed with its sign, bunting */}
      {[-16, -8, 10, 18].map((x) => (
        <mesh key={x} position={[x, 0.35, -4.2]} castShadow>
          <cylinderGeometry args={[0.28, 0.34, 0.7, 12]} />
          <meshStandardMaterial color="#1E1E22" metalness={0.5} />
        </mesh>
      ))}
      {[[-4, -1, 0.2], [-3.3, -0.6, -0.3], [-3.7, -0.8, 0.1], [5, 1, 0.5]].map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]}>
          <Box p={[0, 0.25, 0]} s={[0.9, 0.5, 0.5]} c={["#6A3A1E", "#3A4A5A", "#5A2A2A", "#4A3A1E"][i]} rough={0.6} />
          <Box p={[0, 0.25, 0]} s={[0.92, 0.06, 0.52]} c="#C9A040" metal={0.7} rough={0.3} />
        </group>
      ))}
      {[-30, 30].map((x) => (
        <group key={x} position={[x, 0, -3]}>
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => (
            <mesh key={i} position={[a * 1.2, 7, b * 1.2]}>
              <cylinderGeometry args={[0.12, 0.15, 14, 5]} />
              <meshStandardMaterial color="#3A3E44" metalness={0.4} />
            </mesh>
          ))}
          <Box p={[0, 14.5, 0]} s={[3.4, 2.2, 3]} c="#4A4E54" metal={0.3} />
          <mesh position={[x > 0 ? -7 : 7, 17, 0]} rotation={[0, 0, x > 0 ? 0.25 : -0.25]}>
            <boxGeometry args={[16, 0.5, 0.5]} />
            <meshStandardMaterial color="#3A3E44" metalness={0.4} />
          </mesh>
        </group>
      ))}
      <group position={[-12, 0, 22]}>
        <Box p={[0, 5, 0]} s={[40, 10, 10]} c="#B8A88A" rough={0.85} />
        <mesh position={[0, 8, -5.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[16, 2.5]} />
          <meshStandardMaterial map={sign} />
        </mesh>
      </group>
      <Bunting a={[-30, 15, -3]} b={[-6, 9.5, -6.8]} n={16} sag={1.4} />
      <Bunting a={[30, 15, -3]} b={[10, 9.5, -6.8]} n={14} sag={1.2} />
      {/* paper streamers / confetti in the air for the departure */}
      {departure
        ? Array.from({ length: 40 }).map((_, i) => {
            const r = (i * 37) % 100 / 100, t = (frame / 30 + r * 3) % 3;
            return (
              <mesh key={`c${i}`} position={[-10 + r * 22, 6 - t * 2, -1 + ((i * 13) % 7)]} rotation={[t * 3, r * 6, t]}>
                <planeGeometry args={[0.08, 0.05]} />
                <meshStandardMaterial color={flags[i % flags.length]} side={THREE.DoubleSide} />
              </mesh>
            );
          })
        : null}
    </>
  );
};

/* ------------------------------ ship's deck ------------------------------ */
/** An open promenade deck. hospital: Red Cross markings; list: degrees of list (sinking). */
export const ShipDeck: React.FC<{ mood: Mood; hospital?: boolean; list?: number; name?: string; shadowAt?: V3; icebergs?: boolean }> = ({ mood, hospital, list = 0, name = "CARPATHIA", shadowAt = [0, 0, 0], icebergs }) => {
  const planks = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(8);
    for (let i = 0; i < 16; i++) {
      const v = 170 + r() * 30;
      ctx.fillStyle = `rgb(${v},${v - 30},${v - 70})`;
      ctx.fillRect(0, i * 32, 512, 32);
      ctx.fillStyle = "#2A1E16";
      ctx.fillRect(0, i * 32, 512, 3);
      ctx.fillRect(((i * 197) % 512), i * 32, 3, 32);
    }
  }, []);
  const pl = useRepeat(planks, 4, 3);
  const buoy = useCanvasTexture(256, 64, (ctx) => {
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = "#C8282E";
    ctx.font = "bold 34px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(hospital ? "BRITANNIC" : name, 128, 44);
  }, [name, hospital]);
  const L = list * (Math.PI / 180);
  return (
    <>
      <SeaMood mood={mood} shadowAt={shadowAt} shadowSize={8} k={mood === "aegean" ? 0.42 : 1} />
      {icebergs ? (
        <>
          <RealIceberg p={[-40, -1, -90]} s={9} seed={4} />
          <RealIceberg p={[60, -1, -160]} s={14} seed={7} />
          <RealIceberg p={[-120, -1, -220]} s={6} seed={9} />
        </>
      ) : null}
      <group position={[0, 6, 0]} rotation={[0, 0, L]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[16, 6]} />
          <meshStandardMaterial map={pl} roughness={0.75} />
        </mesh>
        <Box p={[0, -0.62, 0]} s={[16, 1.2, 6]} c={hospital ? "#F2F0EA" : "#1A1A1E"} />
        {/* white superstructure wall with portholes + door on the inboard side */}
        <Box p={[0, 1.4, -2.8]} s={[16, 2.8, 0.4]} c={hospital ? "#DCD8CE" : "#F2F0EA"} rough={0.6} />
        {Array.from({ length: 9 }).map((_, i) => (
          <group key={i} position={[-7 + i * 1.8, 1.6, -2.59]}>
            <mesh>
              <circleGeometry args={[0.22, 20]} />
              <meshStandardMaterial color={mood === "night" ? "#FFC878" : "#3A4650"} emissive={mood === "night" ? "#FFA040" : "#000"} emissiveIntensity={1.4} />
            </mesh>
            <mesh>
              <torusGeometry args={[0.24, 0.035, 6, 20]} />
              <meshStandardMaterial color="#C9A040" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        ))}
        {hospital ? (
          <group position={[3.6, 1.6, -2.58]}>
            <mesh><planeGeometry args={[1.2, 0.36]} /><meshStandardMaterial color="#C8282E" /></mesh>
            <mesh><planeGeometry args={[0.36, 1.2]} /><meshStandardMaterial color="#C8282E" /></mesh>
          </group>
        ) : null}
        {/* railing on the outboard side */}
        <Box p={[0, 1.05, 2.9]} s={[16, 0.08, 0.1]} c="#E8E4DA" />
        <Box p={[0, 0.6, 2.9]} s={[16, 0.04, 0.05]} c="#E8E4DA" />
        {Array.from({ length: 27 }).map((_, i) => <Box key={i} p={[-8 + i * 0.6, 0.52, 2.9]} s={[0.04, 1.04, 0.04]} c="#E8E4DA" />)}
        {/* lifebuoy, deck chairs, blankets */}
        <group position={[-2.6, 1.6, -2.56]}>
          <mesh>
            <torusGeometry args={[0.32, 0.09, 10, 24]} />
            <meshStandardMaterial color="#F4F0E6" roughness={0.6} />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} rotation={[0, 0, (k * Math.PI) / 2]}>
              <torusGeometry args={[0.32, 0.095, 10, 6, 0.4]} />
              <meshStandardMaterial color="#C8282E" />
            </mesh>
          ))}
          <mesh position={[0, -0.55, 0.02]}>
            <planeGeometry args={[0.9, 0.22]} />
            <meshStandardMaterial map={buoy} />
          </mesh>
        </group>
        {[-5.6, 5.4].map((x) => (
          <group key={x} position={[x, 0, -1.4]} rotation={[0, 0.4, 0]}>
            <Box p={[0, 0.3, 0]} s={[0.6, 0.06, 1.4]} c="#9A6A3A" />
            <Box p={[0, 0.6, -0.65]} s={[0.6, 0.6, 0.06]} c="#9A6A3A" r={[-0.4, 0, 0]} />
            <Box p={[0, 0.36, 0.1]} s={[0.56, 0.06, 1.0]} c="#7A2A2E" rough={0.95} />
          </group>
        ))}
      </group>
    </>
  );
};

/* ------------------------------ crew cabin ------------------------------ */
export const CrewCabin: React.FC<{ shadowAt?: V3; mood?: Mood; tilt?: number }> = ({ shadowAt = [0, 0.8, -0.6], mood = "atlantic", tilt = 0 }) => {
  const wall = useCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#EDE6D4";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "rgba(120,100,70,0.25)";
    for (let x = 0; x < 256; x += 32) ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = "#8A6A44";
    ctx.fillRect(0, 170, 256, 8);
  }, []);
  const wt = useRepeat(wall, 3, 1);
  const sea = mood === "aegean" ? "#3AA0D0" : "#7A9AB8";
  return (
    <group rotation={[0, 0, tilt]}>
      <Lights bg="#1E1A16" sun={1.4} keyPos={[2, 3, 4]} keyColor="#FFF0D8" hemi={0.6} sky="#F0E8D8" ground="#3A2A1E" shadowAt={shadowAt} shadowSize={3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#7A4A2E" roughness={0.8} />
      </mesh>
      {[[0, -1.6, 0], [-1.6, 0, Math.PI / 2], [1.6, 0, -Math.PI / 2]].map(([x, z, ry], i) => (
        <mesh key={i} position={[x, 1.3, z]} rotation={[0, ry, 0]} receiveShadow>
          <planeGeometry args={[3.4, 2.6]} />
          <meshStandardMaterial map={wt} roughness={0.85} />
        </mesh>
      ))}
      {/* porthole */}
      <group position={[0.2, 1.65, -1.59]}>
        <mesh>
          <circleGeometry args={[0.26, 24]} />
          <meshBasicMaterial color={sea} toneMapped={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.28, 0.05, 8, 24]} />
          <meshStandardMaterial color="#C9A040" metalness={0.85} roughness={0.3} />
        </mesh>
      </group>
      {/* bunk beds */}
      <group position={[-1.1, 0, -0.3]}>
        {[0.45, 1.35].map((y) => (
          <group key={y}>
            <Box p={[0, y, 0]} s={[0.8, 0.08, 1.9]} c="#6A4A2E" />
            <Box p={[0, y + 0.1, 0]} s={[0.74, 0.12, 1.84]} c="#F2EEE4" rough={0.95} />
            <Box p={[0, y + 0.18, 0.4]} s={[0.76, 0.06, 1.0]} c="#2A3A6A" rough={0.95} />
            <Box p={[0.05, y + 0.22, -0.7]} s={[0.5, 0.1, 0.28]} c="#FAF8F2" rough={0.95} />
          </group>
        ))}
        {[[-0.38, -0.92], [0.38, -0.92], [-0.38, 0.92], [0.38, 0.92]].map(([x, z], i) => <Box key={i} p={[x, 0.95, z]} s={[0.05, 1.9, 0.05]} c="#5A3A22" />)}
      </group>
      {/* washstand with mirror, glass and the toothbrush */}
      <group position={[1.0, 0, -1.3]}>
        <Box p={[0, 0.45, 0]} s={[0.8, 0.9, 0.5]} c="#7A5030" rough={0.6} />
        <Box p={[0, 0.92, 0]} s={[0.84, 0.05, 0.54]} c="#EDEAE2" rough={0.25} />
        <mesh position={[0, 0.96, 0.02]}>
          <cylinderGeometry args={[0.2, 0.14, 0.08, 20]} />
          <meshStandardMaterial color="#F6F4EE" roughness={0.2} />
        </mesh>
        <Box p={[0, 1.6, -0.22]} s={[0.6, 0.7, 0.04]} c="#C9A040" metal={0.8} rough={0.3} />
        <mesh position={[0, 1.6, -0.195]}>
          <planeGeometry args={[0.52, 0.62]} />
          <meshStandardMaterial color="#C8D0D8" metalness={1} roughness={0.08} />
        </mesh>
        <Box p={[0, 1.18, -0.16]} s={[0.7, 0.03, 0.14]} c="#7A5030" />
        <mesh position={[0.18, 1.25, -0.16]}>
          <cylinderGeometry args={[0.035, 0.03, 0.11, 12]} />
          <meshStandardMaterial color="#DDEEFF" transparent opacity={0.5} roughness={0.05} />
        </mesh>
        <group position={[0.18, 1.33, -0.16]} rotation={[0, 0, -0.9]}>
          <Toothbrush s={0.9} />
        </group>
      </group>
      <mesh position={[0, 2.62, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshStandardMaterial color="#EFE8D6" roughness={0.9} />
      </mesh>
      <Box p={[-0.6, 1.75, -1.58]} s={[0.5, 0.38, 0.03]} c="#6A4A2A" />
      <mesh position={[-0.6, 1.75, -1.56]}>
        <planeGeometry args={[0.42, 0.3]} />
        <meshStandardMaterial color="#8AA0B0" roughness={0.8} />
      </mesh>
      <Box p={[1.57, 1.7, 0.6]} s={[0.04, 0.05, 0.3]} c="#C9A040" metal={0.8} rough={0.3} />
      <Box p={[1.5, 1.25, 0.6]} s={[0.12, 0.8, 0.38]} c="#1E2640" rough={0.9} />
      <group position={[0.9, 0, 0.9]} rotation={[0, -0.3, 0]}>
        <Box p={[0, 0.22, 0]} s={[0.8, 0.44, 0.48]} c="#5A3A22" rough={0.6} />
        <Box p={[0, 0.22, 0]} s={[0.82, 0.05, 0.5]} c="#C9A040" metal={0.7} rough={0.3} />
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.005, 0.3]}>
        <planeGeometry args={[1.4, 0.9]} />
        <meshStandardMaterial color="#7A2A2E" roughness={0.95} />
      </mesh>
      <mesh position={[0, 2.55, 0]}>
        <sphereGeometry args={[0.12, 12, 10]} />
        <meshStandardMaterial color="#FFF2D0" emissive="#FFD080" emissiveIntensity={2} />
      </mesh>
      <pointLight position={[0, 2.4, 0]} color="#FFE0B0" intensity={4} distance={6} />
    </group>
  );
};

/* ------------------------------ underwater ------------------------------ */
const Propeller: React.FC<{ p: V3; blades: number; r: number; spin: number }> = ({ p, blades, r, spin }) => (
  <group position={p} rotation={[spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <coneGeometry args={[r * 0.18, r * 0.5, 16]} />
      <meshStandardMaterial color="#B8863E" metalness={0.85} roughness={0.35} />
    </mesh>
    {Array.from({ length: blades }).map((_, i) => (
      <group key={i} rotation={[(i / blades) * Math.PI * 2, 0, 0]}>
        <mesh position={[0, r * 0.55, 0]} rotation={[0, 0.5, 0]} scale={[0.12, 1, 0.42]} castShadow>
          <sphereGeometry args={[r * 0.5, 14, 10]} />
          <meshStandardMaterial color="#C8963E" metalness={0.85} roughness={0.3} />
        </mesh>
      </group>
    ))}
    <mesh position={[-r * 1.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[r * 0.08, r * 0.08, r * 3, 10]} />
      <meshStandardMaterial color="#3A3A3A" metalness={0.6} />
    </mesh>
  </group>
);

export const Underwater: React.FC<{ boat?: number }> = ({ boat = 0 }) => {
  const frame = useCurrentFrame();
  const spin = frame * 0.32;
  const bubbles = useMemo(() => { const r = rng(14); return Array.from({ length: 70 }, () => [(r() - 0.5) * 16, r() * 10, (r() - 0.5) * 8, 0.04 + r() * 0.12, r()] as const); }, []);
  return (
    <>
      <color attach="background" args={["#0A3A52"]} />
      <fog attach="fog" args={["#11587A", 6, 46]} />
      <hemisphereLight args={["#9ADCF0", "#0A3446", 1.9]} />
      <directionalLight position={[2, 20, 4]} intensity={3.4} color="#CFF6FF" />
      <pointLight position={[0, 4, 6]} intensity={30} distance={30} color="#9FE0F0" />
      {/* the hull bottom overhead, keel and stern */}
      <mesh position={[4, 7.5, -2]} rotation={[0, 0, 0.06]}>
        <boxGeometry args={[30, 3, 9]} />
        <meshStandardMaterial color="#3A1A16" roughness={0.7} />
      </mesh>
      <mesh position={[-8, 6.0, -2]}>
        <boxGeometry args={[6, 1.2, 2]} />
        <meshStandardMaterial color="#2A1410" roughness={0.7} />
      </mesh>
      <Propeller p={[-9, 4.8, -2]} blades={4} r={2.4} spin={spin} />
      <Propeller p={[-6, 5.4, 2.6]} blades={3} r={2.8} spin={-spin * 0.9} />
      <Propeller p={[-6, 5.4, -6.6]} blades={3} r={2.8} spin={spin * 0.9} />
      {/* light shafts from the surface */}
      {[-6, -1, 4, 8].map((x, i) => (
        <Beam key={i} from={[x, 14, -1 + i]} dir={[0.15, -1, 0.05]} len={16} w={2.4} h={2.4} opacity={0.06} color="#CFF6FF" />
      ))}
      {/* surface overhead, with a lifeboat silhouette being dragged toward the screws */}
      <mesh position={[0, 11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[80, 80]} />
        <meshBasicMaterial color="#8AD8F0" transparent opacity={0.55} side={THREE.DoubleSide} />
      </mesh>
      <group position={[6 - boat * 9, 10.6, 3]}>
        <mesh scale={[3.4, 0.5, 1.0]}>
          <sphereGeometry args={[1, 16, 10]} />
          <meshBasicMaterial color="#1A2830" />
        </mesh>
      </group>
      {bubbles.map(([x, y, z, s, ph], i) => {
        const t = ((frame / 30) * (0.4 + ph * 0.6) + ph * 5) % 1;
        return (
          <mesh key={i} position={[x * 0.6 - 7 + Math.sin(t * 9 + ph * 6) * 0.3, 2 + ((y + t * 12) % 10), z]}>
            <sphereGeometry args={[s, 8, 6]} />
            <meshStandardMaterial color="#DFF8FF" transparent opacity={0.6} roughness={0.1} />
          </mesh>
        );
      })}
    </>
  );
};

/* ------------------------------ a mine explodes ------------------------------ */
export const MineBlast: React.FC<{ p: V3; at: number; s?: number }> = ({ p, at, s = 1 }) => {
  const frame = useCurrentFrame();
  const t = (frame - at) / 30;
  const parts = useMemo(() => { const r = rng(6); return Array.from({ length: 60 }, () => [(r() - 0.5) * 2, 0.6 + r(), (r() - 0.5) * 2, 0.3 + r() * 0.8] as const); }, []);
  if (t < 0) return null;
  const k = Math.min(1, t / 0.6);
  return (
    <group position={p} scale={s}>
      {/* flash */}
      {t < 0.35 ? (
        <mesh position={[0, 2, 0]}>
          <sphereGeometry args={[3 + t * 10, 16, 12]} />
          <meshBasicMaterial color="#FFE0A0" transparent opacity={1 - t / 0.35} />
        </mesh>
      ) : null}
      {t < 0.4 ? <pointLight position={[0, 4, 4]} color="#FFB060" intensity={400 * (1 - t / 0.4)} distance={120} /> : null}
      {/* the white water column */}
      <mesh position={[0, 9 * k, 0]} scale={[1 + k * 0.8, k + 0.01, 1 + k * 0.8]}>
        <cylinderGeometry args={[2.5, 4.5, 18, 16, 1, true]} />
        <meshStandardMaterial color="#F4F8FA" transparent opacity={Math.max(0, 0.9 - t * 0.35)} roughness={0.9} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {parts.map(([x, y, z, sz], i) => {
        const tt = Math.max(0, t);
        return (
          <mesh key={i} position={[x * tt * 10, y * tt * 22 - 9.8 * tt * tt * 1.2, z * tt * 10]}>
            <sphereGeometry args={[sz * (1 + tt), 8, 6]} />
            <meshStandardMaterial color={i % 4 === 0 ? "#3A3430" : "#F2F6F8"} transparent opacity={Math.max(0, 0.85 - tt * 0.4)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

export const _r = ramp;
