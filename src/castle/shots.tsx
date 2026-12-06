import React from "react";
import { useCurrentFrame } from "remotion";
import { Actor } from "../three/Actor";
import { Crown } from "../three/Crown";
import type { Who } from "../three/Character";
import { Cam, V3 } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { CastleExt, Chapel, STAIR, STAIR_C, StairTower, WarTent } from "./sets";
import { stairPoint } from "./stone";

const ramp = (f: number, a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));
const onStep = (i: number, rad = 1.6) => stairPoint(STAIR_C, i, rad, STAIR.rise, STAIR.da, STAIR.a0);

const Shot: React.FC<{ children: React.ReactNode; bloom?: number }> = ({ children, bloom = 0.55 }) => (
  <Stage>
    {children}
    <Post bloom={bloom} />
  </Stage>
);

/* --------------------------------- props --------------------------------- */
const Sword: React.FC = () => (
  <group rotation={[0.2, 0, -0.3]}>
    <mesh position={[0, 0.32, 0]}>
      <boxGeometry args={[0.035, 0.55, 0.008]} />
      <meshStandardMaterial color="#C8CED6" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0.04, 0]}>
      <boxGeometry args={[0.16, 0.025, 0.03]} />
      <meshStandardMaterial color="#C99A3E" metalness={0.8} roughness={0.3} />
    </mesh>
    <mesh position={[0, -0.04, 0]}>
      <cylinderGeometry args={[0.015, 0.015, 0.12, 6]} />
      <meshStandardMaterial color="#4A2E18" />
    </mesh>
  </group>
);

const Scroll: React.FC = () => (
  <group rotation={[0, 0, Math.PI / 2]}>
    <mesh>
      <cylinderGeometry args={[0.03, 0.03, 0.26, 10]} />
      <meshStandardMaterial color="#EAD9B0" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0, 0.04]}>
      <boxGeometry args={[0.2, 0.002, 0.08]} />
      <meshStandardMaterial color="#EAD9B0" />
    </mesh>
  </group>
);

/** A crown resting on a red cushion on a small stand (Richard's death). */
const CrownCushion: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <cylinderGeometry args={[0.06, 0.1, 0.9, 10]} />
      <meshStandardMaterial color="#5A3A20" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.92, 0]} castShadow>
      <boxGeometry args={[0.5, 0.06, 0.5]} />
      <meshStandardMaterial color="#5A3A20" roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.0, 0]} scale={[1, 0.35, 1]} castShadow>
      <boxGeometry args={[0.44, 0.3, 0.44]} />
      <meshStandardMaterial color="#9A1E26" roughness={0.9} />
    </mesh>
    <group position={[0, 1.07, 0]} rotation={[0, 0.4, 0]}>
      <Crown r={0.16} />
    </group>
  </group>
);

/* --------------------------------- shots --------------------------------- */
/** 0: hero shot of the castle from below. */
export const ShotHero: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <CastleExt phase="day" />
    <Cam dur={dur} from={[3.2, 0.7, 13]} to={[2.4, 0.9, 10.8]} lookFrom={[0, 7.5, -3]} lookTo={[0, 8, -3]} fov={56} />
  </Shot>
);

/** 0b / 9: the garderobe seat in the chapel; variant "bogis" — he pops out of it. */
export const ShotToilet: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const bogis = variant === "bogis";
  const y = -1.05 + ramp(f, 4, 18) * 0.85;
  return (
    <Shot bloom={0.7}>
      <Chapel shadowAt={[2.6, 0, 1.0]} />
      {bogis ? <Actor who="bogis" at={[3.38, 1.0]} y={y} expr={[{ at: 0, expr: "neutral" }, { at: 16, expr: "smug" }]} pose={[{ at: 0, pose: "idle" }, { at: 18, pose: "wave" }]} squashAt={18} /> : null}
      {bogis ? (
        <Cam dur={dur} from={[0.9, 1.35, 1.25]} to={[1.3, 1.25, 1.15]} lookFrom={[3.35, 0.9, 1.0]} fov={50} />
      ) : (
        <Cam dur={dur} from={[0.8, 1.55, 1.15]} to={[1.6, 1.2, 1.05]} lookFrom={[3.35, 0.5, 1.0]} fov={48} />
      )}
    </Shot>
  );
};

/** 1: Richard on his spiral stair. variant "laugh": the butter boast close-up. */
export const ShotRichard: React.FC<ShotProps> = ({ dur, variant }) => {
  const laugh = variant === "laugh";
  const p = onStep(10);
  return (
    <Shot>
      <StairTower shadowAt={[0, 0, -1]} />
      <Actor
        who="richard"
        at={[p[0], p[2]]}
        y={p[1]}
        expr={laugh ? [{ at: 0, expr: "smug" }, { at: 8, expr: "laughing" }] : "smug"}
        pose={laugh ? [{ at: 0, pose: "hips" }, { at: 8, pose: "cheer" }] : [{ at: 0, pose: "hips" }, { at: Math.round(dur * 0.5), pose: "pointL" }]}
        squashAt={laugh ? 8 : Math.round(dur * 0.5)}
      />
      {laugh ? null : <Actor who="ensold1" at={[-1.9, 1.3]} expr="smug" pose="carry" hold={<Sword />} />}
      {laugh ? (
        <Cam dur={dur} from={[-0.5, 3.35, 1.6]} to={[-0.35, 3.4, 1.0]} lookFrom={[0.0, 3.3, -2.0]} fov={44} />
      ) : (
        <Cam dur={dur} from={[0.2, 1.6, 4.6]} to={[0.0, 1.75, 3.8]} lookFrom={[-0.9, 2.3, -2.0]} fov={56} />
      )}
    </Shot>
  );
};

/** 1b / 2b: the castle from the air; variant "towers": a slow pan along the walls. */
export const ShotAerial: React.FC<ShotProps> = ({ dur, variant }) =>
  variant === "towers" ? (
    <Shot>
      <CastleExt phase="day" />
      <Cam dur={dur} from={[-9, 2.6, 9]} to={[7, 3.0, 9]} lookFrom={[-7, 6.5, 0]} lookTo={[7, 6.5, 0]} fov={52} />
    </Shot>
  ) : (
    <Shot>
      <CastleExt phase="day" shadowSize={16} />
      <Cam dur={dur} from={[-16, 15, 30]} to={[-9, 13, 26]} lookFrom={[0, 5, -4]} lookTo={[0, 6, -4]} fov={50} />
    </Shot>
  );

/** 2: the war-table model: three rings of walls rise. */
export const ShotRings: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot>
      <WarTent rings={ramp(f, 0, dur * 0.7) * 3} side="england" />
      <Cam dur={dur} from={[0.45, 2.0, 0.75]} to={[0.35, 1.75, 0.4]} lookFrom={[0.1, 0.95, -0.75]} fov={44} />
    </Shot>
  );
};

/** 3: King Philip in his tent: "walls of iron!" */
export const ShotPhilip: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <WarTent rings={3} />
    <Actor who="philip" at={[0.95, -1.75]} expr={[{ at: 0, expr: "smug" }, { at: Math.round(dur * 0.4), expr: "laughing" }]} pose={[{ at: 0, pose: "hips" }, { at: Math.round(dur * 0.4), pose: "point" }]} squashAt={Math.round(dur * 0.4)} />
    <Cam dur={dur} from={[0.75, 1.75, 1.9]} to={[0.6, 1.7, 1.4]} lookFrom={[0.55, 1.25, -1.2]} fov={50} />
  </Shot>
);

/** 5: "Then Richard dies" — the crown alone at dusk; variant "john": John takes over. */
export const ShotSuccession: React.FC<ShotProps> = ({ dur, variant }) => {
  const john = variant === "john";
  const p = onStep(10);
  return (
    <Shot bloom={0.7}>
      <StairTower dusk shadowAt={[-1, 0, 0]} />
      {john ? (
        <>
          <Actor who="john" at={[p[0], p[2]]} y={p[1]} expr={[{ at: 0, expr: "smug" }, { at: Math.round(dur * 0.5), expr: "laughing" }]} pose={[{ at: 0, pose: "carry" }, { at: Math.round(dur * 0.5), pose: "pointL" }]} hold={<Scroll />} squashAt={Math.round(dur * 0.5)} />
          <Cam dur={dur} from={[0.6, 1.5, 5.2]} to={[0.3, 1.7, 4.3]} lookFrom={[-0.9, 2.3, -2.0]} fov={54} />
        </>
      ) : (
        <>
          <CrownCushion p={[-1.6, 0, 1.4]} />
          <Cam dur={dur} from={[-0.6, 1.55, 3.2]} to={[-0.9, 1.4, 2.6]} lookFrom={[-1.6, 1.1, 1.4]} fov={42} />
        </>
      )}
    </Shot>
  );
};

/** 6: John shows off his new toilet next to the chapel. variant "callback": Philip & Bogis. */
export const ShotChapel: React.FC<ShotProps> = ({ dur, variant }) => {
  const cb = variant === "callback";
  return (
    <Shot bloom={0.7}>
      <Chapel shadowAt={[1.6, 0, 0.6]} />
      {cb ? (
        <>
          <Actor who="philip" at={[1.15, 1.05]} expr="laughing" pose={[{ at: 0, pose: "hips" }, { at: 10, pose: "cheer" }]} squashAt={10} />
          <Actor who="bogis" at={[2.05, 1.15]} expr="smug" pose={[{ at: 0, pose: "idle" }, { at: 6, pose: "point" }]} squashAt={6} />
          <Cam dur={dur} from={[-0.4, 1.55, 3.6]} to={[-0.1, 1.5, 3.1]} lookFrom={[1.8, 1.1, 0.9]} fov={52} />
        </>
      ) : (
        <>
          <Actor who="john" at={[1.4, 1.05]} expr={[{ at: 0, expr: "smug" }, { at: 8, expr: "laughing" }]} pose={[{ at: 0, pose: "idle" }, { at: 6, pose: "point" }]} squashAt={6} />
          <Cam dur={dur} from={[-0.6, 1.55, 3.6]} to={[-0.3, 1.5, 3.1]} lookFrom={[1.9, 1.1, 0.9]} fov={52} />
        </>
      )}
    </Shot>
  );
};

/** 7: the siege camp; variant "ladders": the ladders are too short. */
export const ShotSiege: React.FC<ShotProps> = ({ dur, variant }) =>
  variant === "ladders" ? (
    <Shot>
      <CastleExt phase="siege" shadowAt={[-6, 0, 1.5]} shadowSize={6} />
      <Actor who="frsold1" at={[-5.0, 1.7]} expr="worried" pose={[{ at: 0, pose: "idle" }, { at: 10, pose: "shrug" }]} squashAt={10} />
      <Actor who="frsold2" at={[-6.7, 2.1]} expr={[{ at: 0, expr: "neutral" }, { at: 14, expr: "shocked" }]} pose="carry" hold={<Sword />} />
      <Cam dur={dur} from={[-4.0, 1.4, 8.2]} to={[-4.4, 1.5, 7.4]} lookFrom={[-6.1, 3.2, 0.5]} fov={56} />
    </Shot>
  ) : (
    <Shot>
      <CastleExt phase="siege" shadowSize={18} shadowAt={[0, 0, 10]} />
      <Cam dur={dur} from={[1.5, 11, 34]} to={[0.5, 10, 30]} lookFrom={[0, 3.5, 6]} fov={54} />
    </Shot>
  );

/** 8: months go by (snow at night); variant "bogis": he spots the hole. */
export const ShotWinter: React.FC<ShotProps> = ({ dur, variant }) => {
  const v = variant ?? "wide";
  return (
    <Shot bloom={0.65}>
      <CastleExt phase="winter" shadowAt={v === "wide" ? [0, 0, 6] : [6.5, 0, 1.5]} shadowSize={v === "wide" ? 16 : 6} />
      {v === "bogis" ? (
        <>
          <Actor who="bogis" at={[6.3, 1.7]} expr={[{ at: 0, expr: "neutral" }, { at: Math.round(dur * 0.45), expr: "shocked" }, { at: Math.round(dur * 0.75), expr: "smug" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.45), pose: "point" }]} squashAt={Math.round(dur * 0.45)} />
          <Cam dur={dur} from={[8.0, 1.3, 5.8]} to={[7.8, 1.4, 5.2]} lookFrom={[6.4, 2.7, 0.6]} fov={58} />
        </>
      ) : v === "chute" ? (
        <Cam dur={dur} from={[6.75, 1.7, 3.4]} to={[6.6, 2.5, 2.4]} lookFrom={[6.5, 5.4, 0.85]} fov={42} />
      ) : (
        <Cam dur={dur} from={[2, 5.2, 25]} to={[1, 4.8, 21]} lookFrom={[0, 4.5, 0]} fov={52} />
      )}
    </Shot>
  );
};

/** 10b: the gates swing open and the French pour in. */
export const ShotGate: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const men: [Who, [number, number], [number, number]][] = [
    ["frsold1", [-1.2, 7.5], [-0.5, 1.6]],
    ["frsold2", [1.3, 8.2], [0.5, 2.1]],
    ["bogis", [0.1, 9.0], [0.0, 3.0]],
  ];
  return (
    <Shot>
      <CastleExt phase="siege" gateOpen={ramp(f, 2, dur * 0.6)} shadowAt={[0, 0, 3]} shadowSize={8} />
      {men.map(([w, a, b], i) => (
        <Actor key={w} who={w} path={{ pts: [a, b], from: 4 + i * 3, to: dur }} expr="laughing" pose="cheer" />
      ))}
      <Cam dur={dur} from={[2.8, 1.7, 10.5]} to={[2.2, 1.8, 9.2]} lookFrom={[0, 2.4, 0]} fov={54} />
    </Shot>
  );
};

/** 11: dawn, white flag on the keep. The defenders give up. */
export const ShotSurrender: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.7}>
    <CastleExt phase="dawn" gateOpen={1} shadowAt={[0, 0, 2.5]} shadowSize={7} />
    <Actor who="ensold1" at={[-1.1, 1.4]} expr="teary" pose={[{ at: 0, pose: "idle" }, { at: 10, pose: "shrug" }]} squashAt={10} />
    <Actor who="ensold2" at={[1.0, 1.5]} expr="worried" pose="shrug" />
    <Actor who="frsold1" at={[-2.0, 3.0]} expr="laughing" pose="cheer" />
    <Actor who="bogis" at={[0.0, 3.4]} expr="smug" pose="hips" />
    <Actor who="frsold2" at={[2.0, 3.0]} expr="laughing" pose="cheer" />
    <Cam dur={dur} from={[0, 1.3, 10.4]} to={[0, 1.5, 9.2]} lookFrom={[0, 5.5, -2]} lookTo={[0, 6.2, -2]} fov={58} />
  </Shot>
);
