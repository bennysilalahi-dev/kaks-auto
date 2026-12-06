import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng, useCanvasTexture, V3 } from "../three/common";
import { useRepeat } from "../mail/look";

/* ------------------------------------------------------------------------ *
 *  1920s Paris kit: Haussmann buildings (limestone facades, wrought-iron    *
 *  balconies, zinc mansards, dormers, chimneys, shopfronts and awnings),    *
 *  cobbles, sidewalks, candelabra street lamps, Morris column, café terrace *
 * ------------------------------------------------------------------------ */
export const STONE = "#E2D2B2";
const FLOOR = 2.8;
const GROUND = 4.0;

const SHOPS = ["CAFÉ DE LA TOUR", "BOULANGERIE", "TABAC", "LIBRAIRIE", "PHARMACIE", "CHAPELLERIE", "BRASSERIE", "FLEURISTE", "PATISSERIE", "BIJOUTERIE"];

/** Upper facade: stone courses, windows with surrounds, pediments; lit windows go to the emissive map. */
const useFacade = (w: number, floors: number, seed: number, night: boolean) => {
  const cols = Math.max(3, Math.round(w / 2.6));
  const H = Math.round((1024 * floors * FLOOR) / w);
  const draw = (ctx: CanvasRenderingContext2D, emit: boolean) => {
    const r = rng(seed);
    const W = 1024, px = W / w;
    ctx.fillStyle = emit ? "#000" : STONE;
    ctx.fillRect(0, 0, W, H);
    if (!emit) {
      // ashlar courses with a little tone variation
      for (let y = 0; y < H; y += px * 0.55) {
        ctx.fillStyle = `rgba(120,100,70,${0.05 + r() * 0.05})`;
        ctx.fillRect(0, y, W, 1.5);
        for (let x = (Math.floor(y / (px * 0.55)) % 2) * px * 0.6; x < W; x += px * 1.2) ctx.fillRect(x, y, 1.2, px * 0.55);
      }
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "rgba(255,240,215,0.15)");
      g.addColorStop(1, "rgba(90,70,50,0.18)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    for (let f = 0; f < floors; f++) {
      const top = H - (f + 1) * FLOOR * px;
      const wh = (f === floors - 1 ? 1.5 : f === floors - 2 ? 1.8 : 2.0) * px;
      const ww = 1.05 * px;
      for (let c = 0; c < cols; c++) {
        const cx = ((c + 0.5) / cols) * W;
        const x = cx - ww / 2, y = top + FLOOR * px - wh - 0.45 * px;
        if (emit) {
          const on = night && r() < 0.42;
          if (on) {
            const g = ctx.createLinearGradient(0, y, 0, y + wh);
            g.addColorStop(0, "#FFB860");
            g.addColorStop(1, "#E07A30");
            ctx.fillStyle = g;
            ctx.fillRect(x + 4, y + 4, ww - 8, wh - 8);
          }
          continue;
        }
        // stone surround
        ctx.fillStyle = "#EFE3C8";
        ctx.fillRect(x - 0.16 * px, y - 0.16 * px, ww + 0.32 * px, wh + 0.2 * px);
        ctx.fillStyle = "rgba(90,70,50,0.35)";
        ctx.fillRect(x - 0.16 * px, y + wh + 0.04 * px, ww + 0.32 * px, 3);
        // pediment on the 'noble' floor
        if (f === 1) {
          ctx.fillStyle = "#EFE3C8";
          ctx.beginPath();
          ctx.moveTo(x - 0.25 * px, y - 0.18 * px);
          ctx.lineTo(cx, y - 0.62 * px);
          ctx.lineTo(x + ww + 0.25 * px, y - 0.18 * px);
          ctx.fill();
          ctx.strokeStyle = "rgba(90,70,50,0.4)";
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (f === 0 || f === 2) {
          ctx.fillStyle = "#EFE3C8";
          ctx.fillRect(x - 0.24 * px, y - 0.34 * px, ww + 0.48 * px, 0.16 * px);
        }
        // glass with sky reflection
        const g = ctx.createLinearGradient(x, y, x + ww, y + wh);
        g.addColorStop(0, "#5D7286");
        g.addColorStop(0.5, "#2E3A48");
        g.addColorStop(1, "#1A222C");
        ctx.fillStyle = g;
        ctx.fillRect(x, y, ww, wh);
        // curtains in some windows
        if (r() < 0.5) {
          ctx.fillStyle = r() < 0.5 ? "rgba(230,215,190,0.55)" : "rgba(170,60,50,0.45)";
          ctx.fillRect(x + 3, y + 3, ww * 0.22, wh - 6);
          ctx.fillRect(x + ww * 0.78 - 3, y + 3, ww * 0.22, wh - 6);
        }
        // French window frame and mullions
        ctx.strokeStyle = "#F4EEE2";
        ctx.lineWidth = Math.max(3, px * 0.07);
        ctx.strokeRect(x, y, ww, wh);
        ctx.beginPath();
        ctx.moveTo(cx, y); ctx.lineTo(cx, y + wh);
        for (let k = 1; k < 4; k++) { ctx.moveTo(x, y + (wh * k) / 4); ctx.lineTo(x + ww, y + (wh * k) / 4); }
        ctx.lineWidth = Math.max(2, px * 0.035);
        ctx.stroke();
      }
    }
  };
  const map = useCanvasTexture(1024, H, (ctx) => draw(ctx, false), [w, floors, seed]);
  const emissive = useCanvasTexture(1024, H, (ctx) => draw(ctx, true), [w, floors, seed, night]);
  return { map, emissive, cols };
};

/** Wrought-iron railing (alpha-tested). `windows` draws short railings only at window columns. */
const useRailing = (cols: number, windows: boolean) =>
  useCanvasTexture(1024, 96, (ctx) => {
    ctx.clearRect(0, 0, 1024, 96);
    ctx.strokeStyle = "#16181A";
    ctx.fillStyle = "#16181A";
    const seg = (x0: number, x1: number) => {
      ctx.fillRect(x0, 4, x1 - x0, 7);
      ctx.fillRect(x0, 86, x1 - x0, 6);
      ctx.lineWidth = 3;
      for (let x = x0; x < x1; x += 13) {
        ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, 88); ctx.stroke();
      }
      ctx.lineWidth = 2.5;
      for (let x = x0 + 13; x < x1 - 13; x += 26) {
        ctx.beginPath(); ctx.arc(x, 48, 10, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 13, 24); ctx.quadraticCurveTo(x, 34, x + 13, 24); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 13, 72); ctx.quadraticCurveTo(x, 62, x + 13, 72); ctx.stroke();
      }
    };
    if (!windows) seg(0, 1024);
    else for (let c = 0; c < cols; c++) { const cx = ((c + 0.5) / cols) * 1024, hw = (1024 / cols) * 0.27; seg(cx - hw, cx + hw); }
  }, [cols, windows]);

/** Ground-floor shopfronts with painted sign bands. */
const useShopfront = (w: number, seed: number, night: boolean, names: string[]) => {
  const H = Math.round((1024 * GROUND) / w);
  const draw = (ctx: CanvasRenderingContext2D, emit: boolean) => {
    const r = rng(seed + 5);
    const W = 1024, px = W / w;
    ctx.fillStyle = emit ? "#000" : "#D9C8A6";
    ctx.fillRect(0, 0, W, H);
    if (!emit) for (let y = 0; y < H; y += px * 0.5) { ctx.fillStyle = "rgba(100,80,55,0.28)"; ctx.fillRect(0, y, W, 2.5); }
    const n = names.length;
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * W + px * 0.4, x1 = ((i + 1) / n) * W - px * 0.4;
      const colors = ["#1E3A2E", "#5A1E22", "#1E2A4A", "#3A2A1E", "#2E3A3E"];
      const col = colors[Math.floor(r() * colors.length)];
      if (emit) {
        if (night) {
          const g = ctx.createLinearGradient(0, px * 1.3, 0, H);
          g.addColorStop(0, "#FFC070");
          g.addColorStop(1, "#C86A2A");
          ctx.fillStyle = g;
          ctx.fillRect(x0 + px * 0.2, px * 1.35, x1 - x0 - px * 0.4, H - px * 1.5);
        }
        ctx.fillStyle = night ? "#FFE0A0" : "#000";
        ctx.font = `${Math.round(px * 0.5)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        if (night) ctx.fillText(names[i], (x0 + x1) / 2, px * 0.62);
        continue;
      }
      // painted wooden shopfront
      ctx.fillStyle = col;
      ctx.fillRect(x0, px * 0.15, x1 - x0, H - px * 0.15);
      ctx.fillStyle = "#E8C46A";
      ctx.font = `${Math.round(px * 0.5)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(names[i], (x0 + x1) / 2, px * 0.62);
      ctx.fillRect(x0, px * 1.15, x1 - x0, 4);
      // display windows + door
      const g = ctx.createLinearGradient(0, px * 1.3, 0, H);
      g.addColorStop(0, "#6E8090");
      g.addColorStop(1, "#28323C");
      ctx.fillStyle = g;
      const dw = px * 0.95, dx = (x0 + x1) / 2 - dw / 2;
      ctx.fillRect(x0 + px * 0.2, px * 1.35, dx - x0 - px * 0.35, H - px * 1.9);
      ctx.fillRect(dx + dw + px * 0.15, px * 1.35, x1 - dx - dw - px * 0.35, H - px * 1.9);
      ctx.fillStyle = "#3A2A20";
      ctx.fillRect(dx, px * 1.3, dw, H - px * 1.3);
      ctx.fillStyle = "rgba(110,128,144,0.8)";
      ctx.fillRect(dx + px * 0.12, px * 1.45, dw - px * 0.24, (H - px * 1.3) * 0.5);
      // goods in the window
      for (let k = 0; k < 7; k++) {
        ctx.fillStyle = ["#E8D8B0", "#C8402F", "#E2B23C", "#7A5A3A", "#F4F0E6"][Math.floor(r() * 5)];
        const gx = x0 + px * 0.35 + r() * (dx - x0 - px * 0.8);
        ctx.fillRect(gx, H - px * 0.85 - r() * px * 0.5, px * 0.22, px * 0.3);
      }
    }
  };
  const map = useCanvasTexture(1024, H, (ctx) => draw(ctx, false), [w, seed, names.join()]);
  const emissive = useCanvasTexture(1024, H, (ctx) => draw(ctx, true), [w, seed, night, names.join()]);
  return { map, emissive };
};

const useStripes = (a: string, b: string) =>
  useCanvasTexture(256, 64, (ctx) => {
    for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? a : b; ctx.fillRect(i * 32, 0, 32, 64); }
    ctx.fillStyle = "rgba(0,0,0,0.12)";
    ctx.fillRect(0, 52, 256, 12);
  }, [a, b]);

export const Awning: React.FC<{ p: V3; w: number; a?: string; b?: string; text?: string }> = ({ p, w, a = "#B8282E", b = "#F2E8D6" }) => {
  const tex = useStripes(a, b);
  const t = useMemo(() => { const c = tex.clone(); c.wrapS = THREE.RepeatWrapping; c.repeat.set(w / 2, 1); c.needsUpdate = true; return c; }, [tex, w]);
  return (
    <group position={p}>
      <mesh position={[0, -0.55, 0.85]} rotation={[0.95, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[w, 2.1]} />
        <meshStandardMaterial map={t} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      <mesh position={[0, -1.2, 1.7]} castShadow>
        <planeGeometry args={[w, 0.35]} />
        <meshStandardMaterial map={t} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
    </group>
  );
};

/** One Haussmann apartment block; local origin = front-bottom-centre, facade faces +z. */
export const Haussmann: React.FC<{ p: V3; ry?: number; w?: number; d?: number; floors?: number; seed?: number; night?: boolean; shops?: string[]; awnings?: number[]; sideWall?: boolean }> = ({
  p,
  ry = 0,
  w = 15,
  d = 12,
  floors = 5,
  seed = 1,
  night = false,
  shops,
  awnings = [],
  sideWall = false,
}) => {
  const r = useMemo(() => rng(seed * 31 + 7), [seed]);
  const names = useMemo(() => shops ?? [SHOPS[seed % SHOPS.length], SHOPS[(seed * 3 + 1) % SHOPS.length]], [shops, seed]);
  const fac = useFacade(w, floors, seed, night);
  const shop = useShopfront(w, seed, night, names);
  const railC = useRailing(fac.cols, false);
  const railW = useRailing(fac.cols, true);
  const upH = floors * FLOOR;
  const H = GROUND + upH;
  const zinc = "#6B7988";
  const roofH = 3.4;
  const mansard = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0.3, 0);
    s.lineTo(-1.3, roofH * 0.85);
    s.lineTo(-2.6, roofH);
    s.lineTo(-d + 0.5, roofH);
    s.lineTo(-d + 0.5, 0);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    g.translate(w / 2, 0, 0);
    return g;
  }, [w, d]);
  const chimneys = useMemo(() => Array.from({ length: 3 }, () => [(r() - 0.5) * w * 0.8, -2.5 - r() * (d - 4)] as const), [r, w, d]);
  const em = night ? 1.25 : 0.0;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* body */}
      <mesh position={[0, H / 2, -d / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, H, d]} />
        <meshStandardMaterial color={sideWall ? "#D8C8A8" : "#CDBB98"} roughness={0.95} />
      </mesh>
      {/* facades */}
      <mesh position={[0, GROUND + upH / 2, 0.02]} receiveShadow>
        <planeGeometry args={[w, upH]} />
        <meshStandardMaterial map={fac.map} emissiveMap={fac.emissive} emissive="#FFFFFF" emissiveIntensity={em} roughness={0.85} />
      </mesh>
      <mesh position={[0, GROUND / 2, 0.03]} receiveShadow>
        <planeGeometry args={[w, GROUND]} />
        <meshStandardMaterial map={shop.map} emissiveMap={shop.emissive} emissive="#FFFFFF" emissiveIntensity={night ? 1.3 : 0} roughness={0.7} />
      </mesh>
      {/* string courses / cornices */}
      {Array.from({ length: floors + 1 }).map((_, k) => (
        <mesh key={k} position={[0, GROUND + k * FLOOR - 0.05, 0.12]} castShadow receiveShadow>
          <boxGeometry args={[w + 0.1, k === floors ? 0.42 : 0.2, k === floors ? 0.6 : 0.26]} />
          <meshStandardMaterial color="#EADCC0" roughness={0.85} />
        </mesh>
      ))}
      {/* continuous balconies on the 2nd and 5th floors, window railings elsewhere */}
      {Array.from({ length: floors }).map((_, k) => {
        const y = GROUND + k * FLOOR;
        const cont = k === 1 || k === floors - 1;
        return (
          <group key={k}>
            {cont ? (
              <mesh position={[0, y + 0.02, 0.45]} castShadow receiveShadow>
                <boxGeometry args={[w - 0.2, 0.14, 0.85]} />
                <meshStandardMaterial color="#E4D6BA" roughness={0.85} />
              </mesh>
            ) : null}
            <mesh position={[0, y + (cont ? 0.55 : 0.75), cont ? 0.86 : 0.14]} castShadow>
              <planeGeometry args={[w - 0.3, cont ? 0.95 : 0.6]} />
              <meshStandardMaterial map={cont ? railC : railW} transparent alphaTest={0.5} side={THREE.DoubleSide} metalness={0.5} roughness={0.5} color="#FFFFFF" />
            </mesh>
          </group>
        );
      })}
      {/* zinc mansard with dormers and chimneys */}
      <group position={[0, H + 0.15, 0]}>
        <mesh geometry={mansard} castShadow receiveShadow>
          <meshStandardMaterial color={zinc} metalness={0.45} roughness={0.5} />
        </mesh>
        {Array.from({ length: fac.cols }).map((_, c) => {
          const x = ((c + 0.5) / fac.cols - 0.5) * w;
          return (
            <group key={c} position={[x, 0.9, -0.6]}>
              <mesh position={[0, 0.55, 0]} castShadow>
                <boxGeometry args={[1.1, 1.5, 1.2]} />
                <meshStandardMaterial color="#E4D6BA" roughness={0.85} />
              </mesh>
              <mesh position={[0, 1.42, 0]} rotation={[0, 0, Math.PI / 4]} castShadow>
                <boxGeometry args={[0.9, 0.9, 1.25]} />
                <meshStandardMaterial color={zinc} metalness={0.45} roughness={0.5} />
              </mesh>
              <mesh position={[0, 0.45, 0.61]}>
                <planeGeometry args={[0.7, 1.05]} />
                <meshStandardMaterial color={night && (c + seed) % 3 === 0 ? "#FFB860" : "#3A4A5A"} emissive={night && (c + seed) % 3 === 0 ? "#FF9A40" : "#000000"} emissiveIntensity={1.2} roughness={0.3} />
              </mesh>
            </group>
          );
        })}
        {chimneys.map(([x, z], i) => (
          <group key={i} position={[x, roofH, z]}>
            <mesh position={[0, 0.7, 0]} castShadow>
              <boxGeometry args={[1.8, 1.4, 0.7]} />
              <meshStandardMaterial color="#B87A5A" roughness={0.9} />
            </mesh>
            {[-0.6, -0.2, 0.2, 0.6].map((cx) => (
              <mesh key={cx} position={[cx, 1.6, 0]} castShadow>
                <cylinderGeometry args={[0.11, 0.14, 0.45, 8]} />
                <meshStandardMaterial color="#C8603A" roughness={0.8} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {awnings.map((i) => (
        <Awning key={i} p={[((i + 0.5) / names.length - 0.5) * w, GROUND - 0.9, 0.05]} w={w / names.length - 1} a={i % 2 ? "#1E5A3A" : "#B8282E"} />
      ))}
    </group>
  );
};

/* ------------------------------ street parts ----------------------------- */
export const useCobbles = (rx: number, ry: number, wet = false) => {
  const t = useCanvasTexture(512, 512, (ctx) => {
    const r = rng(41);
    ctx.fillStyle = "#3A3632";
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16, h = 512 / rows;
    for (let j = 0; j < rows; j++) {
      const off = (j % 2) * 16;
      for (let x = -32 + off; x < 512; x += 32) {
        const v = 70 + r() * 50;
        ctx.fillStyle = `rgb(${v + 12},${v + 6},${v})`;
        ctx.beginPath();
        ctx.roundRect(x + 2, j * h + 2, 28, h - 4, 7);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${wet ? 0.18 : 0.08})`;
        ctx.fillRect(x + 6, j * h + 5, 14, 3);
      }
    }
  }, [wet]);
  return useRepeat(t, rx, ry);
};

const useSlabs = (rx: number, ry: number) => {
  const t = useCanvasTexture(256, 256, (ctx) => {
    const r = rng(9);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const v = 150 + r() * 25;
        ctx.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        ctx.fillRect(i * 64, j * 64, 64, 64);
        ctx.fillStyle = "rgba(60,55,50,0.6)";
        ctx.fillRect(i * 64, j * 64, 64, 2);
        ctx.fillRect(i * 64, j * 64, 2, 64);
      }
  }, []);
  return useRepeat(t, rx, ry);
};

/** Cast-iron Paris candelabrum lamp. */
export const Lamp: React.FC<{ p: V3; on?: boolean; light?: boolean }> = ({ p, on = false, light = false }) => {
  const iron = "#1C2622";
  return (
    <group position={p}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.24, 0.7, 10]} />
        <meshStandardMaterial color={iron} metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, 2.2, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.09, 3.2, 8]} />
        <meshStandardMaterial color={iron} metalness={0.6} roughness={0.45} />
      </mesh>
      {[0.9, 2.0].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[0.1, 0.025, 6, 14]} />
          <meshStandardMaterial color="#B8963E" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <group position={[0, 4.05, 0]}>
        <mesh position={[0, -0.18, 0]}>
          <cylinderGeometry args={[0.08, 0.05, 0.2, 8]} />
          <meshStandardMaterial color={iron} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.24, 0.15, 0.55, 6]} />
          <meshStandardMaterial color={on ? "#FFE2A8" : "#C8D2D8"} emissive={on ? "#FFB860" : "#000000"} emissiveIntensity={on ? 2.6 : 0} transparent opacity={on ? 1 : 0.55} roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.36, 0]} castShadow>
          <coneGeometry args={[0.32, 0.25, 6]} />
          <meshStandardMaterial color={iron} metalness={0.6} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.55, 0]}>
          <sphereGeometry args={[0.05, 8, 6]} />
          <meshStandardMaterial color="#B8963E" metalness={0.8} roughness={0.3} />
        </mesh>
        {on && light ? <pointLight color="#FFB060" intensity={9} distance={11} decay={1.6} /> : null}
      </group>
    </group>
  );
};

/** Green Morris column with theatre posters. */
export const MorrisColumn: React.FC<{ p: V3 }> = ({ p }) => {
  const posters = useCanvasTexture(1024, 256, (ctx) => {
    const items = [["EXPOSITION", "ARTS DÉCORATIFS", "1925", "#E2B23C", "#1E2A4A"], ["MOULIN", "ROUGE", "CE SOIR", "#F4F0E6", "#B8282E"], ["THÉÂTRE", "DES CHAMPS", "ÉLYSÉES", "#1E2A2A", "#E8D8B0"], ["CIRQUE", "MEDRANO", "", "#F2C94C", "#2E4A8A"]];
    items.forEach(([a, b, c, fg, bg], i) => {
      ctx.fillStyle = bg;
      ctx.fillRect(i * 256 + 6, 6, 244, 244);
      ctx.fillStyle = fg;
      ctx.textAlign = "center";
      ctx.font = "bold 38px Georgia, serif";
      ctx.fillText(a, i * 256 + 128, 70);
      ctx.font = "bold 30px Georgia, serif";
      ctx.fillText(b, i * 256 + 128, 130);
      ctx.font = "bold 46px Georgia, serif";
      ctx.fillText(c, i * 256 + 128, 200);
    });
  }, []);
  return (
    <group position={p}>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.72, 0.78, 0.5, 20]} />
        <meshStandardMaterial color="#1E3A2A" roughness={0.6} />
      </mesh>
      <mesh position={[0, 2.0, 0]} castShadow>
        <cylinderGeometry args={[0.64, 0.64, 3.0, 24, 1, true]} />
        <meshStandardMaterial map={posters} roughness={0.8} />
      </mesh>
      <mesh position={[0, 3.62, 0]} castShadow>
        <cylinderGeometry args={[0.8, 0.7, 0.28, 20]} />
        <meshStandardMaterial color="#1E3A2A" roughness={0.6} />
      </mesh>
      <mesh position={[0, 4.0, 0]} castShadow>
        <sphereGeometry args={[0.62, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#1E3A2A" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 4.75, 0]}>
        <coneGeometry args={[0.1, 0.4, 8]} />
        <meshStandardMaterial color="#B8963E" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
};

export const BistroTable: React.FC<{ p: V3; glass?: boolean }> = ({ p, glass = true }) => (
  <group position={p}>
    <mesh position={[0, 0.74, 0]} castShadow>
      <cylinderGeometry args={[0.32, 0.32, 0.03, 20]} />
      <meshStandardMaterial color="#EDEAE2" roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.37, 0]}>
      <cylinderGeometry args={[0.025, 0.025, 0.74, 6]} />
      <meshStandardMaterial color="#1C1C1C" metalness={0.6} />
    </mesh>
    <mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[0.2, 0.22, 0.04, 12]} />
      <meshStandardMaterial color="#1C1C1C" metalness={0.6} />
    </mesh>
    {glass ? (
      <>
        <mesh position={[0.1, 0.82, 0.05]}>
          <cylinderGeometry args={[0.035, 0.03, 0.13, 10]} />
          <meshStandardMaterial color="#E8D8B0" transparent opacity={0.6} roughness={0.1} />
        </mesh>
        <mesh position={[-0.08, 0.77, -0.06]}>
          <cylinderGeometry args={[0.07, 0.05, 0.03, 12]} />
          <meshStandardMaterial color="#F4F0E6" roughness={0.3} />
        </mesh>
        <mesh position={[-0.08, 0.8, -0.06]}>
          <cylinderGeometry args={[0.035, 0.03, 0.06, 10]} />
          <meshStandardMaterial color="#5A3420" roughness={0.3} />
        </mesh>
      </>
    ) : null}
  </group>
);

export const BistroChair: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.46, 0]} castShadow>
      <cylinderGeometry args={[0.2, 0.2, 0.04, 14]} />
      <meshStandardMaterial color="#B8925A" roughness={0.8} />
    </mesh>
    {[[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.23, z]}>
        <cylinderGeometry args={[0.015, 0.015, 0.46, 5]} />
        <meshStandardMaterial color="#2A1E16" />
      </mesh>
    ))}
    <mesh position={[0, 0.72, -0.17]} rotation={[0.15, 0, 0]} castShadow>
      <torusGeometry args={[0.17, 0.025, 6, 16, Math.PI]} />
      <meshStandardMaterial color="#2A1E16" />
    </mesh>
    <mesh position={[0, 0.66, -0.18]} rotation={[0.15, 0, 0]}>
      <boxGeometry args={[0.3, 0.12, 0.02]} />
      <meshStandardMaterial color="#B8925A" roughness={0.8} />
    </mesh>
  </group>
);

/** Plane tree with a mottled trunk. */
export const PlaneTree: React.FC<{ p: V3; s?: number; seed?: number; autumn?: boolean }> = ({ p, s = 1, seed = 1, autumn = false }) => {
  const blobs = useMemo(() => {
    const r = rng(seed * 13 + 5);
    return Array.from({ length: 16 }, () => [(r() - 0.5) * 3.4, 5.0 + r() * 2.8, (r() - 0.5) * 3.4, 0.6 + r() * 0.55, r()] as const);
  }, [seed]);
  const cols = autumn ? ["#A8862E", "#9A6A2A", "#B8963A", "#7A6A30", "#6E7A36"] : ["#5E7E3A", "#4E6E30", "#6E8E44", "#557536"];
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 2.6, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 5.2, 10]} />
        <meshStandardMaterial color="#9A8E78" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.75, 16]} />
        <meshStandardMaterial color="#2A2420" metalness={0.5} roughness={0.6} />
      </mesh>
      {blobs.map(([x, y, z, r, k], i) => (
        <mesh key={i} position={[x, y, z]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
          <meshStandardMaterial color={cols[Math.floor(k * cols.length)]} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** Street along -z: road between two rows of Haussmann blocks; sidewalks at y = 0.15. */
export const SIDEWALK_Y = 0.15;
export const Street: React.FC<{ half?: number; len?: number; z0?: number; night?: boolean; wet?: boolean; cafe?: boolean; police?: boolean; lampsOn?: boolean; seed?: number }> = ({
  half = 9,
  len = 120,
  z0 = 14,
  night = false,
  wet = false,
  cafe = true,
  police = false,
  lampsOn = false,
  seed = 1,
}) => {
  const cob = useCobbles((half * 2 - 7) / 1.4, len / 1.4, wet);
  const slab = useSlabs(3.5 / 1.2, len / 1.2);
  const frame = useCurrentFrame();
  const blocks = useMemo(() => {
    const r = rng(seed * 7 + 1);
    const L: { z: number; w: number; floors: number; seed: number }[] = [];
    const R: { z: number; w: number; floors: number; seed: number }[] = [];
    for (const side of [L, R]) {
      let z = z0;
      let k = side === L ? 0 : 50;
      while (z > z0 - len) {
        const w = 13 + Math.round(r() * 5);
        side.push({ z: z - w / 2, w, floors: r() < 0.3 ? 6 : 5, seed: seed * 10 + k++ });
        z -= w + 0.05;
      }
    }
    return { L, R };
  }, [seed, z0, len]);
  const roadW = half * 2 - 7;
  return (
    <group>
      {/* road and gutters */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, z0 - len / 2]} receiveShadow>
        <planeGeometry args={[roadW, len]} />
        <meshStandardMaterial map={cob} roughness={wet ? 0.35 : 0.85} metalness={wet ? 0.25 : 0} bumpMap={cob} bumpScale={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[s * (roadW / 2 + 1.75), SIDEWALK_Y, z0 - len / 2]} receiveShadow>
            <planeGeometry args={[3.5, len]} />
            <meshStandardMaterial map={slab} roughness={wet ? 0.4 : 0.9} />
          </mesh>
          <mesh position={[s * (roadW / 2 + 0.06), SIDEWALK_Y / 2, z0 - len / 2]} receiveShadow castShadow>
            <boxGeometry args={[0.18, SIDEWALK_Y, len]} />
            <meshStandardMaterial color="#8E8A84" roughness={0.8} />
          </mesh>
        </group>
      ))}
      {blocks.L.map((b, i) => (
        <Haussmann key={`l${i}`} p={[-half, SIDEWALK_Y, b.z]} ry={Math.PI / 2} w={b.w} floors={b.floors} seed={b.seed} night={night} awnings={i === 1 ? [0] : i === 3 ? [1] : []}
          shops={police && i === 0 ? ["COMMISSARIAT", "DE POLICE"] : undefined} />
      ))}
      {blocks.R.map((b, i) => (
        <Haussmann key={`r${i}`} p={[half, SIDEWALK_Y, b.z]} ry={-Math.PI / 2} w={b.w} floors={b.floors} seed={b.seed} night={night}
          shops={cafe && i === 0 ? ["CAFÉ DE LA TOUR", "TABAC"] : undefined} awnings={cafe && i === 0 ? [0] : i === 2 ? [1] : []} />
      ))}
      {/* lamps and plane trees along the kerbs */}
      {Array.from({ length: Math.floor(len / 12) }).map((_, i) => {
        const z = z0 - 4 - i * 12;
        return (
          <group key={i}>
            <Lamp p={[-(roadW / 2 + 0.5), SIDEWALK_Y, z]} on={lampsOn} light={lampsOn && i < 3} />
            <Lamp p={[roadW / 2 + 0.5, SIDEWALK_Y, z - 6]} on={lampsOn} light={lampsOn && i < 3} />
            {i % 2 === 1 ? <PlaneTree p={[-(roadW / 2 + 1.0), SIDEWALK_Y, z - 6]} s={0.95} seed={i} autumn={!night} /> : null}
            {i % 2 === 0 && i > 1 ? <PlaneTree p={[roadW / 2 + 1.0, SIDEWALK_Y, z]} s={0.95} seed={i + 9} autumn={!night} /> : null}
          </group>
        );
      })}
      {/* drifting leaves */}
      {!night ? <Leaves frame={frame} /> : null}
    </group>
  );
};

const Leaves: React.FC<{ frame: number }> = ({ frame }) => {
  const items = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 40 }, () => [(r() - 0.5) * 14, r() * 6, 2 - r() * 30, r() * 6.28, 0.5 + r()] as const);
  }, []);
  return (
    <>
      {items.map(([x, y, z, ph, sp], i) => {
        const t = frame / 30;
        const yy = ((y - t * 0.5 * sp) % 6 + 6) % 6;
        return (
          <mesh key={i} position={[x + Math.sin(t * sp + ph) * 0.6, yy + 0.1, z]} rotation={[t * sp + ph, ph, t]}>
            <planeGeometry args={[0.12, 0.09]} />
            <meshStandardMaterial color={i % 3 ? "#C8862E" : "#A85A22"} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </>
  );
};
