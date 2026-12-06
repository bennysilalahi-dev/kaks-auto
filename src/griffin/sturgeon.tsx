import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { rng, useCanvasTexture, V3 } from "../three/common";
import { Beam } from "../mail/look";
import { Carrack } from "./carrack";
import { Barrel } from "./sets";

/* ======================================================================== *
 *  A real Baltic (Atlantic) sturgeon, Acipenser oxyrinchus: long shovel      *
 *  snout with four barbels in front of a ventral mouth, five rows of bony    *
 *  scutes (dorsal, two lateral, two ventral), pentagonal body, flat belly,   *
 *  dorsal and anal fins set far back and a heterocercal tail whose upper     *
 *  lobe carries the spine.  Model length 2.0 (x: tail -1 .. snout +1).        *
 * ======================================================================== */

const X0 = -0.76, X1 = 1.0;
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** half-width (z) and half-height (y) of the body at x: smooth (cosine) interpolation of measured stations */
const SX = [-0.76, -0.55, -0.4, -0.1, 0.25, 0.5, 0.64, 0.78, 0.9, 1.0];
const SA = [0.026, 0.05, 0.08, 0.118, 0.13, 0.121, 0.104, 0.066, 0.038, 0.004];
const SB = [0.032, 0.056, 0.084, 0.124, 0.132, 0.118, 0.088, 0.04, 0.021, 0.003];
const interp = (xs: number[], vs: number[], x: number) => {
  if (x <= xs[0]) return vs[0];
  for (let i = 0; i < xs.length - 1; i++) if (x <= xs[i + 1]) { const t = (x - xs[i]) / (xs[i + 1] - xs[i]); return vs[i] + ((vs[i + 1] - vs[i]) * (1 - Math.cos(Math.PI * t))) / 2; }
  return vs[vs.length - 1];
};
const sect = (x: number): [number, number] => [interp(SX, SA, x), interp(SX, SB, x)];
/** body axis height (the snout tips up slightly, the tail stalk lifts into the upper caudal lobe) */
const axisY = (x: number) => 0.025 * Math.pow(sm(0.8, 1.0, x), 2) + 0.03 * sm(-0.45, X0, x);
const ROWS = [Math.PI / 2, 0.42, Math.PI - 0.42, -0.85, Math.PI + 0.85]; // dorsal, lateral L/R, ventral L/R
/** pentagonal modulation: low ridges along the scute rows, a flattened belly */
const shape = (th: number) => {
  let m = 1;
  for (const r of ROWS) { const d = Math.atan2(Math.sin(th - r), Math.cos(th - r)); m += 0.07 * Math.exp(-((d / 0.28) ** 2)); }
  return m;
};
const surf = (x: number, th: number, bend: number): V3 => {
  const [a, b] = sect(x);
  const m = shape(th);
  let y = b * Math.sin(th) * m;
  if (Math.sin(th) < -0.55) y = Math.max(y, -b * 0.78);
  return [x, axisY(x) + y, a * Math.cos(th) * m + bend * x * x];
};

const buildBody = (bend: number) => {
  const NX = 70, NT = 32;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= NX; i++) {
    const x = X0 + ((X1 - X0) * i) / NX;
    for (let j = 0; j <= NT; j++) {
      const th = (j / NT) * Math.PI * 2;
      pos.push(...surf(x, th, bend));
      uv.push((x - X0) / (X1 - X0), j / NT);
    }
  }
  const row = NT + 1;
  for (let i = 0; i < NX; i++) for (let j = 0; j < NT; j++) { const a = i * row + j, b = a + row; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const finGeo = (pts: [number, number][]) => {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), 6);
  const p = g.attributes.position, uv = g.attributes.uv;
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - x0) / (x1 - x0), (p.getY(i) - y0) / (y1 - y0));
  return g;
};

export const RealSturgeon: React.FC<{ s?: number; bend?: number; wet?: number }> = ({ s = 1, bend = 0.04, wet = 1 }) => {
  const body = useMemo(() => buildBody(bend), [bend]);
  const skin = useCanvasTexture(1024, 256, (ctx) => {
    const r = rng(14);
    for (let y = 0; y < 256; y++) {
      const th = (1 - y / 256) * Math.PI * 2; // v -> theta
      const up = Math.sin(th);
      const c = up > 0 ? [74 - 18 * up, 72 - 16 * up, 58 - 14 * up] : [118 + 98 * -up, 114 + 96 * -up, 98 + 92 * -up];
      ctx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
      ctx.fillRect(0, y, 1024, 1);
    }
    for (let i = 0; i < 9000; i++) { const y = r() * 256; const th = (1 - y / 256) * Math.PI * 2; if (Math.sin(th) < -0.4) continue; ctx.fillStyle = `rgba(${r() < 0.5 ? "30,28,20" : "150,146,120"},${0.08 + r() * 0.14})`; ctx.fillRect(r() * 1024, y, 1.5 + r() * 2, 1.5 + r() * 2); }
    for (let i = 0; i < 120; i++) { const y = 40 + r() * 100; ctx.fillStyle = `rgba(40,38,28,${0.1 + r() * 0.15})`; ctx.beginPath(); ctx.ellipse(r() * 900, y, 6 + r() * 16, 3 + r() * 6, 0, 0, Math.PI * 2); ctx.fill(); }
    // head shields and the gill-cover curve
    ctx.strokeStyle = "rgba(30,26,18,0.55)"; ctx.lineWidth = 3;
    for (const sd of [0.25, 0.75]) { ctx.beginPath(); ctx.moveTo(800, sd * 256 - 60); ctx.quadraticCurveTo(770, sd * 256, 800, sd * 256 + 60); ctx.stroke(); }
    ctx.strokeStyle = "rgba(160,150,120,0.25)"; ctx.lineWidth = 1;
    for (let x = 820; x < 1000; x += 14) { ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x + 6, 110); ctx.stroke(); }
  }, []);
  const finTex = useCanvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = "#4E4C3E"; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = "rgba(20,18,12,0.5)"; ctx.lineWidth = 1.2;
    for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.moveTo(0, i * 6); ctx.lineTo(128, i * 6 - 40); ctx.stroke(); }
    const g = ctx.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(160,150,130,0.35)"); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  }, []);
  const scutes = useMemo(() => {
    const out: { p: V3; q: THREE.Quaternion; sc: V3 }[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    const add = (row: number, x0: number, x1: number, n: number, size: number) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + ((x1 - x0) * i) / (n - 1);
        const p = surf(x, ROWS[row], bend);
        const c = surf(x, ROWS[row] + Math.PI, bend);
        const nrm = new THREE.Vector3(p[0] - (p[0] + c[0]) / 2, p[1] - (p[1] + c[1]) / 2, p[2] - (p[2] + c[2]) / 2).normalize();
        const k = size * (0.65 + 0.35 * Math.sin(Math.PI * ((x - X0) / (X1 - X0))));
        out.push({ p, q: new THREE.Quaternion().setFromUnitVectors(up, nrm), sc: [k * 1.5, k, k] });
      }
    };
    add(0, 0.6, -0.36, 12, 0.032);
    add(1, 0.56, -0.7, 30, 0.017);
    add(2, 0.56, -0.7, 30, 0.017);
    add(3, 0.45, -0.18, 10, 0.016);
    add(4, 0.45, -0.18, 10, 0.016);
    return out;
  }, [bend]);
  const scuteGeo = useMemo(() => { const g = new THREE.ConeGeometry(1, 1.4, 5); g.translate(0, 0.25, 0); return g; }, []);
  const fins = useMemo(() => ({
    caudal: finGeo([[-0.7, 0.05], [-0.84, 0.13], [-1.07, 0.27], [-1.01, 0.15], [-0.94, 0.03], [-0.97, -0.07], [-0.9, -0.11], [-0.82, -0.06], [-0.7, -0.02]]),
    dorsal: finGeo([[-0.42, 0], [-0.5, 0.11], [-0.58, 0.12], [-0.62, 0.05], [-0.66, 0]]),
    anal: finGeo([[-0.44, 0], [-0.52, -0.08], [-0.6, -0.08], [-0.63, 0]]),
    pect: finGeo([[0, 0], [-0.08, 0.03], [-0.24, 0.0], [-0.2, -0.06], [-0.04, -0.03]]),
    pelvic: finGeo([[0, 0], [-0.05, 0.02], [-0.13, 0.0], [-0.11, -0.04]]),
  }), []);
  const finMat = <meshStandardMaterial map={finTex} side={THREE.DoubleSide} roughness={0.5} transparent opacity={0.94} />;
  const bz = (x: number) => bend * x * x;
  return (
    <group scale={s}>
      <mesh geometry={body} castShadow receiveShadow>
        <meshStandardMaterial map={skin} roughness={0.45 - 0.2 * wet} metalness={0.05} />
      </mesh>
      {scutes.map(({ p, q, sc }, i) => (
        <mesh key={i} geometry={scuteGeo} position={p} quaternion={q} scale={sc} castShadow>
          <meshStandardMaterial color="#BDB49A" roughness={0.45} />
        </mesh>
      ))}
      <mesh geometry={fins.caudal} position={[0, axisY(-0.8) - 0.01, bz(-0.85)]}>{finMat}</mesh>
      <mesh geometry={fins.dorsal} position={[0, axisY(-0.5) + sect(-0.5)[1] * 0.92, bz(-0.5)]}>{finMat}</mesh>
      <mesh geometry={fins.anal} position={[0, axisY(-0.5) - sect(-0.5)[1] * 0.75, bz(-0.5)]}>{finMat}</mesh>
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh geometry={fins.pect} position={[0.5, axisY(0.5) - sect(0.5)[1] * 0.55, sd * sect(0.5)[0] * 0.9 + bz(0.5)]} rotation={[sd * -0.9, sd * -0.5, -0.25]}>{finMat}</mesh>
          <mesh geometry={fins.pelvic} position={[-0.22, axisY(-0.22) - sect(-0.22)[1] * 0.7, sd * sect(-0.22)[0] * 0.7 + bz(-0.22)]} rotation={[sd * -1.0, sd * -0.4, -0.2]}>{finMat}</mesh>
          {/* eye */}
          <mesh position={[0.74, axisY(0.74) + 0.035, sd * (sect(0.74)[0] * 0.82) + bz(0.74)]}>
            <sphereGeometry args={[0.011, 10, 8]} />
            <meshStandardMaterial color="#0C0C0A" roughness={0.1} metalness={0.3} />
          </mesh>
        </group>
      ))}
      {/* four barbels in front of the mouth, and the ventral, protrusible mouth */}
      {[-0.03, -0.011, 0.011, 0.03].map((z, i) => (
        <mesh key={i} position={[0.875, axisY(0.875) - 0.045, z + bz(0.875)]} rotation={[z * 4, 0, -0.25]}>
          <cylinderGeometry args={[0.0035, 0.002, 0.05, 5]} />
          <meshStandardMaterial color="#D8CCB4" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0.74, axisY(0.74) - sect(0.74)[1] * 0.8, bz(0.74)]} scale={[0.6, 0.35, 1]}>
        <sphereGeometry args={[0.04, 12, 8]} />
        <meshStandardMaterial color="#8A6A62" roughness={0.6} />
      </mesh>
    </group>
  );
};

/* ===================== the sinking (line 6) ====================== */
const useWaterTex = () =>
  useCanvasTexture(512, 512, (ctx) => {
    const r = rng(29);
    ctx.fillStyle = "#3E8A9A";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() * 512, rr = 10 + r() * 40;
      ctx.strokeStyle = `rgba(230,250,255,${0.12 + r() * 0.25})`; ctx.lineWidth = 1 + r() * 3;
      ctx.beginPath(); ctx.ellipse(x, y, rr, rr * (0.5 + r() * 0.5), r() * 3, 0, Math.PI * 2); ctx.stroke();
    }
  }, []);

/** One sinking moment of the Gribshunden seen from below: the burning hull settling above,
 *  light through the surface, and in front the barrel with the sturgeon sliding out of it,
 *  sinking with the timbers while air escapes in streams of bubbles. */
export const SinkingScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const k = frame / dur;
  const grad = useCanvasTexture(16, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "#9AD8DC"); g.addColorStop(0.35, "#2E7684"); g.addColorStop(0.7, "#0E3440"); g.addColorStop(1, "#04121A");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 16, 256);
  }, []);
  const water = useWaterTex();
  const glow = useCanvasTexture(128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.4, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  }, []);
  useMemo(() => { water.wrapS = water.wrapT = THREE.RepeatWrapping; water.repeat.set(10, 10); water.needsUpdate = true; }, [water]);
  water.offset.set(t * 0.02, t * 0.013);
  const wood = useCanvasTexture(256, 64, (ctx) => {
    const r = rng(3);
    ctx.fillStyle = "#5A3E26"; ctx.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 40; i++) { ctx.strokeStyle = `rgba(30,18,8,${0.2 + r() * 0.3})`; ctx.lineWidth = 1; const y = r() * 64; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(80, y + (r() - 0.5) * 6, 170, y + (r() - 0.5) * 6, 256, y + (r() - 0.5) * 4); ctx.stroke(); }
    ctx.fillStyle = "rgba(10,6,3,0.7)"; ctx.fillRect(0, 0, 40 + r() * 40, 64); // charred end
  }, []);
  // the barrel's path (terminal velocity ~0.75 m/s) and the sturgeon sliding out of its open end
  const by = -6.5 - 0.75 * t, bx = 0.3 * t;
  const slide = 0.85 + 0.75 * sm(0.0, 1.0, k);
  const bubbles = useMemo(() => { const r = rng(91); return Array.from({ length: 70 }, () => [r(), r(), r(), r()] as const); }, []);
  const debris = useMemo(() => { const r = rng(47); return Array.from({ length: 9 }, () => [(r() - 0.5) * 7, -3 - r() * 4, -2 - r() * 6, 0.4 + r() * 0.5, r() * 6, 1.2 + r() * 1.8] as const); }, []);
  const snow = useMemo(() => { const r = rng(5); return Array.from({ length: 160 }, () => [(r() - 0.5) * 16, -14 + r() * 12, -10 + r() * 16, r()] as const); }, []);
  return (
    <>
      <mesh>
        <sphereGeometry args={[90, 24, 16]} />
        <meshBasicMaterial map={grad} side={THREE.BackSide} fog={false} />
      </mesh>
      <fogExp2 attach="fog" args={["#1A5260", 0.045]} />
      <hemisphereLight args={["#A8E4E8", "#06161C", 1.6]} />
      <directionalLight position={[3, 30, 6]} intensity={2.4} color="#D8F6F2" />
      <pointLight position={[-3, -0.5, -12]} intensity={260 * (0.85 + 0.15 * Math.sin(frame * 0.8))} distance={40} decay={1.6} color="#FF9A4A" />
      <pointLight position={[1.5, -4.5, 4]} intensity={14} distance={10} color="#CFF4EE" />
      {/* the surface seen from below, lit by the fire */}
      <mesh position={[0, 0, -10]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[160, 160]} />
        <meshBasicMaterial map={water} color="#BFF2F4" side={THREE.DoubleSide} />
      </mesh>
      {[[-4, -9, 9], [0, -13, 7], [-8, -12, 6]].map(([x, z, sz], i) => (
        <sprite key={i} position={[x, -0.3, z]} scale={[sz * 2.4, sz, 1]}>
          <spriteMaterial map={glow} color="#FF8A3A" transparent opacity={0.5 + 0.15 * Math.sin(frame * 0.6 + i)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
      {[[-6, 0.25], [-1, 0.15], [4, 0.3], [8, 0.2]].map(([x, a], i) => (
        <Beam key={i} from={[x + Math.sin(t * 0.5 + i) * 0.4, -0.2, -6 + i]} dir={[a, -1, 0.15]} len={22} w={1.6} h={2.6} color="#CFF6F2" opacity={0.07} />
      ))}
      {/* the hull, burnt and broken, settling bow-down above */}
      <Carrack p={[-3.0, -3.0 - 0.6 * t, -11]} ry={0.65} s={0.55} sails={false} charred={1} sea={null} wake={false} broken pitch={-0.24 - 0.04 * t} roll={0.3} />
      {/* bubbles: streams from the hull and air escaping from the barrel */}
      {bubbles.map(([a, b, c, d], i) => {
        const fromBarrel = i < 26;
        const life = (t * (0.5 + d * 0.4) + a) % 1;
        const sz = (fromBarrel ? 0.015 + d * 0.04 : 0.04 + d * 0.11) * (1 + life * 0.6);
        const x0 = fromBarrel ? bx + (b - 0.5) * 0.4 : -3.5 + (b - 0.5) * 9;
        const y0 = fromBarrel ? by + 0.4 : -7 + c * 3;
        const z0 = fromBarrel ? 0.2 + (c - 0.5) * 0.4 : -10 + (c - 0.5) * 6;
        const rise = life * (fromBarrel ? 3.5 : 9);
        const vis = fromBarrel ? 1 - sm(0.5, 1.0, k) * 0.6 : 1;
        return (
          <mesh key={i} position={[x0 + Math.sin(life * 12 + i) * 0.08, y0 + rise, z0 + Math.cos(life * 10 + i) * 0.06]} scale={[sz, sz * 0.82, sz]}>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#E8FAFF" emissive="#9ADCE4" emissiveIntensity={0.35} transparent opacity={0.55 * vis * Math.min(1, life * 8)} roughness={0.05} metalness={0.2} depthWrite={false} />
          </mesh>
        );
      })}
      {/* timbers, a broken spar, a coil of rope and a sailor's cap drifting down */}
      {debris.map(([x, y, z, len, rot, sp], i) => (
        <mesh key={i} position={[x + Math.sin(t + i) * 0.2, y - t * (0.35 + 0.12 * (i % 3)), z]} rotation={[rot + t * 0.25 * sp, rot * 0.7 + t * 0.15, rot * 0.3]} castShadow>
          <boxGeometry args={[len * 2.4, 0.07, 0.24]} />
          <meshStandardMaterial map={wood} roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[2.6, -4.8 - t * 0.45, -3]} rotation={[0.6 + t * 0.2, 0.3, 1.1]}>
        <cylinderGeometry args={[0.07, 0.1, 3.4, 8]} />
        <meshStandardMaterial map={wood} roughness={0.9} />
      </mesh>
      <mesh position={[-1.8, -5.2 - t * 0.38, -1.2]} rotation={[1.2 + t * 0.3, 0.4, 0.2]}>
        <torusGeometry args={[0.28, 0.05, 8, 20]} />
        <meshStandardMaterial color="#9A7A50" roughness={0.95} />
      </mesh>
      <group position={[1.3 + Math.sin(t * 1.4) * 0.25, -4.4 - t * 0.22, 1.0]} rotation={[0.4 + Math.sin(t * 1.1) * 0.5, t * 0.6, 0.3]}>
        <mesh>
          <sphereGeometry args={[0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#8A2A2A" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* the barrel and the sturgeon */}
      <group position={[bx, by, 0]} rotation={[0.1 + t * 0.04, 0.41 + t * 0.05, -1.3 - t * 0.06]}>
        <Barrel p={[0, 0, 0]} s={1.6} open wood="#6A4A2E" iron="#2E2C2A" seed={21} />
        <group position={[0, slide, 0]} rotation={[0, 0.15, Math.PI / 2]}>
          <RealSturgeon s={0.75} bend={0.05} />
        </group>
      </group>
      {/* the lid, popped off */}
      <mesh position={[bx - 1.3 - t * 0.15, by + 1.1 - t * 0.12, -0.8]} rotation={[1.0 + t * 0.8, 0.3, 0.5 + t * 0.5]}>
        <cylinderGeometry args={[0.4, 0.4, 0.05, 24]} />
        <meshStandardMaterial map={wood} roughness={0.9} />
      </mesh>
      {/* marine snow */}
      {snow.map(([x, y, z, ph], i) => (
        <mesh key={i} position={[x + Math.sin(t * 0.3 + ph * 6) * 0.2, y - ((t * 0.08 + ph) % 1) * 0.6, z]}>
          <sphereGeometry args={[0.012 + ph * 0.012, 4, 3]} />
          <meshBasicMaterial color="#D8F0EA" transparent opacity={0.5} />
        </mesh>
      ))}
    </>
  );
};
