import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Actor } from "../three/Actor";
import { Cam, V3 } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Box } from "../mail/props";
import { RealLiner } from "../eiffel/sets2";
import { Baby, BUFF, CrewCabin, Dock, GrandStair, MineBlast, SeaMood, ShipDeck, stairGround, Toothbrush } from "./sets";
import { RealHawke as Hawke, RealIceberg as Iceberg, RealLifeboat as Lifeboat, RealUnderwater as Underwater } from "./real";

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Shot: React.FC<{ children: React.ReactNode; bloom?: number; vignette?: number }> = ({ children, bloom = 0.6, vignette = 0.42 }) => (
  <Stage>
    {children}
    <Post bloom={bloom} vignette={vignette} />
  </Stage>
);
type AP = React.ComponentProps<typeof Actor>;

const Tray: React.FC = () => (
  <group>
    <mesh>
      <cylinderGeometry args={[0.2, 0.2, 0.015, 24]} />
      <meshStandardMaterial color="#D8DCE0" metalness={0.8} roughness={0.25} />
    </mesh>
    <mesh position={[-0.06, 0.05, 0]}>
      <cylinderGeometry args={[0.04, 0.03, 0.08, 12]} />
      <meshStandardMaterial color="#F4F0E6" roughness={0.3} />
    </mesh>
    <mesh position={[0.07, 0.07, 0.02]}>
      <cylinderGeometry args={[0.035, 0.05, 0.12, 12]} />
      <meshStandardMaterial color="#E8EEF2" metalness={0.6} roughness={0.2} />
    </mesh>
  </group>
);

/** People sitting on the lifeboat thwarts (local boat coordinates). */
const Seated: React.FC<Omit<AP, "sit"> & { x: number; z: number }> = ({ x, z, pose = "lap", ...rest }) => <Actor {...rest} at={[x, z]} y={-0.02} sit noLegs pose={pose} />;

/* ================================== 0 ================================== */
/** Violet in lifeboat 16 at night, the Titanic going down behind. */
export const ShotHook: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const baby = variant === "baby";
  return (
    <Shot bloom={0.85} vignette={0.5}>
      <SeaMood mood="night" shadowAt={[0, 0, 0]} shadowSize={6} />
      <RealLiner p={[-30, -3 - f * 0.01, -95]} ry={0.35} s={1.1} funnel={BUFF} lights={1} pitch={-0.16} smokeOn={false} />
      <Iceberg p={[70, -1, -160]} s={10} seed={5} />
      <Lifeboat p={[-14, -0.35, -22]} ry={0.6} lantern />
      <Lifeboat p={[16, -0.35, -30]} ry={-0.4} lantern />
      <Lifeboat p={[0, -0.3, 0]} ry={-0.2} lantern>
        <Seated who="violet" x={0.4} z={0.25} face={0.9} expr={baby ? [{ at: 0, expr: "shocked" }, { at: 30, expr: "neutral" }] : "worried"} pose={baby ? "carry" : "lap"} hold={baby && f > 14 ? <Baby /> : undefined} />
        <Seated who="mother" x={-0.9} z={-0.35} face={1.2} expr="teary" />
        <Seated who="grandma" x={1.7} z={-0.4} face={0.4} expr="worried" />
        <Seated who="towns2" x={-2.2} z={0.3} face={1.4} expr="shocked" />
        {baby ? <Actor who="officer" at={[2.55, 0.0]} y={0.05} noLegs expr="determined" pose={f < 14 ? "carry" : "pointL"} hold={f < 14 ? <Baby /> : undefined} face={-0.3} /> : null}
      </Lifeboat>
      {baby ? (
        <Cam dur={dur} from={[3.6, 1.55, 3.6]} to={[3.2, 1.5, 3.1]} lookFrom={[1.4, 1.05, 0]} lookTo={[1.3, 1.1, 0]} fov={46} far={1000} />
      ) : (
        <Cam dur={dur} from={[1.4, 1.45, 5.0]} to={[1.1, 1.5, 4.3]} lookFrom={[-4, 2.8, -20]} lookTo={[-5, 3.0, -20]} fov={56} far={1000} />
      )}
    </Shot>
  );
};

/** The Britannic in the Aegean: sailing (variant "sail") or listing and sinking. */
export const ShotBritannic: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const sail = variant === "sail" || variant === "blast";
  const blast = variant === "blast";
  return (
    <Shot bloom={0.7}>
      <SeaMood mood="aegean" shadowAt={[0, 4, 0]} shadowSize={45} />
      <RealLiner p={[sail ? -8 + f * 0.06 : 0, sail ? 0.2 : -1.5 - f * 0.01, 0]} ry={0.35} s={0.75} livery="hospital" funnel={BUFF} pitch={sail ? 0 : -0.15} roll={sail ? 0 : 0.16} smokeOn={sail} />
      {blast ? <MineBlast p={[14, -1, 6]} at={4} s={1.1} /> : null}
      {!sail ? (
        <>
          <Lifeboat p={[-10, -0.4, 22]} ry={0.5} s={1.2} />
          <Lifeboat p={[8, -0.4, 26]} ry={-0.3} s={1.2} />
        </>
      ) : null}
      <Cam dur={dur} from={[-26, 3, 62]} to={[-22, 3.4, 54]} lookFrom={[0, 7, 0]} lookTo={[2, 7, 0]} fov={46} far={1000} shake={blast && f > 4 && f < 22 ? 0.6 : 0} />
    </Shot>
  );
};

/** 1: Violet, a White Star stewardess, comes down the grand staircase with a tray. */
export const ShotStair: React.FC<ShotProps> = ({ dur, variant }) => {
  const second = variant === "titanic";
  return (
    <Shot bloom={0.7}>
      <GrandStair shadowAt={[0, 1, -0.5]} />
      <Actor who="violet" path={{ pts: [[0.2, -3.6], [0.2, 0.2], [0.6, 1.8]], from: 0, to: dur * 1.25 }} ground={stairGround} expr="smug" pose="carry" hold={<Tray />} />
      <Actor who="towns3" at={[-1.9, 2.4]} expr="neutral" face={0.5} />
      <Actor who="grandma" at={[2.2, 2.8]} expr="laughing" pose="wave" face={-0.4} />
      <Actor who="capsmith" at={[-1.4, -5.2]} y={2.6} expr="smug" pose="hips" />
      {second ? <Actor who="towns1" at={[1.8, -5.0]} y={2.6} expr="laughing" /> : null}
      <Cam dur={dur} from={[2.4, 2.3, 6.8]} to={[1.9, 2.3, 5.8]} lookFrom={[0, 1.9, -2]} lookTo={[0, 2.0, -2.4]} fov={60} />
    </Shot>
  );
};

/** 1b: the Olympic at sea; 2: with the warship closing in; 2b: the ramming. */
export const ShotOlympic: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  if (variant === "ram") {
    const hit = 10;
    const hx = interpolate(f, [0, hit], [-34, -21], { extrapolateRight: "clamp" });
    return (
      <Shot bloom={0.65}>
        <SeaMood mood="atlantic" shadowAt={[-14, 4, 4]} shadowSize={30} />
        <RealLiner p={[0, 0.2, 0]} ry={0} s={0.7} funnel={BUFF} roll={f > hit ? Math.sin((f - hit) * 0.35) * 0.03 * Math.exp(-(f - hit) / 20) : 0} />
        <Hawke p={[hx, 0, 11]} ry={-0.55} s={0.55} />
        {f > hit ? <MineBlast p={[-18, -1, 4]} at={hit} s={0.35} /> : null}
        <Cam dur={dur} from={[-6, 3.5, 40]} to={[-8, 3.5, 36]} lookFrom={[-16, 4, 2]} fov={46} far={1000} shake={f > hit && f < hit + 14 ? 0.5 : 0} />
      </Shot>
    );
  }
  const hawke = variant === "hawke";
  return (
    <Shot bloom={0.65}>
      <SeaMood mood="atlantic" shadowAt={[0, 4, 0]} shadowSize={40} />
      <RealLiner p={[-6 + f * 0.05, 0.2, 0]} ry={hawke ? 0.1 : 0.45} s={0.7} funnel={BUFF} />
      {hawke ? <Hawke p={[-44 + f * 0.3, 0, 14]} ry={-0.45} s={0.55} /> : null}
      {hawke ? (
        <Cam dur={dur} from={[30, 5, 60]} to={[26, 5, 54]} lookFrom={[-20, 4, 8]} fov={60} far={1000} />
      ) : (
        <Cam dur={dur} from={[30, 1.4, 34]} to={[26, 1.8, 30]} lookFrom={[0, 9, 0]} lookTo={[2, 10, 0]} fov={52} far={1000} />
      )}
    </Shot>
  );
};

/** 2c: Violet strolls down the gangway without a scratch. 3: the Titanic's departure. */
export const ShotDock: React.FC<ShotProps> = ({ dur, variant }) => {
  const depart = variant === "titanic";
  return (
    <Shot bloom={0.6}>
      <Dock departure={depart} shadowAt={[2, 0, 0]} />
      {depart ? (
        <>
          <Actor who="violet" path={{ pts: [[1.2, 3.0], [2.0, -0.6]], from: 0, to: dur }} expr="laughing" pose="wave" />
          <Actor who="towns1" at={[-2.4, 1.2]} expr="laughing" pose="wave" />
          <Actor who="towns4" at={[-1.0, 2.6]} expr="laughing" pose="cheer" />
          <Actor who="mother" at={[4.4, 1.6]} expr="neutral" pose="wave" />
          <Actor who="grandma" at={[-3.6, 3.4]} expr="smug" />
          <Actor who="steward" at={[3.4, -2.2]} expr="smug" pose="hips" />
          <Cam dur={dur} from={[-4, 1.3, 11]} to={[-3, 1.5, 9]} lookFrom={[2, 9, -14]} lookTo={[2, 10, -14]} fov={60} far={1000} />
        </>
      ) : (
        <>
          <Actor who="violet" path={{ pts: [[2.0, -3.4], [2.0, -0.4], [3.2, 2.0]], from: 0, to: dur }} ground={(x, z) => (Math.abs(x - 2) < 0.75 && z < -0.5 ? Math.min(4.15, ((-0.5 - z) / 6.25) * 4.15) + 0.06 : 0)} expr="smug" pose="hips" />
          <Actor who="officer" at={[0.4, 0.6]} expr="shocked" face={0.6} />
          <Actor who="steward" at={[4.6, 0.2]} expr="shocked" />
          <Cam dur={dur} from={[6.4, 1.6, 7.6]} to={[5.8, 1.6, 6.6]} lookFrom={[2.2, 1.9, -2.0]} fov={52} far={1000} />
        </>
      )}
    </Shot>
  );
};

/** 4: April 1912 — the Titanic at night bearing down on an iceberg. */
export const ShotIceberg: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot bloom={0.85} vignette={0.5}>
      <SeaMood mood="night" shadowAt={[0, 4, 0]} shadowSize={40} />
      <RealLiner p={[-36 + f * 0.2, 0.2, -14]} ry={-0.35} s={0.75} funnel={BUFF} lights={1} smokeOn />
      <Iceberg p={[10, -1, 8]} s={6.5} seed={3} />
      <Cam dur={dur} from={[34, 2.2, 42]} to={[31, 2.4, 38]} lookFrom={[-8, 6, -8]} lookTo={[-5, 6.4, -8]} fov={50} far={1000} />
    </Shot>
  );
};

/** 4b: the lifeboat is lowered down the lit hull, an officer orders the women in. */
export const ShotLower: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const y = interpolate(f, [0, dur], [9, 5.4]);
  return (
    <Shot bloom={0.85} vignette={0.5}>
      <SeaMood mood="night" shadowAt={[0, 6, 0]} shadowSize={10} />
      <RealLiner p={[0, 0.2, -9]} ry={0} s={1.2} funnel={BUFF} lights={1} smokeOn={false} />
      {[-2.6, 2.6].map((x) => <Box key={x} p={[x, y + 4, -1.4]} s={[0.04, 8, 0.04]} c="#D8D0C0" />)}
      <Lifeboat p={[0, y, 0]} rock={0.3} lantern>
        <Seated who="violet" x={0.4} z={0.25} face={0.5} expr="worried" />
        <Seated who="mother" x={-0.9} z={-0.3} face={0.6} expr="teary" />
        <Seated who="grandma" x={1.7} z={-0.3} face={0.3} expr="shocked" />
        <Seated who="towns5" x={-2.2} z={0.2} face={0.8} expr="worried" />
      </Lifeboat>
      <Actor who="officer" at={[3.4, -1.6]} y={9.6} expr="determined" pose="pointL" />
      <Cam dur={dur} from={[4.2, y + 2.2, 8.4]} to={[3.6, y + 1.6, 7.2]} lookFrom={[0.4, y + 0.6, 0]} fov={52} far={1000} />
    </Shot>
  );
};

/** 5: on the Carpathia at dawn the mother snatches the baby back; 5b: Violet, deadpan. */
export const ShotCarpathia: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const dead = variant === "deadpan";
  const grab = Math.round(dur * 0.45);
  return (
    <Shot bloom={0.7}>
      <ShipDeck mood="dawn" icebergs name="CARPATHIA" shadowAt={[0, 6, 0]} />
      <group position={[0, 6, 0]}>
        <Actor who="violet" at={[0.2, 0.4]} expr={dead ? "deadpan" : f < grab ? "neutral" : "shocked"} pose={dead ? "hips" : f < grab ? "carry" : "shrug"} hold={!dead && f < grab ? <Baby /> : undefined} face={dead ? 0.2 : 0.5} />
        {!dead ? (
          <Actor who="mother" path={{ pts: [[-3.4, 0.0], [-0.8, 0.5], [-3.6, 1.2]], from: 0, to: dur }} expr={f < grab ? "determined" : "smug"} pose={f < grab ? "reach" : "carry"} hold={f >= grab ? <Baby /> : undefined} />
        ) : null}
        <Actor who="towns4" at={[3.2, -1.2]} expr="worried" face={-0.4} />
        <Actor who="grandma" at={[-5.0, -1.4]} expr="teary" face={0.4} />
      </group>
      {dead ? (
        <Cam dur={dur} from={[0.6, 7.45, 3.2]} to={[0.5, 7.4, 2.8]} lookFrom={[0.2, 7.1, 0.4]} fov={42} far={1000} />
      ) : (
        <Cam dur={dur} from={[1.4, 7.6, 6.2]} to={[0.8, 7.5, 5.4]} lookFrom={[-0.8, 6.9, 0.4]} fov={52} far={1000} />
      )}
    </Shot>
  );
};

/** 6/7: in the crew cabin — the steward can't believe it; Violet absolutely can. */
export const ShotCabin: React.FC<ShotProps> = ({ dur, variant }) => {
  const v = variant === "violet";
  return (
    <Shot bloom={0.6}>
      <CrewCabin shadowAt={[0.2, 0.8, 0.2]} />
      <Actor who="steward" at={[0.9, 0.5]} expr={v ? "shocked" : [{ at: 0, expr: "neutral" }, { at: 6, expr: "shocked" }]} pose={v ? "shrug" : "pointL"} face={-0.6} squashAt={v ? undefined : 6} />
      <Actor who="violet" at={[-0.5, 0.3]} expr={v ? "determined" : "smug"} pose={v ? "hips" : "idle"} face={0.6} squashAt={v ? 4 : undefined} />
      {v ? (
        <Cam dur={dur} from={[0.6, 1.55, 3.6]} to={[0.4, 1.5, 3.2]} lookFrom={[-0.5, 1.15, 0.3]} fov={40} />
      ) : (
        <Cam dur={dur} from={[-0.7, 1.55, 3.6]} to={[-0.5, 1.5, 3.2]} lookFrom={[0.9, 1.15, 0.5]} fov={40} />
      )}
    </Shot>
  );
};

/** 8b: nurse Violet on the Britannic's sunny deck. */
export const ShotNurse: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.7}>
    <ShipDeck mood="aegean" hospital shadowAt={[0, 6, 0]} />
    <group position={[0, 6, 0]}>
      <Actor who="violetnurse" path={{ pts: [[-2.6, 0.6], [0.4, 0.8]], from: 0, to: dur }} expr="smug" pose="carry" hold={<Tray />} />
      <Actor who="ensold1" at={[2.4, -1.2]} expr="neutral" face={-0.5} />
      <Actor who="officer" at={[-4.4, -1.6]} expr="smug" pose="hips" />
    </group>
    <Cam dur={dur} from={[1.6, 7.6, 6.4]} to={[1.0, 7.5, 5.4]} lookFrom={[-0.4, 7.0, 0]} fov={52} far={1000} />
  </Shot>
);

/** 9b: Violet dashes into her (tilting) cabin; 9c: reaches for the shelf; 10: her toothbrush! */
export const ShotGrab: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  if (variant === "brush") {
    return (
      <Shot bloom={0.65}>
        <CrewCabin mood="aegean" tilt={0.06} shadowAt={[0.4, 1, -0.4]} />
        <Actor who="violetnurse" at={[0.5, -0.5]} expr={[{ at: 0, expr: "determined" }, { at: 8, expr: "laughing" }]} pose="point" holdWith="right" hold={<group position={[0, 0.02, 0]}><Toothbrush s={1.6} /></group>} squashAt={6} face={0.2} />
        <Cam dur={dur} from={[1.0, 1.65, 3.2]} to={[0.95, 1.62, 2.8]} lookFrom={[0.5, 1.4, -0.5]} fov={42} />
      </Shot>
    );
  }
  const reach = variant === "reach";
  return (
    <Shot bloom={0.6}>
      <CrewCabin mood="aegean" tilt={0.06 + Math.sin(f * 0.15) * 0.01} shadowAt={[0.4, 1, -0.4]} />
      {reach ? (
        <Actor who="violetnurse" at={[0.95, -0.6]} expr="determined" pose="reach" face={Math.PI} />
      ) : (
        <Actor who="violetnurse" path={{ pts: [[-1.0, 1.8], [0.2, 0.2], [0.9, -0.5]], from: 0, to: dur }} expr="worried" pose="cheer" />
      )}
      {reach ? (
        <Cam dur={dur} from={[2.4, 1.9, 1.5]} to={[2.25, 1.85, 1.2]} lookFrom={[1.0, 1.3, -1.2]} fov={50} />
      ) : (
        <Cam dur={dur} from={[-0.6, 1.6, 2.6]} to={[-0.4, 1.55, 2.2]} lookFrom={[0.5, 1.1, -0.6]} fov={52} shake={0.02} />
      )}
    </Shot>
  );
};

/** 11: underwater, the screws still turning, dragging a lifeboat in; 11d: Violet hits the keel. */
export const ShotProps_: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const crack = variant === "crack";
  const hit = 12;
  return (
    <Shot bloom={0.7} vignette={0.55}>
      <Underwater boat={ramp(f, 0, dur)} />
      {crack ? (
        <>
          <Actor who="violetnurse" at={[-1.0, 1.0]} y={interpolate(f, [0, hit], [4.4, 6.3], { extrapolateRight: "clamp" })} expr={f < hit ? "worried" : "shocked"} pose="cheer" face={0.4} squashAt={hit} />
          {f >= hit && f < hit + 5 ? (
            <mesh position={[-1, 8.0, 1.2]}>
              <sphereGeometry args={[0.8, 12, 10]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={1 - (f - hit) / 5} />
            </mesh>
          ) : null}
          <Cam dur={dur} from={[3.0, 5.6, 7.4]} to={[2.6, 5.8, 6.6]} lookFrom={[-1, 7.0, 0.6]} fov={52} shake={f >= hit && f < hit + 10 ? 0.15 : 0} />
        </>
      ) : (
        <Cam dur={dur} from={[4.5, 4.2, 11]} to={[3.2, 4.5, 9.8]} lookFrom={[-5, 7.6, 0]} fov={58} />
      )}
    </Shot>
  );
};

/** 11b: Violet in a lifeboat beside the sinking Britannic; 11c: she jumps; 12: rescued with her toothbrush. */
export const ShotBoatDay: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const jump = variant === "jump";
  const end = variant === "end";
  const jt = ramp(f, 4, 16);
  return (
    <Shot bloom={0.7}>
      <SeaMood mood="aegean" shadowAt={[0, 0, 0]} shadowSize={6} rough={0.3} />
      {!end ? <RealLiner p={[-24, -2.5, -46]} ry={0.6} s={0.9} livery="hospital" funnel={BUFF} pitch={-0.1} roll={0.14} smokeOn={false} /> : null}
      <Lifeboat p={[0, -0.12, 0]} ry={-0.15}>
        {!jump ? (
          <Seated who={end ? "violetnurse" : "violetnurse"} x={0.4} z={0.25} face={0.8} expr={end ? [{ at: 0, expr: "smug" }, { at: 20, expr: "laughing" }] : "worried"} pose={end ? "point" : "lap"} holdWith="right" hold={end ? <Toothbrush s={1.6} /> : undefined} />
        ) : (
          <Actor who="violetnurse" at={[0.4 + jt * 0.4, 0.25 + jt * 2.6]} y={Math.sin(jt * Math.PI) * 1.6 - jt * 1.4} expr={jt > 0.2 ? "determined" : "worried"} pose={jt > 0 ? "cheer" : "idle"} face={0.8} />
        )}
        <Seated who="officer" x={-2.2} z={0.2} face={1.2} expr={end ? "laughing" : "shocked"} />
        <Seated who="ensold1" x={1.7} z={-0.3} face={0.4} expr={end ? "smug" : "worried"} />
      </Lifeboat>
      {jump && jt > 0.85 ? (
        <mesh position={[0.9, -0.4, 2.9]}>
          <cylinderGeometry args={[0.2 + (jt - 0.85) * 6, 0.5, 1.2 * (1 - jt) * 6 + 0.1, 14, 1, true]} />
          <meshStandardMaterial color="#F4FAFF" transparent opacity={0.8} side={2} />
        </mesh>
      ) : null}
      {end ? (
        <Cam dur={dur} from={[3.0, 1.75, 4.4]} to={[2.6, 1.7, 3.8]} lookFrom={[0.6, 1.25, 0.3]} fov={46} far={1000} />
      ) : (
        <Cam dur={dur} from={[3.6, 1.8, 6.4]} to={[3.0, 1.75, 5.6]} lookFrom={[0, 1.2, 0.4]} lookTo={[-1, 1.5, 0]} fov={52} far={1000} />
      )}
    </Shot>
  );
};

export const _v: V3 = [0, 0, 0];
