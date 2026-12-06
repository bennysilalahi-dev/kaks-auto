import React, { useMemo } from "react";
import * as THREE from "three";
import { rng, useCanvasTexture, V3 } from "../three/common";

/* ======================================================================== *
 *  The Bronze Age kit from the Lötschen Pass, modelled for close-ups.       *
 *  - elm self bow: D-section stave, tapering limbs, self-nocks, leather grip *
 *  - arrows: viburnum shaft, knapped barbed-and-tanged flint point, birch-   *
 *    tar and sinew binding, three spiral-set feathers with barbs, a nock     *
 *  - the wood-chip box (Spanschachtel) with real wall thickness, the bast-   *
 *    stitched overlap seam, an inset base and a rimmed lid; flour inside     *
 *  - cow-horn flask with growth rings and a wooden stopper; leather strips   *
 *  - the bronze neck ring with hammer marks and green patina                 *
 * ======================================================================== */

const grain = (base: string, seed: number, w = 64, h = 512, lines = 90) =>
  (ctx: CanvasRenderingContext2D) => {
    const r = rng(seed);
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < lines; i++) {
      const x = r() * w;
      ctx.strokeStyle = `rgba(${r() < 0.5 ? "40,24,10" : "255,230,190"},${0.08 + r() * 0.18})`;
      ctx.lineWidth = 0.6 + r() * 1.4;
      ctx.beginPath(); ctx.moveTo(x, 0);
      for (let y = 0; y <= h; y += 32) ctx.lineTo(x + Math.sin(y * 0.02 + i) * 1.5 + (r() - 0.5), y);
      ctx.stroke();
    }
    for (let k = 0; k < 3; k++) { const y = r() * h, x = r() * w; ctx.fillStyle = "rgba(50,30,14,0.45)"; ctx.beginPath(); ctx.ellipse(x, y, 2 + r() * 2, 5 + r() * 5, 0, 0, Math.PI * 2); ctx.fill(); }
  };

/* ---------------------------------- bow ---------------------------------- */
export const Bow: React.FC<{ p: V3; r?: V3; s?: number; strung?: boolean }> = ({ p, r = [0, 0, 0], s = 1, strung = true }) => {
  const wood = useCanvasTexture(64, 512, grain("#A8784A", 3), []);
  const leather = useCanvasTexture(64, 64, (ctx) => {
    ctx.fillStyle = "#5A3A22"; ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = "rgba(20,10,4,0.7)"; ctx.lineWidth = 2;
    for (let y = -64; y < 128; y += 9) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(64, y + 20); ctx.stroke(); }
  }, []);
  const { stave, str } = useMemo(() => {
    const L = 1.6, NR = 80, NS = 18;
    const bend = (t: number) => (strung ? -0.075 : -0.02) * (1 - 4 * t * t);
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NR; i++) {
      const t = i / NR - 0.5, a = Math.abs(t) * 2;
      const wdt = 0.017 * (1 - 0.62 * Math.pow(a, 1.4)) + (a < 0.12 ? 0.002 : 0);
      const thk = 0.012 * (1 - 0.5 * Math.pow(a, 1.2));
      const nock = a > 0.96 ? 0.75 : 1;
      for (let j = 0; j <= NS; j++) {
        const th = (j / NS) * Math.PI * 2;
        const c = Math.cos(th);
        const x = bend(t) + thk * (c > 0 ? c * 0.55 : c) * nock; // flat back (+x), rounded belly (-x)
        pos.push(x, t * L, wdt * Math.sin(th) * nock);
        uv.push(j / NS, i / NR);
      }
    }
    for (let i = 0; i < NR; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const sg = new THREE.CylinderGeometry(0.0018, 0.0018, L * 0.985, 5);
    return { stave: g, str: sg };
  }, [strung]);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={stave} castShadow receiveShadow>
        <meshStandardMaterial map={wood} roughness={0.55} />
      </mesh>
      <mesh position={[-0.004, 0, 0]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.13, 14]} />
        <meshStandardMaterial map={leather} roughness={0.8} />
      </mesh>
      {[-0.785, 0.785].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.0075, 0.0018, 6, 12]} />
          <meshStandardMaterial color="#D8C8A0" roughness={0.8} />
        </mesh>
      ))}
      {strung ? (
        <mesh geometry={str} position={[0.006, 0, 0]}>
          <meshStandardMaterial color="#D8C8A0" roughness={0.7} />
        </mesh>
      ) : null}
    </group>
  );
};

/* ---------------------------------- arrow ---------------------------------- */
const flintGeo = (seed: number) => {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0.046);
  sh.lineTo(0.0125, 0.008); sh.lineTo(0.0115, -0.006); sh.lineTo(0.007, 0.0); sh.lineTo(0.0035, -0.001);
  sh.lineTo(0.003, -0.012); sh.lineTo(-0.003, -0.012); sh.lineTo(-0.0035, -0.001); sh.lineTo(-0.007, 0.0);
  sh.lineTo(-0.0115, -0.006); sh.lineTo(-0.0125, 0.008); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0016, bevelSize: 0.0016, bevelSegments: 2, curveSegments: 4, steps: 1 });
  g.translate(0, 0, -0.0006);
  const p = g.attributes.position;
  const r = rng(seed);
  const sc = Array.from({ length: 9 }, () => [r() * 0.024 - 0.012, r() * 0.05 - 0.008]);
  for (let i = 0; i < p.count; i++) { // conchoidal flake scars
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let dmin = 1; for (const [cx, cy] of sc) dmin = Math.min(dmin, Math.hypot(x - cx, y - cy));
    p.setZ(i, z * (0.8 + 0.4 * Math.min(1, dmin / 0.01)));
  }
  g.computeVertexNormals();
  return g.toNonIndexed();
};
const featherGeo = () => {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0); sh.quadraticCurveTo(0.022, 0.012, 0.02, 0.06); sh.quadraticCurveTo(0.017, 0.1, 0.003, 0.115); sh.lineTo(0, 0.115); sh.closePath();
  const g = new THREE.ShapeGeometry(sh, 8);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { uv.setXY(i, p.getX(i) / 0.022, p.getY(i) / 0.115); p.setZ(i, Math.sin((p.getX(i) / 0.022) * Math.PI) * 0.002); }
  g.computeVertexNormals();
  return g;
};
export const Arrow: React.FC<{ p: V3; r?: V3; s?: number; seed?: number }> = ({ p, r = [0, 0, 0], s = 1, seed = 1 }) => {
  const shaft = useCanvasTexture(32, 512, grain("#BC9A66", 9 + seed, 32, 512, 40), [seed]);
  const vane = useCanvasTexture(64, 256, (ctx) => {
    const g = rng(4);
    ctx.clearRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 2) {
      const v = 70 + g() * 40 + (y > 120 && y < 150 ? 90 : 0);
      ctx.strokeStyle = `rgba(${v + 20},${v + 8},${v - 6},1)`; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, 256 - y); ctx.lineTo(64, 256 - y - 18 - g() * 4); ctx.stroke();
    }
    ctx.fillStyle = "#EDE2C8"; ctx.fillRect(0, 0, 3, 256);
  }, []);
  const { flint, feather } = useMemo(() => ({ flint: flintGeo(seed), feather: featherGeo() }), [seed]);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh castShadow>
        <cylinderGeometry args={[0.004, 0.0046, 0.8, 8]} />
        <meshStandardMaterial map={shaft} roughness={0.55} />
      </mesh>
      <mesh geometry={flint} position={[0, 0.392, 0]} castShadow>
        <meshStandardMaterial color="#6A5A4C" roughness={0.22} metalness={0.05} flatShading />
      </mesh>
      {Array.from({ length: 7 }).map((_, k) => (
        <mesh key={k} position={[0, 0.372 + k * 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.0052, 0.0013, 5, 12]} />
          <meshStandardMaterial color={k % 2 ? "#2A1E14" : "#3E2C1C"} roughness={0.5} />
        </mesh>
      ))}
      {[0, 1, 2].map((k) => (
        <group key={k} rotation={[0, (k * 2 * Math.PI) / 3, 0]}>
          <mesh geometry={feather} position={[0.004, -0.37, 0]} rotation={[0, 0, 0.02]}>
            <meshStandardMaterial map={vane} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={0.85} color={k === 0 ? "#F0E8D8" : "#FFFFFF"} />
          </mesh>
          {[-0.372, -0.258].map((y) => (
            <mesh key={y} position={[0.0045, y, 0]}>
              <sphereGeometry args={[0.0022, 6, 4]} />
              <meshStandardMaterial color="#2A1E14" />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, -0.402, 0]}>
        <cylinderGeometry args={[0.005, 0.004, 0.008, 8]} />
        <meshStandardMaterial color="#3A2A1C" roughness={0.6} />
      </mesh>
    </group>
  );
};

/* ------------------------------- the chip box ------------------------------- */
export const ChipBox: React.FC<{ p: V3; r?: V3; s?: number; open?: number; flour?: number }> = ({ p, r = [0, 0, 0], s = 1, open = 0, flour = 1 }) => {
  const wall = useCanvasTexture(512, 64, (ctx) => {
    const g = rng(8);
    ctx.fillStyle = "#C49A68"; ctx.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 70; i++) { ctx.strokeStyle = `rgba(${g() < 0.6 ? "100,66,34" : "240,210,160"},${0.12 + g() * 0.2})`; ctx.lineWidth = 0.7 + g(); const y = g() * 64; ctx.beginPath(); ctx.moveTo(0, y); for (let x = 0; x <= 512; x += 64) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 2); ctx.stroke(); }
    const gr = ctx.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "rgba(60,36,16,0.25)"); gr.addColorStop(0.2, "rgba(0,0,0,0)"); gr.addColorStop(0.85, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(60,36,16,0.3)");
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = "rgba(70,44,20,0.5)"; ctx.fillRect(430, 0, 2, 64);
  }, []);
  const flourTex = useCanvasTexture(128, 128, (ctx) => {
    const g = rng(19);
    ctx.clearRect(0, 0, 128, 128);
    const full = flour > 0.3;
    for (let i = 0; i < (full ? 500 : 110); i++) {
      const a = g() * Math.PI * 2, d = Math.sqrt(g()) * (full ? 62 : 48), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, rr = 2 + g() * (full ? 9 : 5);
      const gr = ctx.createRadialGradient(x, y, 0.5, x, y, rr);
      gr.addColorStop(0, "rgba(246,238,220,0.95)"); gr.addColorStop(1, "rgba(246,238,220,0)");
      ctx.fillStyle = gr; ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
  }, [flour > 0.3]);
  const geo = useMemo(() => {
    const R = 0.09, T = 0.0035, H = 0.09;
    const wallG = new THREE.LatheGeometry([new THREE.Vector2(R - T, 0.004), new THREE.Vector2(R, 0.0), new THREE.Vector2(R, H), new THREE.Vector2(R - T * 0.6, H + 0.002), new THREE.Vector2(R - T, H - 0.002), new THREE.Vector2(R - T, 0.004)], 48);
    const lidG = new THREE.LatheGeometry([new THREE.Vector2(R + 0.0005, -0.026), new THREE.Vector2(R + 0.0045, -0.026), new THREE.Vector2(R + 0.0045, 0.0), new THREE.Vector2(0.0, 0.004)], 48);
    return { wallG, lidG };
  }, []);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={geo.wallG} castShadow receiveShadow>
        <meshStandardMaterial map={wall} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.004, 0]}>
        <cylinderGeometry args={[0.0868, 0.0868, 0.004, 40]} />
        <meshStandardMaterial color="#A88052" roughness={0.8} />
      </mesh>
      {/* overlap flap with bast stitching */}
      <group rotation={[0, 0.9, 0]}>
        <mesh position={[0, 0.045, 0.0915]}>
          <boxGeometry args={[0.035, 0.088, 0.002]} />
          <meshStandardMaterial map={wall} roughness={0.7} />
        </mesh>
        {Array.from({ length: 8 }).map((_, k) => (
          <mesh key={k} position={[(k % 2 ? 1 : -1) * 0.006, 0.01 + k * 0.0105, 0.0928]} rotation={[0, 0, (k % 2 ? 1 : -1) * 0.6]}>
            <boxGeometry args={[0.012, 0.0022, 0.0015]} />
            <meshStandardMaterial color="#6A4A28" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {flour > 0 ? (
        <mesh position={[0, 0.008 + 0.06 * flour, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.086, 32]} />
          <meshStandardMaterial map={flourTex} transparent alphaTest={0.05} color={flour > 0.3 ? "#F2E8D2" : "#DCCDAA"} roughness={1} />
        </mesh>
      ) : null}
      <group position={[open * 0.17, 0.092 + open * 0.06, open * 0.02]} rotation={[0.1 * open, 0, -open * 0.7]}>
        <mesh geometry={geo.lidG} castShadow>
          <meshStandardMaterial map={wall} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

/* -------------------------------- horn flask -------------------------------- */
export const HornFlask: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => {
  const geo = useMemo(() => {
    const N = 40, NS = 16;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const cx = Math.sin(t * 1.5) * 0.11, cy = t * 0.22 - Math.pow(t, 2) * 0.03;
      const rad = (0.034 * (1 - t) + 0.006) * (1 + 0.04 * Math.max(0, Math.sin(t * 60)) * (1 - t));
      const ang = Math.atan2(0.22 - 0.06 * t, Math.cos(t * 1.5) * 0.165);
      for (let j = 0; j <= NS; j++) {
        const th = (j / NS) * Math.PI * 2;
        pos.push(cx + Math.cos(th) * rad * Math.sin(ang), cy - Math.cos(th) * rad * Math.cos(ang), Math.sin(th) * rad);
        uv.push(j / NS, t);
      }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < NS; j++) { const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  const tex = useCanvasTexture(64, 256, (ctx) => {
    const gr = ctx.createLinearGradient(0, 256, 0, 0);
    gr.addColorStop(0, "#E8DCC0"); gr.addColorStop(0.65, "#C8A878"); gr.addColorStop(1, "#3A2A1E");
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 256);
    const g = rng(2);
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(90,70,40,${0.1 + g() * 0.15})`; ctx.lineWidth = 1; const x = g() * 64; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + (g() - 0.5) * 6, 256); ctx.stroke(); }
    for (let y = 200; y < 256; y += 5) { ctx.fillStyle = "rgba(120,96,60,0.25)"; ctx.fillRect(0, y, 64, 1.5); }
  }, []);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial map={tex} roughness={0.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.03, 0.033, 0.02, 16]} />
        <meshStandardMaterial color="#7A5634" roughness={0.7} />
      </mesh>
      <mesh position={[0.05, 0.08, 0]} rotation={[Math.PI / 2, 0, 0.6]}>
        <torusGeometry args={[0.07, 0.0025, 6, 24, Math.PI * 1.2]} />
        <meshStandardMaterial color="#4A3020" roughness={0.8} />
      </mesh>
    </group>
  );
};

/* ------------------------------- leather strips ------------------------------- */
export const LeatherStrips: React.FC<{ p: V3; r?: V3; s?: number }> = ({ p, r = [0, 0, 0], s = 1 }) => {
  const tex = useCanvasTexture(256, 32, (ctx) => {
    const g = rng(5);
    ctx.fillStyle = "#6A4A2E"; ctx.fillRect(0, 0, 256, 32);
    for (let i = 0; i < 600; i++) { ctx.fillStyle = `rgba(${g() < 0.5 ? "30,18,8" : "160,120,80"},${0.1 + g() * 0.15})`; ctx.fillRect(g() * 256, g() * 32, 2, 1); }
    ctx.fillStyle = "rgba(20,10,4,0.6)"; for (let x = 8; x < 256; x += 14) { ctx.beginPath(); ctx.arc(x, 16, 1.6, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = "rgba(30,18,8,0.5)"; ctx.fillRect(0, 0, 256, 3); ctx.fillRect(0, 29, 256, 3);
  }, []);
  const geos = useMemo(() => [0, 1, 2].map((k) => {
    const g = new THREE.BoxGeometry(0.5, 0.004, 0.035, 40, 1, 1);
    const pa = g.attributes.position;
    for (let i = 0; i < pa.count; i++) { const x = pa.getX(i); pa.setY(i, pa.getY(i) + Math.sin(x * 9 + k) * 0.012 + Math.max(0, Math.sin(x * 14 + k * 3)) * 0.01); pa.setZ(i, pa.getZ(i) + Math.sin(x * 4 + k * 2) * 0.025); }
    g.computeVertexNormals();
    return g;
  }), []);
  return (
    <group position={p} rotation={r} scale={s}>
      {geos.map((g, k) => (
        <mesh key={k} geometry={g} position={[0, k * 0.005, k * 0.045]} rotation={[0, k * 0.3, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={tex} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

/* -------------------------------- neck ring -------------------------------- */
export const NeckRing: React.FC<{ p: V3; r?: V3; s?: number; patina?: number; glint?: number }> = ({ p, r = [0, 0, 0], s = 1, patina = 0.25, glint = 0 }) => {
  const tex = useCanvasTexture(256, 32, (ctx) => {
    const g = rng(12);
    ctx.fillStyle = "#C8923E"; ctx.fillRect(0, 0, 256, 32);
    for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(${g() < 0.5 ? "90,60,20" : "255,220,150"},${0.1 + g() * 0.2})`; ctx.beginPath(); ctx.ellipse(g() * 256, g() * 32, 2 + g() * 3, 1 + g() * 2, 0, 0, Math.PI * 2); ctx.fill(); }
    for (let i = 0; i < 40 * patina * 4; i++) { ctx.fillStyle = `rgba(80,140,110,${0.3 + g() * 0.5})`; ctx.beginPath(); ctx.arc(g() * 256, g() * 32, 1 + g() * 4, 0, Math.PI * 2); ctx.fill(); }
  }, [patina]);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh rotation={[Math.PI / 2, 0, 0.18]} castShadow>
        <torusGeometry args={[0.065, 0.0042, 12, 96, Math.PI * 2 - 0.36]} />
        <meshStandardMaterial map={tex} bumpMap={tex} bumpScale={0.6} metalness={0.9} roughness={0.3} emissive="#FFB040" emissiveIntensity={glint * 0.6} />
      </mesh>
      {[0.18, -0.18].map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.069, 0, Math.sin(a) * 0.069]} rotation={[0, -a + Math.PI / 2, 0]}>
          <torusGeometry args={[0.008, 0.0028, 8, 18]} />
          <meshStandardMaterial map={tex} metalness={0.9} roughness={0.3} emissive="#FFB040" emissiveIntensity={glint * 0.6} />
        </mesh>
      ))}
    </group>
  );
};
