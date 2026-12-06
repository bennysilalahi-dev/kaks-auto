import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Dust, FONT, LabelCard, Lights, rng, useCanvasTexture, usePlanks, V3 } from "../three/common";
import { Ocean, Rain, Sky, Spray, Wall } from "../three/sea";

/* ------------------------- shared terrain helpers ------------------------ */

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

/** Static heightfield mesh, coloured by height and slope (low-poly look). */
const Terrain: React.FC<{
  size: number;
  seg: number;
  height: (x: number, z: number) => number;
  color: (h: number, slope: number, x: number, z: number) => THREE.Color;
  center?: V3;
  detail?: THREE.Texture;
  flat?: boolean;
}> = ({ size, seg, height, color, center = [0, 0, 0], detail, flat = true }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i) + center[0], pos.getZ(i) + center[2]));
    g.computeVertexNormals();
    const nrm = g.attributes.normal as THREE.BufferAttribute;
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const c = color(pos.getY(i), 1 - nrm.getY(i), pos.getX(i) + center[0], pos.getZ(i) + center[2]);
      col.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [size, seg, height, color, center]);
  return (
    <mesh geometry={geo} position={[center[0], 0, center[2]]} receiveShadow>
      <meshStandardMaterial vertexColors flatShading={flat} roughness={0.95} map={detail ?? null} />
    </mesh>
  );
};

/* ------------------------------ Scablands -------------------------------- */
// A coulee (canyon) runs along z; a horseshoe dry falls at z ≈ -20; giant current ripples downstream.
export const CANYON_X = (z: number) => 15 * Math.sin(z * 0.02);
export const UPPER_FLOOR = -26;
export const LOWER_FLOOR = -58;
const FALLS_Z = (dx: number) => -20 + 0.02 * dx * dx;

export const scabHeight = (x: number, z: number) => {
  const dx = x - CANYON_X(z);
  const plateau = 2.2 * vnoise(x * 0.03, z * 0.03) + 0.8 * vnoise(x * 0.12, z * 0.12);
  const inCanyon = smooth(31, 23, Math.abs(dx)); // steep basalt walls
  const lower = z > FALLS_Z(dx);
  const ripples = lower ? 4.2 * Math.pow(Math.max(0, Math.sin(z * 0.23 + dx * 0.02)), 1.4) : 0;
  const floor = (lower ? LOWER_FLOOR : UPPER_FLOOR) + ripples + 0.8 * vnoise(x * 0.2, z * 0.2);
  // terraced basalt ledges on the walls
  let h = plateau + (floor - plateau) * inCanyon;
  if (inCanyon > 0.05 && inCanyon < 0.95) h = Math.round(h / 4.5) * 4.5 * 0.5 + h * 0.5;
  return h;
};

const scabColor = (h: number, slope: number) => {
  const grass = new THREE.Color("#B39A62"), sage = new THREE.Color("#8C8E5C"), basalt = new THREE.Color("#4A3E38");
  const floorC = new THREE.Color("#A69A6A");
  const c = h < -20 ? floorC.clone() : grass.clone().lerp(sage, Math.min(1, Math.max(0, (h - 0.5) / 2)));
  return c.lerp(basalt, smooth(0.25, 0.55, slope));
};

/** Big erratic boulder, seeded shape. */
export const Boulder: React.FC<{ position: V3; size?: number; seed?: number }> = ({ position, size = 4, seed = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.DodecahedronGeometry(1, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      // jitter by position (not index) so shared corners move together and faces stay closed
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 0.82 + 0.3 * hash(Math.round(x * 50) + seed * 13, Math.round(y * 50) * 7 + Math.round(z * 50) * 3);
      p.setXYZ(i, x * k * 1.2, y * k * 0.85, z * k);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);
  return (
    <mesh geometry={geo} position={[position[0], position[1] + size * 0.6, position[2]]} scale={size} castShadow receiveShadow>
      <meshStandardMaterial color="#6B5E55" roughness={0.95} flatShading />
    </mesh>
  );
};

/** Tiled ground detail (dry grass, soil speckle, pebbles), multiplied over the terrain colours. */
const groundDetail = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d")!;
    const r = rng(2024);
    ctx.fillStyle = "#E4E0D6";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      const v = 150 + r() * 105;
      ctx.fillStyle = `rgb(${v},${v * 0.97},${v * 0.9})`;
      ctx.fillRect(r() * 512, r() * 512, 2, 2);
    }
    // dry grass blades
    for (let i = 0; i < 1400; i++) {
      const x = r() * 512, y = r() * 512, h = 4 + r() * 10, lean = (r() - 0.5) * 6;
      ctx.strokeStyle = r() > 0.5 ? "rgba(120,110,70,0.55)" : "rgba(250,240,200,0.5)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + lean, y - h);
      ctx.stroke();
    }
    // pebbles
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() * 512, s = 1.5 + r() * 3.5;
      ctx.fillStyle = "rgba(90,80,70,0.55)";
      ctx.beginPath();
      ctx.ellipse(x, y, s, s * 0.7, r() * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(255,250,235,0.5)";
      ctx.beginPath();
      ctx.ellipse(x - s * 0.3, y - s * 0.3, s * 0.4, s * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(64, 64);
    t.anisotropy = 8;
    return t;
  };
})();

/** Sagebrush and basalt rocks scattered over the plateau (instanced, seeded). */
const Sagebrush: React.FC = () => {
  const { bush, rock } = useMemo(() => {
    const r = rng(77);
    const bushG = new THREE.IcosahedronGeometry(1, 1);
    const bush = new THREE.InstancedMesh(bushG, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), 4200);
    const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: "#4E4640", roughness: 1, flatShading: true }), 700);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
    const cols = ["#6E7356", "#7F8463", "#5E634A", "#8C8B6C"].map((c) => new THREE.Color(c));
    const place = (mesh: THREE.InstancedMesh, n: number, isRock: boolean) => {
      let k = 0, tries = 0;
      while (k < n && tries < n * 6) {
        tries++;
        const x = -70 + r() * 190, z = -90 + r() * 210;
        const h = scabHeight(x, z);
        const slope = Math.abs(scabHeight(x + 1, z) - h) + Math.abs(scabHeight(x, z + 1) - h);
        if (h < -4 || slope > 0.6) continue;
        const w = isRock ? 0.15 + r() * 0.4 : 0.18 + r() * 0.42;
        pos.set(x, h + (isRock ? w * 0.25 : w * 0.35), z);
        q.setFromEuler(new THREE.Euler(isRock ? r() : 0, r() * 6.28, 0));
        s.set(w * (0.9 + r() * 0.3), w * (isRock ? 0.5 : 0.62), w * (0.9 + r() * 0.3));
        m.compose(pos, q, s);
        mesh.setMatrixAt(k, m);
        if (!isRock) mesh.setColorAt(k, cols[Math.floor(r() * cols.length)]);
        k++;
      }
      mesh.count = k;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    place(bush, 4200, false);
    place(rock, 700, true);
    bush.castShadow = true;
    rock.castShadow = true;
    rock.receiveShadow = true;
    return { bush, rock };
  }, []);
  return (
    <>
      <primitive object={bush} />
      <primitive object={rock} />
    </>
  );
};

export const Scablands: React.FC<{ flood?: Wall; dusk?: boolean; shadowAt?: V3; shadowSize?: number }> = ({ flood, dusk, shadowAt, shadowSize = 7 }) => (
  <>
    <Lights
      bg={dusk ? "#E2B48A" : "#E8D3AE"}
      fog={dusk ? ["#D9A882", 160, 520] : ["#E3D2B4", 200, 600]}
      sun={3.0}
      keyPos={[60, 35, -40]}
      keyColor="#FFD9A8"
      hemi={1.0}
      sky="#9FB8E0"
      ground="#5A4A3A"
      shadowAt={shadowAt}
      shadowSize={shadowSize}
    />
    <Sky top={dusk ? "#5A6E9A" : "#5E86B8"} horizon={dusk ? "#F0C08E" : "#EAD8B6"} glow="#FFE8C0" glowX={0.62} clouds={0.35} cloudColor="#FFFFFF" />
    <Terrain size={420} seg={260} height={scabHeight} color={scabColor} detail={groundDetail()} />
    <Sagebrush />
    <Boulder position={[52, scabHeight(52, 18), 18]} size={5} seed={3} />
    <Boulder position={[CANYON_X(30) + 6, scabHeight(CANYON_X(30) + 6, 30), 30]} size={4} seed={7} />
    <Boulder position={[-40, scabHeight(-40, -8), -8]} size={3.2} seed={11} />
    {flood ? (
      <>
        <Ocean deep="#3B3324" crest="#7C6A48" foam="#E8E0D0" rough={0.9} wall={flood} size={360} seg={200} center={[0, LOWER_FLOOR, 10]} gloss={0.5} />
        <Spray wall={{ ...flood, amp: flood.amp + LOWER_FLOOR }} xSpan={25} color="#EDE4D2" />
      </>
    ) : null}
    <Dust count={160} area={[60, 20, 60]} center={[30, 4, 20]} color="#FFF1D6" size={0.12} />
  </>
);

/* ------------------------------- Ice dam --------------------------------- */
// Valley along z; dam at z = 0 (lake upstream, z < 0); dry valley floor downstream.
const valleyHeight = (x: number, z: number) => {
  const side = Math.max(0, Math.abs(x) - 28) * 1.15;
  return 2 + side + side * 0.5 * vnoise(x * 0.04, z * 0.04) + 3 * vnoise(x * 0.1, z * 0.1);
};
const valleyColor = (h: number, slope: number) => {
  const rock = new THREE.Color("#5C5A60"), snow = new THREE.Color("#EEF2F6"), grass = new THREE.Color("#6E6A4A");
  const c = h < 8 ? grass.clone() : rock.clone();
  return c.lerp(snow, smooth(48, 62, h) * (1 - smooth(0.45, 0.7, slope)));
};

const DAM_H = 46;

export const IceDam: React.FC<{ burstAt?: number; flood?: Wall }> = ({ burstAt, flood }) => {
  const frame = useCurrentFrame();
  const blocks = useMemo(() => {
    const r = rng(77);
    const out: { p: V3; s: V3; v: V3; spin: V3 }[] = [];
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 4; j++) {
        const w = 66 / 9;
        out.push({
          p: [-33 + w * (i + 0.5), (DAM_H / 4) * (j + 0.5), 0],
          s: [w * (0.95 + r() * 0.1), (DAM_H / 4) * (0.95 + r() * 0.15), 10 + r() * 4],
          v: [(r() - 0.5) * 0.6, 0.15 + r() * 0.3, 0.9 + r() * 0.8],
          spin: [(r() - 0.5) * 0.08, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08],
        });
      }
    return out;
  }, []);
  const t = burstAt === undefined ? -1 : frame - burstAt;
  const crack = burstAt === undefined ? 0 : interpolate(t, [-12, 0], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
      <Lights bg="#B9C6D3" fog={["#AEB9C6", 90, 400]} sun={2.6} keyPos={[-40, 50, 60]} keyColor="#FFF1DC" hemi={1.1} sky="#C9D8EE" ground="#4A4E58" />
      <Sky top="#6F8CB4" horizon="#D6DEE6" glow="#FFF4DE" glowX={0.7} clouds={0.5} cloudColor="#F4F6F8" />
      <Terrain size={420} seg={200} height={valleyHeight} color={valleyColor} />
      {/* the lake behind the dam */}
      <group position={[0, DAM_H - 6, -150]}>
        <Ocean deep="#173847" crest="#3F7A8C" rough={0.25} size={280} seg={120} gloss={0.9} />
      </group>
      {blocks.map((b, i) => {
        const go = Math.max(0, t);
        const fly = t > 0 ? 1 : 0;
        const p: V3 = [
          b.p[0] + b.v[0] * go * fly * 1.2,
          b.p[1] + (b.v[1] * go - 0.012 * go * go) * fly,
          b.p[2] + b.v[2] * go * fly * 1.4,
        ];
        return (
          <mesh key={i} position={p} rotation={[b.spin[0] * go, b.spin[1] * go, b.spin[2] * go]}>
            <boxGeometry args={b.s} />
            <meshPhysicalMaterial color={crack > 0.5 && (i * 7) % 5 === 0 ? "#9FCBDD" : "#CFEAF4"} roughness={0.18} clearcoat={0.8} metalness={0} emissive="#5FA8C8" emissiveIntensity={0.12} />
          </mesh>
        );
      })}
      {flood ? (
        <>
          <Ocean deep="#1E3B44" crest="#5E8C92" foam="#EEF4F4" rough={1.0} wall={flood} size={360} seg={210} center={[0, -1, 40]} gloss={0.6} />
          <Spray wall={{ ...flood, amp: flood.amp - 1 }} xSpan={30} />
        </>
      ) : null}
      <Dust count={120} area={[80, 30, 80]} center={[0, 20, 30]} color="#FFFFFF" size={0.18} />
    </>
  );
};

/* -------------------------------- Study ---------------------------------- */
const Bricks: React.FC = () => {
  const tex = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(5);
      ctx.fillStyle = "#5A3328";
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 8; x++) {
          const ox = y % 2 ? 32 : 0;
          const c = 110 + r() * 40;
          ctx.fillStyle = `rgb(${c},${c * 0.52},${c * 0.4})`;
          ctx.fillRect(x * 64 + ox + 2, y * 32 + 2, 60, 28);
        }
    },
    [],
  );
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return (
    <mesh position={[0, 1.6, -2]}>
      <planeGeometry args={[8, 3.2]} />
      <meshStandardMaterial map={tex} roughness={0.95} />
    </mesh>
  );
};

/** Bretz's study at night: brick wall, rainy window, desk lamp, rock samples, his flood map. */
export const Study: React.FC<{ mapCross?: number; telegram?: number; night?: boolean; shadowAt?: V3 }> = ({ mapCross = 0, telegram = 0, night = true, shadowAt = [0.2, 0, -0.4] }) => {
  const frame = useCurrentFrame();
  const floor = usePlanks("#7A4E2E", "#3E2414", 8, [3, 3]);
  const map = useCanvasTexture(
    768,
    512,
    (ctx) => {
      ctx.fillStyle = "#E8DDBF";
      ctx.fillRect(0, 0, 768, 512);
      ctx.strokeStyle = "#5C7FA3";
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(60, 140);
      ctx.bezierCurveTo(260, 180, 300, 300, 520, 330);
      ctx.bezierCurveTo(620, 345, 690, 420, 720, 470);
      ctx.stroke();
      ctx.lineWidth = 8;
      [[200, 60, 330, 250], [120, 300, 380, 360]].forEach(([a, b, c, d]) => {
        ctx.beginPath();
        ctx.moveTo(a, b);
        ctx.quadraticCurveTo((a + c) / 2 + 40, (b + d) / 2, c, d);
        ctx.stroke();
      });
      ctx.fillStyle = "#3A2418";
      ctx.font = `64px ${FONT}`;
      ctx.fillText("SPOKANE FLOOD", 140, 70);
      if (mapCross > 0) {
        ctx.strokeStyle = "#C2362B";
        ctx.lineWidth = 22;
        const a = Math.min(1, mapCross * 2), b = Math.max(0, mapCross * 2 - 1);
        ctx.beginPath();
        ctx.moveTo(60, 60);
        ctx.lineTo(60 + 650 * a, 60 + 400 * a);
        ctx.stroke();
        if (b > 0) {
          ctx.beginPath();
          ctx.moveTo(710, 60);
          ctx.lineTo(710 - 650 * b, 60 + 400 * b);
          ctx.stroke();
        }
      }
    },
    [mapCross],
  );
  const tele = useCanvasTexture(
    768,
    512,
    (ctx) => {
      ctx.fillStyle = "#F1E6C8";
      ctx.fillRect(0, 0, 768, 512);
      ctx.fillStyle = "#8A5A33";
      ctx.fillRect(0, 0, 768, 70);
      ctx.fillStyle = "#F1E6C8";
      ctx.font = `48px ${FONT}`;
      ctx.fillText("TELEGRAM", 270, 52);
      ctx.fillStyle = "#2B1E1A";
      ctx.font = `46px ${FONT}`;
      ctx.fillText("GREETINGS AND SALUTATIONS.", 44, 170);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 200, 768 * Math.min(1, telegram * 1.3), 300);
      ctx.clip();
      ctx.font = `66px ${FONT}`;
      ctx.fillText("WE ARE ALL NOW", 44, 290);
      ctx.fillStyle = "#B8342E";
      ctx.fillText("CATASTROPHISTS!", 44, 380);
      ctx.restore();
      ctx.fillStyle = "#6B5A48";
      ctx.font = `34px ${FONT}`;
      ctx.fillText("1965", 620, 470);
    },
    [telegram],
  );
  return (
    <>
      <Lights bg="#1E1A1E" fog={["#2A2024", 5, 14]} sun={night ? 0.9 : 1.8} keyPos={[-3, 4, 3]} keyColor={night ? "#C8D4FF" : "#FFE6C8"} hemi={night ? 0.45 : 0.9} sky="#7F8CC0" ground="#3A2A22" shadowAt={shadowAt} shadowSize={3} />
      <pointLight position={[0.3, 1.9, 1.8]} intensity={night ? 2.2 : 2.6} distance={6} decay={1.3} color="#FFDDB8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial map={floor} roughness={0.9} />
      </mesh>
      <Bricks />
      {/* rainy window */}
      <group position={[-1.3, 1.7, -1.97]}>
        <mesh>
          <planeGeometry args={[1.3, 1.5]} />
          <meshBasicMaterial color={Math.floor(frame / 5) % 53 === 0 ? "#C8D6F0" : "#1F2C46"} toneMapped={false} />
        </mesh>
        {[-0.65, 0, 0.65].map((x) => (
          <mesh key={x} position={[x, 0, 0.01]}>
            <boxGeometry args={[0.06, 1.55, 0.04]} />
            <meshStandardMaterial color="#3E2414" />
          </mesh>
        ))}
        {[-0.75, 0, 0.75].map((y) => (
          <mesh key={y} position={[0, y, 0.01]}>
            <boxGeometry args={[1.36, 0.06, 0.04]} />
            <meshStandardMaterial color="#3E2414" />
          </mesh>
        ))}
      </group>
      <Rain count={120} area={[1.2, 1.5, 0.05]} center={[-1.3, 1.7, -1.94]} color="#8FA6C8" speed={1.2} />
      {/* desk with map, rocks, lamp */}
      <mesh position={[0.7, 0.42, -0.9]}>
        <boxGeometry args={[1.8, 0.84, 0.9]} />
        <meshStandardMaterial color="#5A341E" roughness={0.85} />
      </mesh>
      <mesh position={[0.7, 0.86, -0.9]}>
        <boxGeometry args={[1.9, 0.05, 1.0]} />
        <meshStandardMaterial color="#7A4A2A" roughness={0.8} />
      </mesh>
      <LabelCard position={[0.55, 0.892, -0.85]} rotation={[-Math.PI / 2, 0, 0.05]} size={[0.75, 0.5]} tex={map} />
      {telegram > 0 ? <LabelCard position={[0.95, 0.9, -0.7]} rotation={[-Math.PI / 2, 0, -0.12]} size={[0.6, 0.4]} tex={tele} /> : null}
      {[[1.35, -1.15, 0.07], [1.5, -0.95, 0.05], [0.0, -1.2, 0.06]].map(([x, z, s], i) => (
        <Boulder key={i} position={[x, 0.86, z]} size={s} seed={20 + i} />
      ))}
      <group position={[1.35, 0.88, -1.1]}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.4, 6]} />
          <meshStandardMaterial color="#2E3A2E" />
        </mesh>
        <mesh position={[-0.05, 0.4, 0.05]} rotation={[0.5, 0, 0.4]}>
          <coneGeometry args={[0.13, 0.14, 16, 1, true]} />
          <meshStandardMaterial color="#2F6B4A" side={THREE.DoubleSide} />
        </mesh>
        <pointLight position={[-0.08, 0.32, 0.1]} color="#FFC77A" intensity={2.4} distance={4} decay={1.4} />
      </group>
      <Dust count={80} area={[3, 2, 2]} center={[0.6, 1.3, -0.6]} />
    </>
  );
};
