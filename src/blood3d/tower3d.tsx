import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { ArchWall } from "../castle/stone";
import { useSpeckle } from "../mail/look";
import { rng, shade } from "../three/common";
import { Sky } from "../three/sea";
import { bg, Boat, Cupola, Inst, merlonsAlong, Raven3, royalStandard, SBox, stoneMat, Torch3, Tree, WallBanner, Water, WaveFlag, worldCyl } from "./kit3d";
import { inkBack, mat, V3 } from "./rig";

/* ======================================================================== *
 *  The Tower of London, 1671 — one consistent world for the drone shots and *
 *  the ground-level action: the White Tower with its four cupolas, the      *
 *  inner and outer curtain walls with their towers, the moat, the wharf,    *
 *  the Byward gate, the Thames with wherries, Old London Bridge, and the    *
 *  city of London around it. Units: metres. White Tower centred at 0,0,0.   *
 * ======================================================================== */

export const WT = { hx: 16, hz: 14, h: 20 };
export const IN = 50, OUT = 63, MOAT = 80, RIVER_Z = 78;
export const BYWARD: V3 = [-40, 0, OUT];

const WHITE = { base: "#E4D8BE", rows: 7, seed: 21, vary: 0.14 };
const RAG = { base: "#B2A68C", rows: 6, seed: 23, vary: 0.2 };
const RAG_DARK = { base: "#9E9278", rows: 6, seed: 25, vary: 0.2 };

/* ------------------------------ window arches ------------------------------ */
const archGeo = (() => {
  const cache = new Map<string, THREE.ExtrudeGeometry>();
  return (w: number, h: number, depth: number) => {
    const key = `${w}|${h}|${depth}`;
    let g = cache.get(key);
    if (g) return g;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
    g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
    cache.set(key, g);
    return g;
  };
})();
/** windows on the 4 faces of a box centred at c with half sizes hx,hz */
const windowsFor = (c: V3, hx: number, hz: number, rows: number[], perX: number, perZ: number) => {
  const out: number[][] = [];
  for (const y of rows) {
    for (let i = 0; i < perX; i++) {
      const x = c[0] - hx + ((i + 0.5) / perX) * hx * 2;
      out.push([x, y, c[2] + hz, 0], [x, y, c[2] - hz, Math.PI]);
    }
    for (let i = 0; i < perZ; i++) {
      const z = c[2] - hz + ((i + 0.5) / perZ) * hz * 2;
      out.push([c[0] + hx, y, z, Math.PI / 2], [c[0] - hx, y, z, -Math.PI / 2]);
    }
  }
  return out;
};

/* ------------------------------ the White Tower ------------------------------ */
export const WhiteTower: React.FC<{ dusk?: boolean }> = ({ dusk }) => {
  const stone = stoneMat(WHITE, 2.2, 0.85, dusk ? "#3A2A20" : undefined);
  const trim = stoneMat({ ...WHITE, base: "#D4C8AE", seed: 22 }, 1.6);
  const { hx, hz, h } = WT;
  const win = useMemo(() => {
    const items = windowsFor([0, 0, 0], hx + 0.02, hz + 0.02, [6.5, 11.5, 16], 6, 5);
    return items.filter(([x, y, z]) => !(Math.abs(Math.abs(x) - hx) < 3 && Math.abs(Math.abs(z) - hz) < 3));
  }, [hx, hz]);
  const merl = useMemo(() => {
    const o: number[][] = [];
    merlonsAlong([-hx, hz], [hx, hz], h + 0.6, 1.8, o); merlonsAlong([hx, -hz], [-hx, -hz], h + 0.6, 1.8, o);
    merlonsAlong([hx, hz], [hx, -hz], h + 0.6, 1.8, o); merlonsAlong([-hx, -hz], [-hx, hz], h + 0.6, 1.8, o);
    // turret tops
    for (const [tx, tz] of [[-hx, hz], [hx, hz], [-hx, -hz]]) {
      merlonsAlong([tx - 3, tz + 3], [tx + 3, tz + 3], 25.6, 1.5, o); merlonsAlong([tx + 3, tz - 3], [tx - 3, tz - 3], 25.6, 1.5, o);
      merlonsAlong([tx + 3, tz + 3], [tx + 3, tz - 3], 25.6, 1.5, o); merlonsAlong([tx - 3, tz - 3], [tx - 3, tz + 3], 25.6, 1.5, o);
    }
    return o;
  }, [hx, hz, h]);
  const winMat = dusk ? mat("#FFC870", { emissive: "#FFB050", ei: 1.6 }) : mat("#2A2632", { rough: 0.6 });
  return (
    <group>
      <SBox p={[0, h / 2, 0]} size={[hx * 2, h, hz * 2]} m={stone} />
      {/* plinth + string courses */}
      <SBox p={[0, 0.8, 0]} size={[hx * 2 + 1.2, 1.6, hz * 2 + 1.2]} m={trim} />
      {[9, 14].map((y) => <SBox key={y} p={[0, y, 0]} size={[hx * 2 + 0.4, 0.35, hz * 2 + 0.4]} m={trim} shadow={false} />)}
      {/* pilaster buttresses */}
      {[-hx / 2, 0, hx / 2].map((x) => [hz, -hz].map((z) => <SBox key={`${x}${z}`} p={[x, h / 2, z]} size={[1.4, h, 0.9]} m={trim} />))}
      {[-hz / 2, hz / 2].map((z) => [hx, -hx].map((x) => <SBox key={`${x}${z}`} p={[x, h / 2, z]} size={[0.9, h, 1.4]} m={trim} />))}
      {/* corner turrets: three square, one round (NE) */}
      {[[-hx, hz], [hx, hz], [-hx, -hz]].map(([x, z]) => <SBox key={`${x}${z}`} p={[x, 12.5, z]} size={[6, 25, 6]} m={stone} />)}
      <mesh position={[hx, 12.5, -hz]} geometry={worldCyl(3.4, 25)} material={stone} castShadow receiveShadow />
      <Inst geo={bg(1.1, 1.2, 1.0)} m={stone} items={merl} />
      {Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return <SBox key={i} p={[hx + Math.cos(a) * 3.3, 25.6, -hz + Math.sin(a) * 3.3]} size={[1, 1.2, 1]} m={stone} ry={-a} />; })}
      <Cupola p={[-hx, 25.6, hz]} w={2.6} />
      <Cupola p={[hx, 25.6, hz]} w={2.6} />
      <Cupola p={[-hx, 25.6, -hz]} w={2.6} />
      <Cupola p={[hx, 25.6, -hz]} w={2.9} />
      {/* windows (Norman arches) with stone surrounds */}
      <Inst geo={archGeo(1.9, 3.2, 0.2)} m={trim} items={win.map(([x, y, z, ry]) => [x, y - 0.2, z, ry])} shadow={false} />
      <Inst geo={archGeo(1.2, 2.5, 0.28)} m={winMat} items={win} shadow={false} />
      {/* roof + the Royal Standard */}
      <SBox p={[0, h + 0.1, 0]} size={[hx * 2 - 1, 0.3, hz * 2 - 1]} m={mat("#7A7468", { rough: 0.9 })} />
      <WaveFlag p={[0, h + 9, 0]} w={6} h={3.8} tex={royalStandard()} pole={9} amp={0.1} />
      {/* forebuilding on the south side */}
      <SBox p={[-7, 5, hz + 4]} size={[9, 10, 8]} m={stone} />
      <Inst geo={bg(1.0, 1.1, 1.0)} m={stone} items={merlonsAlong([-11.5, hz + 8], [-2.5, hz + 8], 10.5, 1.6)} />
      <Inst geo={archGeo(1.2, 2.4, 0.28)} m={winMat} items={[[-9, 4, hz + 8.02, 0], [-5, 4, hz + 8.02, 0]]} shadow={false} />
      {/* timber stair up to the entrance */}
      {Array.from({ length: 10 }, (_, i) => <SBox key={i} p={[0.5, (0.5 * (i + 1)) / 2, hz + 13.6 - i * 0.6]} size={[3, 0.5 * (i + 1), 0.6]} m={trim} />)}
    </group>
  );
};

/* ------------------------------ curtain walls ------------------------------ */
const Ring: React.FC<{ half: number; h: number; t: number; m: THREE.Material; towers: { p: [number, number]; r: number; h: number; square?: boolean }[]; dusk?: boolean; skip?: [number, number][] }> = ({ half, h, t, m, towers, dusk, skip = [] }) => {
  const merl = useMemo(() => {
    const o: number[][] = [];
    const c: [number, number][] = [[-half, half], [half, half], [half, -half], [-half, -half]];
    for (let i = 0; i < 4; i++) { merlonsAlong(c[i], c[(i + 1) % 4], h + 0.55, 1.7, o, t / 2 - 0.35); merlonsAlong(c[i], c[(i + 1) % 4], h + 0.55, 1.7, o, -t / 2 + 0.35); }
    return o.filter(([x, , z]) => !towers.some((tw) => Math.hypot(x - tw.p[0], z - tw.p[1]) < tw.r + 0.6) && !skip.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 6));
  }, [half, h, t, towers, skip]);
  const tm = new Map<string, THREE.Material>();
  return (
    <group>
      {/* four wall runs (skips leave room for gates) */}
      <SBox p={[0, h / 2, half]} size={[half * 2, h, t]} m={m} />
      <SBox p={[0, h / 2, -half]} size={[half * 2, h, t]} m={m} />
      <SBox p={[half, h / 2, 0]} size={[t, h, half * 2]} m={m} />
      <SBox p={[-half, h / 2, 0]} size={[t, h, half * 2]} m={m} />
      <Inst geo={bg(1.0, 1.1, 0.8)} m={m} items={merl} />
      {towers.map((tw, i) => {
        const key = `${tw.r}|${tw.h}`;
        if (!tm.has(key)) tm.set(key, m);
        return (
          <group key={i} position={[tw.p[0], 0, tw.p[1]]}>
            {tw.square ? <SBox p={[0, tw.h / 2, 0]} size={[tw.r * 2, tw.h, tw.r * 2]} m={m} /> : <mesh position={[0, tw.h / 2, 0]} geometry={worldCyl(tw.r, tw.h)} material={m} castShadow receiveShadow />}
            <Inst geo={bg(0.9, 1.1, 0.8)} m={m} items={Array.from({ length: tw.square ? 0 : Math.round(tw.r * 2.4) }, (_, k) => { const a = (k / Math.round(tw.r * 2.4)) * Math.PI * 2; return [Math.cos(a) * (tw.r - 0.35), tw.h + 0.55, Math.sin(a) * (tw.r - 0.35), -a + Math.PI / 2]; })} />
            {tw.square && <Inst geo={bg(0.9, 1.1, 0.8)} m={m} items={(() => { const o: number[][] = []; const r = tw.r - 0.4; merlonsAlong([-r, r], [r, r], tw.h + 0.55, 1.6, o); merlonsAlong([r, -r], [-r, -r], tw.h + 0.55, 1.6, o); merlonsAlong([r, r], [r, -r], tw.h + 0.55, 1.6, o); merlonsAlong([-r, -r], [-r, r], tw.h + 0.55, 1.6, o); return o; })()} />}
            {/* arrow slits */}
            <Inst geo={bg(0.25, 1.4, 0.2)} m={dusk ? mat("#FFB860", { emissive: "#FF9A40", ei: 1.2 }) : mat("#1E1C24")} items={[0, 1, 2, 3].map((k) => { const a = (k / 4) * Math.PI * 2 + 0.4; return [Math.cos(a) * (tw.r + 0.02), tw.h * 0.62, Math.sin(a) * (tw.r + 0.02), -a + Math.PI / 2]; })} shadow={false} />
          </group>
        );
      })}
    </group>
  );
};

/* ------------------------------ city of London ------------------------------ */
const facadeTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    x.fillStyle = "#FFFFFF"; x.fillRect(0, 0, 256, 256);
    x.fillStyle = "#4A3020";
    for (const xx of [0, 84, 168, 248]) x.fillRect(xx, 0, 8, 256);
    x.fillRect(0, 120, 256, 8); x.fillRect(0, 248, 256, 8); x.fillRect(0, 0, 256, 6);
    x.lineWidth = 6; x.strokeStyle = "#4A3020";
    for (const xx of [0, 84, 168]) { x.beginPath(); x.moveTo(xx + 8, 128); x.lineTo(xx + 84, 248); x.stroke(); }
    x.fillStyle = "#2A3440";
    for (const xx of [22, 106, 190]) { x.fillRect(xx, 30, 40, 52); }
    x.fillStyle = "#5A3A22"; x.fillRect(106, 170, 44, 78);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
})();
const houseGeo = bg(1, 1, 1);
const roofGeo = (() => { const g = bg(0.71, 0.71, 1); g.rotateZ(Math.PI / 4); return g; })();
const City: React.FC<{ dusk?: boolean }> = ({ dusk }) => {
  const { walls, roofs } = useMemo(() => {
    const r = rng(77);
    const walls: { m: THREE.Matrix4; c: THREE.Color }[] = [], roofs: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const o = new THREE.Object3D();
    const wallCols = ["#EADCC0", "#E2C8A0", "#D8B890", "#C89A78", "#EEE4D0", "#B8806A"];
    const roofCols = ["#8A3A2A", "#7A4A30", "#5A5A60", "#9A5A3A", "#6A3A2A"];
    const add = (x: number, z: number, ry: number) => {
      const w = 6 + r() * 4, d = 6 + r() * 3, h = 6 + r() * 7;
      o.position.set(x, h / 2, z); o.rotation.set(0, ry, 0); o.scale.set(w, h, d); o.updateMatrix();
      walls.push({ m: o.matrix.clone(), c: new THREE.Color(wallCols[Math.floor(r() * wallCols.length)]) });
      o.position.set(x, h, z); o.scale.set(w * 1.02, w * 0.7, d * 1.05); o.updateMatrix();
      roofs.push({ m: o.matrix.clone(), c: new THREE.Color(roofCols[Math.floor(r() * roofCols.length)]) });
    };
    // blocks of houses on a loose street grid around the Tower (north, west, east) and on the south bank
    for (let gx = -560; gx <= 560; gx += 26) for (let gz = -560; gz <= 860; gz += 22) {
      const inTower = Math.abs(gx) < 112 && gz > -112 && gz < 100;
      const river = gz > 70 && gz < 440;
      if (inTower || river) continue;
      if (Math.abs(gx) % 104 < 8 || Math.abs(gz) % 88 < 8) continue; // streets
      if (r() < 0.12) continue; // gardens
      const ry = (r() - 0.5) * 0.1;
      add(gx + (r() - 0.5) * 4, gz + (r() - 0.5) * 3, ry);
      if (r() < 0.6) add(gx + 9 + (r() - 0.5) * 3, gz + (r() - 0.5) * 3, ry);
    }
    return { walls, roofs };
  }, []);
  const wm = useMemo(() => new THREE.MeshStandardMaterial({ map: facadeTex(), roughness: 0.9, emissive: dusk ? "#3A2410" : "#000000", emissiveIntensity: dusk ? 0.4 : 0 }), [dusk]);
  const rm = useMemo(() => new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.85 }), []);
  const refW = React.useRef<THREE.InstancedMesh>(null), refR = React.useRef<THREE.InstancedMesh>(null);
  React.useLayoutEffect(() => {
    walls.forEach((w, i) => { refW.current!.setMatrixAt(i, w.m); refW.current!.setColorAt(i, w.c); });
    roofs.forEach((w, i) => { refR.current!.setMatrixAt(i, w.m); refR.current!.setColorAt(i, w.c); });
    for (const im of [refW.current!, refR.current!]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere(); }
  }, [walls, roofs]);
  return (
    <group>
      <instancedMesh ref={refW} args={[houseGeo, wm, walls.length]} castShadow receiveShadow frustumCulled={false} />
      <instancedMesh ref={refR} args={[roofGeo, rm, roofs.length]} castShadow receiveShadow frustumCulled={false} />
      {/* parish churches */}
      {([[-150, -180], [180, -260], [-300, -90], [60, -420], [-220, 520], [320, -60]] as [number, number][]).map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <SBox p={[0, 7, 0]} size={[10, 14, 18]} m={stoneMat(RAG, 2)} />
          <mesh position={[0, 14, 0]} rotation={[0, 0, Math.PI / 4]} scale={[7.3, 7.3, 18.5]} material={mat("#6A6A70")} castShadow><boxGeometry args={[1, 1, 1]} /></mesh>
          <SBox p={[0, 12, -11]} size={[6, 24, 6]} m={stoneMat(RAG, 2)} />
          <mesh position={[0, 24 + 9, -11]} material={mat("#5A6070", { rough: 0.5, metal: 0.3 })} castShadow><coneGeometry args={[3.6, 18, 4]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ------------------------------ Old London Bridge ------------------------------ */
const LondonBridge: React.FC<{ x: number }> = ({ x }) => {
  const st = stoneMat(RAG_DARK, 2);
  const houses = useMemo(() => { const r = rng(5); return Array.from({ length: 26 }, (_, i) => [x + (r() - 0.5) * 2, 80 + i * 13, 8 + r() * 6, r()]); }, [x]);
  return (
    <group>
      <SBox p={[x, 1.5, 250]} size={[12, 3, 360]} m={st} />
      {Array.from({ length: 19 }, (_, i) => <SBox key={i} p={[x, -2, 78 + i * 19]} size={[16, 6, 7]} m={st} />)}
      {houses.map(([hx, z, h, k], i) => (
        <group key={i}>
          <mesh position={[hx, 3 + h / 2, z]} material={mat(k > 0.5 ? "#E2CCA4" : "#D0A880")} castShadow><boxGeometry args={[11, h, 10]} /></mesh>
          <mesh position={[hx, 3 + h, z]} rotation={[Math.PI / 4, 0, 0]} scale={[11.2, 7.3, 7.3]} material={mat("#7A3A2A")} castShadow><boxGeometry args={[1, 1, 1]} /></mesh>
        </group>
      ))}
    </group>
  );
};

/* ------------------------------ ground ------------------------------ */
const Ground: React.FC = () => {
  const grass = useSpeckle("#6A9A48", ["#7FB25A", "#567E38", "#8AB860"], 3, 40, 40);
  const lawn = useSpeckle("#74A650", ["#88BC5E", "#5E8E3E"], 5, 26, 26);
  const gravel = useSpeckle("#A8987C", ["#C4B698", "#8A7C64", "#968870"], 7, 34, 34, 5);
  const street = useSpeckle("#9A8E7A", ["#B4A890", "#7A6E5E"], 9, 120, 120);
  const rag = stoneMat(RAG_DARK, 2);
  const slab = (p: V3, size: V3, top: THREE.Material) => (
    <mesh position={p} material={[rag, rag, top, rag, rag, rag]} receiveShadow castShadow>
      <boxGeometry args={size} />
    </mesh>
  );
  const lawnM = useMemo(() => new THREE.MeshStandardMaterial({ map: lawn, roughness: 0.95 }), [lawn]);
  const gravelM = useMemo(() => new THREE.MeshStandardMaterial({ map: gravel, roughness: 0.95 }), [gravel]);
  const grassM = useMemo(() => new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95 }), [grass]);
  const streetM = useMemo(() => new THREE.MeshStandardMaterial({ map: street, roughness: 0.95 }), [street]);
  return (
    <group>
      {/* the Tower island (inner + outer ward) */}
      {slab([0, -2, 0], [OUT * 2 + 3, 4, OUT * 2 + 3], gravelM)}
      {/* lawns in the inner ward */}
      {([[-30, 30, 30, 26], [30, 30, 30, 26], [-32, -32, 26, 26], [32, -32, 26, 26]] as number[][]).map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} material={lawnM} receiveShadow><planeGeometry args={[w, d]} /></mesh>
      ))}
      {/* banks beyond the moat */}
      {slab([0, -1.5, -MOAT - 460], [2400, 3, 920], streetM)}
      {slab([-MOAT - 460, -1.5, -1], [920, 3, MOAT * 2 + 2 - 4], streetM)}
      {slab([MOAT + 460, -1.5, -1], [920, 3, MOAT * 2 + 2 - 4], streetM)}
      {/* grassy glacis right around the moat */}
      {([[0, -MOAT - 12, 2 * MOAT + 48, 24], [-MOAT - 12, 0, 24, 2 * MOAT], [MOAT + 12, 0, 24, 2 * MOAT]] as number[][]).map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.03, z]} rotation={[-Math.PI / 2, 0, 0]} material={grassM} receiveShadow><planeGeometry args={[w, d]} /></mesh>
      ))}
      {/* wharf */}
      {slab([0, -1.5, (OUT + RIVER_Z) / 2 + 0.75], [MOAT * 2, 3, RIVER_Z - OUT - 1.5], stoneMat({ base: "#A89C86", rows: 4, seed: 13, flag: true, vary: 0.2 }, 3))}
      {/* south bank (Southwark) */}
      {slab([0, -1.5, 440 + 500], [3000, 3, 1000], grassM)}
      {/* moat water + the Thames */}
      <Water p={[0, -1.1, 0]} size={[MOAT * 2 + 4, MOAT * 2 + 4]} color="#4E6A58" rep={20} />
      <Water p={[0, -1.4, 259]} size={[3000, 362]} color="#4A6A70" rep={160} />
    </group>
  );
};

/* ------------------------------ the whole complex ------------------------------ */
export const TowerComplex: React.FC<{ dusk?: boolean; detail?: boolean; port?: number; sky?: boolean }> = ({ dusk = false, detail = true, port = 0.8, sky = true }) => {
  const f = useCurrentFrame();
  const rag = stoneMat(RAG, 2.0, 0.9, dusk ? "#2A1E18" : undefined);
  const innerTowers = useMemo(() => [
    { p: [IN, IN] as [number, number], r: 5, h: 13 }, { p: [-IN, IN] as [number, number], r: 5, h: 13 }, { p: [IN, -IN] as [number, number], r: 5.4, h: 14 }, { p: [-IN, -IN] as [number, number], r: 5, h: 13 },
    { p: [0, -IN] as [number, number], r: 4.4, h: 12 }, { p: [IN, 0] as [number, number], r: 4.4, h: 12 }, { p: [-IN, 0] as [number, number], r: 4.4, h: 12 },
    { p: [IN * 0.5, -IN] as [number, number], r: 3.8, h: 11.5 }, { p: [-IN * 0.5, -IN] as [number, number], r: 3.8, h: 11.5 },
    { p: [-12, IN] as [number, number], r: 4.5, h: 13.5, square: true }, { p: [20, IN] as [number, number], r: 5, h: 13 },
  ], []);
  const outerTowers = useMemo(() => [
    { p: [OUT, OUT] as [number, number], r: 4, h: 9 }, { p: [-OUT, OUT] as [number, number], r: 4.6, h: 9.5 }, { p: [OUT, -OUT] as [number, number], r: 4, h: 9 }, { p: [-OUT, -OUT] as [number, number], r: 4, h: 9 },
    { p: [BYWARD[0] - 4, OUT] as [number, number], r: 3.6, h: 10.5 }, { p: [BYWARD[0] + 4, OUT] as [number, number], r: 3.6, h: 10.5 },
    { p: [5, OUT] as [number, number], r: 6, h: 9, square: true },
  ], []);
  const trees = useMemo(() => { const r = rng(12); const o: [number, number, number][] = []; for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2; const d = MOAT + 8 + r() * 18; const x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d; if (z > RIVER_Z - 6) continue; o.push([x, z, 0.8 + r() * 0.5]); } return o; }, []);
  return (
    <group>
      {sky && <Sky top={dusk ? "#2E3A78" : "#5C9CE0"} horizon={dusk ? "#F2A270" : "#D8ECF6"} glow={dusk ? "#FFC890" : "#FFF6D8"} glowX={dusk ? 0.62 : 0.3} radius={1800} clouds={dusk ? 0.55 : 0.5} />}
      <fog attach="fog" args={[dusk ? "#C8908A" : "#C8DCEA", 180, 1500]} />
      <Ground />
      <WhiteTower dusk={dusk} />
      <Ring half={IN} h={9} t={3} m={rag} towers={innerTowers} dusk={dusk} />
      <Ring half={OUT} h={6.5} t={2.4} m={rag} towers={outerTowers} dusk={dusk} skip={[[BYWARD[0], OUT]]} />
      {/* Byward gate passage: arched wall between the drums + portcullis */}
      <ArchWall p={[BYWARD[0], 0, OUT]} w={6} h={9.5} t={3.2} holes={[{ x: 0, w: 3.4, spring: 3.6 }]} mat={rag} />
      <group position={[BYWARD[0], 5.4 - port * 4.4 + 0.2, OUT + 1.65]}>
        {Array.from({ length: 6 }, (_, i) => <mesh key={i} position={[-1.5 + i * 0.6, 0, 0]} material={mat("#2A2428", { metal: 0.5, rough: 0.5 })}><boxGeometry args={[0.1, 5.6, 0.1]} /></mesh>)}
        {Array.from({ length: 9 }, (_, i) => <mesh key={i} position={[0, -2.6 + i * 0.65, 0]} material={mat("#2A2428", { metal: 0.5, rough: 0.5 })}><boxGeometry args={[3.4, 0.1, 0.1]} /></mesh>)}
      </group>
      {/* Bloody Tower gateway arch (inner wall, south) */}
      <mesh position={[-12, 2, IN + 4.6]} material={mat("#1A1416")}><boxGeometry args={[3, 4, 0.2]} /></mesh>
      <City dusk={dusk} />
      <LondonBridge x={-470} />
      {trees.map(([x, z, s], i) => <Tree key={i} p={[x, 0, z]} s={s} />)}
      {/* boats on the Thames */}
      {([[-120, 150, 0.3, false], [60, 120, -0.2, false], [200, 220, 1.4, true], [-260, 260, 1.6, true], [120, 330, 0.2, false], [-40, 205, 2.4, false]] as [number, number, number, boolean][]).map(([x, z, ry, sail], i) => (
        <Boat key={i} p={[x + Math.sin(f * 0.004 + i) * 6, -1.3, z]} ry={ry} s={sail ? 3.2 : 1.6} sail={sail} f={f} />
      ))}
      {detail && <CourtyardDressing dusk={dusk} />}
    </group>
  );
};

/** props in the inner ward south of the White Tower, where the ground action happens */
export const CourtyardDressing: React.FC<{ dusk?: boolean }> = ({ dusk }) => {
  const rag = stoneMat(RAG, 2.0);
  return (
    <group>
      {/* banners on the inside face of the south inner wall */}
      {[-34, -22, 4, 30, 40].map((x, i) => <WallBanner key={x} p={[x, 4.4, IN - 1.55]} ry={Math.PI} w={1.8} h={3.6} seed={i} />)}
      {[-28, 10, 34].map((x, i) => <Torch3 key={x} p={[x, 3.6, IN - 1.5]} ry={Math.PI} light={dusk ? 6 : 0} seed={i} />)}
      {/* barrels, a cart and cannons on the gravel */}
      {[[-21, 44], [-19.6, 44.8], [-20.4, 43.2]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.5, 0]} material={mat("#8A5A30")} castShadow><cylinderGeometry args={[0.42, 0.42, 1.0, 14]} /></mesh>
          {[0.2, 0.8].map((y) => <mesh key={y} position={[0, y, 0]} material={mat("#3A3A40", { metal: 0.5 })}><cylinderGeometry args={[0.44, 0.44, 0.07, 14]} /></mesh>)}
        </group>
      ))}
      {[[18, 38, 0.2], [26, 38, -0.1]].map(([x, z, ry], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, ry, 0]}>
          <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]} material={mat("#2E2A2C", { metal: 0.7, rough: 0.4 })} castShadow><cylinderGeometry args={[0.18, 0.26, 2.6, 14]} /></mesh>
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.35, 0.4, -0.3]} rotation={[0, 0, Math.PI / 2]} material={mat("#6A4424")} castShadow><cylinderGeometry args={[0.4, 0.4, 0.1, 14]} /></mesh>)}
        </group>
      ))}
      {/* stone well */}
      <group position={[-6, 0, 36]}>
        <mesh position={[0, 0.5, 0]} geometry={worldCyl(1.2, 1)} material={rag} castShadow receiveShadow />
        <mesh position={[0, 1.02, 0]} material={mat("#1A1A20")}><cylinderGeometry args={[1.0, 1.0, 0.04, 20]} /></mesh>
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.1, 1.8, 0]} material={mat("#6A4424")}><boxGeometry args={[0.15, 1.6, 0.15]} /></mesh>)}
        <mesh position={[0, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#6A4424")}><cylinderGeometry args={[0.08, 0.08, 2.4, 8]} /></mesh>
      </group>
      {/* the ravens */}
      <Raven3 p={[-3, 0, 31]} ry={0.6} s={1.2} seed={0} />
      <Raven3 p={[-1.2, 0, 33.5]} ry={-2.2} s={1.1} seed={2} />
      <Raven3 p={[4, 0, 30]} ry={2.5} s={1.2} seed={4} />
      <Raven3 p={[22, 0, 32]} ry={1.2} s={1.15} seed={6} />
    </group>
  );
};

/* a simple lantern-lit window glow helper for dusk shots */
export const Glow: React.FC<{ p: V3; s?: number; color?: string; o?: number }> = ({ p, s = 1, color = "#FFC870", o = 0.5 }) => (
  <sprite position={p} scale={[s, s, 1]}>
    <spriteMaterial color={color} transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
  </sprite>
);
export const _k = { inkBack, shade };
