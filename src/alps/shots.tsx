import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Actor } from "../three/Actor";
import { Cam, FONT } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Beam } from "../mail/look";
import { Breath, Choughs, CloudBanks, Drips, PostFX, Spindrift } from "./fx";
import { Bear, Wolf } from "./animals";
import { AlpsMood, Arrow, Blizzard, Boulders, Bow, ChipBox, Excavation, Footprints, HornFlask, IceBlock, LeatherStrips, Meltwater, Mountains, Museum, NeckRing, passY, Pelt, Rock, ShelterRock, ValleyPines } from "./sets";

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Shot: React.FC<{ children: React.ReactNode; bloom?: number; vignette?: number; focus?: V3; bokeh?: number }> = ({ children, bloom = 0.55, vignette = 0.42, focus, bokeh }) => (
  <Stage>
    {children}
    <PostFX bloom={bloom} vignette={vignette} focus={focus} bokeh={bokeh} />
  </Stage>
);
type V3 = [number, number, number];
/** where an actor's mouth is (for breath), facing the camera at `cam` */
const mouth = (x: number, y: number, z: number, cam: [number, number]): V3 => { const dx = cam[0] - x, dz = cam[1] - z, l = Math.hypot(dx, dz) || 1; return [x + (dx / l) * 0.24, y + 1.2, z + (dz / l) * 0.24]; };
const g = passY;
let starTex: THREE.CanvasTexture | null = null;
/** four-point glint star */
const useStar = () => {
  if (starTex) return starTex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 20);
  gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 128, 128);
  for (const [w, h] of [[128, 6], [6, 128]]) { const g2 = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g2.addColorStop(0, "rgba(255,255,255,0.9)"); g2.addColorStop(1, "rgba(255,255,255,0)"); ctx.fillStyle = g2; ctx.fillRect(64 - w / 2, 64 - h / 2, w, h); }
  starTex = new THREE.CanvasTexture(c);
  return starTex;
};

/** 0: a lone traveller crossing the snow saddle under the peaks, footprints behind him; crane up to reveal the pass */
export const ShotClimb: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = f / dur;
  const x = 0.3 + 0.2 * k, z = 12.2 + 2.8 * k;
  return (
    <Shot>
      <AlpsMood mood="clear" shadowAt={[0, 0, 14]} shadowSize={12} />
      <Mountains snow={1} />
      <ValleyPines />
      <Boulders n={50} inner={8} outer={70} />
      <CloudBanks n={9} y={160} r={520} k={0.6} drift={6} />
      <Footprints pts={[[0.1, 2], [0.2, 7], [0.3, 12.2], [x, z]]} />
      <Actor who="otzcape" ground={g} path={{ pts: [[0.3, 12.2], [0.5, 15]], from: 0, to: dur }} expr={[{ at: 0, expr: "determined" }, { at: Math.round(dur * 0.55), expr: "worried" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.45), pose: "shade" }]} />
      <Breath p={mouth(x, g(x, z), z, [1, 19])} every={1.2} />
      <Spindrift at={[0, 0, 14]} size={[22, 14]} n={22} wind={[-5, 1]} k={0.7} ground={g} />
      <Choughs n={4} centre={[-4, 9, 4]} radius={9} />
      <Blizzard at={[0, 2, 14]} size={[16, 6, 14]} n={260} wind={[-4, -0.6, -1]} k={0.45} />
      <Cam dur={dur} from={[0.7, 0.9, 16.6]} to={[1.3, 2.4, 19.8]} lookFrom={[0.3, 1.6, 8]} lookTo={[0, 5, -40]} fov={58} far={3000} />
    </Shot>
  );
};

/** 0b: the kit, locked in old blue ice — the camera circles, light glints off the ice */
export const ShotIce: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, 0);
  const a = 0.75 - (f / dur) * 0.55;
  const star = useStar();
  return (
    <Shot bloom={0.8} focus={[0.2, y0 + 0.3, 0]} bokeh={2.5}>
      <AlpsMood mood="clear" shadowAt={[0, y0, 0]} shadowSize={3} />
      <Mountains snow={1} />
      <group position={[0, y0 + 0.45, 0]}>
        <Bow p={[-0.1, 0.05, 0]} r={[0, 0, Math.PI / 2 - 0.15]} s={0.95} />
        <Arrow p={[0.15, -0.05, 0.18]} r={[0.2, 0, Math.PI / 2 + 0.2]} />
        <Arrow p={[0.05, -0.1, -0.12]} r={[-0.2, 0, Math.PI / 2 - 0.1]} seed={3} />
        <ChipBox p={[0.45, -0.18, 0.1]} r={[0.3, 0.4, 0.2]} s={1.4} flour={0} />
        <IceBlock p={[0, -0.05, 0]} s={0.9} />
      </group>
      <Rock p={[-0.3, y0 - 0.2, -1.6]} s={[2.4, 1.4, 1.2]} seed={6} snowCap={1} />
      {[[0.5, 0.75, 0.35], [-0.4, 0.62, 0.3], [0.1, 0.8, -0.1]].map(([x, y, z], i) => {
        const tw = Math.max(0, Math.sin(f * 0.25 + i * 2.1));
        return (
          <sprite key={i} position={[x, y0 + y, z]} scale={[0.35 * tw, 0.35 * tw, 1]}>
            <spriteMaterial map={star} color="#E8F8FF" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        );
      })}
      <Cam dur={dur} from={[Math.sin(a) * 2.6, y0 + 1.5, Math.cos(a) * 2.6]} to={[Math.sin(a) * 2.6, y0 + 1.5, Math.cos(a) * 2.6]} lookFrom={[0.15, y0 + 0.35, 0]} fov={44} far={3000} />
    </Shot>
  );
};

const Label: React.FC<{ title: string; sub: string; x: number; y: number; at: number }> = ({ title, sub, x, y, at }) => {
  const f = useCurrentFrame();
  const k = ramp(f, at, at + 8);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: x - 3, top: y, width: 6, height: 300 * k, background: "rgba(255,255,255,0.9)" }} />
      <div style={{ position: "absolute", left: x - 14, top: y + 300 * k - 14, width: 28, height: 28, borderRadius: 14, background: "#FFFFFF", boxShadow: "0 0 18px rgba(255,255,255,0.8)", opacity: k }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: y - 170, textAlign: "center", fontFamily: FONT, color: "#FFFFFF", opacity: k, transform: `scale(${0.9 + 0.1 * k})`, textShadow: "0 4px 18px rgba(0,0,0,0.55)" }}>
        <div style={{ fontSize: 74, letterSpacing: 2, WebkitTextStroke: "3px #1A2230" }}>{title}</div>
        <div style={{ fontSize: 58, color: "#FFE9B0", WebkitTextStroke: "3px #1A2230" }}>{sub}</div>
      </div>
    </AbsoluteFill>
  );
};

/** 1: the Lötschen Pass from the air, with its altitude */
export const ShotPass: React.FC<ShotProps> = ({ dur }) => (
  <>
    <Shot>
      <AlpsMood mood="clear" shadowAt={[0, 0, 0]} shadowSize={60} />
      <Mountains snow={1} />
      <Boulders n={50} inner={6} outer={80} />
      <CloudBanks n={12} y={90} r={360} k={0.55} drift={10} />
      <Choughs n={5} centre={[0, 60, 120]} radius={30} s={4} />
      <Cam dur={dur} from={[10, 130, 280]} to={[6, 100, 215]} lookFrom={[0, 20, -60]} lookTo={[0, 12, -60]} fov={56} far={3000} />
    </Shot>
    <Label title="LÖTSCHEN PASS" sub="≈ 2,700 m" x={540} y={560} at={10} />
  </>
);

/** 2a: freezing wind — he leans and staggers into it, breath torn away, snow skating past */
export const ShotWind: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = f / dur;
  const x = 0.1 + 0.25 * k + Math.sin(f * 0.5) * 0.03, z = -0.5 + 0.7 * k;
  return (
    <Shot bloom={0.45} vignette={0.55}>
      <AlpsMood mood="storm" shadowAt={[0, 0, 0]} shadowSize={6} />
      <Mountains snow={1} />
      <Boulders n={30} inner={4} outer={40} />
      <Actor who="otzcape" ground={g} path={{ pts: [[0.1, -0.5], [0.35, 0.2]], from: 0, to: dur }} expr="worried" pose={[{ at: 0, pose: "shade" }, { at: Math.round(dur * 0.5), pose: "carry" }]} yawOffset={Math.sin(f * 0.6) * 0.12} />
      <Breath p={mouth(x, g(x, z), z, [1.7, 2.8])} every={0.7} wind={[-1.6, 0.1, 0.4]} />
      <Spindrift at={[0, 0, 0]} size={[14, 10]} n={30} wind={[-9, 2]} k={1} ground={g} />
      <Blizzard at={[0, 1.4, 0]} size={[12, 5, 10]} n={1100} wind={[-11, -1.2, 2.5]} />
      <Cam dur={dur} from={[1.9, 1.45, 3.0]} to={[1.5, 1.4, 2.6]} lookFrom={[0, 1.25, 0.4]} fov={50} far={3000} shake={0.18} />
    </Shot>
  );
};

/** 2b: a brown bear rears on the rocks */
export const ShotBear: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, -2) + 0.9;
  return (
    <Shot bloom={0.5} vignette={0.5}>
      <AlpsMood mood="storm" shadowAt={[0, y0, -2]} shadowSize={5} />
      <Mountains snow={1} />
      <Rock p={[0, y0 - 0.55, -2]} s={[2.2, 1.0, 1.6]} seed={5} snowCap={0.4} />
      <Rock p={[-2.4, y0 - 0.9, -3.2]} s={[1.6, 1.3, 1.3]} seed={7} snowCap={0.4} />
      <Bear p={[0.2, y0, -2]} ry={0.55} s={1.15} pose="roar" rise={0.55 + 0.45 * ramp(f, 0, 8)} />
      <Breath p={[0.9, y0 + 2.0, -1.4]} every={0.5} wind={[0.6, 0.2, 0.8]} size={0.5} />
      <directionalLight position={[3, y0 + 3, 4]} intensity={2.2} color="#E8EEF6" />
      <pointLight position={[1.6, y0 + 1.6, 0.6]} intensity={10} distance={6} color="#FFF0DC" />
      <Spindrift at={[0, y0, -1]} size={[8, 6]} n={14} wind={[-7, 1]} k={0.8} />
      <Blizzard at={[0, y0 + 1, -1]} size={[10, 5, 8]} n={500} wind={[-8, -1, 2]} k={0.7} />
      <Cam dur={dur} from={[2.4, y0 + 0.2, 1.9]} to={[2.0, y0 + 0.3, 1.5]} lookFrom={[0.2, y0 + 1.5, -2]} fov={48} far={3000} shake={f < 14 ? 0.35 : 0.1} />
    </Shot>
  );
};

/** 2c: wolves on the ridge at dusk, one howling */
export const ShotWolves: React.FC<ShotProps> = ({ dur }) => {
  const y0 = g(0, -3) + 1.0;
  return (
    <Shot bloom={0.65} vignette={0.5}>
      <AlpsMood mood="dusk" shadowAt={[0, y0, -3]} shadowSize={6} />
      <Mountains snow={1} />
      <Rock p={[0, y0 - 0.95, -3]} s={[4.5, 1.2, 1.6]} seed={8} snowCap={0.6} />
      <Wolf p={[-0.2, y0 + 0.02, -3]} ry={-0.2} s={1.1} pose="howl" rise={0.4 + 0.6 * ramp(useCurrentFrame(), 0, 14)} />
      <Wolf p={[-1.6, y0 - 0.05, -3.2]} ry={0.25} s={1.0} pose="stand" tone="#5E5A54" />
      <Wolf p={[2.2 - useCurrentFrame() * 0.03, y0 - 0.02, -2.8]} ry={Math.PI - 0.3} s={1.05} pose="walk" tone="#7A746A" phase={0.4} />
      <Breath p={[0.35, y0 + 1.35, -2.8]} every={0.6} wind={[0.1, 0.5, 0.3]} size={0.3} />
      <pointLight position={[0.5, y0 + 1.5, 0.5]} intensity={14} distance={8} color="#C8B8F0" />
      <Cam dur={dur} from={[0.4, y0 - 0.4, 3.4]} to={[0.3, y0 - 0.3, 2.8]} lookFrom={[0, y0 + 0.9, -3]} fov={46} far={3000} />
    </Shot>
  );
};

/** 3a: the kit laid out on a fur, piece by piece as it is named */
export const ShotKit: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const pop = (at: number) => { const k = ramp(f, at, at + 6); return { k, y: (1 - k) * 0.25 + Math.sin(Math.min(1, ramp(f, at + 6, at + 12)) * Math.PI) * 0.015 }; };
  const bow = pop(33), arr = pop(46), box = pop(69);
  const y0 = g(0, 0);
  return (
    <Shot bloom={0.5} focus={[0, y0, 0]} bokeh={1.5}>
      <AlpsMood mood="clear" shadowAt={[0, y0, 0]} shadowSize={2} />
      <Mountains snow={1} />
      {[[33, -0.18, 0], [46, 0.03, -0.05], [69, 0.2, 0.42]].map(([at, x, z], i) => {
        const a = ramp(f, at + 6, at + 20);
        return a > 0 && a < 1 ? <Breath key={i} p={[x, y0 + 0.05, z]} every={9} wind={[0, 0.15, 0]} size={0.35 * (0.5 + a)} k={1.2} /> : null;
      })}
      <group position={[0, y0 + 0.02, 0]}>
        <Pelt p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} s={1.0} />
        <LeatherStrips p={[0.2, 0.02, -0.62]} r={[0, 0.3, 0]} s={0.6} />
        <HornFlask p={[-0.22, 0.04, -0.6]} r={[Math.PI / 2, 0, 0.6]} s={1.0} />
        {bow.k > 0 ? <Bow p={[-0.18, 0.03 + bow.y, 0.0]} r={[Math.PI / 2, 0, 0.04]} s={bow.k * 0.62} /> : null}
        {arr.k > 0 ? (
          <group scale={arr.k}>
            {[-0.05, 0, 0.05].map((dx, i) => <Arrow key={i} p={[0.03 + dx, 0.03 + arr.y, -0.05]} r={[Math.PI / 2, 0, -0.04 + i * 0.04]} s={0.62} />)}
          </group>
        ) : null}
        {box.k > 0 ? <ChipBox p={[0.2, 0.02 + box.y, 0.42]} s={box.k * 1.6} open={ramp(f, 82, 100)} /> : null}
      </group>
      <Cam dur={dur} from={[0.25, y0 + 2.0, 0.55]} to={[-0.2, y0 + 1.7, 0.45]} lookFrom={[0, y0, 0.05]} fov={46} far={3000} />
    </Shot>
  );
};

/** 3b: "just add water" — snow melted into the flour box, eaten on a rock */
export const ShotFlour: React.FC<ShotProps> = ({ dur }) => {
  const y0 = g(0, 0);
  return (
    <Shot>
      <AlpsMood mood="clear" shadowAt={[0, y0, 0]} shadowSize={4} />
      <Mountains snow={1} />
      <Boulders n={30} inner={4} outer={50} />
      <Rock p={[0, y0 + 0.05, -0.1]} s={[0.6, 0.55, 0.5]} seed={3} snowCap={0.4} />
      <Actor who="otzcape" at={[0, 0]} y={y0 - 0.02} sit expr={[{ at: 0, expr: "neutral" }, { at: Math.round(dur * 0.45), expr: "laughing" }]} pose={[{ at: 0, pose: "lap" }, { at: Math.round(dur * 0.3), pose: "bowl" }, { at: Math.round(dur * 0.7), pose: "lap" }]} hold={<ChipBox p={[0, -0.05, 0.05]} s={1.5} open={1} flour={0.6} />} />
      <Breath p={mouth(0, y0 - 0.45, 0, [0.8, 2.2])} every={1.0} />
      <HornFlask p={[0.55, y0 + 0.05, 0.25]} r={[Math.PI / 2 - 0.3, 0, 0.4]} s={1.2} />
      <Cam dur={dur} from={[0.9, y0 + 1.3, 2.4]} to={[0.7, y0 + 1.25, 2.0]} lookFrom={[0, y0 + 0.95, 0]} fov={46} far={3000} />
    </Shot>
  );
};

/** 4: the traveller's bargain with the mountain */
export const ShotVow: React.FC<ShotProps> = ({ dur }) => {
  const y0 = g(0, 0);
  return (
    <Shot bloom={0.65}>
      <AlpsMood mood="clear" shadowAt={[0, y0, 0]} shadowSize={5} />
      <Mountains snow={1} />
      <Boulders n={30} inner={5} outer={50} />
      <Actor who="otzcape" at={[0, 0]} y={y0} expr={[{ at: 0, expr: "worried" }, { at: Math.round(dur * 0.4), expr: "determined" }]} pose={[{ at: 0, pose: "idle" }, { at: 8, pose: "pointL" }, { at: Math.round(dur * 0.55), pose: "reach" }]} face={-0.6} />
      <Breath p={[-0.25, y0 + 1.2, 0.15]} every={0.9} />
      <CloudBanks n={8} y={120} r={420} k={0.6} drift={8} />
      <Blizzard at={[0, 2, 0]} size={[14, 6, 14]} n={200} wind={[-3, -0.5, 1]} k={0.4} />
      <Cam dur={dur} from={[-2.4, y0 + 1.0, 1.7]} to={[-2.0, y0 + 1.05, 1.4]} lookFrom={[0, y0 + 1.05, 0]} lookTo={[0.1, y0 + 1.15, 0]} fov={52} far={3000} />
    </Shot>
  );
};

/** 5: the storm — he crawls into the hollow under the giant rock */
export const ShotShelter: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, -1);
  const inside = f > dur * 0.45;
  return (
    <Shot bloom={0.45} vignette={0.6}>
      <AlpsMood mood="storm" shadowAt={[0, y0, -1]} shadowSize={6} />
      <Mountains snow={1} />
      <ShelterRock p={[0, y0, -1.2]} />
      {inside ? (
        <>
          <Actor who="otzcape" at={[Math.sin(f * 2.3) * 0.008, -1.35]} y={y0 - 0.48} sit expr={[{ at: 0, expr: "worried" }, { at: Math.round(dur * 0.8), expr: "teary" }]} pose="lap" />
          <Breath p={[0.08, y0 + 0.72, -1.1]} every={0.8} wind={[0.05, 0.25, 0.2]} />
        </>
      ) : (
        <Actor who="otzcape" ground={g} path={{ pts: [[1.4, 1.6], [0.2, -0.8]], from: 0, to: dur * 0.45 }} expr="worried" pose="shade" />
      )}
      <Blizzard at={[0, y0 + 1.5, 1]} size={[12, 5, 9]} n={900} wind={[-11, -1.5, 2]} />
      <Spindrift at={[0, y0, 1.5]} size={[12, 6]} n={18} wind={[-9, 1]} k={0.9} ground={g} />
      <pointLight position={[0.4, y0 + 1.0, 1.2]} intensity={6} distance={6} color="#CFE0F0" />
      <Cam dur={dur} from={[1.0, y0 + 0.7, 3.0]} to={[0.6, y0 + 0.62, 2.4]} lookFrom={[0, y0 + 0.65, -1.2]} fov={52} far={3000} shake={0.12} />
    </Shot>
  );
};

/** 6a: a bronze neck ring placed against a rock */
export const ShotRing: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0.5, -0.5);
  const k0 = ramp(f, 4, 34);
  const k = Math.min(1, k0 + Math.sin(ramp(f, 34, 46) * Math.PI) * 0.04);
  return (
    <Shot bloom={0.8} focus={[0.05, y0 + 0.14, 0.2]} bokeh={3}>
      <AlpsMood mood="clear" shadowAt={[0, y0, 0]} shadowSize={2} />
      <Mountains snow={1} />
      <Rock p={[0.2, y0 + 0.3, -0.5]} s={[0.9, 0.6, 0.5]} seed={9} snowCap={0.3} />
      <NeckRing p={[0.05, y0 + 0.11 + (1 - k) * 0.45, 0.2 + (1 - k) * 0.15]} r={[1.15 - (1 - k) * 0.5, 0.2, 0.08]} s={1.6} patina={0.05} glint={ramp(f, 40, 52) * (1 - ramp(f, 60, 90))} />
      <Cam dur={dur} from={[0.5, y0 + 0.42, 0.95]} to={[0.35, y0 + 0.36, 0.75]} lookFrom={[0.05, y0 + 0.14, 0.2]} fov={42} far={3000} />
    </Shot>
  );
};

/** 6b: "maybe a gift to the gods" — sun breaks through over the summit, the ring glints */
export const ShotGods: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0.5, -0.5);
  const star = useStar();
  return (
    <Shot bloom={0.95}>
      <AlpsMood mood="clear" shadowAt={[0, y0, 0]} shadowSize={4} />
      <Mountains snow={1} />
      <Rock p={[0.2, y0 + 0.3, -0.5]} s={[0.9, 0.6, 0.5]} seed={9} snowCap={0.3} />
      <NeckRing p={[0.05, y0 + 0.11, 0.2]} r={[1.15, 0.2, 0.08]} s={1.6} patina={0.05} glint={0.5 + 0.5 * Math.sin(f * 0.3)} />
      {[-10, 0, 12].map((x, i) => (
        <Beam key={i} from={[x - 30, 120, -160]} dir={[0.25, -1, 0.9]} len={190} w={9} h={16} color="#FFF4D8" opacity={0.05 + 0.03 * Math.sin(f * 0.1 + i)} />
      ))}
      <Choughs n={5} centre={[-2, y0 + 10, -18]} radius={10} s={1.6} />
      <CloudBanks n={10} y={140} r={460} k={0.5} drift={12} />
      <sprite position={[0.05, y0 + 0.2, 0.25]} scale={[0.5 + 0.3 * Math.sin(f * 0.4), 0.5 + 0.3 * Math.sin(f * 0.4), 1]}>
        <spriteMaterial map={star} color="#FFE6A0" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
      <Cam dur={dur} from={[0.9, y0 + 0.95, 2.8]} to={[0.75, y0 + 1.1, 2.4]} lookFrom={[0, y0 + 1.2, -6]} lookTo={[0, y0 + 1.9, -6]} fov={58} far={3000} />
    </Shot>
  );
};

const Years: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const k = ramp(f, 6, dur - 6);
  const y = Math.round(-2000 + k * 4011);
  const txt = y < 0 ? `${-y} BC` : `AD ${y}`;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", fontFamily: FONT, fontSize: 104, color: "#FFFFFF", WebkitTextStroke: "4px #14202C", textShadow: "0 6px 20px rgba(0,0,0,0.5)" }}>{txt}</div>
    </AbsoluteFill>
  );
};

/** 7: time-lapse — snow and then ice bury the rock and the kit for 4,000 years */
export const ShotBury: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, -1);
  const k = ramp(f, 0, dur * 0.75);
  const day = 0.6 + 0.4 * Math.sin(f * 0.9);
  return (
    <>
      <Shot bloom={0.4}>
        <AlpsMood mood="clear" shadowAt={[0, y0, -1]} shadowSize={6} />
        <ambientLight intensity={day * 0.5} />
        <Mountains snow={1} />
        <ShelterRock p={[0, y0, -1.2]} />
        <Bow p={[0.3, y0 + 0.05, -0.5]} r={[Math.PI / 2, 0, 0.3]} s={0.8} />
        <ChipBox p={[-0.4, y0 + 0.02, -0.2]} s={1.6} flour={0.4} />
        {/* annual layers of snow and firn pile up and turn to blue ice */}
        {Array.from({ length: 9 }).map((_, i) => {
          const a = ramp(f, (i / 9) * dur * 0.75, ((i + 1) / 9) * dur * 0.75);
          if (a <= 0) return null;
          return (
            <mesh key={i} position={[0, y0 + i * 0.3 + a * 0.15 - 0.15, -1]} renderOrder={2 + i}>
              <boxGeometry args={[14, 0.3 * a, 12]} />
              <meshPhysicalMaterial color={new THREE.Color("#F6F9FC").lerp(new THREE.Color("#8CC0DC"), Math.max(0, k - i / 12)).getStyle()} transparent opacity={0.72} roughness={0.3} clearcoat={0.6} depthWrite={false} />
            </mesh>
          );
        })}
        <Blizzard at={[0, y0 + 2, 0]} size={[12, 5, 10]} n={500} wind={[-1, -6, 0.5]} k={1 - k * 0.6} />
        <Cam dur={dur} from={[4.4, y0 + 3.4, 7.6]} to={[4.8, y0 + 4.2, 8.4]} lookFrom={[0, y0 + 0.8, -1]} lookTo={[0, y0 + 1.4, -1]} fov={50} far={3000} />
      </Shot>
      <Years dur={dur} />
    </>
  );
};

/** 8a: 2011 — the ice shrinks back from the rock, meltwater running */
export const ShotMelt: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, -1);
  const k = ramp(f, 0, dur);
  return (
    <Shot>
      <AlpsMood mood="summer" shadowAt={[0, y0, -1]} shadowSize={7} />
      <Mountains snow={0.15} />
      <Boulders n={60} inner={5} outer={70} snow={0} />
      <ShelterRock p={[0, y0, -1.2]} snow={0} />
      <group position={[0.5, y0 + 0.1, 0.4]}>
        <IceBlock p={[0, 0, 0]} s={1.4} melt={0.3 + 0.6 * k} />
        <Bow p={[0.1, 0.12, 0]} r={[Math.PI / 2 - 0.2, 0, 0.3]} s={0.8} />
        <LeatherStrips p={[-0.35, 0.05, 0.25]} s={0.8} />
      </group>
      <Meltwater pts={[[0.5, 0.8], [0.9, 2.2], [0.6, 4.0], [1.3, 6.5], [1.0, 9]]} w={0.45} />
      <Meltwater pts={[[-2.4, 0.2], [-2.0, 2.4], [-2.6, 4.6], [-2.1, 7.5]]} w={0.3} />
      <Drips from={[[0.2, y0 + 0.5, 0.9], [0.9, y0 + 0.45, 0.8], [0.6, y0 + 0.55, 1.0], [1.2, y0 + 0.4, 0.5]]} fall={0.4} />
      <Choughs n={3} centre={[1, y0 + 6, -3]} radius={6} />
      <Cam dur={dur} from={[4.6, y0 + 2.4, 8.0]} to={[3.9, y0 + 2.0, 6.8]} lookFrom={[0.2, y0 + 0.9, -0.6]} fov={50} far={3000} />
    </Shot>
  );
};

/** 8b: the warden spots wood and leather in the melting ice */
export const ShotWarden: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, -1);
  return (
    <Shot>
      <AlpsMood mood="summer" shadowAt={[1, y0, 1]} shadowSize={5} />
      <Mountains snow={0.15} />
      <Boulders n={50} inner={5} outer={60} snow={0} />
      <ShelterRock p={[0, y0, -1.2]} snow={0} />
      <group position={[0.5, y0 + 0.1, 0.4]}>
        <IceBlock p={[0, 0, 0]} s={1.4} melt={0.9} />
        <Bow p={[0.1, 0.12, 0]} r={[Math.PI / 2 - 0.2, 0, 0.3]} s={0.8} />
        <LeatherStrips p={[-0.35, 0.05, 0.25]} s={0.8} />
      </group>
      <Actor who="warden" ground={g} path={{ pts: [[2.8, 2.8], [1.9, 1.7]], from: 0, to: dur * 0.4 }} expr={f > dur * 0.45 ? "shocked" : "neutral"} pose={f > dur * 0.45 ? "point" : "shade"} face={-0.7}
        hold={f > dur * 0.45 ? undefined : (
          <group rotation={[0, 0, 0]}>
            {[-0.035, 0.035].map((x) => (
              <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.022, 0.026, 0.11, 12]} />
                <meshStandardMaterial color="#1E1E22" roughness={0.5} />
              </mesh>
            ))}
          </group>
        )} holdWith="right" squashAt={Math.round(dur * 0.45)} />
      <Drips from={[[0.3, y0 + 0.5, 0.9], [0.9, y0 + 0.45, 0.8]]} fall={0.4} />
      <Cam dur={dur} from={[2.6, y0 + 1.3, 4.6]} to={[2.2, y0 + 1.2, 4.0]} lookFrom={[1.1, y0 + 0.8, 0.8]} fov={48} far={3000} />
    </Shot>
  );
};

/** 9a: archaeologists dig under the rock and lift out the bow */
export const ShotDig: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(0, -1);
  return (
    <Shot>
      <AlpsMood mood="summer" shadowAt={[0, y0, 0]} shadowSize={6} />
      <Mountains snow={0.15} />
      <Boulders n={50} inner={6} outer={60} snow={0} />
      <ShelterRock p={[0, y0, -1.2]} snow={0} />
      <Excavation p={[0, y0, 0]} />
      <Actor who="swiss1" at={[-0.9, 0.9]} y={y0 - 0.45} sit expr="determined" pose={Array.from({ length: 12 }, (_, i) => ({ at: i * 8, pose: i % 2 ? "reach" : "lap" }))} face={0.4}
        hold={<mesh rotation={[0, 0, 0.4]}><boxGeometry args={[0.03, 0.12, 0.02]} /><meshStandardMaterial color="#C8402F" /></mesh>} holdWith="right" />
      <Actor who="swiss2" at={[0.7, 1.1]} y={y0} expr={f > dur * 0.35 ? "laughing" : "neutral"} pose={f > dur * 0.35 ? "cheer" : "carry"} hold={<Bow p={[0, 0, 0]} r={[0, 0, Math.PI / 2]} s={0.8} />} face={-0.2} squashAt={Math.round(dur * 0.35)} />
      <Arrow p={[-0.4, y0 + 0.02, 0.6]} r={[Math.PI / 2, 0, 1.2]} />
      <Arrow p={[-0.2, y0 + 0.02, 0.4]} r={[Math.PI / 2, 0, 1.4]} />
      <Cam dur={dur} from={[0.6, y0 + 1.6, 5.4]} to={[0.4, y0 + 1.5, 4.7]} lookFrom={[0, y0 + 0.9, 0.5]} fov={52} far={3000} />
    </Shot>
  );
};

/** 9b: the box in the lab, flour traces still inside */
export const ShotLab: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const m = f / dur;
  return (
  <Shot bloom={0.6} focus={[0, 0.06, 0]} bokeh={2}>
    <color attach="background" args={["#1A1E24"]} />
    <ambientLight intensity={0.35} />
    <spotLight position={[0.3, 1.4, 0.4]} angle={0.5} penumbra={0.5} intensity={7} castShadow color="#FFF4E4" />
    <pointLight position={[-0.8, 0.6, 0.6]} intensity={1.2} color="#8AB0E0" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[6, 6]} />
      <meshStandardMaterial color="#E8ECEE" roughness={0.4} />
    </mesh>
    <ChipBox p={[0, 0.001, 0]} s={2.2} open={1} flour={0.15} />
    <group position={[-0.25 + m * 0.3, 0.2, 0.08 - m * 0.1]} rotation={[0.9, 0.3, 0.1]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.07, 0.008, 8, 28]} />
        <meshStandardMaterial color="#2A2A2E" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.068, 28]} />
        <meshPhysicalMaterial color="#E8F4FA" transparent opacity={0.25} roughness={0} clearcoat={1} />
      </mesh>
      <mesh position={[0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.012, 0.1, 8]} />
        <meshStandardMaterial color="#2A2A2E" />
      </mesh>
    </group>
    <mesh position={[0.32, 0.005, -0.1]} rotation={[-Math.PI / 2, 0, 0.5]}>
      <planeGeometry args={[0.16, 0.09]} />
      <meshStandardMaterial color="#F6F2E8" roughness={0.8} />
    </mesh>
    <Cam dur={dur} from={[0.28, 0.78, 0.42]} to={[0.2, 0.66, 0.32]} lookFrom={[0, 0.05, 0]} fov={40} far={50} />
  </Shot>
  );
};

/** 10: October 2026 — the bronze ring comes out of the ice */
export const ShotRing2026: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y0 = g(1, 0.5);
  const up = ramp(f, dur * 0.25, dur * 0.6);
  return (
    <Shot bloom={0.8}>
      <AlpsMood mood="autumn" shadowAt={[1, y0, 0.5]} shadowSize={5} />
      <Mountains snow={0.3} />
      <Boulders n={50} inner={5} outer={60} snow={0} />
      <Rock p={[1.6, y0 + 0.2, -0.6]} s={[1.2, 0.7, 0.8]} seed={10} />
      <Meltwater pts={[[1.2, -0.2], [1.4, 1.4], [1.0, 3.2]]} w={0.35} />
      <Actor who="swiss2" at={[1.0, 0.6]} y={y0 - 0.45 * (1 - up)} sit={up < 0.5} expr={up > 0.6 ? "laughing" : "shocked"} pose={up > 0.5 ? "carry" : "reach"} hold={<NeckRing p={[0, 0.05, 0.05]} r={[1.2, 0, 0]} s={2.4} patina={0.12} glint={up} />} face={0.1} squashAt={Math.round(dur * 0.42)} />
      <Actor who="swiss1" at={[2.3, 1.2]} y={g(2.3, 1.2)} expr={f > dur * 0.7 ? "laughing" : "neutral"} pose="carry" face={-0.6} hold={<mesh><boxGeometry args={[0.12, 0.08, 0.06]} /><meshStandardMaterial color="#202024" /></mesh>} />
      {f > dur * 0.7 && f < dur * 0.7 + 4 ? (
        <>
          <pointLight position={[2.1, y0 + 1.1, 1.4]} intensity={40} distance={6} color="#FFFFFF" />
          <sprite position={[2.15, y0 + 1.05, 1.35]} scale={[0.8, 0.8, 1]}>
            <spriteMaterial map={useStar()} color="#FFFFFF" transparent opacity={1} blending={THREE.AdditiveBlending} depthWrite={false} />
          </sprite>
        </>
      ) : null}
      {up > 0.3 ? (
        <sprite position={[1.05, y0 + 0.95, 0.75]} scale={[0.4 * Math.max(0, Math.sin(f * 0.35)), 0.4 * Math.max(0, Math.sin(f * 0.35)), 1]}>
          <spriteMaterial map={useStar()} color="#FFE6A0" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      ) : null}
      <Cam dur={dur} from={[1.5, y0 + 1.4, 3.6]} to={[1.3, y0 + 1.5, 3.0]} lookFrom={[1.3, y0 + 1.2, 0.6]} fov={48} far={3000} />
    </Shot>
  );
};

/** 11: did he make it? — the traveller walks on into the mist */
export const ShotUnknown: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.5} vignette={0.6}>
    <AlpsMood mood="storm" shadowAt={[0, 0, -4]} shadowSize={8} />
    <Mountains snow={1} />
    <Boulders n={30} inner={6} outer={50} />
    <Footprints pts={[[0.2, 2], [0.1, -2], [0, -6]]} upTo={1} />
    <Actor who="otzcape" ground={g} path={{ pts: [[0.1, -2.5], [0, -7]], from: 0, to: dur * 1.3 }} expr="neutral" face={Math.PI} />
    <Spindrift at={[0, 0, -3]} size={[12, 10]} n={20} wind={[-6, 1]} k={0.8} ground={g} />
    <Blizzard at={[0, 1.6, -3]} size={[12, 5, 12]} n={600} wind={[-6, -1, 1]} k={0.7} />
    <Cam dur={dur} from={[0.6, 1.7, 2.6]} to={[0.5, 1.75, 2.0]} lookFrom={[0, 1.2, -6]} fov={48} far={3000} />
  </Shot>
);

/** 12: the museum: "but it kept his lunch for four thousand years" */
export const ShotMuseum: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.55} vignette={0.55} focus={[0.05, 1.05, 0.05]} bokeh={2}>
    <Museum>
      <ChipBox p={[0.05, 0.001, 0.05]} s={1.9} open={1} flour={0.12} />
      <Bow p={[0, 0.03, -0.22]} r={[Math.PI / 2, 0, Math.PI / 2]} s={0.75} />
      <Arrow p={[-0.42, 0.02, 0.18]} r={[Math.PI / 2, 0, 1.2]} s={0.7} />
      <NeckRing p={[0.45, 0.012, 0.12]} r={[0, 0, 0]} s={1.4} patina={0.15} />
    </Museum>
    <Cam dur={dur} from={[1.3, 1.7, 2.0]} to={[0.2, 1.45, 1.25]} lookFrom={[0.05, 1.06, 0.05]} fov={44} far={60} />
  </Shot>
);
