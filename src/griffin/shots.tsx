import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Actor } from "../three/Actor";
import { Cam } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Crown } from "../three/Crown";
import { Carrack } from "./carrack";
import { Copenhagen } from "./town";
import { Countryside } from "./land";
import { SinkingScene } from "./sturgeon";
import { BalticMood, CarrackDeck, ChainMail, Explosion, Flag, Flames, GreatCabin, Kalmar, KalmarQuay, ResearchBoat, Shore, Smoke, Wreck } from "./sets";

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Shot: React.FC<{ children: React.ReactNode; bloom?: number; vignette?: number }> = ({ children, bloom = 0.6, vignette = 0.42 }) => (
  <Stage>
    {children}
    <Post bloom={bloom} vignette={vignette} />
  </Stage>
);

/** 0: the royal carrack under full sail; 0b: the same ship blowing up at night. */
export const ShotHook: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  if (variant === "boom") {
    return (
      <Shot bloom={0.9} vignette={0.5}>
        <BalticMood mood="night" shadowAt={[0, 4, 0]} shadowSize={30} />
        <Carrack p={[0, 0.1, 0]} ry={-0.3} s={0.8} lit={1} sails={false} charred={f > 4 ? 1 : 0} sea={[0.3, 0.6]} />
        <Explosion p={[2, 2, 0]} at={3} s={1.4} />
        {f > 6 ? <Flames p={[0, 4, 0]} s={3} n={18} seed={2} /> : null}
        <Cam dur={dur} from={[-26, 3, 44]} to={[-24, 3.4, 40]} lookFrom={[0, 8, 0]} fov={50} far={1000} shake={f > 3 && f < 18 ? 0.6 : 0} />
      </Shot>
    );
  }
  return (
    <Shot bloom={0.65}>
      <BalticMood mood="summer" shadowAt={[0, 6, 0]} shadowSize={34} />
      <Carrack p={[-6, 0.1, 0]} ry={-0.3} s={0.8} move={1.6} sea={[0.5, 1]} />
      <Cam dur={dur} from={[15.5, 1.5, 15]} to={[26, 7, 33]} lookFrom={[5.5, 5.8, 3.4]} lookTo={[0.5, 8.5, 1.8]} fov={52} far={1000} />
    </Shot>
  );
};

/** 1: King Hans in his great cabin, pointing at Sweden on the map; 1b: the map, a crown on Sweden. */
export const ShotCabin: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  if (variant === "map") {
    const drop = ramp(f, 2, 12);
    return (
      <Shot bloom={0.6}>
        <GreatCabin shadowAt={[-0.5, 0.8, 0.3]} />
        <group position={[-0.42, 0.86 + (1 - drop) * 0.5, 0.05]}>
          <Crown r={0.09} />
        </group>
        <Cam dur={dur} from={[-0.4, 1.7, 1.15]} to={[-0.42, 1.5, 0.9]} lookFrom={[-0.45, 0.83, 0.25]} fov={44} />
      </Shot>
    );
  }
  if (variant === "spice") {
    return (
      <Shot bloom={0.6}>
        <GreatCabin shadowAt={[0.6, 0.8, 0.2]} />
        <Cam dur={dur} from={[1.2, 1.75, 1.95]} to={[1.05, 1.6, 1.65]} lookFrom={[0.45, 0.86, 0.32]} lookTo={[0.55, 0.86, 0.25]} fov={46} />
      </Shot>
    );
  }
  return (
    <Shot bloom={0.6}>
      <GreatCabin shadowAt={[0, 0.8, -1]} />
      <Actor who="hans" at={[0.1, -0.85]} expr={[{ at: 0, expr: "smug" }, { at: 30, expr: "laughing" }]} pose={[{ at: 0, pose: "hips" }, { at: 20, pose: "pointL" }]} face={0} />
      <Cam dur={dur} from={[0.6, 1.55, 3.0]} to={[0.4, 1.5, 2.5]} lookFrom={[0, 1.1, -0.4]} fov={46} />
    </Shot>
  );
};

/** 2: the carrack leaves Copenhagen. */
export const ShotDepart: React.FC<ShotProps> = ({ dur }) => {
  return (
    <Shot bloom={0.6}>
      <BalticMood mood="day" shadowAt={[0, 6, 0]} shadowSize={34} />
      <Copenhagen p={[0, 0, -70]} />
      <Carrack p={[-10, 0.1, -10]} ry={-0.45} s={0.8} move={1.8} sea={[0.65, 1]} />
      <Carrack p={[-50, 0.1, -40]} ry={-0.3} s={0.5} move={1.5} sea={[0.65, 1]} />
      <Cam dur={dur} from={[25, 2.2, 31]} to={[21, 2.8, 26]} lookFrom={[-3, 8.5, -22]} lookTo={[1, 9, -22]} fov={54} far={1000} />
    </Shot>
  );
};

/** 2b / 3: on deck with the guns and the landsknechts; Hans boasting. */
export const ShotDeck: React.FC<ShotProps> = ({ dur, variant }) => {
  const boast = variant === "boast";
  return (
    <Shot bloom={0.6}>
      <CarrackDeck shadowAt={[0, 4, 1]} />
      <group position={[0, 4, 0]}>
        {boast ? (
          <Actor who="hans" at={[0.2, -0.3]} expr={[{ at: 0, expr: "smug" }, { at: 18, expr: "laughing" }]} pose={[{ at: 0, pose: "hips" }, { at: 12, pose: "cheer" }]} squashAt={12} face={0.2} />
        ) : (
          <Actor who="sailor" at={[-3.4, -2.2]} expr="neutral" pose="carry" face={0.6} />
        )}
        <Actor who="merc1" at={[boast ? -1.6 : -1.0, -0.8]} expr={boast ? "laughing" : "smug"} pose={boast ? "cheer" : "hips"} face={0.4} />
        <Actor who="merc2" at={[boast ? 2.0 : 1.4, -1.0]} expr={boast ? "laughing" : "determined"} pose={boast ? "wave" : "idle"} face={-0.4} />
      </group>
      {boast ? (
        <Cam dur={dur} from={[0.9, 5.55, 3.4]} to={[0.7, 5.5, 3.0]} lookFrom={[0.2, 5.1, -0.4]} fov={50} far={1000} />
      ) : (
        <Cam dur={dur} from={[2.8, 5.6, 3.3]} to={[2.4, 5.55, 2.9]} lookFrom={[-0.6, 4.9, -0.9]} fov={54} far={1000} />
      )}
    </Shot>
  );
};

/** 4: Hans by the campfire ashore; the carrack at anchor in the bay. 5: it explodes. 5b: it burns and sinks. */
export const ShotShore: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const boom = variant === "boom";
  const sink = variant === "sink";
  return (
    <Shot bloom={0.95} vignette={0.5}>
      <BalticMood mood="night" shadowAt={[0, 0.3, 6]} shadowSize={10} />
      <Shore fire />
      <Carrack p={[-6, sink ? -1.5 - f * 0.08 : 0.1, -46]} ry={0.25} s={0.8} lit={boom || sink ? 0 : 1} sails={false} charred={boom ? (f > 6 ? 1 : 0) : sink ? 1 : 0} pitch={sink ? -0.12 - f * 0.002 : 0} sea={[0.3, 0.6]} wake={!sink} />
      {boom ? <Explosion p={[-4, 2, -46]} at={6} s={1.5} /> : null}
      {boom && f > 8 ? <Flames p={[-6, 4, -46]} s={3.2} n={18} seed={4} /> : null}
      {sink ? (
        <>
          <Flames p={[-8, 2, -46]} s={3.6} n={22} seed={6} />
          <Smoke p={[-8, 6, -46]} s={2.2} n={20} />
        </>
      ) : null}
      <Actor who="hans" at={[1.6, 4.4]} y={0.3} expr={boom || sink ? "shocked" : "smug"} pose={boom || sink ? "shrug" : "hips"} face={boom || sink ? Math.PI - 0.3 : 0.6} squashAt={boom ? 8 : undefined} />
      <Actor who="sailor" at={[-0.8, 4.0]} y={0.3} expr={boom || sink ? "shocked" : "laughing"} pose={boom || sink ? "cheer" : "idle"} face={boom || sink ? Math.PI + 0.3 : 0.4} />
      {boom || sink ? (
        <Cam dur={dur} from={[3.6, 2.2, 10.5]} to={[3.2, 2.4, 9.6]} lookFrom={[-3, 5, -46]} fov={46} far={1000} shake={boom && f > 6 && f < 20 ? 0.25 : 0} />
      ) : (
        <Cam dur={dur} from={[4.4, 1.9, 9.6]} to={[3.8, 1.9, 8.8]} lookFrom={[-1, 2.2, -10]} lookTo={[-2, 2.4, -10]} fov={50} far={1000} />
      )}
    </Shot>
  );
};

/** 6: the hull settles bow-down above while the sturgeon's barrel sinks, the fish sliding out of it. */
export const ShotSinking: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.75} vignette={0.6}>
    <SinkingScene dur={dur} />
    <Cam dur={dur} from={[3.4, -5.6, 6.2]} to={[3.0, -6.9, 5.6]} lookFrom={[1.3, -6.6, -0.4]} lookTo={[1.7, -8.0, -0.4]} fov={52} />
  </Shot>
);

/** 7: Sten Sture finally reaches Kalmar — nobody's there. 7b: Hans sailing home at dusk. */
export const ShotKalmar: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  if (variant === "home") {
    return (
      <Shot bloom={0.7}>
        <BalticMood mood="dusk" shadowAt={[0, 6, 0]} shadowSize={34} />
        <Carrack p={[-4, 0.1, -6]} ry={Math.PI + 0.35} s={0.8} lit={1} move={2.4} sea={[0.4, 1]} />
        <Cam dur={dur} from={[22, 2.2, 28]} to={[20, 2.4, 25]} lookFrom={[-6, 8, -6]} fov={52} far={1000} />
      </Shot>
    );
  }
  return (
    <Shot bloom={0.55}>
      <BalticMood mood="summer" shadowAt={[2, 0.5, -10]} shadowSize={34} rough={0.22} />
      <Kalmar />
      <KalmarQuay />
      <Actor who="sten" path={{ pts: [[6.0, 3.4], [7.3, 7.6]], from: 0, to: dur * 0.6 }} y={0.45} expr={f < dur * 0.6 ? "smug" : "shocked"} pose={f < dur * 0.6 ? "idle" : "shrug"} />
      <Actor who="merc2" at={[9.0, 5.4]} y={0.45} expr="deadpan" pose="hips" face={-0.5} />
      <Cam dur={dur} from={[9.6, 2.5, 15.5]} to={[9.2, 2.6, 14.6]} lookFrom={[0.6, 6.0, -34]} lookTo={[0.6, 6.4, -34]} fov={55} far={1000} />
    </Shot>
  );
};

/** 8: two years and an army later — Hans in armour under the Danish banners, pike squares behind. */
export const ShotArmy: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.55}>
    <Countryside shadowAt={[0, 0, 1]} />
    <Actor who="hansarmor" at={[0.2, 2.6]} expr="determined" pose="pointL" face={0.2} />
    {[[-2.2, 1.2], [2.4, 1.0], [-3.8, -0.6], [3.6, -0.8], [-1.0, -1.6], [1.4, -1.8], [-5.0, -2.4], [5.2, -2.6]].map(([x, z], i) => (
      <Actor key={i} who={i % 2 ? "merc1" : "merc2"} at={[x, z]} expr={i % 3 ? "determined" : "laughing"} pose={i % 3 === 0 ? "cheer" : "idle"} face={0.1} />
    ))}
    {[-4.4, -1.6, 1.8, 4.6].map((x, i) => <Flag key={i} p={[x, 3.6, -1.6 - (i % 2)]} w={1.3} h={0.85} kind="dk" pole={3.6} />)}
    <Cam dur={dur} from={[1.3, 2.0, 9.0]} to={[0.9, 2.1, 7.9]} lookFrom={[0, 2.0, -1.5]} lookTo={[0, 2.2, -1.5]} fov={54} far={1000} />
  </Shot>
);

/** 9: divers find the wreck; 9b: the sturgeon still in its barrel; 10b: the chain mail; 11: the figurehead. */
export const ShotWreck: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  if (variant === "barrel")
    return (
      <Shot bloom={0.65} vignette={0.55}>
        <Wreck />
        <Cam dur={dur} from={[2.9, 1.15, 3.7]} to={[2.75, 1.0, 3.4]} lookFrom={[2.0, 0.25, 1.95]} fov={46} />
      </Shot>
    );
  if (variant === "mail")
    return (
      <Shot bloom={0.7} vignette={0.55}>
        <Wreck mail={ramp(f, 4, dur)} />
        <Actor who="diver" at={[6.3, 2.0]} y={0.5} expr="shocked" pose="reach" face={2.3} />
        <Cam dur={dur} from={[9.0, 1.5, 3.4]} to={[8.7, 1.35, 3.0]} lookFrom={[7.3, 0.55, 1.4]} lookTo={[7.3, 0.65, 1.4]} fov={40} />
      </Shot>
    );
  if (variant === "head")
    return (
      <Shot bloom={0.65} vignette={0.6}>
        <Wreck />
        <Cam dur={dur} from={[13.6, 1.4, 3.2]} to={[12.8, 1.1, 2.4]} lookFrom={[10.6, 0.6, 0.4]} fov={42} />
      </Shot>
    );
  return (
    <Shot bloom={0.65} vignette={0.55}>
      <Wreck />
      <Actor who="diver" path={{ pts: [[-3, 4.8], [0.4, 4.2]], from: 0, to: dur }} y={2.0} expr={f > dur * 0.5 ? "shocked" : "neutral"} pose="reach" face={1.2} />
      <Actor who="diver" path={{ pts: [[-5, 6.2], [-1.6, 5.6]], from: 0, to: dur }} y={2.8} expr="laughing" pose="point" face={1.0} />
      <Cam dur={dur} from={[4.4, 3.4, 10.4]} to={[3.6, 3.2, 9.6]} lookFrom={[-0.6, 1.8, 2.6]} fov={54} />
    </Shot>
  );
};

/** 10: the 2026 survey boat and its Otter drone; 12: the Swedish archaeologists celebrate. */
export const ShotBoat: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const end = variant === "end";
  return (
    <Shot bloom={0.6}>
      <BalticMood mood="summer" shadowAt={[0, 1, 0]} shadowSize={10} rough={0.35} />
      <ResearchBoat p={[0, 0, 0]} ry={0.2} lift={end ? 1 : ramp(f, 0, dur * 0.85)} />
      <group position={[0, 1.05, 0]} rotation={[0, 0.2, 0]}>
        {end ? (
          <>
            <Actor who="arch1" at={[-1.6, 0.4]} expr={[{ at: 0, expr: "smug" }, { at: 14, expr: "laughing" }]} pose="cheer" hold={<group position={[0, 0.05, 0]}><ChainMail s={2.2} /></group>} face={0.4} squashAt={12} />
            <Actor who="arch2" at={[-0.2, 0.6]} expr="laughing" pose="cheer" face={0.2} />
            <Actor who="arch3" at={[-2.9, -0.2]} expr="laughing" pose="wave" face={0.6} />
          </>
        ) : (
          <>
            <Actor who="arch1" at={[-2.6, 0.5]} expr={f > dur * 0.6 ? "shocked" : "neutral"} pose="point" face={-0.6} />
            <Actor who="arch2" at={[-3.6, 0.95]} expr="determined" pose="reach" face={-0.75} />
            <Actor who="arch3" at={[-1.7, -0.5]} expr={f > dur * 0.6 ? "laughing" : "smug"} pose="hips" face={-0.6} />
          </>
        )}
      </group>
      {end ? (
        <Cam dur={dur} from={[1.6, 2.6, 6.4]} to={[1.2, 2.5, 5.6]} lookFrom={[-1.4, 2.0, 0.4]} fov={48} far={1000} />
      ) : (
        <Cam dur={dur} from={[-0.5, 2.5, 8.8]} to={[-0.9, 2.45, 8.0]} lookFrom={[-3.2, 1.6, 0.6]} lookTo={[-3.4, 1.8, 0.6]} fov={58} far={1000} />
      )}
    </Shot>
  );
};
