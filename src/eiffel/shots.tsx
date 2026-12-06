import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Actor } from "../three/Actor";
import { Cam, Lights, useCanvasTexture, V3 } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Box, MotorCar } from "../mail/props";
import { Sky } from "../three/sea";
import { EiffelTower, RustyGirder } from "./tower";
import { BistroChair, BistroTable, SIDEWALK_Y, Street } from "./paris";
import { CrillonExt, Desk, PrisonCell, Salon, SEATS, Station, TowerBase } from "./sets";
import { AlcatrazBay, Bundle, RealBriefcase, RealHarbor } from "./sets2";

const ramp = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Shot: React.FC<{ children: React.ReactNode; bloom?: number; vignette?: number }> = ({ children, bloom = 0.6, vignette = 0.42 }) => (
  <Stage>
    {children}
    <Post bloom={bloom} vignette={vignette} />
  </Stage>
);

/* --------------------------------- props --------------------------------- */
const Suitcase: React.FC = () => (
  <group>
    <Box p={[0, 0.2, 0]} s={[0.55, 0.4, 0.18]} c="#8A5A2E" rough={0.6} />
    {[-0.2, 0.2].map((x) => <Box key={x} p={[x, 0.2, 0]} s={[0.04, 0.41, 0.19]} c="#4A2E16" />)}
    <Box p={[0, 0.43, 0]} s={[0.16, 0.05, 0.04]} c="#3A2014" />
    <Box p={[0.1, 0.26, 0.095]} s={[0.12, 0.08, 0.005]} c="#E8D8B0" />
  </group>
);

const useNewsFront = () =>
  useCanvasTexture(256, 340, (ctx) => {
    ctx.fillStyle = "#EDE4CC";
    ctx.fillRect(0, 0, 256, 340);
    ctx.fillStyle = "#1E1A16";
    ctx.font = "bold 26px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("PARIS HERALD", 128, 34);
    ctx.fillRect(10, 44, 236, 3);
    ctx.font = "bold 34px LilitaOne";
    ctx.fillText("EIFFEL TOWER", 128, 90);
    ctx.fillText("IS RUSTING", 128, 128);
    for (let i = 0; i < 9; i++) ctx.fillRect(16, 150 + i * 18, 224 - (i % 3) * 20, 7);
  }, []);

const Newspaper: React.FC = () => {
  const t = useNewsFront();
  return (
    <group rotation={[0.2, 0, 0]}>
      <mesh position={[0, 0.06, 0.02]}>
        <planeGeometry args={[0.36, 0.48]} />
        <meshStandardMaterial map={t} side={THREE.DoubleSide} roughness={0.95} />
      </mesh>
    </group>
  );
};

const Envelope: React.FC = () => (
  <group>
    <Box p={[0, 0.02, 0]} s={[0.3, 0.04, 0.18]} c="#E8D8B4" rough={0.9} />
    <mesh position={[0, 0.041, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.1, 3, Math.PI / 2 + Math.PI / 6]} />
      <meshStandardMaterial color="#DCCCA6" />
    </mesh>
    <mesh position={[0, 0.043, 0]}>
      <cylinderGeometry args={[0.022, 0.022, 0.006, 12]} />
      <meshStandardMaterial color="#9A1E26" />
    </mesh>
  </group>
);

/* ================================== shots ================================== */
const DUSK_LIGHTS = { bg: "#E8A878", fog: ["#E8B890", 90, 1300] as [string, number, number], sun: 2.6, keyPos: [-2, 2.2, -6] as V3, keyColor: "#FFB070", hemi: 0.9, sky: "#9FB4FF", ground: "#6B4E3A" };

/** 0: Lustig strolls down a Paris street at dusk, the tower at the end of it. */
export const ShotHook: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.7}>
    <Lights {...DUSK_LIGHTS} shadowAt={[1, 0, 4]} shadowSize={10} />
    <Sky top="#4A5A9A" horizon="#F2B080" glow="#FFD8A0" glowX={0.5} radius={950} clouds={0.5} />
    <Street lampsOn />
    <EiffelTower p={[0, 0, -380]} lit={0.6} />
    <MotorCar p={[-3, 0, -18]} ry={Math.PI / 2} c="#2A1E1A" />
    <MotorCar p={[3.2, 0, -40]} ry={-Math.PI / 2} c="#1E2A3A" />
    <Actor who="lustig" path={{ pts: [[1.4, -2], [1.6, 4.2]], from: 0, to: dur }} expr="smug" />
    <Actor who="towns1" path={{ pts: [[-6.8, -10], [-6.8, -4]], from: 0, to: dur }} y={SIDEWALK_Y} expr="neutral" />
    <Actor who="towns4" at={[7.1, -6]} y={SIDEWALK_Y} expr="laughing" pose="wave" />
    <Cam dur={dur} from={[1.9, 0.75, 9.6]} to={[1.9, 0.85, 8.4]} lookFrom={[0.4, 7, -60]} lookTo={[0.3, 9, -60]} fov={60} far={1200} />
  </Shot>
);

/** 0b: a giant SOLD FOR SCRAP tag drops on the tower. */
export const ShotTag: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const drop = ramp(f, 4, 14);
  return (
    <Shot bloom={0.7}>
      <TowerBase tag={Math.max(0.001, drop)} />
      <Cam dur={dur} from={[8, 2, 170]} to={[6, 4, 150]} lookFrom={[0, 70, 0]} lookTo={[0, 74, 0]} fov={58} far={1300} shake={f > 12 && f < 20 ? 0.25 : 0} />
    </Shot>
  );
};

/** 1: Lustig at a café terrace reading the paper. */
export const ShotCafe: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <Lights bg="#BFD8F0" fog={["#C8DCEE", 80, 1300]} sun={3.0} keyPos={[5, 7, 4]} keyColor="#FFF0D8" hemi={1.0} sky="#BFD8FF" ground="#6B5A4A" shadowAt={[6, 0, 7]} shadowSize={6} />
    <Sky top="#5A90D0" horizon="#D8EAF6" glow="#FFFBEA" glowX={0.5} radius={950} clouds={0.4} />
    <Street />
    <EiffelTower p={[0, 0, -380]} />
    {[[6.4, 8.6], [6.4, 6.4], [7.6, 4.6]].map(([x, z], i) => (
      <group key={i}>
        <BistroTable p={[x, SIDEWALK_Y, z]} />
        <BistroChair p={[x - 0.5, SIDEWALK_Y, z]} ry={Math.PI / 2} />
        <BistroChair p={[x + 0.5, SIDEWALK_Y, z]} ry={-Math.PI / 2} />
      </group>
    ))}
    <Actor who="lustig" at={[5.8, 6.4]} y={SIDEWALK_Y} expr={[{ at: 0, expr: "neutral" }, { at: 30, expr: "smug" }]} pose="carry" hold={<Newspaper />} face={-0.9} />
    <Actor who="towns3" at={[7.9, 9.4]} y={SIDEWALK_Y} expr="laughing" />
    <Actor who="doorman" at={[8.3, 5.4]} y={SIDEWALK_Y} expr="neutral" face={-1.3} />
    <Cam dur={dur} from={[2.4, 1.35, 10.5]} to={[3.4, 1.3, 9.2]} lookFrom={[6.2, 1.1, 6.0]} lookTo={[6.0, 1.15, 6.2]} fov={44} far={1200} />
  </Shot>
);

/** 1b: the headline. */
export const ShotNews: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.5}>
    <Desk kind="news" />
    <Cam dur={dur} from={[0.1, 1.75, 0.95]} to={[0.08, 1.52, 0.62]} lookFrom={[0.05, 0.76, -0.02]} lookTo={[0.05, 0.76, -0.06]} fov={42} />
  </Shot>
);

/** 1c: rust and flaking paint on the tower's girders. */
export const ShotRust: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.6}>
    <TowerBase rust={1} dusk={false} shadowAt={[30, 60, 30]} />
    <group position={[24, 62, 48]} rotation={[0.1, 0.5, 0.25]}>
      <RustyGirder />
    </group>
    <Cam dur={dur} from={[23.6, 61.6, 51.6]} to={[23.9, 61.9, 50.6]} lookFrom={[24, 62, 48]} lookTo={[24.4, 62.1, 48]} fov={46} far={1300} />
  </Shot>
);

/** 2: forging official letters at night, stamp. */
export const ShotForge: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.6}>
    <Desk kind="letters" stampAt={Math.round(dur * 0.55)} />
    <Cam dur={dur} from={[0.55, 1.5, 1.05]} to={[0.35, 1.32, 0.75]} lookFrom={[0.1, 0.76, 0.12]} lookTo={[0.12, 0.76, 0.2]} fov={44} />
  </Shot>
);

/** 2b / 9: the Hôtel de Crillon; dealers arrive (or Lustig returns). */
export const ShotCrillon: React.FC<ShotProps> = ({ dur, variant }) => {
  const back = variant === "return";
  return (
    <Shot bloom={0.65}>
      <CrillonExt dusk shadowAt={[2, 0, 0]} />
      <MotorCar p={[-1.5, 0, 1.2]} ry={0} c="#1E1E26" />
      <MotorCar p={[-7.5, 0, 1.5]} ry={0} c="#3A1E1E" />
      <Actor who="doorman" at={[1.8, -5.6]} expr="neutral" pose="wave" />
      {back ? (
        <Actor who="lustig" path={{ pts: [[0.2, 1.5], [0.8, -2.4]], from: 0, to: dur * 0.8 }} expr="smug" pose={[{ at: 0, pose: "idle" }, { at: dur * 0.5, pose: "wave" }]} />
      ) : (
        <>
          <Actor who="poisson" path={{ pts: [[1.0, 2.6], [1.4, -2.6]], from: 0, to: dur }} expr="laughing" />
          <Actor who="dealer2" path={{ pts: [[-0.6, 2.0], [-0.2, -3.4]], from: 0, to: dur }} expr="neutral" />
          <Actor who="dealer1" path={{ pts: [[2.6, 3.4], [2.8, -1.8]], from: 0, to: dur }} expr="smug" />
          <Actor who="dealer3" path={{ pts: [[-2.4, 3.2], [-1.6, -1.0]], from: 0, to: dur }} expr="neutral" />
        </>
      )}
      <Cam dur={dur} from={[3.6, 0.95, 7.2]} to={[3.0, 1.05, 6.2]} lookFrom={[0.4, 2.6, -6]} lookTo={[0.4, 3.0, -6]} fov={60} />
    </Shot>
  );
};

/** Dealers standing around the salon table, with Lustig at the head. */
type AP = React.ComponentProps<typeof Actor>;
/** An actor seated on salon chair k (see SEATS). */
const Seated: React.FC<Omit<AP, "at" | "face" | "sit"> & { k: number }> = ({ k, pose = "lap", ...rest }) => {
  const [x, z, ry] = SEATS[k];
  return <Actor {...rest} at={[x + Math.sin(ry) * 0.04, z + Math.cos(ry) * 0.04]} face={ry} sit pose={pose} />;
};

/** Dealers seated around the salon table, with Lustig standing at the head. */
const Meeting: React.FC<{ second?: boolean; poissonExpr?: AP["expr"]; poissonPose?: AP["pose"]; lustigPose?: AP["pose"]; lustigExpr?: AP["expr"] }> = ({
  second,
  poissonExpr = "determined",
  poissonPose = "lap",
  lustigPose = "hips",
  lustigExpr = "smug",
}) => (
  <>
    <Actor who="lustig" at={[0, -3.4]} expr={lustigExpr} pose={lustigPose} />
    {second ? (
      <>
        <Seated k={1} who="buyer2" expr="neutral" />
        <Seated k={2} who="dealer3" expr="neutral" />
        <Seated k={5} who="dealer4" expr="smug" />
      </>
    ) : (
      <>
        <Seated k={1} who="poisson" expr={poissonExpr} pose={poissonPose} />
        <Seated k={0} who="dealer1" expr="shocked" />
        <Seated k={2} who="dealer2" expr="neutral" />
        <Seated k={3} who="dealer3" expr="worried" />
        <Seated k={4} who="dealer4" expr="shocked" pose="carry" />
      </>
    )}
  </>
);

/** 3: Lustig addresses the dealers. */
export const ShotSalon: React.FC<ShotProps> = ({ dur, variant }) => {
  const second = variant === "second";
  return (
    <Shot bloom={0.6}>
      <Salon dusk={second} shadowAt={[0, 0, -1.2]} />
      <Meeting second={second} lustigPose={second ? [{ at: 0, pose: "hips" }, { at: 14, pose: "point" }] : [{ at: 0, pose: "hips" }, { at: 10, pose: "shrug" }, { at: 40, pose: "point" }]} />
      <Cam dur={dur} from={[2.4, 2.8, 4.4]} to={[1.9, 2.5, 3.5]} lookFrom={[0, 0.95, -1.4]} lookTo={[0, 1.0, -1.7]} fov={54} />
    </Shot>
  );
};

/** 3b: blueprint on the table, dealers lean in. */
export const ShotTons: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.6}>
    <Salon shadowAt={[0, 0, -1.2]} />
    <Meeting lustigPose="point" lustigExpr={[{ at: 0, expr: "smug" }, { at: 40, expr: "deadpan" }]} poissonExpr="shocked" />
    <Cam dur={dur} from={[0.15, 1.75, 0.6]} to={[0.1, 1.55, 0.25]} lookFrom={[0, 0.78, -1.3]} lookTo={[0, 0.9, -1.6]} fov={50} />
  </Shot>
);

/** 4: Poisson, eager newcomer, close. */
export const ShotPoisson: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.6}>
    <Salon shadowAt={[1.2, 0, -1.5]} />
    <Meeting poissonExpr={[{ at: 0, expr: "neutral" }, { at: 18, expr: "determined" }]} poissonPose={[{ at: 0, pose: "lap" }, { at: 18, pose: "hips" }]} />
    <Cam dur={dur} from={[-0.15, 1.42, 0.35]} to={[0.1, 1.38, -0.1]} lookFrom={[1.15, 1.05, -1.75]} lookTo={[1.15, 1.07, -1.75]} fov={42} />
  </Shot>
);

/** 4b: the dealers at the foot of the tower, Poisson thrilled. */
export const ShotTour: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.65}>
    <TowerBase dusk={false} shadowAt={[0, 0, 66]} />
    <Actor who="poisson" at={[0.6, 66]} expr={[{ at: 0, expr: "shocked" }, { at: 20, expr: "laughing" }]} pose={[{ at: 0, pose: "idle" }, { at: 16, pose: "cheer" }]} squashAt={16} />
    <Actor who="lustig" at={[-1.4, 65.2]} expr="smug" pose="point" face={0.6} />
    <Actor who="dealer2" at={[2.4, 64.6]} expr="neutral" />
    <Actor who="dealer4" at={[-3.2, 63.4]} expr="worried" pose="shade" />
    <Actor who="towns1" path={{ pts: [[-12, 40], [-6, 30]], from: 0, to: dur }} expr="neutral" />
    <Actor who="towns5" at={[8, 36]} expr="laughing" pose="point" />
    <Actor who="grandma" path={{ pts: [[14, 30], [10, 44]], from: 0, to: dur }} expr="neutral" />
    <Actor who="towns2" at={[-9, 48]} expr="smug" pose="shade" />
    <Cam dur={dur} from={[0.2, 0.9, 73]} to={[0.3, 1.0, 71.4]} lookFrom={[0, 14, 30]} lookTo={[0, 17, 30]} fov={64} far={1300} />
  </Shot>
);

/** 5: Lustig, by the window, hints at a bribe. 5b: the envelope. */
export const ShotHint: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.65}>
    <Salon shadowAt={[2.4, 0, -3.4]} papers={false} />
    <Actor who="lustig" at={[2.0, -3.6]} expr={[{ at: 0, expr: "worried" }, { at: 40, expr: "smug" }]} pose={[{ at: 0, pose: "shrug" }, { at: 40, pose: "idle" }]} face={0.6} />
    <Actor who="poisson" at={[3.3, -3.1]} expr="neutral" face={-1.0} />
    <Cam dur={dur} from={[2.5, 1.55, 1.6]} to={[2.65, 1.5, 0.9]} lookFrom={[2.65, 1.15, -3.4]} lookTo={[2.65, 1.15, -3.4]} fov={46} />
  </Shot>
);

export const ShotEnvelope: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const slide = ramp(f, 0, dur * 0.7);
  return (
    <Shot bloom={0.65}>
      <Salon shadowAt={[0, 0.8, 0]} />
      <group position={[0.35 - slide * 0.5, 0.775, 0.1]} rotation={[0, 0.2, 0]}>
        <Envelope />
        <Bundle p={[0.05, 0.035, -0.02]} ry={0.25} seed={4} />
      </group>
      <Cam dur={dur} from={[-0.3, 1.02, 0.6]} to={[-0.28, 0.98, 0.5]} lookFrom={[0.0, 0.78, 0.1]} lookTo={[-0.1, 0.78, 0.1]} fov={42} />
    </Shot>
  );
};

/** 6: Poisson: "A bribe? Then he must be real!" */
export const ShotBribe: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.65}>
    <Salon shadowAt={[3.3, 0, -3.1]} papers={false} />
    <Actor who="poisson" at={[3.3, -3.1]} expr={[{ at: 0, expr: "shocked" }, { at: 14, expr: "laughing" }]} pose={[{ at: 0, pose: "idle" }, { at: 12, pose: "cheer" }]} squashAt={12} face={-0.5} />
    <Actor who="lustig" at={[2.0, -3.6]} expr="smug" face={0.9} />
    <Cam dur={dur} from={[2.9, 1.5, -0.6]} to={[3.0, 1.47, -1.0]} lookFrom={[3.3, 1.3, -3.1]} fov={44} />
  </Shot>
);

/** 7: Poisson pays — briefcase of francs; Lustig grabs it. */
export const ShotPay: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const open = ramp(f, 4, 16);
  const handed = f > dur * 0.62;
  const kase = (o: number) => <group position={[0, -0.14, 0.06]} rotation={[0.7, 0, 0]}><RealBriefcase open={o} /></group>;
  return (
    <Shot bloom={0.6}>
      <Salon shadowAt={[-1.6, 0, -3.5]} />
      <Actor who="poisson" at={[-0.95, -3.5]} expr={[{ at: 0, expr: "laughing" }, { at: 50, expr: "neutral" }]} pose="carry" hold={handed ? undefined : kase(open)} face={-0.9} />
      <Actor who="lustig" at={[-2.3, -3.7]} expr={[{ at: 0, expr: "smug" }, { at: Math.round(dur * 0.62), expr: "laughing" }]} pose={handed ? "carry" : "hips"} hold={handed ? kase(1) : undefined} face={0.9} squashAt={Math.round(dur * 0.62)} />
      <Cam dur={dur} from={[-1.55, 1.75, 0.9]} to={[-1.6, 1.65, 0.3]} lookFrom={[-1.6, 1.0, -3.6]} fov={50} />
    </Shot>
  );
};

/** 7b: night train to Vienna. */
export const ShotTrain: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.8}>
    <Station pull={1} shadowAt={[1.5, 1, 0]} />
    <Actor who="lustig" path={{ pts: [[2.4, 2.4], [1.1, -0.6]], from: 0, to: dur * 0.7 }} y={1.0} expr="laughing" pose={[{ at: 0, pose: "carry" }, { at: dur * 0.7, pose: "wave" }]} hold={<Suitcase />} holdWith="left" />
    <Cam dur={dur} from={[4.6, 2.1, 6.4]} to={[4.0, 2.0, 5.0]} lookFrom={[0.4, 1.9, -1.0]} lookTo={[0.2, 1.9, -2.0]} fov={52} />
  </Shot>
);

/** 8: Poisson walks past the police station, too ashamed. */
export const ShotAshamed: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <Lights bg="#AFC4D8" fog={["#B8C8D8", 70, 1300]} sun={2.2} keyPos={[5, 6, 5]} keyColor="#FFF0D8" hemi={1.0} sky="#BFD0EE" ground="#5A5048" shadowAt={[-6.5, 0, 6]} shadowSize={7} />
    <Sky top="#7A90B0" horizon="#D8E2EA" glowX={0.5} radius={950} clouds={0.85} cloudColor="#D8DCE2" />
    <Street police cafe={false} wet seed={2} />
    <EiffelTower p={[0, 0, -380]} />
    <Actor who="gendarme" at={[-7.6, 5.0]} y={SIDEWALK_Y} expr="deadpan" pose="hips" face={1.2} />
    <Actor who="poisson" path={{ pts: [[-6.2, 8.4], [-6.0, 4.0], [-5.6, 0.5]], from: 0, to: dur }} y={SIDEWALK_Y} expr={[{ at: 0, expr: "worried" }, { at: 30, expr: "teary" }]} />
    <Cam dur={dur} from={[-2.4, 1.3, 11]} to={[-2.8, 1.3, 8.4]} lookFrom={[-7.2, 1.6, 5.2]} lookTo={[-7.0, 1.6, 3.6]} fov={50} far={1200} />
  </Shot>
);

/** 10: the second buyer calls the cops; a gendarme bursts in, Lustig bolts. */
export const ShotCops: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.6}>
    <Salon dusk shadowAt={[0.5, 0, -1]} />
    <Actor who="buyer2" at={[0.95, -1.5]} expr={[{ at: 0, expr: "shocked" }, { at: 14, expr: "determined" }]} pose="pointL" face={-0.4} />
    <Actor who="gendarme" path={{ pts: [[2.6, 2.8], [1.25, 1.3]], from: 0, to: dur * 0.55 }} expr="determined" pose={[{ at: 0, pose: "idle" }, { at: dur * 0.55, pose: "pointL" }]} />
    <Actor who="lustig" path={{ pts: [[-0.8, -2.7], [-0.9, -2.7], [-2.3, -3.9]], from: 8, to: dur }} expr="shocked" pose="cheer" squashAt={6} />
    <Cam dur={dur} from={[0.3, 2.0, 5.6]} to={[0.2, 1.9, 4.8]} lookFrom={[0.3, 1.1, -1.2]} lookTo={[0.1, 1.1, -1.4]} fov={56} />
  </Shot>
);

/** 10b: liner sails into New York. */
export const ShotAmerica: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.7}>
    <RealHarbor shipX={-10} />
    <Cam dur={dur} from={[18, 2.6, 22]} to={[16, 2.9, 19]} lookFrom={[-6, 5.5, -2]} lookTo={[-4, 5.8, -2]} fov={46} far={1100} />
  </Shot>
);

/** 10c: Alcatraz in the fog. */
export const ShotAlcatraz: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.6} vignette={0.5}>
    <AlcatrazBay />
    <Cam dur={dur} from={[-230, 46, 150]} to={[-212, 43, 136]} lookFrom={[0, 20, 0]} lookTo={[0, 21, 0]} fov={34} far={1100} />
  </Shot>
);

/** 11: old Lustig behind bars. */
export const ShotCell: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.55} vignette={0.55}>
    <PrisonCell shadowAt={[0, 0, 0.6]} />
    <Actor who="lustigcon" at={[0, 0.85]} expr={[{ at: 0, expr: "deadpan" }, { at: 40, expr: "smug" }]} pose="reach" face={0} />
    <Cam dur={dur} from={[0.6, 1.25, 3.9]} to={[0.3, 1.22, 2.7]} lookFrom={[0, 1.1, 0.6]} fov={44} />
  </Shot>
);

/** 11b / 12: the death certificate, then a push in on the occupation. */
export const ShotCertificate: React.FC<ShotProps> = ({ dur, variant }) => {
  const zoom = variant === "zoom";
  return (
    <Shot bloom={0.5} vignette={0.5}>
      <Desk kind="certificate" />
      {zoom ? (
        <Cam dur={dur} from={[-0.08, 1.32, 0.78]} to={[-0.1, 1.18, 0.66]} lookFrom={[-0.1, 0.76, 0.33]} fov={42} />
      ) : (
        <Cam dur={dur} from={[0.15, 1.6, 0.95]} to={[0.1, 1.38, 0.62]} lookFrom={[0.05, 0.76, 0.05]} lookTo={[0.04, 0.76, 0.12]} fov={44} />
      )}
    </Shot>
  );
};

