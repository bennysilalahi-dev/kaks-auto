import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { PostFX, softTex } from "../alps/fx";
import { Post } from "../mail/look";
import { FONT, Lights } from "../three/common";
import { Stage } from "../three/Stage";
import { boing, clamp01, ease, Scene, SpeedLines, Word } from "../toon/lib";
import { Bang, Bubble, chat, Flash, msF, NameTag, speak } from "../toon/shots";
import { Crate3 } from "./rooms3d";
import { Coin3, CrownSE, Halberd3, Mallet3, Orb3, Pardon3, Pouch3, Saw3, Sceptre3, Sparkles3, Stamp3 } from "./props3d";
import { lerpP3, P3, Pose3, Toon3D, V3 } from "./rig";
import { Cell3, Ireland3, irelandY, JEWEL, JewelHouse3, Parlour3, Sheep3, Spaniel3, THRONE, ThroneRoom3 } from "./rooms3d";
import { BYWARD, TowerComplex } from "./tower3d";

/* ======================================================================== *
 *  The Colonel Blood Short in 3D: 25 shots with cinematic camera work —     *
 *  drone dives and crane reveals over the Tower of London, orbits, OTS,     *
 *  low dutch angles, a top-down insert, a dolly zoom, tracking shots.       *
 * ======================================================================== */

export type TShot = { dur: number; from: number };
const yawTo = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ------------------------------- camera ------------------------------- */
type Key = { f: number; p: V3; l: V3; fov?: number; roll?: number };
/** keyframed camera: Catmull-Rom through the keys, eased over the whole move */
/* spring-arm camera guard: if set geometry sits between the subject and the lens, the lens slides in front of it */
const rc = new THREE.Raycaster();
const occluders = (scene: THREE.Object3D) => {
  const out: THREE.Object3D[] = [];
  const walk = (o: THREE.Object3D) => {
    if (!o.visible || o.userData?.noOcclude) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(o as THREE.Points).isPoints && !(o as THREE.Sprite).isSprite) {
      const mt = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
      if (mt && !mt.transparent && mt.side !== THREE.BackSide && mt.depthWrite !== false) {
        if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
        const r = (m.geometry.boundingSphere?.radius ?? 0) * Math.max(m.scale.x, m.scale.y, m.scale.z);
        if (r < 60) out.push(o);
      }
    }
    o.children.forEach(walk);
  };
  walk(scene);
  return out;
};
/** how far along the ray from the subject towards the lens the view stays clear (parallel rays cover the frame core) */
const clearance = (occ: THREE.Object3D[], p: THREE.Vector3, l: THREE.Vector3) => {
  const d = p.clone().sub(l), dist = d.length();
  const n = d.clone().normalize();
  const right = new THREE.Vector3().crossVectors(n, new THREE.Vector3(0, 1, 0)).normalize();
  let hit = dist;
  for (const [ox, oy] of [[0, 0], [0.18, 0], [-0.18, 0], [0, 0.15], [0, -0.28]]) {
    const o = l.clone().addScaledVector(right, ox).add(new THREE.Vector3(0, oy, 0));
    rc.set(o, n); rc.near = 0.45; rc.far = dist + 0.2;
    const h = rc.intersectObjects(occ, false)[0];
    if (h && h.distance < hit) hit = h.distance;
  }
  return { hit, dist };
};
/** one swing for the whole shot (no frame-to-frame popping): yaw around the subject and/or a lift that keeps every sampled frame clear */
const SWINGS: [number, number][] = [[0, 0], [0.28, 0], [-0.28, 0], [0, 0.4], [0.5, 0], [-0.5, 0], [0.28, 0.4], [-0.28, 0.4], [0.8, 0], [-0.8, 0], [0.5, 0.5], [-0.5, 0.5]];
const swing = (p: THREE.Vector3, l: THREE.Vector3, a: number, up: number) => {
  const d = p.clone().sub(l);
  d.applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
  return l.clone().add(d).add(new THREE.Vector3(0, up, 0));
};

export const CamPath: React.FC<{ keys: Key[]; shake?: number; far?: number; linear?: boolean; near?: number; avoid?: boolean; lift?: number }> = ({ keys, shake = 0, far = 1800, linear = false, near = 0.12, avoid = false, lift = 0 }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const scene = useThree((s) => s.scene);
  const pick = useRef<[number, number] | null>(null);
  const curves = useMemo(() => {
    if (keys.length < 2) return null;
    return { p: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.p)), false, "centripetal"), l: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.l)), false, "centripetal") };
  }, [keys]);
  useLayoutEffect(() => {
    const sample = (fr: number) => {
      const n = keys.length;
      if (!curves) return { p: new THREE.Vector3(...keys[0].p), l: new THREE.Vector3(...keys[0].l), fov: keys[0].fov ?? 40, roll: keys[0].roll ?? 0 };
      const f0 = keys[0].f, fN = keys[n - 1].f;
      const T = interpolate(fr, [f0, fN], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: linear ? Easing.linear : Easing.inOut(Easing.cubic) });
      const tt = f0 + T * (fN - f0);
      let i = 0;
      while (i < n - 2 && tt > keys[i + 1].f) i++;
      const s = clamp01((tt - keys[i].f) / Math.max(1e-6, keys[i + 1].f - keys[i].f));
      const u = (i + s) / (n - 1);
      return { p: curves.p.getPoint(u), l: curves.l.getPoint(u), fov: (keys[i].fov ?? 40) + ((keys[i + 1].fov ?? keys[i].fov ?? 40) - (keys[i].fov ?? 40)) * s, roll: (keys[i].roll ?? 0) + ((keys[i + 1].roll ?? 0) - (keys[i].roll ?? 0)) * s };
    };
    const cur = sample(frame);
    let p = cur.p.clone().add(new THREE.Vector3(0, lift, 0));
    const l = cur.l.clone().add(new THREE.Vector3(0, lift * 0.9, 0)), fov = cur.fov, roll = cur.roll;
    if (avoid) {
      scene.updateMatrixWorld(true);
      const occ = occluders(scene);
      if (!pick.current) {
        let best: [number, number] = [0, 0], bestBad = 1e9;
        for (const [a, up] of SWINGS) {
          let bad = 0;
          for (const t of [0, 0.25, 0.5, 0.75, 1]) {
            const s0 = sample(keys[0].f + t * (keys[keys.length - 1].f - keys[0].f));
            const c = clearance(occ, swing(s0.p, s0.l, a, up), s0.l);
            if (c.hit < c.dist) bad += c.dist - c.hit + 0.5;
          }
          if (bad < bestBad - 1e-6) { bestBad = bad; best = [a, up]; }
          if (bad === 0) break;
        }
        pick.current = best;
      }
      p = swing(p, l, pick.current[0], pick.current[1]);
      const c = clearance(occ, p, l);
      if (c.hit < c.dist) p = l.clone().addScaledVector(p.clone().sub(l).normalize(), Math.max(c.dist * 0.6, c.hit - 0.35));
    }
    const sx = shake * (Math.sin(frame * 1.9) * 0.6 + Math.sin(frame * 3.3) * 0.4), sy = shake * (Math.cos(frame * 2.3) * 0.6 + Math.sin(frame * 2.9) * 0.4);
    camera.position.set(p.x + sx, p.y + sy, p.z);
    camera.up.set(0, 1, 0);
    camera.lookAt(l);
    if (roll) camera.rotateZ(roll);
    camera.fov = fov; camera.near = near; camera.far = far;
    camera.updateProjectionMatrix();
  }, [frame, camera, keys, curves, shake, far, linear, near, avoid, scene, lift]);
  return null;
};

/* ------------------------------- 3D effects ------------------------------- */
const Poof3: React.FC<{ p: V3; at: number; len?: number; s?: number; color?: string }> = ({ p, at, len = 22, s = 1, color = "#F4F0EA" }) => {
  const f = useCurrentFrame();
  const k = (f - at) / len;
  if (k < 0 || k > 1) return null;
  return (
    <group position={p}>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2, e = (i % 3) * 0.4;
        const d = (0.25 + k * 0.7) * s;
        return (
          <sprite key={i} position={[Math.cos(a) * d, 0.3 * s + Math.sin(i * 1.7) * 0.4 * s * (0.4 + k) + e * k, Math.sin(a) * d * 0.7]} scale={[s * (0.7 + k * 0.8), s * (0.7 + k * 0.8), 1]}>
            <spriteMaterial map={softTex()} color={color} transparent opacity={(1 - k * k) * 0.95} depthWrite={false} />
          </sprite>
        );
      })}
    </group>
  );
};
let heartGeoC: THREE.ExtrudeGeometry | null = null;
const heartGeo = () => {
  if (heartGeoC) return heartGeoC;
  const s = new THREE.Shape();
  s.moveTo(0, -0.18); s.bezierCurveTo(-0.3, 0.02, -0.34, 0.26, -0.16, 0.32); s.bezierCurveTo(-0.06, 0.35, 0, 0.26, 0, 0.2); s.bezierCurveTo(0, 0.26, 0.06, 0.35, 0.16, 0.32); s.bezierCurveTo(0.34, 0.26, 0.3, 0.02, 0, -0.18);
  heartGeoC = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
  return heartGeoC;
};
const Hearts3: React.FC<{ p: V3; from: number; n?: number; s?: number }> = ({ p, from, n = 4, s = 0.35 }) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const t = ((f - from + i * 9) % 36) / 36;
        return (
          <mesh key={i} geometry={heartGeo()} position={[Math.sin(t * 5 + i * 2) * 0.25, t * 1.2, 0]} rotation={[0, Math.sin(t * 6) * 0.6, 0]} scale={s * (1 - t * 0.5)}>
            <meshStandardMaterial color="#F0506E" emissive="#A01830" emissiveIntensity={0.5} roughness={0.4} transparent opacity={1 - t * t} />
          </mesh>
        );
      })}
    </group>
  );
};
const starGeo = (() => {
  let g: THREE.ExtrudeGeometry | null = null;
  return () => {
    if (g) return g;
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.4 : 1; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) s.lineTo(x, y); else s.moveTo(x, y); }
    g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
    return g;
  };
})();
const Dizzy3: React.FC<{ p: V3; r?: number; s?: number }> = ({ p, r = 0.3, s = 0.06 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {[0, 1, 2, 3].map((i) => { const a = f * 0.2 + (i * Math.PI) / 2; return <mesh key={i} geometry={starGeo()} position={[Math.cos(a) * r, Math.sin(a * 2) * 0.03, Math.sin(a) * r]} rotation={[0, f * 0.1, f * 0.15]} scale={s}><meshStandardMaterial color="#FFE040" emissive="#FFB000" emissiveIntensity={0.8} /></mesh>; })}
    </group>
  );
};
const Dust3: React.FC<{ p: V3; t: number; s?: number; n?: number }> = ({ p, t, s = 1, n = 14 }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + i; const d = (0.3 + t * 1.2) * s * (0.6 + (i % 3) * 0.25); return <sprite key={i} position={[Math.cos(a) * d, (0.15 + (i % 4) * 0.12) * s * (0.5 + t), Math.sin(a) * d]} scale={[s * (0.6 + t), s * (0.6 + t), 1]}><spriteMaterial map={softTex()} color="#E4D4B8" transparent opacity={(1 - t) * 0.9} depthWrite={false} /></sprite>; })}
    </group>
  );
};
const Sparks3: React.FC<{ p: V3; f: number; on: boolean }> = ({ p, f, on }) => {
  if (!on) return null;
  return (
    <group position={p}>
      {Array.from({ length: 10 }, (_, i) => { const t = ((f * 0.13 + i / 10) % 1); const a = i * 2.4; return <sprite key={i} position={[Math.cos(a) * t * 0.35, t * 0.25 - t * t * 0.6, Math.sin(a) * t * 0.35]} scale={[0.05, 0.05, 1]}><spriteMaterial color={i % 2 ? "#FFE680" : "#FFB040"} transparent opacity={1 - t} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></sprite>; })}
    </group>
  );
};
const CoinRain: React.FC<{ c: V3; from: number; n?: number; area?: number }> = ({ c, from, n = 40, area = 3 }) => {
  const f = useCurrentFrame();
  if (f < from) return null;
  return (
    <group position={c}>
      {Array.from({ length: n }, (_, i) => {
        const r1 = (Math.sin(i * 12.9898) * 43758.5453) % 1, r2 = (Math.sin(i * 78.233) * 12345.678) % 1, r3 = (Math.sin(i * 39.42) * 9871.3) % 1;
        const y = 4.5 - (((f - from) * (0.09 + Math.abs(r3) * 0.05) + Math.abs(r2) * 4) % 5);
        return <Coin3 key={i} p={[r1 * area, y, r2 * area]} spin={f * 0.3 + i} s={1.4} />;
      })}
    </group>
  );
};

/** soft fill light that rides with the camera so faces read in dark rooms */
const FaceFill: React.FC<{ intensity?: number; distance?: number }> = ({ intensity = 1.4, distance = 7 }) => {
  const cam = useThree((st) => st.camera);
  const ref = React.useRef<THREE.PointLight>(null);
  useLayoutEffect(() => { if (ref.current) ref.current.position.set(cam.position.x, cam.position.y + 0.4, cam.position.z); });
  return <pointLight ref={ref} intensity={intensity} distance={distance} decay={1.3} color="#FFF0E2" />;
};

/* ------------------------------- shared rigs ------------------------------- */
const Over: React.FC<{ children: React.ReactNode }> = ({ children }) => <Scene vignette={0}>{children}</Scene>;
const DayLights: React.FC<{ at: V3; size?: number }> = ({ at, size = 16 }) => <Lights bg="#C8DCEA" sun={2.3} keyPos={[60, 70, 50]} keyColor="#FFE6C0" shadowAt={at} shadowSize={size} hemi={0.85} sky="#BFD8FF" ground="#7A6A4A" />;
const DuskLights: React.FC<{ at: V3; size?: number }> = ({ at, size = 30 }) => <Lights bg="#2E3A78" sun={2.2} keyPos={[-80, 22, 40]} keyColor="#FF9A5A" shadowAt={at} shadowSize={size} hemi={0.55} sky="#7A88C8" ground="#4A3030" />;
const RoomLights: React.FC<{ sun?: number; fill?: number }> = ({ sun = 0.3, fill = 1.4 }) => <><Lights bg="#000000" sun={sun} keyPos={[3, 6, 4]} keyColor="#FFE0B8" shadowAt={[0, 0, 0]} shadowSize={6} hemi={0.2} /><FaceFill intensity={fill} /></>;
/** St Edward's Crown held in both hands (carry pose) */
const HeldCrown: React.FC<{ flat?: number; s?: number }> = ({ flat = 0, s = 0.85 }) => <group position={[-0.07, 0.0, 0.06]}><CrownSE s={s} flat={flat} /></group>;

/* ======================================================================== */
/* 01 — hook: DRONE dive over the Tower at dusk onto a thief with the crown  */
/* ======================================================================== */
export const S01Hook: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, dur, 12.5, 19.5, Easing.linear);
  const B: V3 = [23.6, 0, z];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [170, 125, 270], l: [0, 6, 0], fov: 38 },
          { f: dur * 0.55, p: [62, 34, 82], l: [22, 2, 16], fov: 40 },
          { f: dur, p: [24.8, 1.9, z + 3.6], l: [23.6, 1.15, z], fov: 44 },
        ]} />
        <DuskLights at={[23, 0, 17]} size={22} />
        <TowerComplex dusk />
        <Toon3D who="bloodrogue" p={B} yaw={0.1} expr="sneaky" pose="carry" walk={f * 0.3} lean={0.14} bob={Math.abs(Math.sin(f * 0.3)) * 0.05} fixR={<HeldCrown />} />
        <Sparkles3 at={[23.6, 1.0, z + 0.25]} r={0.25} n={6} size={0.12} />
        <Post bloom={0.9} threshold={0.7} vignette={0.5} />
      </Stage>
      <Over><Word x={540} y={360} text="1671" t={(f - 3) / 10} s={1.25} rot={-4} color="#FFD84A" /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 02 — "And the king gave him a reward." OTS over Blood toward the throne   */
/* ======================================================================== */
export const S02Reward: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const give = ease(f, 6, 22, 0, 1);
  const got = f > 26;
  const K: V3 = [THRONE[0], THRONE[1], THRONE[2] + 0.15];
  const B: V3 = [0.95, 0.25, -13.55];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [3.0, 1.95, -10.8], l: [-0.35, 1.55, -15.3], fov: 40 }, { f: dur, p: [2.7, 1.9, -11.5], l: [-0.35, 1.55, -15.3], fov: 38 }]} />
        <RoomLights sun={0.6} />
        <ThroneRoom3 />
        <Toon3D who="king" p={K} yaw={0.2} sit expr={got ? "happy" : "smug"} pose={lerpP3("idle", "give", give)} fixR={!got ? <Pouch3 /> : undefined} />
        <Toon3D who="bloodrogue" p={B} yaw={yawTo(B, K)} expr={got ? "happy" : "shocked"} pose={got ? "cheer" : lerpP3("idle", "grab", give)} bob={got ? Math.abs(Math.sin(f * 0.4)) * 0.12 : 0} fixR={got ? <Pouch3 /> : undefined} />
        <Spaniel3 p={[-1.5, 0.25, -13.9]} ry={0.4} />
        {got && <Sparkles3 at={[0.9, 1.6, -13.6]} r={0.35} n={8} size={0.12} />}
        <Post />
      </Stage>
      <Over><Word x={760} y={520} text="?!" t={(f - 30) / 10} s={0.9} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 03 — "Colonel Thomas Blood dresses up as a priest" — 180° bullet orbit    */
/* ======================================================================== */
export const S03Disguise: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const at = msF(6959) - from + 2;
  const priest = f >= at + 5;
  const C: V3 = [-33, 0, 57.2];
  const a = ease(f, 0, dur, -0.9, 1.6, Easing.inOut(Easing.sin));
  const r = ease(f, 0, dur, 3.4, 2.6);
  const cam: V3 = [C[0] + Math.sin(a) * r, 1.25 + Math.sin(a) * 0.15, C[2] + Math.cos(a) * r];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam, l: [C[0], 1.15, C[2]], fov: 42 }]} />
        <DayLights at={C} size={10} />
        <TowerComplex port={0.95} />
        <Toon3D who={priest ? "blood" : "bloodrogue"} p={C} yaw="camera" expr={priest ? "smug" : "sneaky"} pose={priest ? "hips" : f > at - 12 ? "armsUp" : "sneaky"} tilt={priest ? -0.1 : 0} squash={f > at - 12 && f < at ? 1 + Math.sin((f - at) * 0.9) * 0.06 : 1} />
        <Poof3 p={[C[0], 0.2, C[2]]} at={at} len={20} s={1.1} />
        {priest && <Sparkles3 at={[C[0], 1.2, C[2]]} r={0.55} n={10} size={0.14} />}
        <Post />
      </Stage>
      <Over><NameTag text="COLONEL THOMAS BLOOD" sub="Irish adventurer" f={f} at={2} y={330} /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 04 — "and befriends the old jewel keeper" — low-angle hero two-shot       */
/* ======================================================================== */
export const S04Befriend: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const shake = Math.sin(f * 0.7) * 0.05;
  const hs: Pose3 = { L: P3.idle.L, R: [0.08, 0.7 + shake, 0.38] };
  const A: V3 = [-8, 0, 30], E: V3 = [-6.85, 0, 30];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-7.2, 0.6, 34.4], l: [-7.42, 1.2, 30], fov: 42 }, { f: dur, p: [-7.55, 0.65, 33.8], l: [-7.42, 1.22, 30], fov: 42 }]} />
        <DayLights at={[-7.4, 0, 30]} size={10} />
        <TowerComplex />
        <Toon3D who="blood" p={A} yaw={yawTo(A, E) - 0.35} expr="smug" pose={hs} />
        <Toon3D who="edwards" p={E} yaw={yawTo(E, A) + 0.35} expr="happy" talk={chat(f, 1, 2)} pose={hs} bob={Math.abs(Math.sin(f * 0.35)) * 0.03} />
        <Hearts3 p={[-7.4, 1.6, 30.2]} from={4} n={3} s={0.3} />
        <Post />
      </Stage>
      <Over><NameTag text="TALBOT EDWARDS" sub="Keeper of the Jewels, age 77" f={f} at={6} y={330} /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 05 — "at the Tower of London." — DRONE crane-up reveal                   */
/* ======================================================================== */
export const S05Tower: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const shake = Math.sin(f * 0.7) * 0.05;
  const hs: Pose3 = { L: P3.idle.L, R: [0.08, 0.7 + shake, 0.38] };
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [-7.5, 1.4, 33.6], l: [-7.4, 1.4, 30], fov: 44 },
          { f: dur * 0.45, p: [-16, 14, 52], l: [-6, 6, 24], fov: 42 },
          { f: dur, p: [-78, 80, 165], l: [0, 6, 0], fov: 40 },
        ]} />
        <DayLights at={[0, 0, 10]} size={70} />
        <TowerComplex />
        <Toon3D who="blood" p={[-8, 0, 30]} yaw={1.2} expr="smug" pose={hs} />
        <Toon3D who="edwards" p={[-6.85, 0, 30]} yaw={-1.2} expr="happy" talk={chat(f)} pose={hs} />
        <Post />
      </Stage>
      <Over><NameTag text="THE TOWER OF LONDON" f={f} at={8} y={300} /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 06 — "He even offers to marry his nephew to the keeper's daughter."       */
/* ======================================================================== */
export const S06Marriage: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const nephew = msF(13126) - from;
  const push = ease(f, nephew - 6, nephew + 6, 0, 1);
  const L: V3 = [-0.85, 0, 1.45], N: V3 = [0.75 - push * 0.25, 0, 1.6], B: V3 = [1.45, 0, 1.15];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-0.5, 1.5, 6.9], l: [0.3, 1.0, 1.3], fov: 46 }, { f: dur, p: [0.9, 1.45, 6.5], l: [0.3, 1.0, 1.3], fov: 46 }]} />
        <RoomLights sun={0.35} />
        <Parlour3 />
        <Toon3D who="lizzie" p={L} yaw={yawTo(L, N) - 0.6} expr={f > nephew + 6 ? "love" : "neutral"} pose={f > nephew + 6 ? "heart" : "idle"} tilt={f > nephew + 6 ? 0.12 : 0} />
        <Toon3D who="son" p={N} yaw={yawTo(N, L) + 0.5} expr={f > nephew ? "worried" : "neutral"} lean={push * 0.12} />
        <Toon3D who="blood" p={B} yaw={yawTo(B, L) + 0.4} expr="smug" talk={chat(f, 1, 1)} pose={f > nephew - 6 ? "pointFwd" : "hips"} />
        <Hearts3 p={[-0.85, 1.55, 1.5]} from={nephew + 6} n={4} s={0.28} />
        <Post />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 07 — "So the happy old man shows them the crown jewels." — behind thieves */
/* ======================================================================== */
export const S07Show: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const open = ease(f, 4, 26, 0, 1);
  const seen = f > 20;
  const back = Math.PI;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.3, 2.05, 2.9], l: [0, 1.15, -4.2], fov: 44 }, { f: dur, p: [0.15, 1.9, 1.9], l: [0, 1.15, -4.2], fov: 42 }]} />
        <RoomLights sun={0.25} />
        <JewelHouse3 grille={open} />
        <Toon3D who="edwards" p={[-1.35, 0, -2.6]} yaw={0.7} expr="happy" pose={f > 18 ? "present" : "idle"} talk={chat(f, 1, 3)} />
        <Toon3D who="blood" p={[-0.45, 0, -0.75]} yaw={back - 0.15} expr={seen ? "shocked" : "smug"} squash={seen ? 1 + Math.sin(f * 0.6) * 0.02 : 1} />
        <Toon3D who="hunt" p={[0.5, 0, -0.55]} yaw={back + 0.2} expr={seen ? "shocked" : "neutral"} />
        <Toon3D who="perrot" p={[1.15, 0, -0.15]} yaw={back + 0.4} expr={seen ? "shocked" : "neutral"} />
        <Post bloom={0.8} threshold={0.75} />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 08 — macro orbit around the crown (depth of field)                        */
/* ======================================================================== */
export const S08Jewels: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const C = JEWEL.crown;
  const a = ease(f, 0, dur, -0.7, 0.7, Easing.linear);
  const cam: V3 = [C[0] + Math.sin(a) * 0.75, 1.48, C[2] + Math.cos(a) * 0.75];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam, l: [C[0], C[1] + 0.17, C[2]], fov: 38 }]} />
        <RoomLights sun={0.3} />
        <JewelHouse3 grille={1} />
        <pointLight position={[C[0] + 0.4, C[1] + 0.8, C[2] + 0.8]} color="#FFF0D0" intensity={2.5} distance={3} />
        <PostFX focus={[C[0], C[1] + 0.15, C[2]]} bokeh={4} bloom={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 09 — "Big mistake." low dutch angle, mallet rising behind the keeper      */
/* ======================================================================== */
const ED: V3 = [0, 0, -1.6], BL: V3 = [0.36, 0, -2.12];
const WIND: Pose3 = { L: [-0.06, 0.66, 0.22], R: [0.06, 1.3, -0.08] };
const STRIKE: Pose3 = { L: [-0.06, 0.66, 0.22], R: [0.1, 1.3, 0.3] };
export const S09Mistake: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const lift = ease(f, 2, 16, 0, 1, Easing.out(Easing.cubic));
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.45, 0.5, 1.7], l: [0.2, 1.25, -1.9], fov: 44, roll: 0.14 }, { f: dur, p: [0.4, 0.5, 1.35], l: [0.2, 1.3, -1.9], fov: 44, roll: 0.18 }]} />
        <RoomLights sun={0.25} />
        <JewelHouse3 grille={1} />
        <Toon3D who="edwards" p={ED} yaw={0.1} expr="happy" pose="present" talk={chat(f, 1, 5)} />
        <Toon3D who="blood" p={BL} yaw={yawTo(BL, ED)} expr="sneaky" pose={lerpP3("idle", WIND, lift)} holdR={<Mallet3 />} holdRRot={[ease(lift, 0, 1, 0.2, -0.7), 0, 0]} />
        <Post />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 10 — "Bonk!" profile view of the strike, impact flash                     */
/* ======================================================================== */
export const S10Bonk: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 3;
  const k = ease(f, 0, hit, 0, 1, Easing.in(Easing.quad));
  const down = f >= hit;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [2.9, 1.3, -0.05], l: [0.18, 1.15, -1.86], fov: 38 }, { f: dur, p: [2.6, 1.28, -0.25], l: [0.18, 1.12, -1.86], fov: 36 }]} shake={f >= hit && f < hit + 8 ? 0.04 * (1 - (f - hit) / 8) : 0} />
        <RoomLights sun={0.25} />
        <JewelHouse3 grille={1} />
        <Toon3D who="edwards" p={ED} yaw={0.1} expr={down ? "dazed" : "happy"} pose={down ? "shrug" : "present"} squash={down ? 0.84 + Math.min(0.16, (f - hit) * 0.02) : 1} tilt={down ? Math.sin(f * 0.5) * 0.15 : 0} />
        {down && <Dizzy3 p={[ED[0], 1.42, ED[2]]} r={0.3} />}
        <Toon3D who="blood" p={BL} yaw={yawTo(BL, ED)} expr="determined" pose={lerpP3(WIND, STRIKE, k)} holdR={<Mallet3 />} holdRRot={[ease(k, 0, 1, -0.7, 2.35), 0, 0]} />
        <Post bloom={0.9} />
      </Stage>
      <Over><Word x={560} y={520} text="BONK!" t={(f - hit) / 6} s={1.3} rot={-10} /></Over>
      <Flash f={f} at={hit} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 11 — "They flatten the crown with a mallet," — top-down, slow roll        */
/* ======================================================================== */
export const S11Flatten: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hits = [9, 21, 33, 45];
  const n = hits.filter((h) => f >= h).length;
  const sw = (() => { for (const h of hits) { if (f < h) return clamp01(1 - (h - f) / 4); if (f < h + 8) return 1 - clamp01((f - h - 2) / 6); } return 0; })();
  const last = hits.filter((h) => f >= h).pop() ?? -100;
  const ph = f - last;
  const CR: V3 = [1.2, 0, 0.3];
  const BB: V3 = [0.56, 0, 0.3];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1.15, 5.0, 0.75], l: [1.05, 0.6, 0.35], fov: 44, roll: -0.2 }, { f: dur, p: [1.15, 4.3, 0.72], l: [1.05, 0.6, 0.35], fov: 44, roll: 0.25 }]} shake={ph >= 0 && ph < 5 ? 0.03 : 0} />
        <RoomLights sun={0.3} />
        <JewelHouse3 grille={1} />
        <Crate3 p={CR} />
        <group position={[CR[0], 0.61, CR[2]]}><CrownSE s={0.9} flat={Math.min(0.92, n * 0.25)} /></group>
        <Toon3D who="blood" p={BB} yaw={Math.PI / 2} expr="determined" pose={lerpP3({ L: [-0.06, 0.66, 0.22], R: [0.06, 1.28, -0.05] }, { L: [-0.06, 0.66, 0.22], R: [0.12, 0.88, 0.4] }, sw)} holdR={<Mallet3 />} holdRRot={[ease(sw, 0, 1, -0.5, 2.55), 0, 0]} />
        <Toon3D who="edwards" p={[-0.4, 0, 1.6]} yaw={0.5} lying={Math.PI / 2} expr="dazed" />
        <Dizzy3 p={[-0.95, 0.35, 1.55]} r={0.28} />
        <Post />
      </Stage>
      <Over>
        {hits.map((h, i) => <Word key={h} x={i % 2 ? 820 : 300} y={i % 2 ? 640 : 560} text={i % 2 ? "CLANG!" : "BONK!"} t={(f - h) / 5} s={0.6} rot={i % 2 ? 10 : -10} />)}
      </Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 12 — "stuff the orb down their pants," — tilt down from face to pants     */
/* ======================================================================== */
export const S12Orb: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = ease(f, 6, 20, 0, 1, Easing.in(Easing.quad));
  const inside = f > 20;
  const P: V3 = [0, 0, 0];
  const pose = inside ? "hips" : lerpP3("carry", "stuff", k);
  const orbY = 0.72 - k * 0.24;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.15, 1.3, 2.1], l: [0, 1.05, 0], fov: 40 }, { f: 20, p: [0.12, 1.0, 1.9], l: [0, 0.62, 0], fov: 40 }, { f: dur, p: [0.25, 1.05, 2.3], l: [0, 0.75, 0], fov: 42 }]} />
        <RoomLights sun={0.3} />
        <JewelHouse3 grille={1} />
        <Toon3D who="perrot" p={P} yaw={0} expr={inside ? "worried" : "sneaky"} pose={pose} bulge={inside ? ease(f, 20, 26, 0, 1.2, Easing.out(Easing.back(3))) : 0} walk={inside ? f * 0.25 : null} lean={inside ? Math.sin(f * 0.25) * 0.08 : 0} />
        {!inside && <group position={[0, orbY, 0.22 - k * 0.06]}><Orb3 s={0.9} /></group>}
        {inside && <Sparkles3 at={[0, 0.5, 0.25]} r={0.12} n={4} size={0.08} />}
        {inside && <pointLight position={[0, 0.5, 0.35]} color="#FFD060" intensity={0.6} distance={1.2} />}
        <Post />
      </Stage>
      <Over><Word x={760} y={540} text="ahem" t={(f - 28) / 8} s={0.55} rot={6} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 13 — "and saw the sceptre in half." — close side dolly                    */
/* ======================================================================== */
export const S13Saw: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const split = 34;
  const sawing = f < split;
  const gap = f > split ? ease(f, split, split + 8, 0, 0.18, Easing.out(Easing.cubic)) : 0;
  const tilt = f > split ? ease(f, split, split + 10, 0, 0.25) : 0;
  const C: V3 = [0.95, 0, 0];
  const H: V3 = [0.32, 0, 0.12];
  const toward = yawTo(H, C);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1.15, 1.15, 2.7], l: [0.62, 0.82, 0], fov: 40 }, { f: dur, p: [0.5, 1.1, 2.55], l: [0.62, 0.8, 0], fov: 40 }]} linear />
        <RoomLights sun={0.3} />
        <JewelHouse3 grille={1} />
        <Crate3 p={C} />
        <group position={[C[0], 0.64, C[2]]} rotation={[0, Math.PI / 2, Math.PI / 2]}><Sceptre3 s={0.9} gap={gap} tilt={tilt} /></group>
        <Toon3D who="hunt" p={H} yaw={toward} expr={sawing ? "determined" : "happy"} pose={sawing ? (Math.floor(f / 3) % 2 ? { L: [-0.04, 0.62, 0.34], R: [0.06, 0.8, 0.5] } : { L: [-0.04, 0.62, 0.34], R: [0.06, 0.8, 0.26] }) : "cheer"} holdR={sawing ? <Saw3 /> : undefined} holdRRot={[2.3, 0, 0]} />
        <Sparks3 p={[C[0], 0.66, C[2]]} f={f} on={sawing} />
        {!sawing && <Sparkles3 at={[C[0], 0.8, C[2]]} r={0.3} n={6} size={0.1} />}
        <Post bloom={0.9} />
      </Stage>
      <Over><Word x={760} y={520} text="SCRITCH" t={(f - 2) / 6} s={0.6} rot={-6} color="#FFF" /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 14 — "But the keeper's son walks in" — OTS from the corridor + dolly zoom */
/* ======================================================================== */
export const S14Son: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const at = msF(24539) - from;
  const open = ease(f, at, at + 5, 0, 1, Easing.out(Easing.cubic));
  const froze = f > at + 3;
  const jit = (s: number) => (froze ? Math.sin(f * 2.3 + s) * 0.01 : 0);
  const W: V3 = [-4.95, 0, 1.2];
  const D: V3 = [-4.0, 1.3, 1.2];
  const B: V3 = [-2.1, 0, 1.55], P: V3 = [-1.4, 0, 0.75], Hh: V3 = [-1.2, 0, 2.0];
  const dz = ease(f, at + 3, dur, 0, 1, Easing.inOut(Easing.cubic));
  const camX = -7.2 + dz * 2.1;
  const fov = 30 + dz * 26; // dolly zoom: push in while widening
  const swing = Math.floor(f / 4) % 2;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [camX, 1.6, 1.45], l: [D[0] + 2, 1.15, 1.25], fov }]} shake={froze && f < at + 10 ? 0.02 : 0} />
        <RoomLights sun={0.25} />
        <JewelHouse3 grille={1} door={open} />
        <Toon3D who="wythe" p={W} yaw={Math.PI / 2} expr="angry" pose={f > at + 8 ? "point" : "idle"} />
        <Toon3D who="blood" p={[B[0] + jit(1), 0, B[2]]} yaw={froze ? yawTo(B, D) : 1.6} expr={froze ? "shocked" : "determined"} pose={froze ? "armsUp" : swing ? "hammerUp" : "hammerDown"} holdR={<Mallet3 />} />
        <Toon3D who="perrot" p={[P[0], 0, P[2] + jit(2)]} yaw={froze ? yawTo(P, D) : 0.5} expr={froze ? "shocked" : "sneaky"} bulge={1.2} pose={froze ? "armsUp" : "hips"} />
        <Toon3D who="hunt" p={[Hh[0] + jit(3), 0, Hh[2]]} yaw={froze ? yawTo(Hh, D) : 2.4} expr={froze ? "shocked" : "determined"} pose={froze ? "armsUp" : Math.floor(f / 3) % 2 ? "saw1" : "saw2"} holdR={<Saw3 />} />
        <pointLight position={[-5.8, 2.4, 1.6]} color="#FFE0B0" intensity={froze ? 3 : 1.6} distance={5} />
        <Post />
      </Stage>
      <Over>
        {froze && [380, 560, 740].map((x, i) => <Bang key={x} x={x} y={760 - i * 20} t={(f - at - 4 - i * 2) / 6} s={0.8} />)}
        <NameTag text="WYTHE EDWARDS" sub="the keeper's son, back from war" f={f} at={at + 12} y={300} />
      </Over>
      <Flash f={f} at={at + 2} len={3} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 15 — "Blood runs for the gate," — reverse tracking shot                   */
/* ======================================================================== */
export const S15Run: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const x = ease(f, 0, dur, -20, -30, Easing.linear);
  const Z = 57.2;
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [x - 3.4, 0.75, Z + 0.6], l: [x, 1.1, Z], fov: 46, roll: -0.05 }]} />
        <DayLights at={[x, 0, Z]} size={12} />
        <TowerComplex port={0.6} />
        <Toon3D who="blood" p={[x, 0, Z]} yaw={-Math.PI / 2} expr="shocked" pose="run" walk={f * 0.75} run lean={0.2} holdL={<group rotation={[0, 0, 0]}><CrownSE s={0.6} flat={0.9} /></group>} holdLRot={[0, 0, Math.PI]} />
        <Toon3D who="guard" p={[x + 3.2, 0, Z - 0.5]} yaw={-Math.PI / 2} expr="angry" pose="run" walk={f * 0.75 + 1} run lean={0.2} />
        <Toon3D who="wythe" p={[x + 5.4, 0, Z + 0.6]} yaw={-Math.PI / 2} expr="shout" pose="shout" walk={f * 0.75 + 2} run lean={0.15} />
        {[0, 1, 2].map((i) => <Dust3 key={i} p={[x + 0.4 + ((f * 0.2 + i * 0.6) % 1.8), 0, Z]} t={((f * 0.08 + i * 0.33) % 1)} s={0.35} n={5} />)}
        <Post />
      </Stage>
      <Over><SpeedLines y={900} h={700} dir={-1} o={0.5} /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 16 — "gets tackled," — ground-level, the gate behind                      */
/* ======================================================================== */
export const S16Tackle: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 6;
  const k = clamp01(f / hit);
  const B: V3 = [-34.4, 0, 58.6];
  const gx = B[0] + 2.6 - k * 2.2, gy = Math.sin(k * Math.PI) * 0.8;
  const c = clamp01((f - hit) / 16);
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-31.2, 0.3, 55.2], l: [-35.5, 0.9, 59.5], fov: 44 }, { f: dur, p: [-31.6, 0.3, 55.6], l: [-35.5, 0.7, 59.5], fov: 42 }]} shake={f >= hit && f < hit + 8 ? 0.05 : 0} />
        <DayLights at={B} size={10} />
        <TowerComplex port={0.5} />
        {f < hit ? (
          <>
            <Toon3D who="blood" p={B} yaw={-Math.PI / 2 + 0.4} expr="shocked" pose="run" walk={f * 0.75} run lean={0.2} />
            <Toon3D who="guard" p={[gx, gy, B[2] - 0.2]} yaw={-Math.PI / 2 + 0.3} expr="shout" pose="grab" lean={1.1 * k} />
          </>
        ) : (
          <>
            <Toon3D who="blood" p={[B[0] - 0.6, 0, B[2]]} yaw={0.4} lying={Math.PI / 2} expr="dazed" />
            <Toon3D who="guard" p={[B[0] - 0.2, 0.35, B[2] + 0.05]} yaw={0.4} lying={-1.3} expr="determined" pose="grab" />
            <Dizzy3 p={[B[0] - 1.5, 0.45, B[2] + 0.35]} r={0.28} />
          </>
        )}
        <Dust3 p={[B[0] - 0.4, 0, B[2]]} t={clamp01((f - hit) / 14)} s={1.1} />
        {f >= hit && <group position={[B[0] - 0.2 + c * 2.2, 0.4 + Math.sin(c * Math.PI) * 1.6, B[2] - 0.3 - c * 2.4]} rotation={[(f - hit) * 0.5, (f - hit) * 0.3, 0]}><CrownSE s={0.6} flat={0.9} /></group>}
        <Post />
      </Stage>
      <Over><Word x={540} y={500} text="OOF!" t={(f - hit) / 6} s={1.1} rot={8} /></Over>
      <Flash f={f} at={hit} len={3} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 17 — "It was a gallant attempt! It was for a crown!" — hero orbit + crash zoom */
/* ======================================================================== */
export const S17Yell: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const crownAt = msF(30794) - from;
  const push = ease(f, crownAt - 4, crownAt + 5, 0, 1, Easing.out(Easing.cubic));
  const C: V3 = [-29, 0, 56.6];
  const phi = ease(f, 0, dur, -0.45, -0.85, Easing.inOut(Easing.sin));
  const r = ease(f, 0, crownAt, 3.0, 2.6) - push * 1.15;
  const cam: V3 = [C[0] + Math.cos(phi) * r, 0.75 + push * 0.35, C[2] + Math.sin(phi) * r];
  const talk = speak(g, 8);
  const struggle = Math.sin(f * 0.22) * 0.03;
  const yb = yawTo(C, cam);
  const side = (k: number): V3 => [C[0] + Math.cos(yb) * 0.75 * k, 0, C[2] - Math.sin(yb) * 0.75 * k];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: cam, l: [C[0], 1.2 + push * 0.05, C[2]], fov: 42 + push * 4, roll: push * -0.08 }]} />
        <DayLights at={C} size={8} />
        <TowerComplex port={0.5} />
        <Toon3D who="guard" p={side(1)} yaw={yb - 0.9} expr="determined" pose={{ L: P3.idle.L, R: [0.1, 0.8, 0.4] }} />
        <Toon3D who="guard" p={side(-1)} yaw={yb + 0.9} expr="angry" pose={{ L: P3.idle.L, R: [0.1, 0.8, 0.4] }} />
        <Toon3D who="blood" p={[C[0] + struggle, 0, C[2]]} yaw={yb} expr="shout" talk={Math.max(talk, f < 19 ? chat(f, 0.8) : 0)} pose={{ L: [-0.2, 0.6, 0.1], R: [0.24, 1.25 + Math.sin(f * 0.16) * 0.03, 0.12] }} tilt={Math.sin(f * 0.12) * 0.07} />
        <group position={[C[0] + 0.9, 0, C[2] + 0.9]}><CrownSE s={0.6} flat={0.9} /></group>
        <Post />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 18 — "Then he demands to see the king." — push in through the cell bars   */
/* ======================================================================== */
export const S18Demand: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.25, 1.45, 4.8], l: [0, 1.25, 0], fov: 40 }, { f: dur, p: [0.25, 1.35, 2.75], l: [0, 1.25, 0], fov: 42 }]} />
        <RoomLights sun={0.2} />
        <Cell3 />
        <pointLight position={[0.4, 1.8, 1.6]} intensity={2} distance={4} color="#DDE6FF" />
        <Toon3D who="blood" p={[0, 0, 0.2]} yaw={0} expr="angry" talk={chat(f, 1.1)} pose={{ L: P3.hips.L, R: [0.22, 1.25, 0.14 + Math.sin(f * 0.4) * 0.03] }} />
        <Post />
      </Stage>
      <Over>
        <Bubble x={760} y={600} t={(f - 6) / 10} tail={-1} w={280} h={210}>
          <g transform="translate(0 50) scale(0.62)">
            <path d="M -44 0 L -50 -40 L -26 -18 L 0 -48 L 26 -18 L 50 -40 L 44 0 Z" fill="#F2C440" stroke="#171314" strokeWidth={5} strokeLinejoin="round" />
            <rect x={-46} y={-4} width={92} height={18} fill="#F2C440" stroke="#171314" strokeWidth={5} />
          </g>
          <text x={88} y={-40} fontFamily={FONT} fontSize={70} fill="#C8202A">!</text>
        </Bubble>
      </Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 19 — "And King Charles the Second actually meets him." — crane down hall  */
/* ======================================================================== */
export const S19Meet: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const z = ease(f, 0, 44, -3, -12.2);
  const kneel = ease(f, 44, 56, 0, 1);
  const K: V3 = [THRONE[0], THRONE[1], THRONE[2] + 0.15];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 7.6, 6.8], l: [0, 1.4, -11], fov: 42 }, { f: dur, p: [1.7, 1.7, -6.2], l: [0, 1.3, -13.6], fov: 42 }]} />
        <RoomLights sun={0.5} />
        <ThroneRoom3 />
        <Toon3D who="king" p={K} yaw={0} sit expr={f > 50 ? "smug" : "neutral"} pose="chin" />
        <Spaniel3 p={[-1.6, 0.25, -14.1]} ry={0.4} />
        <Spaniel3 p={[-1.1, 0.25, -13.7]} ry={0.1} seed={3} />
        <Toon3D who="guard" p={[1.2, 0, z + 0.4]} yaw={Math.PI} expr="determined" pose="hold" holdR={<Halberd3 />} holdRRot={[0, 0, 0]} walk={f < 44 ? f * 0.3 : null} />
        <Toon3D who="blood" p={[0, 0, z]} yaw={Math.PI} expr="smug" walk={f < 44 ? f * 0.3 + 1 : null} pose={kneel > 0 ? lerpP3("chained", "bow", kneel) : "chained"} lean={kneel * 0.35} />
        {[-3.4, 3.4].map((x) => <Toon3D key={x} who="guard" p={[x, 0, -12.4]} yaw={x < 0 ? 0.9 : -0.9} expr="neutral" pose="hold" holdR={<Halberd3 />} holdRRot={[0, 0, 0]} />)}
        <Post />
      </Stage>
      <Over><NameTag text="KING CHARLES II" f={f} at={10} y={290} /></Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 20 — the King: "What if I should give you your life?"                    */
/* ======================================================================== */
export const S20King: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const K: V3 = [THRONE[0], THRONE[1], THRONE[2] + 0.15];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.85, 1.55, K[2] + 2.3], l: [0, 1.78, K[2]], fov: 38 }, { f: dur, p: [0.35, 1.5, K[2] + 1.85], l: [0, 1.78, K[2]], fov: 38 }]} />
        <RoomLights sun={0.5} />
        <ThroneRoom3 />
        <Toon3D who="king" p={K} yaw={0.15} sit expr="smug" talk={speak(g, 10)} pose={f > 30 ? { L: P3.chin.L, R: [0.3, 1.0, 0.3] } : "chin"} tilt={Math.sin(f * 0.08) * 0.08} />
        <Post />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 21 — Blood: "I would endeavour to deserve it, Sire!" — OTS from the throne */
/* ======================================================================== */
export const S21Bow: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const g = from + f;
  const bow = ease(f, 36, 48, 0, 1);
  const K: V3 = [THRONE[0], THRONE[1], THRONE[2] + 0.15];
  const B: V3 = [0.15, 0, -12.2];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [-0.55, 2.2, K[2] - 0.35], l: [0.15, 1.05, B[2]], fov: 36 }, { f: dur, p: [-0.5, 2.1, K[2] - 0.1], l: [0.15, 1.0, B[2]], fov: 34 }]} />
        <RoomLights sun={0.5} />
        <ThroneRoom3 />
        <Toon3D who="king" p={K} yaw={0} sit expr="smug" pose="chin" />
        <Toon3D who="blood" p={B} yaw={Math.PI} expr={bow > 0.5 ? "happy" : "determined"} talk={speak(g, 11)} pose={bow > 0 ? lerpP3("heart", "bow", bow) : "heart"} lean={bow * 0.4} />
        <PostFX focus={[B[0], 1.0, B[2]]} bokeh={2.5} />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 22 — "The king pardons him," — top-down insert, the seal slams down       */
/* ======================================================================== */
export const S22Pardon: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const hit = 14;
  const raise = ease(f, 0, 10, 0, 1);
  const down = f >= hit;
  const T: V3 = [2.6, 0, -11];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [T[0] + 0.05, 2.25, T[2] + 0.5], l: [T[0], 0.8, T[2] - 0.05], fov: 40, roll: 0.1 }, { f: dur, p: [T[0] + 0.05, 2.05, T[2] + 0.45], l: [T[0], 0.8, T[2] - 0.05], fov: 40, roll: 0.05 }]} shake={down && f < hit + 6 ? 0.03 : 0} />
        <RoomLights sun={0.5} />
        <ThroneRoom3 />
        <group position={T}>
          <mesh position={[0, 0.74, 0]} castShadow receiveShadow><boxGeometry args={[1.2, 0.06, 0.8]} /><meshStandardMaterial color="#6A3E1E" roughness={0.6} /></mesh>
          {[[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]].map(([x, z], i) => <mesh key={i} position={[x, 0.36, z]}><boxGeometry args={[0.06, 0.72, 0.06]} /><meshStandardMaterial color="#5A3418" /></mesh>)}
          <group position={[0.05, 0.775, 0.02]}><Pardon3 stamped={down ? boing(f, hit, 8) : 0} /></group>
        </group>
        <Toon3D who="king" p={[T[0] + 0.15, 0, T[2] - 0.62]} yaw={0} expr={down ? "happy" : "smug"} pose={down ? lerpP3("stamp", "stampDown", 1) : lerpP3("idle", "stamp", raise)} holdR={<Stamp3 />} holdRRot={[Math.PI, 0, 0]} />
        <Post />
      </Stage>
      <Over><Word x={560} y={560} text="PARDONED!" t={(f - hit - 1) / 6} s={0.95} rot={-6} color="#FFD84A" /></Over>
      <Flash f={f} at={hit} len={3} />
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 23 — "and gives him land in Ireland worth £500 a year." — DRONE flyover    */
/* ======================================================================== */
export const S23Ireland: React.FC<TShot> = ({ from, dur }) => {
  const f = useCurrentFrame();
  const money = msF(43523) - from;
  const B: V3 = [0, irelandY(0, 0), 0];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[
          { f: 0, p: [-80, 70, 170], l: [10, 15, -120], fov: 42 },
          { f: 40, p: [-14, 14, 34], l: [0, B[1] + 2, -4], fov: 42 },
          { f: dur, p: [1.4, B[1] + 1.8, 5.2], l: [0, B[1] + 1.3, 0], fov: 44 },
        ]} />
        <Lights bg="#CFE4F0" sun={2.4} keyPos={[40, 60, 50]} keyColor="#FFF0D8" shadowAt={B} shadowSize={12} hemi={0.8} sky="#BFD8FF" ground="#5A7A3A" />
        <Ireland3 />
        <Toon3D who="bloodrogue" p={B} yaw="camera" expr="happy" pose={f > money ? "cheer" : "hips"} bob={f > money ? Math.abs(Math.sin(f * 0.4)) * 0.14 : 0} fixR={f > money ? <Pouch3 /> : undefined} />
        <Sheep3 p={[1.9, irelandY(1.9, 0.8), 0.8]} ry={-0.7} seed={1} />
        <Sheep3 p={[-2.1, irelandY(-2.1, -0.9), -0.9]} ry={0.9} seed={2} />
        <Sheep3 p={[-1.2, irelandY(-1.2, 2.4), 2.4]} ry={2.4} seed={3} />
        <Sheep3 p={[3.4, irelandY(3.4, -2.5), -2.5]} ry={-2.2} seed={4} />
        <CoinRain c={[-1.5, B[1], -1.5]} from={money} n={36} area={3} />
        <Post />
      </Stage>
      <Over>
        {f > money - 2 && (
          <g transform={`translate(540 500) scale(${boing(f, money, 12)}) rotate(-3)`}>
            <rect x={-300} y={-90} width={600} height={180} rx={20} fill="url(#gold)" stroke="#171314" strokeWidth={8} />
            <rect x={-284} y={-74} width={568} height={148} rx={14} fill="none" stroke="#FFF4C0" strokeWidth={4} />
            <text x={0} y={-4} textAnchor="middle" fontFamily={FONT} fontSize={96} fill="#FFF" stroke="#171314" strokeWidth={10} paintOrder="stroke">£500</text>
            <text x={0} y={62} textAnchor="middle" fontFamily={FONT} fontSize={46} fill="#5A3A0A">A YEAR, FOREVER</text>
          </g>
        )}
        <NameTag text="IRELAND" f={f} at={msF(43119) - from} y={240} />
      </Over>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 24 — "He stole the king's crown." — symmetric deadpan push-in             */
/* ======================================================================== */
export const S24Stole: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0, 1.25, 2.3], l: [0, 1.0, -0.4], fov: 42 }, { f: dur, p: [0, 1.2, 1.55], l: [0, 1.0, -0.4], fov: 42 }]} />
        <RoomLights sun={0.3} />
        <JewelHouse3 grille={1} jewels={false} />
        <Toon3D who="edwardsbandage" p={[0, 0, -0.4]} yaw={0} expr="neutral" pose="carry" blink={f > 18 && f < 22} fixR={<HeldCrown flat={0.88} s={0.9} />} />
        <Post />
      </Stage>
    </AbsoluteFill>
  );
};

/* ======================================================================== */
/* 25 — "And the king paid him for it." — pull back, deadpan keeper in front  */
/* ======================================================================== */
export const S25Paid: React.FC<TShot> = ({ dur }) => {
  const f = useCurrentFrame();
  const give = ease(f, 4, 18, 0, 1);
  const got = f > 20;
  const K: V3 = [THRONE[0], THRONE[1], THRONE[2] + 0.15];
  const B: V3 = [0.75, 0.25, -13.8];
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [0.35, 1.5, -11.0], l: [0.15, 1.35, -14.6], fov: 40 }, { f: dur, p: [0.55, 1.55, -9.7], l: [0.2, 1.3, -14.6], fov: 40 }]} />
        <RoomLights sun={0.5} />
        <ThroneRoom3 />
        <Toon3D who="king" p={K} yaw={0.25} sit expr="happy" pose={lerpP3("idle", "give", give)} fixR={!got ? <Pouch3 /> : undefined} />
        <Toon3D who="bloodrogue" p={B} yaw={yawTo(B, K) + (got ? 2.6 : 0)} expr={got ? "happy" : "smug"} pose={got ? "cheer" : lerpP3("idle", "grab", give)} bob={got ? Math.abs(Math.sin(f * 0.4)) * 0.12 : 0} fixR={got ? <Pouch3 /> : undefined} />
        {got && <Sparkles3 at={[0.8, 1.7, -13.7]} r={0.35} n={8} size={0.12} />}
        <Toon3D who="edwardsbandage" p={[0.62, 0, -10.75]} yaw={Math.PI * 0.05} expr="neutral" blink={false} />
        <Post />
      </Stage>
    </AbsoluteFill>
  );
};

export const _k3 = { add, Pardon3, Sceptre3, BYWARD };
