import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Lights, rng, useCanvasTexture, V3 } from "../three/common";
import { Beam, GlossFloor, useCarpet, useRepeat } from "../mail/look";
import { Box, Chair, Plant } from "../mail/props";
import { Ocean, Sky } from "../three/sea";
import { Train } from "../mail/sets2";
import { ArchWall, useStone } from "../castle/stone";
import { EiffelTower } from "./tower";
import { Haussmann, Lamp, STONE } from "./paris";
import { TowerSurround } from "./sets2";

const GOLD = { color: "#D9A84A", metalness: 0.9, roughness: 0.28 };
const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/* ================================ textures ================================ */
const useParquet = (rx: number, ry: number) => {
  const t = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(5);
    ctx.fillStyle = "#6A3E20";
    ctx.fillRect(0, 0, 512, 512);
    // Versailles-style panels: a square frame with a diagonal lattice of planks
    const plank = (x: number, y: number, w: number, h: number) => {
      const v = r();
      ctx.fillStyle = `rgb(${140 + v * 40},${84 + v * 26},${44 + v * 16})`;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "rgba(255,230,190,0.08)";
      ctx.fillRect(x, y, w, h * 0.3);
    };
    plank(0, 0, 512, 34); plank(0, 478, 512, 34); plank(0, 34, 34, 444); plank(478, 34, 34, 444);
    ctx.save();
    ctx.beginPath(); ctx.rect(34, 34, 444, 444); ctx.clip();
    ctx.translate(256, 256); ctx.rotate(Math.PI / 4);
    for (let i = -8; i < 8; i++) for (let j = -8; j < 8; j++) plank(i * 64 + ((j % 2) ? 0 : 32), j * 32, 62, 30);
    ctx.restore();
    ctx.strokeStyle = "rgba(40,20,10,0.5)";
    ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, 444, 444);
  }, []);
  return useRepeat(t, rx, ry);
};

/** Cream boiserie with gilded mouldings. */
const useBoiserie = (rx: number) => {
  const t = useCanvasTexture(512, 1024, (ctx) => {
    ctx.fillStyle = "#EFE6D2";
    ctx.fillRect(0, 0, 512, 1024);
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, "rgba(255,250,235,0.3)");
    g.addColorStop(1, "rgba(150,130,100,0.25)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 1024);
    const frame = (x: number, y: number, w: number, h: number, rr: number) => {
      ctx.strokeStyle = "#C9962E";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, rr);
      ctx.stroke();
      ctx.strokeStyle = "rgba(120,90,40,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x + 10, y + 10, w - 20, h - 20, rr * 0.7);
      ctx.stroke();
      // rocaille corner flourishes
      ctx.strokeStyle = "#C9962E";
      ctx.lineWidth = 4;
      for (const [cx, cy, s] of [[x + w / 2, y, 1], [x + w / 2, y + h, -1]] as [number, number, number][]) {
        ctx.beginPath();
        ctx.moveTo(cx - 40, cy); ctx.quadraticCurveTo(cx - 20, cy - 26 * s, cx, cy - 8 * s);
        ctx.quadraticCurveTo(cx + 20, cy - 26 * s, cx + 40, cy);
        ctx.stroke();
      }
    };
    frame(60, 90, 392, 560, 40);
    frame(60, 720, 392, 230, 18);
    ctx.fillStyle = "#C9962E";
    ctx.fillRect(0, 690, 512, 8);
  }, []);
  return useRepeat(t, rx, 1);
};

const useFresco = () =>
  useCanvasTexture(1024, 1024, (ctx) => {
    const g = ctx.createRadialGradient(512, 512, 40, 512, 512, 700);
    g.addColorStop(0, "#BFD6EE");
    g.addColorStop(0.7, "#8FB0D8");
    g.addColorStop(1, "#E8D8B8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 1024);
    const r = rng(3);
    for (let i = 0; i < 40; i++) {
      const x = 200 + r() * 620, y = 200 + r() * 620, s = 40 + r() * 90;
      const c = ctx.createRadialGradient(x, y, 2, x, y, s);
      c.addColorStop(0, "rgba(255,248,236,0.85)");
      c.addColorStop(1, "rgba(255,248,236,0)");
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x, y, s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "#C9962E";
    ctx.lineWidth = 26;
    ctx.strokeRect(20, 20, 984, 984);
    ctx.lineWidth = 6;
    ctx.strokeRect(70, 70, 884, 884);
  }, []);

/** The view through the salon windows: Place de la Concorde with the obelisk and the tower at dusk. */
const useView = (dusk: boolean) =>
  useCanvasTexture(512, 1024, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 1024);
    g.addColorStop(0, dusk ? "#5A6AA8" : "#9CC4EC");
    g.addColorStop(0.62, dusk ? "#F6B884" : "#E8F2FA");
    g.addColorStop(1, dusk ? "#F8D0A0" : "#F4EEE0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 1024);
    // distant tower silhouette
    ctx.fillStyle = dusk ? "rgba(110,70,60,0.7)" : "rgba(120,100,90,0.55)";
    ctx.beginPath();
    ctx.moveTo(380, 330); ctx.lineTo(392, 600); ctx.lineTo(420, 760); ctx.lineTo(404, 760); ctx.lineTo(386, 640);
    ctx.lineTo(374, 640); ctx.lineTo(356, 760); ctx.lineTo(340, 760); ctx.lineTo(368, 600);
    ctx.fill();
    // far rooftops
    ctx.fillStyle = dusk ? "#8A7A88" : "#B8B4AE";
    for (let x = 0; x < 512; x += 40) ctx.fillRect(x, 730 - ((x * 7) % 30), 38, 300);
    // obelisk
    ctx.fillStyle = dusk ? "#C8946A" : "#D8C8A8";
    ctx.beginPath(); ctx.moveTo(150, 420); ctx.lineTo(166, 450); ctx.lineTo(176, 860); ctx.lineTo(124, 860); ctx.lineTo(134, 450); ctx.fill();
    ctx.fillStyle = "#E8B84A";
    ctx.beginPath(); ctx.moveTo(150, 410); ctx.lineTo(166, 450); ctx.lineTo(134, 450); ctx.fill();
    ctx.fillStyle = dusk ? "#5A4A50" : "#8A8A86";
    ctx.fillRect(110, 860, 80, 40);
    ctx.fillStyle = dusk ? "#7A6A6E" : "#A8A49E";
    ctx.fillRect(0, 900, 512, 124);
  }, [dusk]);

/* ============================ salon furnishings ============================ */
export const Chandelier: React.FC<{ p: V3; s?: number; on?: number }> = ({ p, s = 1, on = 1 }) => {
  const drops = useMemo(() => {
    const out: V3[] = [];
    for (const [r, y, n] of [[0.95, -0.55, 18], [0.65, -0.25, 12], [0.4, 0.05, 8]] as const)
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        out.push([Math.cos(a) * r, y - 0.12, Math.sin(a) * r]);
        out.push([Math.cos(a + 0.17) * r * 0.97, y - 0.28, Math.sin(a + 0.17) * r * 0.97]);
      }
    return out;
  }, []);
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.8, 6]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {[[0.95, -0.55], [0.65, -0.25], [0.4, 0.05]].map(([r, y], i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r, 0.025, 6, 40]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          {Array.from({ length: 6 + i * -1 + 2 }).map((_, k, a) => {
            const ang = (k / a.length) * Math.PI * 2;
            return (
              <group key={k} position={[Math.cos(ang) * r, 0, Math.sin(ang) * r]}>
                <mesh position={[0, 0.07, 0]}>
                  <cylinderGeometry args={[0.035, 0.03, 0.12, 8]} />
                  <meshStandardMaterial color="#F4F0E6" />
                </mesh>
                <mesh position={[0, 0.17, 0]}>
                  <sphereGeometry args={[0.04, 8, 6]} />
                  <meshStandardMaterial color="#FFF2D0" emissive="#FFC870" emissiveIntensity={3.5 * on} />
                </mesh>
              </group>
            );
          })}
        </group>
      ))}
      <mesh position={[0, -0.75, 0]}>
        <sphereGeometry args={[0.16, 12, 10]} />
        <meshStandardMaterial color="#F2F4FF" metalness={0.2} roughness={0.05} emissive="#FFE8C0" emissiveIntensity={0.6 * on} />
      </mesh>
      {drops.map((d, i) => (
        <mesh key={i} position={d}>
          <octahedronGeometry args={[0.035, 0]} />
          <meshStandardMaterial color="#FFFFFF" metalness={0.3} roughness={0.05} emissive="#FFE6C0" emissiveIntensity={(i % 3 === 0 ? 1.4 : 0.4) * on} />
        </mesh>
      ))}
      <pointLight position={[0, -0.3, 0]} color="#FFC880" intensity={14 * on} distance={10} decay={1.5} />
    </group>
  );
};

/** Velvet drape: a vertical plane rippled into folds. */
const Drape: React.FC<{ p: V3; w: number; h: number; color?: string; ry?: number }> = ({ p, w, h, color = "#8E1C26", ry = 0 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 40, 6);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i);
      const tie = 1 - Math.max(0, 1 - Math.abs(y + h * 0.18) / (h * 0.12)) * 0.45;
      pos.setZ(i, Math.sin((x / w) * Math.PI * 9) * 0.07);
      pos.setX(i, x * tie);
    }
    g.computeVertexNormals();
    return g;
  }, [w, h]);
  return (
    <mesh geometry={geo} position={p} rotation={[0, ry, 0]} castShadow>
      <meshStandardMaterial color={color} roughness={0.75} side={THREE.DoubleSide} />
    </mesh>
  );
};

const GiltFrame: React.FC<{ p: V3; w: number; h: number; ry?: number; children?: React.ReactNode }> = ({ p, w, h, ry = 0, children }) => (
  <group position={p} rotation={[0, ry, 0]}>
    {[[0, h / 2, w + 0.2, 0.16], [0, -h / 2, w + 0.2, 0.16]].map(([x, y, ww, hh], i) => (
      <mesh key={i} position={[x, y, 0.04]}>
        <boxGeometry args={[ww, hh, 0.1]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
    {[-w / 2, w / 2].map((x) => (
      <mesh key={x} position={[x, 0, 0.04]}>
        <boxGeometry args={[0.16, h, 0.1]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    ))}
    {children}
  </group>
);

const usePainting = () =>
  useCanvasTexture(512, 384, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 384);
    g.addColorStop(0, "#C8A878");
    g.addColorStop(0.55, "#E8D0A0");
    g.addColorStop(1, "#5A6A3A");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = "#3E4E2A";
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(60 + i * 90, 250 - (i % 2) * 20, 50, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "#8A9AA8";
    ctx.fillRect(0, 300, 512, 30);
    ctx.fillStyle = "rgba(40,30,20,0.35)";
    ctx.fillRect(0, 0, 512, 384);
  }, []);

/** Blueprint of the tower lying on the table. */
const useBlueprint = () =>
  useCanvasTexture(768, 512, (ctx) => {
    ctx.fillStyle = "#1E4A8A";
    ctx.fillRect(0, 0, 768, 512);
    ctx.strokeStyle = "rgba(220,235,255,0.25)";
    ctx.lineWidth = 1;
    for (let x = 0; x < 768; x += 24) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 512); ctx.stroke(); }
    for (let y = 0; y < 512; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(768, y); ctx.stroke(); }
    ctx.strokeStyle = "#E8F2FF";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(150, 470); ctx.quadraticCurveTo(220, 330, 238, 60); ctx.lineTo(262, 60); ctx.quadraticCurveTo(280, 330, 350, 470);
    ctx.moveTo(185, 400); ctx.lineTo(315, 400); ctx.moveTo(214, 290); ctx.lineTo(286, 290); ctx.moveTo(232, 140); ctx.lineTo(268, 140);
    ctx.moveTo(195, 470); ctx.arc(250, 470, 55, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#E8F2FF";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("TOUR EIFFEL", 420, 120);
    ctx.font = "bold 54px LilitaOne";
    ctx.fillText("7,000 TONS", 420, 220);
    ctx.font = "30px Georgia, serif";
    ctx.fillText("IRON — FOR SCRAP", 420, 280);
    ctx.fillStyle = "#E84A3A";
    ctx.font = "bold 46px LilitaOne";
    ctx.save(); ctx.translate(560, 400); ctx.rotate(-0.2); ctx.strokeStyle = "#E84A3A"; ctx.lineWidth = 6; ctx.strokeRect(-150, -40, 300, 80); ctx.textAlign = "center"; ctx.fillText("TOP SECRET", 0, 16); ctx.restore();
  }, []);

/** Chairs around the salon table: [x, z, yaw], angled a little toward the camera side (+z). */
export const SEATS: [number, number, number][] = [[-1.2, -1.8], [1.2, -1.8], [-1.2, -0.4], [1.2, -0.4], [-1.2, 1.0], [1.2, 1.0]].map(([x, z]) => [x, z, x < 0 ? Math.PI / 2 - 0.35 : -Math.PI / 2 + 0.35] as [number, number, number]);

/** Hôtel de Crillon salon. Origin at room centre; windows on the back wall (z = -5). */
export const Salon: React.FC<{ shadowAt?: V3; dusk?: boolean; papers?: boolean }> = ({ shadowAt = [0, 0, -1], dusk = false, papers = true }) => {
  const parquet = useParquet(6, 5);
  const wall = useBoiserie(6);
  const wallSide = useBoiserie(5);
  const fresco = useFresco();
  const view = useView(dusk);
  const rug = useCarpet(2, 3, "#6E1E2A", "#D9A63A");
  const painting = usePainting();
  const blue = useBlueprint();
  const W = 12, D = 10, H = 5.4;
  return (
    <>
      <Lights bg="#2A2018" sun={dusk ? 2.2 : 3.0} keyPos={dusk ? [-2, 2.2, -6] : [-3, 4, -6]} keyColor={dusk ? "#FFB070" : "#FFE2B0"} hemi={0.75} sky="#FFE8C8" ground="#5A3A2A" shadowAt={shadowAt} shadowSize={6} />
      <GlossFloor w={W} d={D} map={parquet} gloss={0.16} roughness={0.35} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -0.2]} receiveShadow>
        <planeGeometry args={[4.6, 6.4]} />
        <meshStandardMaterial map={rug} roughness={0.95} />
      </mesh>
      {/* walls */}
      <mesh position={[0, H / 2, -D / 2]} receiveShadow>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial map={wall} roughness={0.7} />
      </mesh>
      <mesh position={[-W / 2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[D, H]} />
        <meshStandardMaterial map={wallSide} roughness={0.7} />
      </mesh>
      <mesh position={[W / 2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[D, H]} />
        <meshStandardMaterial map={wallSide} roughness={0.7} />
      </mesh>
      <mesh position={[0, H / 2, D / 2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial map={wall} roughness={0.7} />
      </mesh>
      {/* ceiling fresco and gilded cornice */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={fresco} roughness={0.9} emissive="#FFFFFF" emissiveMap={fresco} emissiveIntensity={0.15} />
      </mesh>
      {[[0, -D / 2 + 0.15, W, 0], [0, D / 2 - 0.15, W, 0], [-W / 2 + 0.15, 0, D, Math.PI / 2], [W / 2 - 0.15, 0, D, Math.PI / 2]].map(([x, z, l, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
          <mesh position={[0, H - 0.2, 0]}>
            <boxGeometry args={[l, 0.4, 0.3]} />
            <meshStandardMaterial color="#EFE6D2" roughness={0.6} />
          </mesh>
          <mesh position={[0, H - 0.42, 0.05]}>
            <boxGeometry args={[l, 0.06, 0.3]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <boxGeometry args={[l, 0.24, 0.12]} />
            <meshStandardMaterial color="#E4D8C0" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* three tall arched French windows with drapes and light shafts */}
      {[-3.6, 0, 3.6].map((x) => (
        <group key={x} position={[x, 0, -D / 2 + 0.02]}>
          <mesh position={[0, 2.35, 0]}>
            <planeGeometry args={[1.7, 3.5]} />
            <meshBasicMaterial map={view} toneMapped={false} />
          </mesh>
          <mesh position={[0, 4.1, 0.001]}>
            <circleGeometry args={[0.85, 24, 0, Math.PI]} />
            <meshBasicMaterial color={dusk ? "#7A84B8" : "#B8D4F0"} toneMapped={false} />
          </mesh>
          {/* mullions */}
          {[-0.85, 0, 0.85].map((mx) => (
            <mesh key={mx} position={[mx, 2.35, 0.03]}>
              <boxGeometry args={[0.07, 3.5, 0.05]} />
              <meshStandardMaterial color="#F4EEE2" />
            </mesh>
          ))}
          {[0.6, 1.5, 2.4, 3.3, 4.1].map((y) => (
            <mesh key={y} position={[0, y, 0.03]}>
              <boxGeometry args={[1.7, 0.05, 0.05]} />
              <meshStandardMaterial color="#F4EEE2" />
            </mesh>
          ))}
          <mesh position={[0, 4.1, 0.03]}>
            <torusGeometry args={[0.85, 0.04, 6, 24, Math.PI]} />
            <meshStandardMaterial color="#F4EEE2" />
          </mesh>
          <Drape p={[-1.05, 2.5, 0.12]} w={0.7} h={4.6} />
          <Drape p={[1.05, 2.5, 0.12]} w={0.7} h={4.6} />
          <mesh position={[0, 4.95, 0.15]}>
            <boxGeometry args={[2.6, 0.32, 0.12]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <Beam from={[0, 3.8, 0.1]} dir={[0.25, -0.55, 1]} len={7} w={1.5} h={3.0} opacity={dusk ? 0.12 : 0.09} color={dusk ? "#FFB070" : "#FFE8C0"} />
        </group>
      ))}
      {/* fireplace + gilded mirror on the left wall */}
      <group position={[-W / 2 + 0.02, 0, -0.8]} rotation={[0, Math.PI / 2, 0]}>
        <Box p={[0, 0.6, 0.25]} s={[2.0, 1.2, 0.5]} c="#E8E2D6" rough={0.25} />
        <Box p={[0, 1.24, 0.3]} s={[2.3, 0.1, 0.62]} c="#DAD2C2" rough={0.2} />
        <Box p={[0, 0.42, 0.42]} s={[1.0, 0.8, 0.2]} c="#1A1410" />
        <mesh position={[0, 0.3, 0.45]}>
          <sphereGeometry args={[0.18, 10, 8]} />
          <meshStandardMaterial color="#FF9A40" emissive="#FF7A20" emissiveIntensity={2.5} />
        </mesh>
        <pointLight position={[0, 0.5, 0.8]} color="#FF9A50" intensity={3} distance={4} />
        <GiltFrame p={[0, 2.9, 0.06]} w={1.8} h={2.4}>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.8, 2.4]} />
            <meshStandardMaterial color="#C8D0D8" metalness={1} roughness={0.08} />
          </mesh>
        </GiltFrame>
        {/* mantel clock and candelabra */}
        <Box p={[0, 1.45, 0.3]} s={[0.36, 0.32, 0.16]} c="#D9A84A" metal={0.9} rough={0.3} />
        <mesh position={[0, 1.47, 0.39]}>
          <circleGeometry args={[0.1, 20]} />
          <meshStandardMaterial color="#F4F0E6" />
        </mesh>
        {[-0.75, 0.75].map((x) => (
          <group key={x} position={[x, 1.29, 0.3]}>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.02, 0.06, 0.4, 8]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
            {[-0.12, 0, 0.12].map((cx) => (
              <mesh key={cx} position={[cx, 0.48, 0]}>
                <sphereGeometry args={[0.025, 6, 6]} />
                <meshStandardMaterial color="#FFE8B0" emissive="#FFB050" emissiveIntensity={3} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {/* painting on the right wall */}
      <GiltFrame p={[W / 2 - 0.06, 2.8, -1.0]} ry={-Math.PI / 2} w={2.4} h={1.8}>
        <mesh position={[0, 0, 0.02]}>
          <planeGeometry args={[2.4, 1.8]} />
          <meshStandardMaterial map={painting} roughness={0.8} />
        </mesh>
      </GiltFrame>
      {/* double door on the right wall */}
      <group position={[W / 2 - 0.03, 0, 2.6]} rotation={[0, -Math.PI / 2, 0]}>
        <Box p={[0, 1.4, 0]} s={[1.8, 2.8, 0.06]} c="#EDE4D0" rough={0.5} />
        <Box p={[0, 1.4, 0.04]} s={[0.04, 2.8, 0.04]} c="#C9962E" metal={0.8} rough={0.3} />
        {[-0.18, 0.18].map((x) => <Box key={x} p={[x, 1.3, 0.07]} s={[0.04, 0.2, 0.04]} c="#D9A84A" metal={0.9} rough={0.3} />)}
      </group>
      {/* the long table */}
      <group position={[0, 0, -0.4]}>
        <Box p={[0, 0.74, 0]} s={[1.5, 0.06, 4.4]} c="#F4F0E6" rough={0.8} />
        <Box p={[0, 0.64, 0]} s={[1.56, 0.2, 4.46]} c="#EDE6D8" rough={0.85} />
        {[[-0.6, -2.0], [0.6, -2.0], [-0.6, 2.0], [0.6, 2.0]].map(([x, z], i) => (
          <Box key={i} p={[x, 0.3, z]} s={[0.08, 0.6, 0.08]} c="#C9962E" metal={0.7} rough={0.35} />
        ))}
        {papers ? (
          <>
            <mesh position={[0, 0.775, -0.9]} rotation={[-Math.PI / 2, 0, 0.05]}>
              <planeGeometry args={[1.2, 0.8]} />
              <meshStandardMaterial map={blue} roughness={0.8} />
            </mesh>
            {[[-0.45, 0.5], [0.45, 0.9], [-0.42, 1.5], [0.4, -0.1]].map(([x, z], i) => (
              <mesh key={i} position={[x, 0.776, z]} rotation={[-Math.PI / 2, 0, (i - 1.5) * 0.15]}>
                <planeGeometry args={[0.3, 0.4]} />
                <meshStandardMaterial color="#F8F4EA" roughness={0.9} />
              </mesh>
            ))}
            {/* inkwell, quill, carafe and glasses */}
            <mesh position={[0.3, 0.82, -1.5]}>
              <cylinderGeometry args={[0.06, 0.07, 0.09, 12]} />
              <meshStandardMaterial color="#14141C" metalness={0.3} roughness={0.2} />
            </mesh>
            <mesh position={[0.36, 0.9, -1.48]} rotation={[0, 0, -0.5]}>
              <coneGeometry args={[0.02, 0.3, 6]} />
              <meshStandardMaterial color="#F4F0E6" />
            </mesh>
            <mesh position={[-0.3, 0.9, -1.2]}>
              <cylinderGeometry args={[0.05, 0.09, 0.26, 14]} />
              <meshStandardMaterial color="#DDEEFF" transparent opacity={0.45} roughness={0.05} />
            </mesh>
            {[[-0.5, 0.0], [0.5, 0.4], [-0.5, 1.1], [0.5, 1.5], [0.5, -0.6]].map(([x, z], i) => (
              <mesh key={i} position={[x, 0.83, z]}>
                <cylinderGeometry args={[0.035, 0.03, 0.12, 10]} />
                <meshStandardMaterial color="#E8F4FF" transparent opacity={0.5} roughness={0.05} />
              </mesh>
            ))}
            {/* champagne in an ice bucket */}
            <group position={[0.5, 0.78, -1.9]}>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.13, 0.1, 0.24, 16]} />
                <meshStandardMaterial color="#C8CED6" metalness={0.45} roughness={0.25} />
              </mesh>
              <mesh position={[0.03, 0.3, 0]} rotation={[0, 0, -0.2]}>
                <cylinderGeometry args={[0.04, 0.05, 0.34, 10]} />
                <meshStandardMaterial color="#1E3A22" roughness={0.2} metalness={0.3} />
              </mesh>
              <mesh position={[0.07, 0.48, 0]} rotation={[0, 0, -0.2]}>
                <cylinderGeometry args={[0.022, 0.03, 0.08, 8]} />
                <meshStandardMaterial {...GOLD} />
              </mesh>
            </group>
          </>
        ) : null}
      </group>
      {SEATS.map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]} scale={0.8}>
          <Chair p={[0, 0, 0]} cushion="#8E1C26" />
        </group>
      ))}
      <Plant p={[-5.2, 0, -4.3]} s={1.4} />
      <Plant p={[5.2, 0, -4.3]} s={1.4} />
      <Chandelier p={[0, 4.0, -0.4]} />
    </>
  );
};

/* ============================ the desk inserts ============================ */
type DeskKind = "news" | "letters" | "certificate";
const useDoc = (kind: DeskKind) =>
  useCanvasTexture(768, 1024, (ctx) => {
    const r = rng(kind.length * 7);
    ctx.fillStyle = kind === "news" ? "#EDE4CC" : kind === "certificate" ? "#EFE8D4" : "#F8F4EA";
    ctx.fillRect(0, 0, 768, 1024);
    for (let i = 0; i < 1800; i++) { ctx.fillStyle = `rgba(120,100,60,${r() * 0.05})`; ctx.fillRect(r() * 768, r() * 1024, 2, 2); }
    ctx.fillStyle = "#1E1A16";
    ctx.textAlign = "center";
    if (kind === "news") {
      ctx.font = "bold 70px Georgia, serif";
      ctx.fillText("THE PARIS HERALD", 384, 90);
      ctx.fillRect(30, 112, 708, 5);
      ctx.font = "22px Georgia, serif";
      ctx.fillText("PARIS — 1925 — FIFTEEN CENTIMES", 384, 142);
      ctx.fillRect(30, 156, 708, 2);
      ctx.font = "bold 92px LilitaOne";
      ctx.fillText("EIFFEL TOWER", 384, 260);
      ctx.fillText("IS RUSTING", 384, 360);
      ctx.font = "bold 44px Georgia, serif";
      ctx.fillText("Repairs would cost a fortune", 384, 432);
      ctx.fillStyle = "#6A5A48";
      ctx.fillRect(60, 470, 300, 330);
      ctx.fillStyle = "#3A2E24";
      ctx.beginPath(); ctx.moveTo(130, 790); ctx.lineTo(205, 500); ctx.lineTo(215, 500); ctx.lineTo(290, 790); ctx.fill();
      ctx.fillStyle = "#1E1A16";
      ctx.textAlign = "left";
      for (let i = 0; i < 16; i++) ctx.fillRect(390, 480 + i * 22, 300 - (i % 4) * 14, 9);
      for (let i = 0; i < 8; i++) ctx.fillRect(60, 830 + i * 22, 640 - (i % 3) * 30, 9);
    } else if (kind === "letters") {
      ctx.font = "bold 30px Georgia, serif";
      ctx.fillText("RÉPUBLIQUE FRANÇAISE", 384, 80);
      ctx.font = "bold 34px Georgia, serif";
      ctx.fillText("MINISTÈRE DES POSTES", 384, 130);
      ctx.fillText("ET TÉLÉGRAPHES", 384, 172);
      ctx.strokeStyle = "#1E1A16"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(384, 260, 58, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(384, 260, 46, 0, Math.PI * 2); ctx.stroke();
      ctx.font = "bold 36px Georgia, serif";
      ctx.fillText("RF", 384, 274);
      ctx.fillStyle = "#B8282E";
      ctx.font = "bold 44px LilitaOne";
      ctx.fillText("CONFIDENTIAL", 384, 380);
      ctx.fillStyle = "#1E1A16";
      ctx.font = "30px 'Courier New', monospace";
      ctx.textAlign = "left";
      ["Monsieur,", "", "You are invited to a private", "meeting regarding the sale", "of the EIFFEL TOWER", "for scrap metal.", "", "Hôtel de Crillon", "Place de la Concorde"].forEach((l, i) => ctx.fillText(l, 90, 460 + i * 44));
      ctx.font = "italic 40px Georgia, serif";
      ctx.fillText("V. Lustig", 420, 900);
      ctx.font = "22px 'Courier New', monospace";
      ctx.fillText("Deputy Director-General", 380, 940);
    } else {
      ctx.font = "bold 48px Georgia, serif";
      ctx.fillText("CERTIFICATE OF DEATH", 384, 100);
      ctx.fillRect(40, 124, 688, 4);
      ctx.textAlign = "left";
      const rows: [string, string][] = [["NAME", "VICTOR LUSTIG"], ["DATE OF DEATH", "MARCH 11, 1947"], ["PLACE", "SPRINGFIELD, MISSOURI"], ["CAUSE", "PNEUMONIA"]];
      rows.forEach(([k, v], i) => {
        const y = 210 + i * 110;
        ctx.font = "22px Georgia, serif";
        ctx.fillStyle = "#5A4A3A";
        ctx.fillText(k, 60, y);
        ctx.fillStyle = "#1E1A16";
        ctx.font = "38px 'Courier New', monospace";
        ctx.fillText(v, 60, y + 46);
        ctx.fillRect(56, y + 60, 650, 2);
      });
      ctx.font = "22px Georgia, serif";
      ctx.fillStyle = "#5A4A3A";
      ctx.fillText("USUAL OCCUPATION", 60, 680);
      ctx.fillStyle = "#1E1A16";
      ctx.font = "bold 54px 'Courier New', monospace";
      ctx.fillText("APPRENTICE", 60, 750);
      ctx.fillText("SALESMAN", 60, 815);
      ctx.fillRect(56, 832, 650, 2);
      ctx.fillStyle = "rgba(60,90,160,0.75)";
      ctx.beginPath(); ctx.arc(600, 930, 60, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = "rgba(60,90,160,0.75)"; ctx.stroke();
      ctx.font = "bold 18px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("U.S. MEDICAL", 600, 925);
      ctx.fillText("CENTER", 600, 948);
    }
  }, [kind]);

const useWallpaper = (kind: DeskKind) =>
  useCanvasTexture(256, 256, (ctx) => {
    if (kind === "certificate") {
      ctx.fillStyle = "#7A8478";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(0,0,0,0.06)";
      for (let y = 0; y < 256; y += 32) ctx.fillRect(0, y, 256, 2);
      return;
    }
    ctx.fillStyle = "#4A1E26";
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = "#6A2E34";
    for (const [x, y] of [[64, 64], [192, 192], [192, 64], [64, 192]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 26, 44, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x, y, 44, 14, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#8A4A3A";
    for (let x = 0; x < 256; x += 64) ctx.fillRect(x, 0, 2, 256);
  }, [kind]);

/** Close-up of a desk: newspaper, forged letters with a stamp, or the 1947 death certificate. */
export const Desk: React.FC<{ kind: DeskKind; stampAt?: number; lamp?: boolean }> = ({ kind, stampAt = 20, lamp = true }) => {
  const frame = useCurrentFrame();
  const doc = useDoc(kind);
  const paper2 = useDoc("letters");
  const wp = useRepeat(useWallpaper(kind), 6, 3);
  const wood = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(2);
    ctx.fillStyle = kind === "certificate" ? "#5A4A3A" : "#4A2614";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      ctx.strokeStyle = `rgba(${kind === "certificate" ? "120,100,80" : "110,60,30"},${0.2 + r() * 0.3})`;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath(); const y = r() * 512; ctx.moveTo(0, y); ctx.bezierCurveTo(170, y + (r() - 0.5) * 30, 340, y + (r() - 0.5) * 30, 512, y); ctx.stroke();
    }
  }, [kind]);
  const night = kind !== "certificate";
  // stamp animation for the forged letters
  const sd = ease(frame, stampAt - 6, stampAt) - ease(frame, stampAt + 4, stampAt + 12);
  const stamped = frame >= stampAt;
  const stampTex = useCanvasTexture(256, 128, (ctx) => {
    ctx.clearRect(0, 0, 256, 128);
    ctx.strokeStyle = "rgba(190,30,40,0.85)";
    ctx.fillStyle = "rgba(190,30,40,0.85)";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 14, 236, 100);
    ctx.font = "bold 50px LilitaOne";
    ctx.textAlign = "center";
    ctx.fillText("OFFICIEL", 128, 82);
  }, []);
  return (
    <>
      <Lights bg={night ? "#120E14" : "#3A3A36"} fog={night ? ["#140E14", 3, 9] : undefined} sun={night ? 0.9 : 1.6} keyPos={night ? [-3, 3, -4] : [-2, 5, 3]} keyColor={night ? "#8FA8FF" : "#FFF0D8"} hemi={night ? 0.25 : 0.7} sky={night ? "#5A6A9A" : "#F0E8D8"} ground="#2A1E18" shadowAt={[0, 0.8, 0]} shadowSize={1.6} />
      {/* desk top */}
      <mesh position={[0, 0.75, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.2, 1.8]} />
        <meshStandardMaterial map={wood} roughness={0.45} />
      </mesh>
      <Box p={[0, 0.72, 0]} s={[3.24, 0.06, 1.84]} c={kind === "certificate" ? "#4A3A2E" : "#3A1E10"} />
      {kind !== "certificate" ? (
        <mesh position={[0, 0.756, 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.5, 1.0]} />
          <meshStandardMaterial color="#1E4A2E" roughness={0.9} />
        </mesh>
      ) : null}
      {/* the hero document */}
      <mesh position={[0.05, 0.762, 0.1]} rotation={[-Math.PI / 2, 0, kind === "news" ? 0.08 : -0.05]} receiveShadow>
        <planeGeometry args={[0.66, 0.88]} />
        <meshStandardMaterial map={doc} roughness={0.9} />
      </mesh>
      {kind === "letters" ? (
        <>
          {/* a stack of more forged letters + envelopes + wax */}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[-0.75, 0.758 + i * 0.004, 0.05 + i * 0.01]} rotation={[-Math.PI / 2, 0, 0.2 + i * 0.07]}>
              <planeGeometry args={[0.5, 0.66]} />
              <meshStandardMaterial map={paper2} roughness={0.9} />
            </mesh>
          ))}
          {[0, 1, 2].map((i) => <Box key={i} p={[0.82, 0.765 + i * 0.012, 0.35 - i * 0.03]} s={[0.42, 0.01, 0.26]} c="#E8DCC0" r={[0, 0.1 * i, 0]} />)}
          <mesh position={[0.82, 0.8, 0.32]}>
            <cylinderGeometry args={[0.035, 0.035, 0.01, 14]} />
            <meshStandardMaterial color="#9A1E26" roughness={0.4} />
          </mesh>
          {stamped ? (
            <mesh position={[0.2, 0.765, 0.33]} rotation={[-Math.PI / 2, 0, -0.18]}>
              <planeGeometry args={[0.3, 0.15]} />
              <meshBasicMaterial map={stampTex} transparent />
            </mesh>
          ) : null}
          {/* rubber stamp coming down */}
          <group position={[0.2, 0.78 + (1 - sd) * 0.35 + (stamped ? 0 : 0), 0.33]} rotation={[0, -0.18, 0]}>
            <Box p={[0, 0.02, 0]} s={[0.26, 0.04, 0.12]} c="#2A1E16" />
            <Box p={[0, 0.06, 0]} s={[0.22, 0.04, 0.1]} c="#7A4A26" rough={0.6} />
            <mesh position={[0, 0.16, 0]}>
              <cylinderGeometry args={[0.03, 0.035, 0.16, 10]} />
              <meshStandardMaterial color="#7A4A26" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color="#5A2E16" roughness={0.4} />
            </mesh>
          </group>
          {/* typewriter */}
          <group position={[-0.2, 0.75, -0.5]} rotation={[0, 0.25, 0]}>
            <Box p={[0, 0.08, 0]} s={[0.6, 0.16, 0.42]} c="#1A1A1E" rough={0.35} metal={0.3} />
            <Box p={[0, 0.2, -0.12]} s={[0.66, 0.08, 0.1]} c="#1A1A1E" rough={0.35} metal={0.3} />
            <mesh position={[0, 0.25, -0.12]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 0.7, 12]} />
              <meshStandardMaterial color="#2A2A2E" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.34, -0.14]} rotation={[-0.25, 0, 0]}>
              <planeGeometry args={[0.32, 0.2]} />
              <meshStandardMaterial map={paper2} roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
            {Array.from({ length: 30 }).map((_, i) => (
              <mesh key={i} position={[-0.22 + (i % 10) * 0.048 + Math.floor(i / 10) * 0.012, 0.17 + Math.floor(i / 10) * 0.012, 0.06 + Math.floor(i / 10) * 0.05]}>
                <cylinderGeometry args={[0.016, 0.016, 0.012, 10]} />
                <meshStandardMaterial color="#F4F0E6" roughness={0.4} />
              </mesh>
            ))}
          </group>
        </>
      ) : null}
      {kind === "news" ? (
        <>
          <mesh position={[0.62, 0.79, -0.25]}>
            <cylinderGeometry args={[0.045, 0.04, 0.08, 12]} />
            <meshStandardMaterial color="#F4F0E6" roughness={0.3} />
          </mesh>
          <mesh position={[0.62, 0.832, -0.25]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.04, 16]} />
            <meshStandardMaterial color="#3A1E10" roughness={0.2} />
          </mesh>
          <mesh position={[0.62, 0.755, -0.25]}>
            <cylinderGeometry args={[0.09, 0.09, 0.01, 18]} />
            <meshStandardMaterial color="#F4F0E6" roughness={0.3} />
          </mesh>
          <mesh position={[-0.6, 0.78, 0.3]} rotation={[0, 0.4, Math.PI / 2]}>
            <cylinderGeometry args={[0.015, 0.015, 0.12, 8]} />
            <meshStandardMaterial color="#5A3A20" />
          </mesh>
        </>
      ) : null}
      {kind === "certificate" ? (
        <>
          {/* manila folder, fountain pen, filing cabinet */}
          <mesh position={[-0.1, 0.757, 0.12]} rotation={[-Math.PI / 2, 0, 0.12]}>
            <planeGeometry args={[0.95, 1.1]} />
            <meshStandardMaterial color="#D8B878" roughness={0.9} />
          </mesh>
          <mesh position={[0.5, 0.775, 0.35]} rotation={[Math.PI / 2, 0, 0.7]}>
            <cylinderGeometry args={[0.012, 0.012, 0.22, 10]} />
            <meshStandardMaterial color="#1A1A1E" metalness={0.5} roughness={0.25} />
          </mesh>
          <Box p={[1.2, 0.6, -1.3]} s={[0.7, 1.2, 0.6]} c="#6A7068" metal={0.4} rough={0.5} />
        </>
      ) : null}
      {/* banker's lamp */}
      {lamp ? (
        <group position={[-0.85, 0.75, -0.35]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.12, 0.14, 0.04, 16]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, 0.36, 8]} />
            <meshStandardMaterial {...GOLD} />
          </mesh>
          <mesh position={[0, 0.4, 0.04]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.6]}>
            <cylinderGeometry args={[0.1, 0.1, 0.42, 20, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color="#1E6A3A" roughness={0.2} side={THREE.DoubleSide} emissive="#0E3A1E" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0, 0.37, 0.04]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, 0.3, 8]} />
            <meshStandardMaterial color="#FFF2D0" emissive="#FFD080" emissiveIntensity={3} />
          </mesh>
          <pointLight position={[0.2, 0.3, 0.3]} color="#FFC870" intensity={night ? 3.5 : 1.5} distance={3} decay={1.4} castShadow={false} />
        </group>
      ) : null}
      {/* back wall with a window */}
      <mesh position={[0, 1.6, -1.6]} receiveShadow>
        <planeGeometry args={[8, 3.2]} />
        <meshStandardMaterial map={wp} roughness={0.9} />
      </mesh>
      {night ? (
        <group position={[0.9, 1.75, -1.58]}>
          <mesh>
            <planeGeometry args={[1.2, 1.4]} />
            <meshBasicMaterial color="#1E2A4E" toneMapped={false} />
          </mesh>
          <mesh position={[0.25, -0.15, 0.001]}>
            <planeGeometry args={[0.12, 0.9]} />
            <meshBasicMaterial color="#C8783A" toneMapped={false} transparent opacity={0.85} />
          </mesh>
          <mesh position={[-0.3, 0.4, 0.001]}>
            <circleGeometry args={[0.09, 20]} />
            <meshBasicMaterial color="#F4ECD0" toneMapped={false} />
          </mesh>
          {[[-0.6, 0], [0.6, 0], [0, 0]].map(([x], i) => <Box key={i} p={[x, 0, 0.02]} s={[0.05, 1.45, 0.04]} c="#2A1E16" />)}
          <Box p={[0, 0, 0.02]} s={[1.25, 0.05, 0.04]} c="#2A1E16" />
          <Drape p={[-0.85, 0, 0.08]} w={0.5} h={1.8} color="#6A1E26" />
          <Drape p={[0.85, 0, 0.08]} w={0.5} h={1.8} color="#6A1E26" />
        </group>
      ) : null}
    </>
  );
};

/* ===================== Hôtel de Crillon, Place de la Concorde ===================== */
export const CrillonExt: React.FC<{ dusk?: boolean; shadowAt?: V3 }> = ({ dusk = true, shadowAt = [0, 0, 6] }) => {
  const arcade = useStone({ base: "#D8C8A6", rows: 4, seed: 21, vary: 0.12 }, 1.4);
  const plain = useStone({ base: "#E2D4B4", rows: 8, seed: 23, vary: 0.08 }, 2);
  const pave = useStone({ base: "#B8AE9C", rows: 3, seed: 31, flag: true, vary: 0.15 }, 2.4);
  const W = 50;
  const holes = Array.from({ length: 11 }, (_, i) => ({ x: (i - 5) * 4.4, w: 2.6, spring: 3.4 }));
  return (
    <>
      <Lights bg={dusk ? "#E8A070" : "#BFD8F0"} fog={dusk ? ["#E0A880", 40, 260] : ["#C8DCEE", 60, 300]} sun={dusk ? 2.6 : 3.0} keyPos={dusk ? [8, 2.4, 6] : [6, 8, 6]} keyColor={dusk ? "#FFB070" : "#FFF0D8"} hemi={0.85} sky={dusk ? "#9FA8FF" : "#BFD8FF"} ground="#6B5A4A" shadowAt={shadowAt} shadowSize={14} />
      <Sky top={dusk ? "#3E4E8E" : "#5A90D0"} horizon={dusk ? "#F6B080" : "#D8EAF6"} glow={dusk ? "#FFD8A0" : "#FFFBEA"} glowX={0.25} radius={420} clouds={0.45} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 20]} material={pave} receiveShadow>
        <planeGeometry args={[160, 140]} />
      </mesh>
      {/* the palace facade: arcade + giant colonnade + balustrade + end pavilions with pediments */}
      <group position={[0, 0, -8]}>
        <ArchWall w={W} h={6} t={1.2} holes={holes} mat={arcade} />
        {holes.map((h, i) => (
          <mesh key={i} position={[h.x, 2.2, -0.6]}>
            <planeGeometry args={[2.6, 4.4]} />
            <meshStandardMaterial color={dusk ? "#FFB868" : "#3A3430"} emissive={dusk ? "#FF9A40" : "#000"} emissiveIntensity={dusk ? 0.9 : 0} />
          </mesh>
        ))}
        <mesh position={[0, 12.5, -2]} material={plain} castShadow receiveShadow>
          <boxGeometry args={[W, 13, 4]} />
        </mesh>
        {/* windows of the upper floors behind the colonnade */}
        {[8.2, 12.2, 16.2].map((y) =>
          Array.from({ length: 11 }).map((_, i) => (
            <mesh key={`${y}${i}`} position={[(i - 5) * 4.4, y, 0.02]}>
              <planeGeometry args={[1.4, y > 15 ? 1.6 : 2.4]} />
              <meshStandardMaterial color={dusk && (i + y) % 3 < 1.5 ? "#FFC070" : "#3A4654"} emissive={dusk && (i + y) % 3 < 1.5 ? "#FF9A40" : "#000000"} emissiveIntensity={1.1} roughness={0.25} />
            </mesh>
          )),
        )}
        <mesh position={[0, 6.15, 1.0]} castShadow receiveShadow>
          <boxGeometry args={[W - 14, 0.3, 2.6]} />
          <meshStandardMaterial color="#EADCC0" roughness={0.8} />
        </mesh>
        {Array.from({ length: 12 }).map((_, i) => {
          const x = (i - 5.5) * 3.1;
          return (
            <group key={i} position={[x, 6.3, 1.4]}>
              <mesh position={[0, 0.25, 0]} castShadow>
                <boxGeometry args={[1.2, 0.5, 1.2]} />
                <meshStandardMaterial color="#E8DCC2" roughness={0.8} />
              </mesh>
              <mesh position={[0, 5.0, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.45, 0.52, 9, 20]} />
                <meshStandardMaterial color="#ECE0C6" roughness={0.75} />
              </mesh>
              {/* Corinthian capital: flared drum with leaf ring */}
              <mesh position={[0, 9.75, 0]} castShadow>
                <cylinderGeometry args={[0.7, 0.45, 0.6, 16]} />
                <meshStandardMaterial color="#ECE0C6" roughness={0.7} />
              </mesh>
              <mesh position={[0, 9.6, 0]}>
                <torusGeometry args={[0.5, 0.1, 6, 16]} />
                <meshStandardMaterial color="#E0D2B4" roughness={0.7} />
              </mesh>
              <mesh position={[0, 10.15, 0]} castShadow>
                <boxGeometry args={[1.4, 0.2, 1.4]} />
                <meshStandardMaterial color="#ECE0C6" roughness={0.7} />
              </mesh>
            </group>
          );
        })}
        {/* entablature, balustrade, end pediments */}
        <mesh position={[0, 17.2, 0.9]} castShadow receiveShadow>
          <boxGeometry args={[W - 13, 1.6, 2.8]} />
          <meshStandardMaterial color="#E8DCC2" roughness={0.75} />
        </mesh>
        <mesh position={[0, 18.15, 1.0]} castShadow>
          <boxGeometry args={[W + 0.4, 0.3, 3.2]} />
          <meshStandardMaterial color="#F0E6D0" roughness={0.7} />
        </mesh>
        {Array.from({ length: 64 }).map((_, i) => (
          <mesh key={i} position={[-W / 2 + 0.6 + i * ((W - 1.2) / 63), 18.75, 2.1]}>
            <cylinderGeometry args={[0.12, 0.17, 0.9, 8]} />
            <meshStandardMaterial color="#ECE0C6" roughness={0.75} />
          </mesh>
        ))}
        <mesh position={[0, 19.3, 2.1]}>
          <boxGeometry args={[W, 0.2, 0.5]} />
          <meshStandardMaterial color="#F0E6D0" roughness={0.7} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * (W / 2 - 3.2), 0, 0]}>
            <mesh position={[0, 12.5, 0.4]} material={plain} castShadow>
              <boxGeometry args={[6.4, 13, 2.2]} />
            </mesh>
            <mesh position={[0, 19.9, 0.6]} rotation={[0, 0, Math.PI / 4]} scale={[1, 0.38, 1]} castShadow>
              <boxGeometry args={[4.9, 4.9, 2.4]} />
              <meshStandardMaterial color="#ECE0C6" roughness={0.75} />
            </mesh>
            {[8.2, 12.2].map((y) => (
              <mesh key={y} position={[0, y, 1.52]}>
                <planeGeometry args={[1.6, 2.6]} />
                <meshStandardMaterial color={dusk ? "#FFC070" : "#3A4654"} emissive={dusk ? "#FF9A40" : "#000000"} emissiveIntensity={1} />
              </mesh>
            ))}
            {/* tricolour */}
            <group position={[0, 21.5, 1.2]}>
              <mesh position={[0, 1.5, 0]}>
                <cylinderGeometry args={[0.05, 0.05, 3, 6]} />
                <meshStandardMaterial color="#D9D4CC" />
              </mesh>
              {["#1E3A8A", "#F4F0E6", "#C8282E"].map((c, i) => (
                <mesh key={c} position={[0.35 + i * 0.6, 2.4, 0]}>
                  <planeGeometry args={[0.6, 1.0]} />
                  <meshStandardMaterial color={c} side={THREE.DoubleSide} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>
      {/* the obelisk of Luxor and rostral lamp columns */}
      <group position={[-16, 0, 24]}>
        <mesh position={[0, 2.2, 0]} castShadow>
          <boxGeometry args={[3.4, 4.4, 3.4]} />
          <meshStandardMaterial color="#9A8E80" roughness={0.6} />
        </mesh>
        <mesh position={[0, 15, 0]} castShadow>
          <cylinderGeometry args={[0.9, 1.35, 21, 4]} />
          <meshStandardMaterial color="#D8B48A" roughness={0.75} />
        </mesh>
        <mesh position={[0, 26.4, 0]}>
          <coneGeometry args={[0.95, 1.8, 4]} />
          <meshStandardMaterial color="#E8B84A" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
      {[[-6, 6], [8, 8], [18, 2]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 3.5, 0]} castShadow>
            <cylinderGeometry args={[0.32, 0.4, 7, 12]} />
            <meshStandardMaterial color="#2A3A30" metalness={0.5} roughness={0.4} />
          </mesh>
          {[-0.4, 0.4].map((dx) => (
            <mesh key={dx} position={[dx, 7.3, 0]}>
              <sphereGeometry args={[0.3, 12, 10]} />
              <meshStandardMaterial color="#FFE8B0" emissive="#FFB050" emissiveIntensity={dusk ? 2.4 : 0.1} />
            </mesh>
          ))}
          <mesh position={[0, 7.3, 0]}>
            <boxGeometry args={[1.1, 0.08, 0.08]} />
            <meshStandardMaterial color="#2A3A30" metalness={0.5} />
          </mesh>
        </group>
      ))}
      {/* the tower on the skyline */}
      <EiffelTower p={[90, 0, -330]} s={0.8} detail={0} />
    </>
  );
};

/* ===================== Gare de l'Est at night, train for Vienna ===================== */
export const Station: React.FC<{ shadowAt?: V3; pull?: number }> = ({ shadowAt = [0, 0, 1.5], pull = 0 }) => {
  const frame = useCurrentFrame();
  const plat = useStone({ base: "#8A8478", rows: 3, seed: 41, flag: true, vary: 0.12 }, 1.6);
  const sign = useCanvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = "#1E3A5A";
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = "#E8C46A"; ctx.lineWidth = 10; ctx.strokeRect(10, 10, 1004, 236);
    ctx.fillStyle = "#F4F0E6";
    ctx.font = "bold 70px LilitaOne"; ctx.textAlign = "center";
    ctx.fillText("PARIS-EST  →  VIENNE", 512, 112);
    ctx.font = "44px Georgia, serif"; ctx.fillStyle = "#E8C46A";
    ctx.fillText("Départ 23 h 05", 512, 196);
  }, []);
  const trusses = useMemo(() => {
    const out: { a: V3; b: V3 }[] = [];
    for (let k = 0; k < 7; k++) {
      const z = 6 - k * 6;
      for (let i = 0; i < 24; i++) {
        const a0 = (i / 24) * Math.PI, a1 = ((i + 1) / 24) * Math.PI;
        const R = 11, r2 = 10.2;
        const p = (r: number, a: number): V3 => [Math.cos(a) * r, 5.5 + Math.sin(a) * r * 0.55, z];
        out.push({ a: p(R, a0), b: p(R, a1) }, { a: p(r2, a0), b: p(r2, a1) }, { a: p(R, a0), b: p(r2, a1) });
      }
    }
    return out;
  }, []);
  const steam = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 26 }, () => [r() * 6, r() * 3, (r() - 0.5) * 2, 0.6 + r() * 0.9, r()] as const);
  }, []);
  const trainZ = -pull * frame * frame * 0.0035;
  return (
    <>
      <Lights bg="#1A2034" fog={["#2A3048", 14, 70]} sun={1.7} keyPos={[4, 8, 6]} keyColor="#AFC0FF" hemi={0.85} sky="#7A8ABA" ground="#2A1E18" shadowAt={shadowAt} shadowSize={8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, 1.0, -10]} material={plat} receiveShadow>
        <planeGeometry args={[6, 60]} />
      </mesh>
      <Box p={[0.05, 0.5, -10]} s={[0.1, 1.0, 60]} c="#6A645A" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4, 0, -10]} receiveShadow>
        <planeGeometry args={[9, 60]} />
        <meshStandardMaterial color="#3A342E" roughness={0.95} />
      </mesh>
      {[-3.2, -1.8].map((x) => <Box key={x} p={[x, 0.08, -10]} s={[0.1, 0.12, 60]} c="#8A8E94" metal={0.8} rough={0.3} />)}
      {Array.from({ length: 40 }).map((_, i) => <Box key={i} p={[-2.5, 0.03, 10 - i * 1.5]} s={[2.4, 0.06, 0.28]} c="#4A3626" />)}
      <group position={[0, 0.15, trainZ]}>
        <group rotation={[0, Math.PI / 2, 0]} position={[-2.5, 0, -2]}>
          <Train p={[0, 0, 0]} ry={0} mailText={false} />
        </group>
        {/* lit compartment windows */}
        {Array.from({ length: 10 }).map((_, i) => (
          <mesh key={i} position={[-1.58, 2.0, 2 + i * 1.2]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.6, 0.45]} />
            <meshStandardMaterial color="#FFC878" emissive="#FFA040" emissiveIntensity={1.6} />
          </mesh>
        ))}
      </group>
      {/* iron and glass train shed */}
      {trusses.map((t, i) => {
        const a = new THREE.Vector3(...t.a), b = new THREE.Vector3(...t.b);
        const d = b.clone().sub(a);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        return (
          <mesh key={i} position={a.clone().add(b).multiplyScalar(0.5)} quaternion={q}>
            <boxGeometry args={[0.12, d.length(), 0.12]} />
            <meshStandardMaterial color="#2A2E34" metalness={0.6} roughness={0.5} />
          </mesh>
        );
      })}
      {[-11, 11].map((x) => Array.from({ length: 7 }).map((_, k) => (
        <mesh key={`${x}${k}`} position={[x, 2.75, 6 - k * 6]} castShadow>
          <cylinderGeometry args={[0.18, 0.24, 5.5, 10]} />
          <meshStandardMaterial color="#2A2E34" metalness={0.6} roughness={0.5} />
        </mesh>
      )))}
      {/* hanging clock and departure sign */}
      <group position={[3.2, 4.4, -3]}>
        <mesh position={[0, 0.9, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 1.8, 6]} />
          <meshStandardMaterial color="#1A1A1A" />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.45, 0.45, 0.16, 24]} />
          <meshStandardMaterial color="#1A1A1E" metalness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.085]}>
          <circleGeometry args={[0.4, 24]} />
          <meshStandardMaterial color="#F4F0E6" emissive="#FFF0D0" emissiveIntensity={0.6} />
        </mesh>
        <Box p={[0, 0.1, 0.1]} s={[0.03, 0.28, 0.01]} c="#1A1A1A" r={[0, 0, -0.1]} />
        <Box p={[0.08, 0, 0.1]} s={[0.2, 0.03, 0.01]} c="#1A1A1A" r={[0, 0, 0.2]} />
      </group>
      <mesh position={[4.6, 3.6, -7]} rotation={[0, -0.4, 0]}>
        <planeGeometry args={[3.2, 0.8]} />
        <meshStandardMaterial map={sign} emissive="#FFFFFF" emissiveMap={sign} emissiveIntensity={0.35} />
      </mesh>
      {[4, -3, -10, -17].map((z) => <Lamp key={z} p={[5.4, 1.0, z]} on light={z > -12} />)}
      <pointLight position={[1.5, 4.5, 1]} color="#FFC890" intensity={14} distance={14} decay={1.4} />
      {/* steam rolling off the locomotive */}
      {steam.map(([x, y, z, s, ph], i) => {
        const t = (frame / 30 + ph * 3) % 3;
        return (
          <mesh key={i} position={[-2.5 + z * 0.5, 2.6 + y * 0.6 + t * 1.2, -5.5 + trainZ + x * 0.5 - t * 0.6]}>
            <sphereGeometry args={[s * (0.6 + t * 0.5), 10, 8]} />
            <meshStandardMaterial color="#C8CCD8" transparent opacity={0.35 * (1 - t / 3)} depthWrite={false} roughness={1} />
          </mesh>
        );
      })}
    </>
  );
};

/* ===================== ocean liner, Statue of Liberty, New York ===================== */
const usePortholes = () =>
  useCanvasTexture(1024, 128, (ctx) => {
    ctx.fillStyle = "#F4F2EC";
    ctx.fillRect(0, 0, 1024, 128);
    ctx.fillStyle = "#2A3440";
    for (let r = 0; r < 2; r++) for (let x = 12; x < 1024; x += 26) { ctx.beginPath(); ctx.arc(x, 40 + r * 48, 7, 0, Math.PI * 2); ctx.fill(); }
  }, []);

export const Liner: React.FC<{ p?: V3; ry?: number; s?: number }> = ({ p = [0, 0, 0], ry = 0, s = 1 }) => {
  const holes = usePortholes();
  const ht = useMemo(() => { const t = holes.clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(3, 1); t.needsUpdate = true; return t; }, [holes]);
  const hull = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-30, 0); sh.lineTo(26, 0); sh.quadraticCurveTo(33, 0.5, 35, 6.5); sh.lineTo(-31, 6.5); sh.quadraticCurveTo(-32, 2, -30, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 7, bevelEnabled: true, bevelSize: 0.6, bevelThickness: 0.8, bevelSegments: 3 });
    g.translate(0, 0, -3.5);
    return g;
  }, []);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh geometry={hull} position={[0, -2.5, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#14161A" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[2, -2.4, 0]}>
        <boxGeometry args={[62, 1.2, 8.4]} />
        <meshStandardMaterial color="#8A1E1E" roughness={0.6} />
      </mesh>
      {/* white superstructure tiers */}
      {[[0, 4.6, 48, 2.4, 7.4], [-1, 6.9, 40, 2.2, 6.6], [-2, 9.0, 28, 2.0, 5.8]].map(([x, y, l, h, d], i) => (
        <group key={i}>
          <mesh position={[x, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[l, h, d]} />
            <meshStandardMaterial color="#F2F0EA" roughness={0.6} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[x, y, sd * (d / 2 + 0.01)]} rotation={[0, sd > 0 ? 0 : Math.PI, 0]}>
              <planeGeometry args={[l, h]} />
              <meshStandardMaterial map={ht} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* four red and black funnels */}
      {[-12, -4, 4, 12].map((x) => (
        <group key={x} position={[x, 12.6, 0]} rotation={[0, 0, 0.12]}>
          <mesh castShadow>
            <cylinderGeometry args={[1.5, 1.6, 6, 18]} />
            <meshStandardMaterial color="#C84A1E" roughness={0.5} />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[1.52, 1.52, 1.4, 18]} />
            <meshStandardMaterial color="#141414" roughness={0.5} />
          </mesh>
          {[-0.4, -1.4].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <torusGeometry args={[1.56, 0.06, 6, 20]} />
              <meshStandardMaterial color="#141414" />
            </mesh>
          ))}
        </group>
      ))}
      {/* masts and rigging */}
      {[-26, 24].map((x) => (
        <mesh key={x} position={[x, 9, 0]}>
          <cylinderGeometry args={[0.2, 0.3, 18, 8]} />
          <meshStandardMaterial color="#8A6A4A" />
        </mesh>
      ))}
      <mesh position={[-1, 17.5, 0]} rotation={[0, 0, Math.PI / 2 + 0.02]}>
        <cylinderGeometry args={[0.04, 0.04, 50, 4]} />
        <meshStandardMaterial color="#2A2A2A" />
      </mesh>
      {/* lifeboats */}
      {Array.from({ length: 8 }).map((_, i) => [-1, 1].map((sd) => (
        <mesh key={`${i}${sd}`} position={[-16 + i * 4.4, 8.4, sd * 3.6]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.5]}>
          <capsuleGeometry args={[0.5, 2.2, 4, 8]} />
          <meshStandardMaterial color="#F4F0E6" roughness={0.6} />
        </mesh>
      )))}
    </group>
  );
};

const Liberty: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 3, 0]} castShadow>
      <boxGeometry args={[8, 6, 8]} />
      <meshStandardMaterial color="#9A8E7A" roughness={0.8} />
    </mesh>
    <mesh position={[0, 9, 0]} castShadow>
      <boxGeometry args={[4.4, 6, 4.4]} />
      <meshStandardMaterial color="#A89A84" roughness={0.8} />
    </mesh>
    <group position={[0, 12, 0]}>
      <mesh position={[0, 4.5, 0]} castShadow>
        <cylinderGeometry args={[1.1, 2.0, 9, 10]} />
        <meshStandardMaterial color="#6FA898" roughness={0.6} />
      </mesh>
      <mesh position={[0, 9.8, 0]}>
        <sphereGeometry args={[0.95, 12, 10]} />
        <meshStandardMaterial color="#6FA898" roughness={0.6} />
      </mesh>
      {Array.from({ length: 7 }).map((_, i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI) * 1.1, 10.4 + Math.sin((i / 6) * Math.PI) * 0.6, 0]} rotation={[0, 0, (i / 6) * Math.PI - Math.PI / 2]}>
          <coneGeometry args={[0.15, 1.0, 4]} />
          <meshStandardMaterial color="#6FA898" />
        </mesh>
      ))}
      <mesh position={[1.4, 10.5, 0]} rotation={[0, 0, -0.25]}>
        <cylinderGeometry args={[0.3, 0.35, 4.2, 8]} />
        <meshStandardMaterial color="#6FA898" roughness={0.6} />
      </mesh>
      <mesh position={[1.95, 13, 0]}>
        <coneGeometry args={[0.5, 1.0, 10]} />
        <meshStandardMaterial color="#E8B84A" emissive="#FFB040" emissiveIntensity={1.5} metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  </group>
);

const Skyline: React.FC<{ p: V3 }> = ({ p }) => {
  const b = useMemo(() => {
    const r = rng(19);
    return Array.from({ length: 34 }, (_, i) => [i * 7 - 120 + r() * 3, 14 + r() * (i % 7 === 3 ? 70 : 34), 5 + r() * 4] as const);
  }, []);
  return (
    <group position={p}>
      {b.map(([x, h, w], i) => (
        <group key={i} position={[x, 0, (i % 3) * 6]}>
          <mesh position={[0, h / 2, 0]}>
            <boxGeometry args={[w, h, w]} />
            <meshStandardMaterial color={i % 2 ? "#8A8EA0" : "#7A7E90"} roughness={0.8} />
          </mesh>
          {h > 60 ? (
            <mesh position={[0, h + 6, 0]}>
              <coneGeometry args={[w * 0.4, 12, 4]} />
              <meshStandardMaterial color="#9A9EB0" />
            </mesh>
          ) : null}
        </group>
      ))}
    </group>
  );
};

export const NewYorkHarbor: React.FC<{ shipX?: number }> = ({ shipX = 0 }) => {
  const frame = useCurrentFrame();
  return (
    <>
      <Lights bg="#F0B080" fog={["#E8B898", 80, 520]} sun={2.8} keyPos={[-40, 14, -60]} keyColor="#FFB878" hemi={0.85} sky="#B8C4FF" ground="#2A3040" />
      <Sky top="#4A62A8" horizon="#FFC090" glow="#FFE6B0" glowX={0.38} radius={560} clouds={0.5} cloudColor="#F7B890" />
      <Ocean deep="#1A2A48" crest="#5A7A9A" foam="#FFE8D8" rough={0.55} size={260} seg={220} gloss={0.92} />
      <Liner p={[shipX + frame * 0.09, 0.4, 0]} ry={0.18} s={0.6} />
      <Liberty p={[-70, -1, -150]} s={1.6} />
      <Skyline p={[30, -1, -330]} />
    </>
  );
};

/* ================================ Alcatraz ================================ */
export const AlcatrazIsland: React.FC = () => {
  const rock = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 4);
    const pos = g.attributes.position;
    const r = rng(23);
    const n = Array.from({ length: 30 }, () => [r() * 6.28, r() * 6.28, r() * 0.25]);
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      let k = 1;
      for (const [a, b, amp] of n) k += Math.sin(v.x * 3 + a) * Math.cos(v.z * 3 + b) * amp * 0.4;
      v.multiplyScalar(k);
      if (v.y > 0.35) v.y = 0.35 + (v.y - 0.35) * 0.25;
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const cells = useCanvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = "#E8E0CC";
    ctx.fillRect(0, 0, 1024, 256);
    for (let r = 0; r < 3; r++) for (let x = 16; x < 1024; x += 30) {
      ctx.fillStyle = "#2A3036";
      ctx.fillRect(x, 40 + r * 70, 16, 46);
      ctx.fillStyle = "rgba(255,190,110,0.8)";
      if ((x + r * 7) % 90 < 20) ctx.fillRect(x + 2, 42 + r * 70, 12, 42);
    }
  }, []);
  return (
    <group>
      <mesh geometry={rock} scale={[60, 26, 24]} position={[0, -4, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#6E6A5E" roughness={0.95} flatShading />
      </mesh>
      {/* scrubby green on the slopes */}
      <mesh geometry={rock} scale={[58, 25.2, 23]} position={[0, -3.6, 0]}>
        <meshStandardMaterial color="#5A6A40" roughness={1} transparent opacity={0.35} flatShading />
      </mesh>
      {/* the cellhouse */}
      <group position={[-2, 5.2, -2]}>
        <mesh position={[0, 4, 0]} castShadow receiveShadow>
          <boxGeometry args={[46, 8, 14]} />
          <meshStandardMaterial color="#E4DCC8" roughness={0.85} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 4.2, s * 7.02]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
            <planeGeometry args={[46, 7]} />
            <meshStandardMaterial map={cells} emissive="#FFFFFF" emissiveMap={cells} emissiveIntensity={0.25} roughness={0.85} />
          </mesh>
        ))}
        <mesh position={[0, 8.4, 0]} castShadow>
          <boxGeometry args={[47, 0.8, 15]} />
          <meshStandardMaterial color="#B8B0A0" roughness={0.8} />
        </mesh>
      </group>
      {/* lighthouse */}
      <group position={[20, 5.5, 4]}>
        <mesh position={[0, 7, 0]} castShadow>
          <cylinderGeometry args={[1.0, 1.6, 14, 12]} />
          <meshStandardMaterial color="#F0ECE0" roughness={0.7} />
        </mesh>
        <mesh position={[0, 15, 0]}>
          <cylinderGeometry args={[1.2, 1.2, 2.2, 12]} />
          <meshStandardMaterial color="#FFF2C8" emissive="#FFD070" emissiveIntensity={2.5} />
        </mesh>
        <mesh position={[0, 16.6, 0]}>
          <coneGeometry args={[1.5, 1.4, 12]} />
          <meshStandardMaterial color="#3A3A3A" metalness={0.5} />
        </mesh>
        <pointLight position={[0, 15, 0]} color="#FFD070" intensity={40} distance={60} decay={1.2} />
      </group>
      {/* water tower and warden's house */}
      <group position={[-26, 6, 6]}>
        {[[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].map(([x, z], i) => (
          <mesh key={i} position={[x, 5, z]}>
            <cylinderGeometry args={[0.12, 0.15, 10, 6]} />
            <meshStandardMaterial color="#6A6A6A" metalness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 11.5, 0]} castShadow>
          <cylinderGeometry args={[2.2, 2.2, 3.4, 14]} />
          <meshStandardMaterial color="#8A8E8A" metalness={0.4} roughness={0.5} />
        </mesh>
        <mesh position={[0, 13.8, 0]}>
          <coneGeometry args={[2.4, 1.4, 14]} />
          <meshStandardMaterial color="#6A6E6A" metalness={0.4} roughness={0.5} />
        </mesh>
      </group>
      <mesh position={[24, 0.6, 18]} castShadow>
        <boxGeometry args={[18, 1.4, 4]} />
        <meshStandardMaterial color="#5A4A3A" roughness={0.9} />
      </mesh>
    </group>
  );
};

export const Alcatraz: React.FC = () => {
  const frame = useCurrentFrame();
  const gulls = useMemo(() => { const r = rng(4); return Array.from({ length: 7 }, () => [(r() - 0.5) * 60, 18 + r() * 14, 30 + r() * 30, r() * 6] as const); }, []);
  return (
    <>
      <Lights bg="#7A8494" fog={["#8A93A2", 90, 420]} sun={2.0} keyPos={[30, 12, -40]} keyColor="#FFD0A0" hemi={0.75} sky="#AEB8C8" ground="#3A4048" />
      <Sky top="#4E5A72" horizon="#C8B8B0" glow="#F0D0B0" glowX={0.65} radius={420} clouds={0.85} cloudColor="#C8C4C8" />
      <Ocean deep="#1E2A36" crest="#4A5A68" foam="#D8DEE4" rough={0.65} size={260} seg={200} gloss={0.75} />
      <AlcatrazIsland />
      {gulls.map(([x, y, z, ph], i) => {
        const t = frame / 30;
        const flap = Math.sin(t * 8 + ph) * 0.5;
        return (
          <group key={i} position={[x + t * 3, y + Math.sin(t + ph) * 1.5, z]}>
            <mesh rotation={[0, 0, flap]} position={[-0.35, 0, 0]}>
              <boxGeometry args={[0.7, 0.04, 0.2]} />
              <meshStandardMaterial color="#F4F4F0" />
            </mesh>
            <mesh rotation={[0, 0, -flap]} position={[0.35, 0, 0]}>
              <boxGeometry args={[0.7, 0.04, 0.2]} />
              <meshStandardMaterial color="#F4F4F0" />
            </mesh>
          </group>
        );
      })}
    </>
  );
};

/** Inside an Alcatraz cell (bars at z = 1.2 facing the corridor on +z). */
export const PrisonCell: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 0, 0] }) => {
  const concrete = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(8);
    ctx.fillStyle = "#B8B4A8";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) { const v = r() * 60; ctx.fillStyle = `rgba(${v},${v},${v},0.08)`; ctx.fillRect(r() * 512, r() * 512, 2, 2); }
    ctx.fillStyle = "#8E8A80";
    ctx.fillRect(0, 300, 512, 212);
    ctx.fillStyle = "rgba(60,60,60,0.2)";
    for (let i = 0; i < 18; i++) ctx.fillRect(r() * 512, 300, 2 + r() * 3, 30 + r() * 140);
  }, []);
  const c2 = useRepeat(concrete, 2, 1);
  return (
    <>
      <Lights bg="#1A1C20" fog={["#22242A", 4, 16]} sun={1.4} keyPos={[3, 5, 6]} keyColor="#DDE6FF" hemi={0.4} sky="#8A94A8" ground="#2A2622" shadowAt={shadowAt} shadowSize={3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial color="#5A5852" roughness={0.9} />
      </mesh>
      {[[0, -1.6, 0, 3.4], [-1.5, 0, Math.PI / 2, 3.4], [1.5, 0, -Math.PI / 2, 3.4]].map(([x, z, ry, w], i) => (
        <mesh key={i} position={[x, 1.4, z]} rotation={[0, ry, 0]} receiveShadow>
          <planeGeometry args={[w, 2.8]} />
          <meshStandardMaterial map={c2} roughness={0.95} />
        </mesh>
      ))}
      {/* cot with a grey blanket */}
      <group position={[-0.9, 0, -0.2]}>
        <Box p={[0, 0.42, 0]} s={[0.7, 0.06, 2.0]} c="#4A4E54" metal={0.5} rough={0.4} />
        <Box p={[0, 0.5, 0.05]} s={[0.66, 0.1, 1.9]} c="#7A7C80" rough={0.95} />
        <Box p={[0, 0.58, -0.75]} s={[0.5, 0.1, 0.3]} c="#E8E4DA" rough={0.95} />
        {[[-0.3, -0.95], [0.3, -0.95], [-0.3, 0.95], [0.3, 0.95]].map(([x, z], i) => <Box key={i} p={[x, 0.2, z]} s={[0.04, 0.4, 0.04]} c="#3A3E44" metal={0.5} />)}
      </group>
      {/* sink, toilet, shelf */}
      <group position={[1.15, 0, -1.2]}>
        <Box p={[0, 0.8, 0]} s={[0.45, 0.16, 0.35]} c="#E8E8E4" rough={0.25} />
        <mesh position={[0, 0.25, 0.55]}>
          <cylinderGeometry args={[0.18, 0.15, 0.42, 14]} />
          <meshStandardMaterial color="#E8E8E4" roughness={0.25} />
        </mesh>
        <Box p={[0, 1.7, 0.1]} s={[0.4, 0.04, 0.6]} c="#6A5A48" />
        {[0, 1, 2].map((i) => <Box key={i} p={[0, 1.8, -0.1 + i * 0.12]} s={[0.25, 0.18, 0.08]} c={["#7A2A2A", "#2A4A6A", "#4A5A2A"][i]} />)}
      </group>
      {/* bars */}
      <group position={[0, 0, 1.25]}>
        {Array.from({ length: 16 }).map((_, i) => (
          <mesh key={i} position={[-1.5 + i * 0.2, 1.4, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.022, 2.8, 8]} />
            <meshStandardMaterial color="#4A4E56" metalness={0.8} roughness={0.35} />
          </mesh>
        ))}
        {[0.08, 0.62, 2.75].map((y) => <Box key={y} p={[0, y, 0]} s={[3.1, 0.07, 0.06]} c="#4A4E56" metal={0.8} rough={0.35} />)}
      </group>
      <mesh position={[0, 2.85, 0]}>
        <boxGeometry args={[0.2, 0.1, 0.2]} />
        <meshStandardMaterial color="#FFF8E0" emissive="#FFF0C0" emissiveIntensity={2} />
      </mesh>
      <pointLight position={[0, 2.6, 0]} color="#FFE8C0" intensity={2.5} distance={5} />
    </>
  );
};

/* ================ the tower close-up for the hook (price tag) ================ */
export const TowerBase: React.FC<{ dusk?: boolean; tag?: number; rust?: number; shadowAt?: V3 }> = ({ dusk = true, tag = 0, rust = 0, shadowAt = [0, 0, 40] }) => {
  const frame = useCurrentFrame();
  const gravel = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(12);
    ctx.fillStyle = "#A89474";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) { const v = 120 + r() * 60; ctx.fillStyle = `rgb(${v},${v - 14},${v - 34})`; ctx.fillRect(r() * 512, r() * 512, 2, 2); }
  }, []);
  const g2 = useRepeat(gravel, 40, 40);
  const tagTex = useCanvasTexture(512, 768, (ctx) => {
    ctx.fillStyle = "#E8D6A8";
    ctx.beginPath();
    ctx.moveTo(140, 0); ctx.lineTo(372, 0); ctx.lineTo(512, 140); ctx.lineTo(512, 768); ctx.lineTo(0, 768); ctx.lineTo(0, 140); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3A2A1E";
    ctx.beginPath(); ctx.arc(256, 110, 38, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#B8282E";
    ctx.font = "bold 150px LilitaOne"; ctx.textAlign = "center";
    ctx.fillText("SOLD", 256, 360);
    ctx.fillStyle = "#2A1E16";
    ctx.font = "bold 78px LilitaOne";
    ctx.fillText("FOR", 256, 480);
    ctx.fillText("SCRAP", 256, 580);
    ctx.font = "42px Georgia, serif";
    ctx.fillText("7,000 tons", 256, 680);
  }, []);
  const swing = Math.sin(frame * 0.12) * 0.12 * tag;
  return (
    <>
      <Lights bg={dusk ? "#E8A070" : "#BFD8F0"} fog={dusk ? ["#E8B08A", 120, 900] : ["#C8DCEE", 120, 900]} sun={2.6} keyPos={dusk ? [-3, 1.6, -6] : [4, 6, 3]} keyColor={dusk ? "#FFB070" : "#FFF0D8"} hemi={0.9} sky="#AFB8FF" ground="#6B5A4A" shadowAt={shadowAt} shadowSize={60} />
      <Sky top={dusk ? "#3A4A8A" : "#5A90D0"} horizon={dusk ? "#F8B07A" : "#D8EAF6"} glow={dusk ? "#FFE0A0" : "#FFFBEA"} glowX={0.5} radius={950} clouds={0.5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial map={g2} roughness={0.95} />
      </mesh>
      <TowerSurround />
      <EiffelTower rust={rust} lit={dusk ? 0.6 : 0} />
      {tag > 0 ? (
        <group position={[0, 57 - 1, 37.8]} rotation={[0, 0, swing]}>
          <mesh position={[0, -6, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 12, 4]} />
            <meshStandardMaterial color="#D8C8A0" />
          </mesh>
          <mesh position={[0, -15 - 10 * tag + 10, 0.1]} rotation={[0, 0.15, 0]}>
            <planeGeometry args={[13, 19.5]} />
            <meshStandardMaterial map={tagTex} transparent alphaTest={0.5} side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        </group>
      ) : null}
      {/* Parisian buildings framing the Champ de Mars */}
      {Array.from({ length: 6 }).map((_, i) => (
        <Haussmann key={i} p={[-80, 0, 150 + i * 18]} ry={Math.PI / 2} w={17} seed={60 + i} night={false} />
      ))}
      {Array.from({ length: 6 }).map((_, i) => (
        <Haussmann key={`r${i}`} p={[80, 0, 150 + i * 18]} ry={-Math.PI / 2} w={17} seed={70 + i} night={false} />
      ))}
    </>
  );
};

export { STONE };
