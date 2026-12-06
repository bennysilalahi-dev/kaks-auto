import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Lights, rng, useCanvasTexture, V3 } from "../three/common";
import { Ocean, Sky } from "../three/sea";
import { Box } from "../mail/props";
import { PlaneTree } from "./paris";

/* ======================================================================== *
 *  Second-pass "more real" sets: the tower's surroundings, Alcatraz as the  *
 *  real island prison, a proper 1920s ocean liner and New York harbour,     *
 *  and realistic franc banknote bundles.                                    *
 * ======================================================================== */

/* ----------------------------- the tower's world ----------------------------- */
/** Champ de Mars lawns, tree rows, the Seine, Pont d'Iéna and the old Trocadéro palace (north, -z). */
export const TowerSurround: React.FC = () => {
  const trees = useMemo(() => {
    const out: [number, number, number][] = [];
    for (let z = 90; z < 330; z += 14) for (const x of [-46, -38, 38, 46]) out.push([x, z, out.length]);
    for (let x = -120; x <= 120; x += 15) if (Math.abs(x) > 30) out.push([x, -110, out.length]);
    return out;
  }, []);
  const lawn = useCanvasTexture(256, 256, (ctx) => {
    const r = rng(31);
    ctx.fillStyle = "#6E8A44";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3000; i++) { const v = r(); ctx.fillStyle = `rgba(${60 + v * 60},${100 + v * 50},${40 + v * 20},0.5)`; ctx.fillRect(r() * 256, r() * 256, 2, 2); }
    for (let y = 0; y < 256; y += 32) { ctx.fillStyle = "rgba(255,255,220,0.05)"; ctx.fillRect(0, y, 256, 16); }
  }, []);
  const lawnT = useMemo(() => { const t = lawn.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 30); t.needsUpdate = true; return t; }, [lawn]);
  return (
    <group>
      {/* lawns with box hedges either side of the central alley */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[s * 22, 0.04, 220]} receiveShadow>
            <planeGeometry args={[26, 230]} />
            <meshStandardMaterial map={lawnT} roughness={0.95} />
          </mesh>
          <mesh position={[s * 9, 0.35, 220]} castShadow>
            <boxGeometry args={[0.8, 0.7, 230]} />
            <meshStandardMaterial color="#3E5A2A" roughness={0.95} />
          </mesh>
        </group>
      ))}
      {trees.map(([x, z, i]) => <PlaneTree key={i} p={[x, 0, z]} s={1.6} seed={i} />)}
      {/* the Seine, the Pont d'Iéna, the Trocadéro palace with its two towers */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, -150]}>
        <planeGeometry args={[900, 46]} />
        <meshStandardMaterial color="#5A6E7A" roughness={0.15} metalness={0.4} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.2, -150 + s * 23.5]} castShadow>
          <boxGeometry args={[900, 1.6, 1.2]} />
          <meshStandardMaterial color="#C8BCA4" roughness={0.9} />
        </mesh>
      ))}
      <group position={[0, 0, -150]}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <boxGeometry args={[34, 1.4, 48]} />
          <meshStandardMaterial color="#C8BCA4" roughness={0.85} />
        </mesh>
        {[-16, -8, 0, 8, 16].map((z) => (
          <mesh key={z} position={[0, -0.6, z]}>
            <boxGeometry args={[30, 2.4, 2.4]} />
            <meshStandardMaterial color="#B8AC94" roughness={0.9} />
          </mesh>
        ))}
      </group>
      <group position={[0, 0, -330]}>
        {/* gardens rising to the palace */}
        <mesh position={[0, 4, 50]} rotation={[-0.12, 0, 0]} receiveShadow>
          <boxGeometry args={[150, 2, 110]} />
          <meshStandardMaterial color="#6A8444" roughness={0.95} />
        </mesh>
        {/* central rotunda */}
        <mesh position={[0, 22, 0]} castShadow>
          <cylinderGeometry args={[24, 26, 30, 32]} />
          <meshStandardMaterial color="#D8CCB4" roughness={0.85} />
        </mesh>
        <mesh position={[0, 40, 0]}>
          <sphereGeometry args={[22, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#8A9098" roughness={0.6} metalness={0.3} />
        </mesh>
        {/* curved wings */}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 70, 14, 25]} rotation={[0, s * 0.5, 0]} castShadow>
              <boxGeometry args={[90, 16, 12]} />
              <meshStandardMaterial color="#D8CCB4" roughness={0.85} />
            </mesh>
            {/* the twin towers */}
            <mesh position={[s * 30, 42, 4]} castShadow>
              <boxGeometry args={[7, 84, 7]} />
              <meshStandardMaterial color="#D2C4AA" roughness={0.85} />
            </mesh>
            <mesh position={[s * 30, 88, 4]}>
              <coneGeometry args={[5.4, 12, 4]} />
              <meshStandardMaterial color="#8A9098" roughness={0.6} metalness={0.3} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/* ---------------------------------- money ---------------------------------- */
/** A 1920s Banque de France 1000-franc note: ochre and blue, guilloche, vignettes. */
const useFranc = () =>
  useCanvasTexture(512, 288, (ctx) => {
    const W = 512, H = 288;
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#E8D2A0");
    g.addColorStop(0.5, "#D8C090");
    g.addColorStop(1, "#B8C4D0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // guilloche rosettes and wavy security lines
    ctx.lineWidth = 1;
    for (let k = 0; k < 26; k++) {
      ctx.strokeStyle = `rgba(${90 + k * 3},${80 + k * 2},${130},0.22)`;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) ctx.lineTo(x, 30 + k * 9 + Math.sin(x * 0.045 + k * 0.6) * 6);
      ctx.stroke();
    }
    for (const [cx, cy] of [[70, 144], [442, 144]]) {
      for (let k = 0; k < 18; k++) {
        ctx.strokeStyle = "rgba(70,60,120,0.35)";
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
          const rr = 18 + k * 2.6 + Math.sin(a * 12 + k) * 3;
          ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        ctx.stroke();
      }
    }
    // ornamental border
    ctx.strokeStyle = "#5A4A7A";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    // central oval vignette with a classical head
    ctx.fillStyle = "rgba(200,180,140,0.9)";
    ctx.beginPath();
    ctx.ellipse(256, 150, 62, 80, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#5A4A7A";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "rgba(90,70,110,0.75)";
    ctx.beginPath();
    ctx.ellipse(256, 132, 26, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(256, 196, 40, 26, 0, Math.PI, 0);
    ctx.fill();
    // lettering
    ctx.fillStyle = "#3A2E5A";
    ctx.textAlign = "center";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText("BANQUE DE FRANCE", 256, 50);
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText("MILLE FRANCS", 256, 262);
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("1000", 70, 158);
    ctx.fillText("1000", 442, 158);
    ctx.font = "14px Georgia, serif";
    ctx.fillText("N° 4721 • 1925", 120, 262);
  }, []);

const useEdges = () =>
  useCanvasTexture(256, 64, (ctx) => {
    for (let y = 0; y < 64; y++) {
      const v = 200 + ((y * 37) % 5) * 9;
      ctx.fillStyle = `rgb(${v},${v - 18},${v - 50})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }, []);

/** One banded bundle of notes (about 50 notes), slightly irregular edges, paper band. */
export const Bundle: React.FC<{ p?: V3; ry?: number; seed?: number }> = ({ p = [0, 0, 0], ry = 0, seed = 1 }) => {
  const face = useFranc();
  const edge = useEdges();
  const W = 0.19, D = 0.106, T = 0.024;
  const jitter = useMemo(() => { const r = rng(seed); return [0, 1, 2].map(() => (r() - 0.5) * 0.006); }, [seed]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* the stack (three slightly offset blocks so the edges look riffled) */}
      {[0, 1, 2].map((k) => (
        <mesh key={k} position={[jitter[k], T / 6 + (k * T) / 3, jitter[(k + 1) % 3]]} castShadow receiveShadow>
          <boxGeometry args={[W, T / 3, D]} />
          <meshStandardMaterial map={edge} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[jitter[2], T + 0.0006, jitter[0]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={face} roughness={0.85} />
      </mesh>
      {/* paper band */}
      <mesh position={[0, T / 2, 0]}>
        <boxGeometry args={[0.034, T + 0.003, D + 0.003]} />
        <meshStandardMaterial color="#EFE6D0" roughness={0.9} />
      </mesh>
      <mesh position={[0, T + 0.0022, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]}>
        <planeGeometry args={[0.06, 0.02]} />
        <meshStandardMaterial color="#9A2A2E" roughness={0.8} />
      </mesh>
    </group>
  );
};

/** Leather briefcase, lid hinged at the back; open > 0 shows rows of franc bundles. */
export const RealBriefcase: React.FC<{ open?: number }> = ({ open = 0 }) => {
  const leather = "#5A3218";
  const W = 0.46, D = 0.3, H = 0.1;
  return (
    <group>
      <mesh position={[0, H / 2, 0]} castShadow>
        <boxGeometry args={[W, H, D]} />
        <meshStandardMaterial color={leather} roughness={0.55} />
      </mesh>
      {/* inner lining */}
      <mesh position={[0, H - 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W - 0.03, D - 0.03]} />
        <meshStandardMaterial color="#6A1E22" roughness={0.9} />
      </mesh>
      {open > 0
        ? [0, 1].map((row) => [0, 1].map((col) => (
            <Bundle key={`${row}${col}`} p={[(col - 0.5) * 0.205, H - 0.03 + row * 0.0, (row - 0.5) * 0.12]} seed={row * 2 + col + 3} />
          )))
        : null}
      {open > 0 ? [0, 1].map((col) => <Bundle key={`t${col}`} p={[(col - 0.5) * 0.205, H - 0.004, -0.06]} ry={0.03 * (col ? 1 : -1)} seed={col + 9} />) : null}
      {/* lid */}
      <group position={[0, H, -D / 2]} rotation={[-open * 1.75, 0, 0]}>
        <mesh position={[0, 0.02, D / 2]} castShadow>
          <boxGeometry args={[W, 0.04, D]} />
          <meshStandardMaterial color={leather} roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.001, D / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[W - 0.03, D - 0.03]} />
          <meshStandardMaterial color="#6A1E22" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* brass clasps and the handle */}
      {[-0.15, 0.15].map((x) => <Box key={x} p={[x, H - 0.015, D / 2 + 0.006]} s={[0.04, 0.03, 0.012]} c="#D6A84A" metal={0.85} rough={0.3} />)}
      <mesh position={[0, H + 0.0, D / 2 + 0.03]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.05, 0.012, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#3A1E0E" roughness={0.5} />
      </mesh>
    </group>
  );
};

/* --------------------------------- Alcatraz --------------------------------- */
const useCliff = () =>
  useCanvasTexture(512, 512, (ctx) => {
    const r = rng(17);
    ctx.fillStyle = "#6E6456";
    ctx.fillRect(0, 0, 512, 512);
    // mottled rock: overlapping blotches of warm and cool greys
    for (let i = 0; i < 900; i++) {
      const x = r() * 512, y = r() * 512, rr = 6 + r() * 34;
      const v = r();
      ctx.fillStyle = v < 0.45 ? `rgba(46,40,34,${0.08 + r() * 0.14})` : v < 0.8 ? `rgba(150,138,118,${0.08 + r() * 0.12})` : `rgba(110,100,90,${0.1 + r() * 0.15})`;
      ctx.beginPath(); ctx.ellipse(x, y, rr * (0.6 + r()), rr * (0.4 + r() * 0.6), r() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // fractures and ledges
    ctx.lineWidth = 2;
    for (let i = 0; i < 70; i++) {
      ctx.strokeStyle = `rgba(30,26,22,${0.25 + r() * 0.3})`;
      ctx.beginPath();
      let x = r() * 512, y = r() * 512;
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.3) * 30; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // a few pale guano streaks and green tufts
    for (let i = 0; i < 26; i++) { ctx.fillStyle = `rgba(225,222,210,${0.18 + r() * 0.2})`; ctx.fillRect(r() * 512, r() * 512, 2 + r() * 2, 12 + r() * 40); }
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(${80 + r() * 30},${96 + r() * 30},${56},0.55)`; ctx.beginPath(); ctx.arc(r() * 512, r() * 512, 4 + r() * 10, 0, Math.PI * 2); ctx.fill(); }
  }, []);

const useCellhouseFacade = (rows: number) =>
  useCanvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = "#D8D2C2";
    ctx.fillRect(0, 0, 1024, 256);
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(255,255,255,0.1)");
    g.addColorStop(1, "rgba(80,70,60,0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 256);
    for (let i = 0; i < 46; i++) {
      const x = 12 + i * 22;
      for (let rr = 0; rr < rows; rr++) {
        const y = 30 + rr * (200 / rows), h = 200 / rows - 22;
        ctx.fillStyle = "#2A2E34";
        ctx.beginPath();
        ctx.roundRect(x, y, 12, h, [6, 6, 0, 0]);
        ctx.fill();
        ctx.strokeStyle = "rgba(180,180,180,0.6)";
        ctx.lineWidth = 1;
        for (let b = 1; b < 3; b++) { ctx.beginPath(); ctx.moveTo(x + b * 4, y + 2); ctx.lineTo(x + b * 4, y + h); ctx.stroke(); }
        if ((i * 7 + rr * 3) % 11 === 0) { ctx.fillStyle = "rgba(255,200,120,0.85)"; ctx.fillRect(x + 1, y + h * 0.4, 10, h * 0.6); }
      }
      ctx.fillStyle = "rgba(60,50,40,0.25)";
      ctx.fillRect(x + 16, 20, 2, 220);
    }
    ctx.fillStyle = "rgba(90,80,70,0.4)";
    ctx.fillRect(0, 0, 1024, 10);
    ctx.fillRect(0, 246, 1024, 10);
  }, [rows]);

const useWindowsGrid = (cols: number, rows: number, base = "#CFC6B2") =>
  useCanvasTexture(512, 256, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      ctx.fillStyle = "#30363C";
      ctx.fillRect(10 + i * (492 / cols), 20 + j * (220 / rows), 492 / cols - 12, 220 / rows - 24);
    }
  }, [cols, rows, base]);

/** Alcatraz: steep rock with guano-streaked cliffs, the three-storey cellhouse, lighthouse, water tower,
 *  Building 64 on the dock, the powerhouse chimney, rec-yard walls and a guard tower. */
export const RealAlcatraz: React.FC = () => {
  const cliffTex = useCliff();
  const cell = useCellhouseFacade(2);
  const b64 = useWindowsGrid(16, 3, "#BDB4A0");
  const ind = useWindowsGrid(12, 2, "#C8C0AC");
  const island = useMemo(() => {
    // irregular outline, extruded into cliffs, then roughened
    const r = rng(5);
    const sh = new THREE.Shape();
    const N = 48;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const rr = 1 + Math.sin(a * 3 + 1) * 0.08 + Math.sin(a * 7) * 0.05 + (r() - 0.5) * 0.06;
      const x = Math.cos(a) * 95 * rr, y = Math.sin(a) * 38 * rr;
      if (i === 0) sh.moveTo(x, y); else sh.lineTo(x, y);
    }
    const g = new THREE.ExtrudeGeometry(sh, { depth: 22, bevelEnabled: true, bevelThickness: 6, bevelSize: 7, bevelSegments: 3, curveSegments: 4 });
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const n = Math.sin(x * 0.21) * Math.cos(z * 0.33) * 1.8 + Math.sin(x * 0.07 + z * 0.11) * 2.5;
      pos.setXYZ(i, x + n * 0.4, y + (y > 20 ? Math.sin(x * 0.05) * 1.2 : n * 0.5), z + n * 0.4);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const cliffMat = useMemo(() => { const t = cliffTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.05, 0.05); t.needsUpdate = true; return t; }, [cliffTex]);
  return (
    <group>
      <mesh geometry={island} position={[0, -6, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={cliffMat} roughness={0.95} />
      </mesh>
      {/* green scrub on the plateau */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 22.3, 0]} scale={[1, 0.42, 1]}>
        <circleGeometry args={[92, 40]} />
        <meshStandardMaterial color="#6A7444" roughness={1} />
      </mesh>
      {/* the cellhouse: long three-storey concrete block with barred windows and roof skylights */}
      <group position={[-6, 22, -4]}>
        <mesh position={[0, 8, 0]} castShadow receiveShadow>
          <boxGeometry args={[92, 16, 30]} />
          <meshStandardMaterial color="#D6CFBE" roughness={0.85} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 8, s * 15.02]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[92, 16]} />
            <meshStandardMaterial map={cell} roughness={0.85} emissive="#FFFFFF" emissiveMap={cell} emissiveIntensity={0.08} />
          </mesh>
        ))}
        <mesh position={[0, 16.4, 0]} castShadow>
          <boxGeometry args={[93, 0.8, 31]} />
          <meshStandardMaterial color="#B8B0A0" roughness={0.8} />
        </mesh>
        {[-8, 0, 8].map((z) => (
          <mesh key={z} position={[0, 17.2, z]}>
            <boxGeometry args={[80, 1.0, 3]} />
            <meshStandardMaterial color="#5A646C" roughness={0.3} metalness={0.4} />
          </mesh>
        ))}
        {/* administration wing at the east end */}
        <mesh position={[49, 6, 0]} castShadow>
          <boxGeometry args={[8, 12, 22]} />
          <meshStandardMaterial color="#CFC8B6" roughness={0.85} />
        </mesh>
        {/* rec yard walls behind */}
        <mesh position={[-20, 4, -24]} castShadow>
          <boxGeometry args={[40, 8, 1.2]} />
          <meshStandardMaterial color="#C8C0AE" roughness={0.9} />
        </mesh>
        {[-40, 0].map((x) => (
          <mesh key={x} position={[x, 4, -19]} castShadow>
            <boxGeometry args={[1.2, 8, 10]} />
            <meshStandardMaterial color="#C8C0AE" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* lighthouse: tapering white octagonal tower with a glass lantern */}
      <group position={[52, 22, 12]}>
        <mesh position={[0, 13, 0]} castShadow>
          <cylinderGeometry args={[2.2, 3.2, 26, 8]} />
          <meshStandardMaterial color="#EEEAE0" roughness={0.75} />
        </mesh>
        <mesh position={[0, 26.5, 0]}>
          <cylinderGeometry args={[3.4, 3.4, 0.6, 8]} />
          <meshStandardMaterial color="#2A2A2A" metalness={0.5} />
        </mesh>
        <mesh position={[0, 28.5, 0]}>
          <cylinderGeometry args={[2.2, 2.2, 3.4, 12]} />
          <meshStandardMaterial color="#FFF4D0" emissive="#FFD070" emissiveIntensity={2.6} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 31.2, 0]}>
          <sphereGeometry args={[2.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#1E1E1E" metalness={0.6} roughness={0.4} />
        </mesh>
        <pointLight position={[0, 28.5, 0]} color="#FFD070" intensity={60} distance={80} decay={1.2} />
      </group>
      {/* water tower on lattice legs */}
      <group position={[-58, 18, 16]}>
        {[[-3, -3], [3, -3], [-3, 3], [3, 3]].map(([x, z], i) => (
          <mesh key={i} position={[x * 0.8, 12, z * 0.8]} rotation={[z * 0.02, 0, -x * 0.02]}>
            <cylinderGeometry args={[0.25, 0.3, 24, 6]} />
            <meshStandardMaterial color="#5A5E62" metalness={0.5} />
          </mesh>
        ))}
        {[6, 12, 18].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[0, Math.PI / 4, 0]}>
            <torusGeometry args={[3.4, 0.12, 4, 4]} />
            <meshStandardMaterial color="#5A5E62" metalness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 27, 0]} castShadow>
          <cylinderGeometry args={[5, 5, 7, 18]} />
          <meshStandardMaterial color="#8E9296" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 31.6, 0]}>
          <coneGeometry args={[5.3, 2.4, 18]} />
          <meshStandardMaterial color="#6E7276" metalness={0.4} roughness={0.5} />
        </mesh>
      </group>
      {/* Building 64 (barracks) and the guard tower on the dock */}
      <group position={[40, 0, 36]}>
        <mesh position={[0, 6, 0]} castShadow receiveShadow>
          <boxGeometry args={[44, 12, 10]} />
          <meshStandardMaterial color="#BDB4A0" roughness={0.85} />
        </mesh>
        <mesh position={[0, 6, 5.02]}>
          <planeGeometry args={[44, 12]} />
          <meshStandardMaterial map={b64} roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.6, 8]} receiveShadow>
          <boxGeometry args={[60, 1.2, 8]} />
          <meshStandardMaterial color="#6A5A48" roughness={0.9} />
        </mesh>
        {Array.from({ length: 14 }).map((_, i) => (
          <mesh key={i} position={[-28 + i * 4.3, -1, 12]}>
            <cylinderGeometry args={[0.3, 0.3, 3.4, 6]} />
            <meshStandardMaterial color="#3A2E24" />
          </mesh>
        ))}
        <group position={[30, 0, 6]}>
          {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => (
            <mesh key={i} position={[x * 1.6, 7, z * 1.6]}>
              <cylinderGeometry args={[0.15, 0.2, 14, 5]} />
              <meshStandardMaterial color="#4A4A4A" metalness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 15, 0]} castShadow>
            <boxGeometry args={[4.6, 3, 4.6]} />
            <meshStandardMaterial color="#5A5048" roughness={0.8} />
          </mesh>
          <mesh position={[0, 15.3, 0]}>
            <boxGeometry args={[4.7, 1.2, 4.7]} />
            <meshStandardMaterial color="#2A3036" roughness={0.2} metalness={0.4} />
          </mesh>
          <mesh position={[0, 17.2, 0]}>
            <coneGeometry args={[3.8, 1.6, 4]} />
            <meshStandardMaterial color="#3A3430" />
          </mesh>
        </group>
      </group>
      {/* New Industries building and the powerhouse chimney (west end) */}
      <group position={[-70, 8, -14]}>
        <mesh position={[0, 5, 0]} castShadow>
          <boxGeometry args={[30, 10, 10]} />
          <meshStandardMaterial color="#C8C0AC" roughness={0.85} />
        </mesh>
        <mesh position={[0, 5, 5.02]}>
          <planeGeometry args={[30, 10]} />
          <meshStandardMaterial map={ind} roughness={0.85} />
        </mesh>
        <mesh position={[18, 14, 4]} castShadow>
          <cylinderGeometry args={[1.2, 1.8, 28, 12]} />
          <meshStandardMaterial color="#9A7A64" roughness={0.85} />
        </mesh>
      </group>
    </group>
  );
};

/** The bay: grey water, drifting fog banks, gulls, far hills of San Francisco. */
export const AlcatrazBay: React.FC = () => {
  const frame = useCurrentFrame();
  const fogTex = useCanvasTexture(512, 128, (ctx) => {
    ctx.clearRect(0, 0, 512, 128);
    ctx.save();
    ctx.scale(1, 0.25);
    const g = ctx.createRadialGradient(256, 256, 10, 256, 256, 250);
    g.addColorStop(0, "rgba(220,224,230,0.65)");
    g.addColorStop(1, "rgba(220,224,230,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
    ctx.restore();
  }, []);
  const gulls = useMemo(() => { const r = rng(4); return Array.from({ length: 9 }, () => [(r() - 0.5) * 120, 30 + r() * 30, 40 + r() * 60, r() * 6] as const); }, []);
  return (
    <>
      <Lights bg="#8A93A2" fog={["#98A0AE", 120, 520]} sun={2.2} keyPos={[40, 18, 30]} keyColor="#FFE0C0" hemi={0.8} sky="#B8C2D2" ground="#3A4048" shadowAt={[0, 20, 0]} shadowSize={110} />
      <Sky top="#5A6680" horizon="#C8C0BA" glow="#F0D8C0" glowX={0.6} radius={700} clouds={0.8} cloudColor="#D0CCD0" />
      <Ocean deep="#1E2C38" crest="#4E6070" foam="#DDE2E8" rough={0.7} size={420} seg={220} gloss={0.8} />
      {/* far hills */}
      {[[-260, -420, 70], [-60, -460, 52], [160, -430, 64], [330, -400, 48]].map(([x, z, h], i) => (
        <mesh key={i} position={[x, -2, z]} scale={[3.2, 1, 1]}>
          <sphereGeometry args={[h, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#7A8290" roughness={1} />
        </mesh>
      ))}
      <RealAlcatraz />
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[-120 + ((frame * 0.25 + k * 70) % 260), 8 + k * 6, 60 - k * 40]} rotation={[0, 0.3, 0]}>
          <planeGeometry args={[160, 26]} />
          <meshBasicMaterial map={fogTex} transparent depthWrite={false} opacity={0.55} />
        </mesh>
      ))}
      {gulls.map(([x, y, z, ph], i) => {
        const t = frame / 30;
        const flap = Math.sin(t * 8 + ph) * 0.5;
        return (
          <group key={i} position={[x + t * 4, y + Math.sin(t + ph) * 1.5, z]}>
            {[-1, 1].map((s) => (
              <mesh key={s} rotation={[0, 0, s * flap]} position={[s * 0.5, 0, 0]}>
                <boxGeometry args={[1.0, 0.05, 0.25]} />
                <meshStandardMaterial color="#F4F4F0" />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
};

/* ------------------------------ the ocean liner ------------------------------ */
/** Hull built from cross-sections: fine raked bow, cruiser stern, flared sides and a sheer line. */
export const useHull = (L: number, B: number, D: number) =>
  useMemo(() => {
    const NX = 140, NS = 28;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NX; i++) {
      const u = i / NX; // 0 stern -> 1 bow
      const x = -L / 2 + u * L;
      // half-beam: full amidships, fine entry at the bow, rounded stern
      const bow = u > 0.62 ? Math.pow(Math.max(0, 1 - (u - 0.62) / 0.38), 0.9) : 1;
      const stern = u < 0.12 ? Math.sqrt(Math.max(0, u / 0.12)) * 0.75 + 0.25 : 1;
      const hb = (B / 2) * Math.min(bow, stern);
      const sheer = D + Math.pow(Math.abs(u - 0.45) * 2, 2) * 1.4; // deck rises to bow/stern
      const rake = u > 0.9 ? (u - 0.9) * 10 * 2.2 : 0; // bow stem leans forward at the top
      for (let j = 0; j <= NS; j++) {
        const v = j / NS; // 0 keel -> 1 deck edge (one side); mirrored below
        const y = v * sheer;
        const bilge = Math.sin(Math.min(1, v * 2.2) * Math.PI / 2); // round bilge
        const z = hb * bilge * (1 + 0.04 * v);
        pos.push(x + rake * v * v, y, z);
        uv.push(u, v);
      }
    }
    const row = NS + 1;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NS; j++) {
      const a = i * row + j, b = a + row;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    // mirror for the port side
    const n = pos.length / 3;
    const pos2 = pos.slice();
    for (let k = 0; k < n; k++) pos2.push(pos[k * 3], pos[k * 3 + 1], -pos[k * 3 + 2]);
    const uv2 = uv.concat(uv);
    const idx2 = idx.slice();
    for (let k = 0; k < idx.length; k += 3) idx2.push(idx[k] + n, idx[k + 2] + n, idx[k + 1] + n);
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos2, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv2, 2));
    g.setIndex(idx2);
    g.computeVertexNormals();
    return g;
  }, [L, B, D]);

const useHullTex = (livery: "black" | "hospital" = "black", lights = 0) =>
  useCanvasTexture(2048, 256, (ctx) => {
    ctx.fillStyle = livery === "hospital" ? "#2E7A4A" : "#8A1E1E";
    ctx.fillRect(0, 0, 2048, 256);
    ctx.fillStyle = livery === "hospital" ? "#F2F0EA" : "#14161A";
    ctx.fillRect(0, 0, 2048, 256 * 0.62);
    if (livery === "hospital") {
      ctx.fillStyle = "#2E8A4E";
      ctx.fillRect(0, 118, 2048, 14); // the green band of a hospital ship
      for (const x of [520, 1500]) {
        ctx.fillStyle = "#C8282E";
        ctx.fillRect(x - 40, 40, 80, 26);
        ctx.fillRect(x - 13, 13, 26, 80);
      }
    }
    ctx.fillStyle = "#E8C46A";
    ctx.fillRect(0, 256 * 0.62 - 6, 2048, 3);
    ctx.fillStyle = "#F4F0E6";
    ctx.fillRect(0, 6, 2048, 6); // white sheer strake
    // steel plating: horizontal strakes, vertical butts, rivet rows, faint weathering
    const rr = (n: number) => (Math.sin(n * 12.9898) * 43758.5453) % 1;
    for (let y = 18; y < 256; y += 13) {
      ctx.fillStyle = y < 158 ? "rgba(255,255,255,0.045)" : "rgba(0,0,0,0.12)";
      ctx.fillRect(0, y, 2048, 1.2);
      for (let x = (y * 7) % 90; x < 2048; x += 90) ctx.fillRect(x, y, 1, 13);
      ctx.fillStyle = y < 158 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.1)";
      for (let x = 2; x < 2048; x += 6) ctx.fillRect(x, y + 2, 1, 1);
    }
    for (let i = 0; i < 70; i++) {
      const x = Math.abs(rr(i)) * 2048, w = 2 + Math.abs(rr(i + 3)) * 4, h = 20 + Math.abs(rr(i + 7)) * 60;
      ctx.fillStyle = livery === "hospital" ? "rgba(120,90,60,0.12)" : "rgba(110,70,40,0.18)";
      ctx.fillRect(x, 20, w, h);
    }
    // two rows of portholes
    for (const [y, step] of [[48, 22], [84, 26]] as const)
      for (let x = 140; x < 1880; x += step) {
        ctx.fillStyle = "#3A4048";
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        if ((x / step) % 5 < 1.2 + lights * 3.5) { ctx.fillStyle = "rgba(255,210,140,0.95)"; ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill(); }
      }
  }, [livery, lights]);

const useDeckWindows = (lights = 0) =>
  useCanvasTexture(1024, 128, (ctx) => {
    ctx.fillStyle = "#F2F0EA";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(0, 112, 1024, 16);
    for (let x = 8; x < 1024; x += 20) {
      ctx.fillStyle = "#2E3640";
      ctx.fillRect(x, 34, 14, 46);
      if ((x * 13) % 7 < 2 + lights * 4.5) { ctx.fillStyle = "rgba(255,200,130,0.95)"; ctx.fillRect(x + 2, 36, 10, 42); }
    }
    ctx.fillStyle = "#C8C4BC";
    for (let x = 0; x < 1024; x += 4) ctx.fillRect(x, 96, 1.5, 12); // rail stanchions
    ctx.fillRect(0, 94, 1024, 3);
  }, [lights]);

export const RealLiner: React.FC<{ p?: V3; ry?: number; s?: number; livery?: "black" | "hospital"; funnel?: string; lights?: number; pitch?: number; roll?: number; smokeOn?: boolean }> = ({
  p = [0, 0, 0],
  ry = 0,
  s = 1,
  livery = "black",
  funnel = "#C24A1E",
  lights = 0,
  pitch = 0,
  roll = 0,
  smokeOn = true,
}) => {
  const frame = useCurrentFrame();
  const L = 64, B = 8, D = 8.5;
  const hull = useHull(L, B, D);
  const hullTex = useHullTex(livery, lights);
  const win = useDeckWindows(lights);
  const em = lights > 0 ? 1.4 * lights : 0;
  const winT = useMemo(() => { const t = win.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(2.2, 1); t.needsUpdate = true; return t; }, [win]);
  const smoke = useMemo(() => { const r = rng(9); return Array.from({ length: 30 }, (_, i) => [i % 4, r(), r()] as const); }, []);
  const funnels = [-12.5, -4.5, 3.5, 11.5];
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
     <group rotation={[roll, 0, pitch]}>
      <mesh geometry={hull} position={[0, -3.2, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={hullTex} roughness={0.45} metalness={0.2} side={THREE.DoubleSide} emissive="#FFFFFF" emissiveMap={hullTex} emissiveIntensity={em * 0.35} />
      </mesh>
      {/* main deck plate */}
      <mesh position={[-1, D - 3.15, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.92, 1]}>
        <planeGeometry args={[L * 0.86, B * 0.98]} />
        <meshStandardMaterial color="#B89A72" roughness={0.8} />
      </mesh>
      {/* superstructure: three white tiers with promenade windows */}
      {[[-1.5, 6.4, 44, 2.6, 7.0], [-2.5, 9.0, 36, 2.4, 6.2], [-3, 11.3, 24, 2.0, 5.4]].map(([x, y, l, h, d], i) => (
        <group key={i}>
          <mesh geometry={new RoundedBoxGeometry(l, h, d, 3, 0.22)} position={[x, y, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#F2F0EA" roughness={0.55} />
          </mesh>
          {/* deck overhang lip and a ventilator cowl pair on each tier */}
          <mesh position={[x, y + h / 2 + 0.06, 0]}>
            <boxGeometry args={[l + 0.5, 0.12, d + 0.5]} />
            <meshStandardMaterial color="#E4E0D6" roughness={0.6} />
          </mesh>
          {[-l / 2 + 2.5, l / 2 - 3].map((vx) => (
            <group key={vx} position={[x + vx, y + h / 2 + 0.6, d / 2 - 0.9]}>
              <mesh>
                <cylinderGeometry args={[0.22, 0.22, 1.0, 12]} />
                <meshStandardMaterial color="#E8E4DA" roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.55, 0.15]} rotation={[0.6, 0, 0]}>
                <torusGeometry args={[0.3, 0.12, 8, 14, Math.PI]} />
                <meshStandardMaterial color="#C8463A" roughness={0.5} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ))}
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[x, y, sd * (d / 2 + 0.01)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}>
              <planeGeometry args={[l, h]} />
              <meshStandardMaterial map={winT} roughness={0.6} emissive="#FFFFFF" emissiveMap={winT} emissiveIntensity={em * 0.5} />
            </mesh>
          ))}
          <mesh position={[x + l / 2 + 0.01, y, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[d, h]} />
            <meshStandardMaterial map={winT} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* bridge wing up front */}
      <mesh position={[9.6, 12.9, 0]} castShadow>
        <boxGeometry args={[3, 1.4, 8.2]} />
        <meshStandardMaterial color="#F2F0EA" roughness={0.6} />
      </mesh>
      {/* elliptical raked funnels: red with black tops, with smoke */}
      {funnels.map((x, i) => (
        <group key={x} position={[x, 15.5, 0]} rotation={[0, 0, 0.13]}>
          <mesh scale={[1.3, 1, 1]} castShadow>
            <cylinderGeometry args={[1.35, 1.45, 7, 24]} />
            <meshStandardMaterial color={funnel} roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.9, 0]} scale={[1.3, 1, 1]}>
            <cylinderGeometry args={[1.37, 1.37, 1.4, 24]} />
            <meshStandardMaterial color="#121212" roughness={0.6} />
          </mesh>
          {i < 3 && smokeOn
            ? smoke.filter(([f]) => f === i).map(([, a, b], k) => {
                const t = ((frame / 30) * 0.5 + a) % 1;
                return (
                  <mesh key={k} position={[-t * 9 - b * 2, 4 + t * 6, (b - 0.5) * 2]}>
                    <sphereGeometry args={[1.2 + t * 3, 10, 8]} />
                    <meshStandardMaterial color="#6A6670" transparent opacity={0.45 * (1 - t)} depthWrite={false} roughness={1} />
                  </mesh>
                );
              })
            : null}
        </group>
      ))}
      {/* lifeboats on davits along the boat deck */}
      {Array.from({ length: 9 }).map((_, i) => [-1, 1].map((sd) => (
        <group key={`${i}${sd}`} position={[-17 + i * 4, 10.6, sd * 3.6]}>
          <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.55]} castShadow>
            <capsuleGeometry args={[0.55, 2.3, 4, 10]} />
            <meshStandardMaterial color="#F6F2E8" roughness={0.6} />
          </mesh>
          {[-1.4, 1.4].map((dx) => (
            <mesh key={dx} position={[dx, 0.9, -sd * 0.3]} rotation={[sd * 0.5, 0, 0]}>
              <torusGeometry args={[0.6, 0.06, 4, 8, Math.PI / 2]} />
              <meshStandardMaterial color="#E8E4DA" />
            </mesh>
          ))}
        </group>
      )))}
      {/* masts, rigging wires and flags */}
      {[-27, 25].map((x) => (
        <group key={x}>
          <mesh position={[x, 14, 0]}>
            <cylinderGeometry args={[0.18, 0.28, 22, 8]} />
            <meshStandardMaterial color="#8A6A4A" />
          </mesh>
          <mesh position={[x, 20, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.1, 0.1, 5, 6]} />
            <meshStandardMaterial color="#8A6A4A" />
          </mesh>
        </group>
      ))}
      {([[-27, 25, 31, 6], [25, 25, -31, 6], [-27, 25, 0, 16], [25, 25, 0, 16]] as const).map(([x0, y0, x1, y1], i) => {
        const a = new THREE.Vector3(x0, y0, 0), b = new THREE.Vector3(x1 === 0 ? x0 * 0.4 : x1, y1, 0);
        const d = b.clone().sub(a);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        return (
          <mesh key={i} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
            <cylinderGeometry args={[0.04, 0.04, d.length(), 4]} />
            <meshStandardMaterial color="#2A2A2A" />
          </mesh>
        );
      })}
      <mesh position={[-27.8, 24, 0]}>
        <planeGeometry args={[1.6, 1.0]} />
        <meshStandardMaterial color="#C8282E" side={THREE.DoubleSide} />
      </mesh>
      {/* bow wave and wake foam */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[24, -2.9, sd * 3.2]} rotation={[-Math.PI / 2, 0, sd * 0.35]}>
          <planeGeometry args={[14, 2.4]} />
          <meshStandardMaterial color="#F4F6F8" transparent opacity={0.65} depthWrite={false} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[-44, -3.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 7]} />
        <meshStandardMaterial color="#E8EEF2" transparent opacity={0.45} depthWrite={false} />
      </mesh>
     </group>
    </group>
  );
};

/** 1920s Manhattan: stepped setback towers with window grids, a Woolworth-style gothic spire, water towers. */
const useOfficeWindows = () =>
  useCanvasTexture(128, 256, (ctx) => {
    ctx.fillStyle = "#B8B0A4";
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 4; y < 256; y += 10) for (let x = 4; x < 128; x += 9) {
      ctx.fillStyle = (x * 7 + y * 3) % 13 < 2 ? "#F0C890" : "#5A6068";
      ctx.fillRect(x, y, 5, 6);
    }
  }, []);

export const Manhattan: React.FC<{ p: V3 }> = ({ p }) => {
  const winTex = useOfficeWindows();
  const towers = useMemo(() => {
    const r = rng(23);
    return Array.from({ length: 46 }, (_, i) => {
      const h = 18 + r() * 40 + (i % 9 === 4 ? 60 : 0);
      return { x: -170 + i * 7.6 + r() * 3, z: (r() - 0.5) * 30, w: 6 + r() * 5, h, tiers: h > 50 ? 3 : h > 32 ? 2 : 1 };
    });
  }, []);
  const mat = useMemo(() => {
    const t = winTex.clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 2); t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, emissive: new THREE.Color("#FFFFFF"), emissiveMap: t, emissiveIntensity: 0.06 });
  }, [winTex]);
  return (
    <group position={p}>
      {towers.map((b, i) => (
        <group key={i} position={[b.x, 0, b.z]}>
          {Array.from({ length: b.tiers }).map((_, k) => {
            const hh = (b.h / b.tiers) * (k === 0 ? 1.2 : 0.9);
            const y0 = (b.h / b.tiers) * k * 1.05;
            const ww = b.w * (1 - k * 0.22);
            return (
              <mesh key={k} position={[0, y0 + hh / 2, 0]} material={mat}>
                <boxGeometry args={[ww, hh, ww]} />
              </mesh>
            );
          })}
          {i % 5 === 1 ? (
            <group position={[b.w * 0.2, b.h * (b.tiers > 1 ? 1.05 : 1) + 0.2, 0]}>
              <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[1, 1, 2, 10]} />
                <meshStandardMaterial color="#6A4A32" roughness={0.9} />
              </mesh>
              <mesh position={[0, 3.0, 0]}>
                <coneGeometry args={[1.1, 0.8, 10]} />
                <meshStandardMaterial color="#5A3E2A" />
              </mesh>
            </group>
          ) : null}
        </group>
      ))}
      {/* a gothic cathedral-of-commerce tower */}
      <group position={[-20, 0, -6]}>
        <mesh position={[0, 30, 0]} material={mat}>
          <boxGeometry args={[14, 60, 12]} />
        </mesh>
        <mesh position={[0, 74, 0]} material={mat}>
          <boxGeometry args={[8, 28, 8]} />
        </mesh>
        <mesh position={[0, 96, 0]}>
          <coneGeometry args={[5.6, 18, 4]} />
          <meshStandardMaterial color="#6E8A7A" roughness={0.6} metalness={0.3} />
        </mesh>
        {[-1, 1].map((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 4, 90, sz * 4]}>
            <coneGeometry args={[0.6, 6, 4]} />
            <meshStandardMaterial color="#B8B0A4" />
          </mesh>
        )))}
      </group>
    </group>
  );
};

/** Statue of Liberty: star-fort base, granite pedestal, copper-green robed figure with torch and crown. */
export const LibertyStatue: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => {
  const robe = useMemo(() => {
    const pts = [[0, 0], [2.3, 0], [2.1, 2], [1.7, 5], [1.35, 8], [1.15, 9.4], [0.5, 9.8], [0, 9.9]].map(([x, y]) => new THREE.Vector2(x, y));
    const g = new THREE.LatheGeometry(pts, 20);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
      const a = Math.atan2(z, x);
      const fold = 1 + Math.sin(a * 9) * 0.05 * (1 - y / 10);
      pos.setXYZ(i, x * fold, y, z * fold);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const green = "#6FA898";
  return (
    <group position={p} scale={s}>
      {/* star fort */}
      {Array.from({ length: 11 }).map((_, i) => (
        <mesh key={i} position={[0, 1.5, 0]} rotation={[0, (i / 11) * Math.PI * 2, 0]}>
          <boxGeometry args={[18, 3, 4]} />
          <meshStandardMaterial color="#9A9080" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 6.5, 0]} castShadow>
        <boxGeometry args={[7, 7, 7]} />
        <meshStandardMaterial color="#A89C88" roughness={0.85} />
      </mesh>
      <mesh position={[0, 12.5, 0]} castShadow>
        <boxGeometry args={[5, 5, 5]} />
        <meshStandardMaterial color="#B0A490" roughness={0.85} />
      </mesh>
      <mesh position={[0, 15.4, 0]}>
        <boxGeometry args={[5.8, 0.8, 5.8]} />
        <meshStandardMaterial color="#9A8E7A" roughness={0.85} />
      </mesh>
      <group position={[0, 15.8, 0]}>
        <mesh geometry={robe} castShadow>
          <meshStandardMaterial color={green} roughness={0.55} metalness={0.2} />
        </mesh>
        <mesh position={[0, 10.6, 0.1]}>
          <sphereGeometry args={[0.85, 14, 12]} />
          <meshStandardMaterial color={green} roughness={0.55} />
        </mesh>
        {Array.from({ length: 7 }).map((_, i) => {
          const a = (i / 6) * Math.PI;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.95, 11.1 + Math.sin(a) * 0.5, 0]} rotation={[0, 0, a - Math.PI / 2]}>
              <coneGeometry args={[0.12, 1.0, 4]} />
              <meshStandardMaterial color={green} />
            </mesh>
          );
        })}
        {/* raised right arm and torch, tablet in the left */}
        <mesh position={[1.25, 11.2, 0]} rotation={[0, 0, -0.22]}>
          <cylinderGeometry args={[0.28, 0.36, 4.4, 8]} />
          <meshStandardMaterial color={green} roughness={0.55} />
        </mesh>
        <mesh position={[1.75, 13.6, 0]}>
          <cylinderGeometry args={[0.35, 0.2, 0.9, 8]} />
          <meshStandardMaterial color={green} />
        </mesh>
        <mesh position={[1.78, 14.3, 0]}>
          <coneGeometry args={[0.45, 0.9, 10]} />
          <meshStandardMaterial color="#F0C050" emissive="#FFB040" emissiveIntensity={1.6} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[-1.2, 7.6, 0.6]} rotation={[0.2, 0, 0.3]}>
          <boxGeometry args={[0.9, 1.6, 0.3]} />
          <meshStandardMaterial color={green} roughness={0.55} />
        </mesh>
      </group>
    </group>
  );
};

export const RealHarbor: React.FC<{ shipX?: number }> = ({ shipX = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Lights bg="#F0B080" fog={["#E8B898", 120, 700]} sun={2.9} keyPos={[-40, 14, -60]} keyColor="#FFB878" hemi={0.85} sky="#B8C4FF" ground="#2A3040" shadowAt={[shipX, 4, 0]} shadowSize={45} />
      <Sky top="#4A62A8" horizon="#FFC090" glow="#FFE6B0" glowX={0.38} radius={800} clouds={0.5} cloudColor="#F7B890" />
      <Ocean deep="#1A2A48" crest="#5A7A9A" foam="#FFE8D8" rough={0.55} size={320} seg={240} gloss={0.92} />
      <RealLiner p={[shipX + frame * 0.08, 0.3, 0]} ry={0.25} s={0.62} />
      <LibertyStatue p={[-58, -1, -95]} s={1.5} />
      <Manhattan p={[60, -1, -360]} />
    </>
  );
};
