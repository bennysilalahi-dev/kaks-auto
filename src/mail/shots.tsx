import React from "react";
import { interpolate, spring, useCurrentFrame } from "remotion";
import { Actor } from "../three/Actor";
import type { Who } from "../three/Character";
import { Cam, V3 } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Post } from "./look";
import { Box, ParcelScale } from "./props";
import { Lobby } from "./sets";
import { BigTicket, Blueprint, Diorama, HoloLimit, MailCar, NewsTable, Office, Porch, PostExterior, ramp, RuleBook, Studio, Trestle } from "./sets2";

const S = 0.62; // May is small

const Paper: React.FC = () => (
  <group rotation={[-0.3, 0, 0.1]}>
    <mesh>
      <boxGeometry args={[0.26, 0.34, 0.01]} />
      <meshStandardMaterial color="#EDE3CA" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.1, 0.006]}>
      <planeGeometry args={[0.2, 0.05]} />
      <meshStandardMaterial color="#2B1E1A" />
    </mesh>
  </group>
);

const Coin: React.FC = () => (
  <mesh rotation={[Math.PI / 2, 0, 0]}>
    <cylinderGeometry args={[0.04, 0.04, 0.008, 16]} />
    <meshStandardMaterial color="#C9CCD2" metalness={0.9} roughness={0.3} />
  </mesh>
);

const StampSheet: React.FC = () => (
  <group>
    <Box p={[0, 0, 0]} s={[0.14, 0.1, 0.006]} c="#F6F0E2" cast={false} />
    {[-0.035, 0.035].map((x) => [-0.022, 0.022].map((y) => <Box key={`${x}${y}`} p={[x, y, 0.004]} s={[0.05, 0.035, 0.002]} c="#C0302A" cast={false} />))}
  </group>
);

/** Shot wrapper: every shot gets the warm post pass. */
const Shot: React.FC<{ children: React.ReactNode; bloom?: number }> = ({ children, bloom = 0.55 }) => (
  <Stage>
    {children}
    <Post bloom={bloom} />
  </Stage>
);

/* ---------------------------------- 0 ---------------------------------- */
/** The family walks along the boardwalk to the post office. */
export const ShotArrive: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <PostExterior shadowAt={[-2, 0, 2]} />
    <Actor who="papa" path={{ pts: [[-4.6, 2.0], [-1.6, 1.7]], from: 0, to: dur }} y={0.12} expr="determined" pose="idle" />
    <Actor who="mama" path={{ pts: [[-5.4, 2.4], [-2.4, 2.2]], from: 0, to: dur }} y={0.12} expr="neutral" pose="idle" />
    <Actor who="may" path={{ pts: [[-4.9, 2.95], [-1.9, 2.75]], from: 0, to: dur }} y={0.12} scale={S} expr="laughing" pose="wave" />
    <Cam dur={dur} from={[-2.4, 1.3, 8.0]} to={[-1.9, 1.4, 7.0]} lookFrom={[-3.0, 2.0, 1.2]} lookTo={[-2.2, 2.05, 1.2]} fov={52} />
  </Shot>
);

/** "...through the post office": May on the parcel scale, the clerk gapes. */
export const ShotOnScale: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const weigh = variant === "weigh";
  const lb = weigh ? 48.5 * spring({ frame: f - 6, fps: 30, config: { damping: 9, mass: 0.8 } }) : 0;
  return (
    <Shot>
      <Lobby shadowAt={[-0.6, 0, -2.4]} />
      <ParcelScale p={[0.15, 0, -2.55]} lb={lb} s={1.35} />
      <Actor who="may" at={[0.15, -2.5]} y={0.22} scale={S} expr={weigh ? [{ at: 0, expr: "neutral" }, { at: 14, expr: "laughing" }] : "laughing"} pose={weigh ? "hips" : "wave"} face={0.25} />
      <Actor who="clerk" at={[-1.05, -4.15]} y={0.45} expr={weigh ? "shocked" : [{ at: 0, expr: "neutral" }, { at: 10, expr: "shocked" }]} pose="idle" squashAt={weigh ? 16 : 10} face={0.15} />
      {weigh ? null : (
        <>
          <Actor who="papa" at={[0.95, -2.0]} expr="smug" pose={[{ at: 0, pose: "idle" }, { at: 8, pose: "pointL" }]} squashAt={8} />
          <Actor who="mama" at={[1.6, -1.65]} expr="neutral" pose="idle" />
        </>
      )}
      {weigh ? (
        <Cam dur={dur} from={[0.5, 1.5, -0.6]} to={[0.35, 1.45, -1.1]} lookFrom={[0.0, 1.25, -2.9]} fov={48} />
      ) : (
        <Cam dur={dur} from={[0.7, 1.55, 1.9]} to={[0.45, 1.5, 1.3]} lookFrom={[0.0, 1.35, -2.8]} fov={52} />
      )}
    </Shot>
  );
};

/* ---------------------------------- 1 ---------------------------------- */
/** The clerk behind the brass cage: "You want to mail a child?" */
export const ShotClerk: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <Lobby shadowAt={[-1, 0, -3.5]} />
    <Actor who="clerk" at={[-1.05, -4.15]} y={0.45} expr={[{ at: 0, expr: "deadpan" }, { at: Math.round(dur * 0.55), expr: "smug" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.55), pose: "shrug" }]} squashAt={Math.round(dur * 0.55)} face={0} />
    <Cam dur={dur} from={[-0.85, 1.62, -1.9]} to={[-0.95, 1.62, -2.35]} lookFrom={[-1.05, 1.55, -4.1]} fov={42} />
  </Shot>
);

/* ---------------------------------- 2 ---------------------------------- */
/** Grandma on her porch in Lewiston. */
export const ShotGrandma: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.7}>
    <Porch shadowAt={[-1, 0.4, 0]} />
    <Actor who="grandma" at={[-1.3, -0.4]} y={0.4} scale={0.95} expr="laughing" pose={[{ at: 0, pose: "idle" }, { at: 6, pose: "wave" }]} />
    <Cam dur={dur} from={[0.35, 1.55, 2.6]} to={[0.0, 1.5, 2.0]} lookFrom={[-1.25, 1.15, -0.45]} fov={48} />
  </Shot>
);

/** The diorama: 73 miles of snowy mountains between the towns. */
export const ShotDiorama: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot>
      <Studio shadowAt={[0, 0.8, -1]}>
        <Box p={[0, 0.4, -1]} s={[4.0, 0.8, 2.1]} c="#B8946A" rough={0.6} />
        <Diorama p={[0, 0.92, -1]} train={ramp(f, 0, dur)} />
      </Studio>
      <Cam dur={dur} from={[-0.3, 2.6, 1.6]} to={[0.2, 2.2, 1.0]} lookFrom={[0, 1.0, -1.1]} fov={48} />
    </Shot>
  );
};

/* ---------------------------------- 3 ---------------------------------- */
/** Train tickets cost too much. */
export const ShotTicket: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot>
      <Studio shadowAt={[0, 0, -1]}>
        <BigTicket p={[0.45, 1.75, -1.5]} stamp={ramp(f, dur * 0.35, dur * 0.55)} />
        <Actor who="papa" at={[-0.55, -0.7]} expr={[{ at: 0, expr: "neutral" }, { at: Math.round(dur * 0.4), expr: "worried" }]} pose={[{ at: 0, pose: "carry" }, { at: Math.round(dur * 0.4), pose: "shrug" }]} hold={f < dur * 0.4 ? <Coin /> : undefined} squashAt={Math.round(dur * 0.4)} />
      </Studio>
      <Cam dur={dur} from={[0.05, 1.55, 2.9]} to={[0.0, 1.5, 2.4]} lookFrom={[0, 1.35, -1.2]} fov={52} />
    </Shot>
  );
};

/** "But parcel post is brand new": the poster on the lobby wall. */
export const ShotPoster: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <Lobby shadowAt={[-3, 0, -2]} />
    <Actor who="mama" at={[-3.45, -2.1]} expr={[{ at: 0, expr: "neutral" }, { at: 6, expr: "laughing" }]} pose={[{ at: 0, pose: "idle" }, { at: 6, pose: "point" }]} squashAt={6} />
    <Actor who="may" at={[-3.3, -2.95]} scale={S} expr="laughing" pose="cheer" />
    <Cam dur={dur} from={[-0.6, 1.55, -2.45]} to={[-1.0, 1.58, -2.5]} lookFrom={[-4.3, 1.6, -2.55]} fov={56} />
  </Shot>
);

/* ---------------------------------- 4 ---------------------------------- */
/** Blueprint: parcels stack up to the 50 lb line. */
export const ShotLimit: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot bloom={0.8}>
      <Blueprint>
        <HoloLimit p={[0.55, 0, -1.7]} fill={ramp(f, 0, dur * 0.8)} />
        <Actor who="may" at={[-0.4, -1.0]} scale={S} expr={[{ at: 0, expr: "neutral" }, { at: Math.round(dur * 0.6), expr: "smug" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.6), pose: "hips" }]} />
      </Blueprint>
      <Cam dur={dur} from={[0.1, 1.45, 3.1]} to={[0.05, 1.35, 2.5]} lookFrom={[0.1, 1.05, -1.5]} fov={52} />
    </Shot>
  );
};

/* ---------------------------------- 5 ---------------------------------- */
/** The rulebook never says no children. */
export const ShotRules: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot bloom={0.8}>
      <Blueprint>
        <RuleBook p={[0.42, 1.62, -1.9]} s={0.8} reveal={ramp(f, 0, dur * 0.7)} />
        <Actor who="clerk" at={[-0.8, -0.9]} expr={[{ at: 0, expr: "neutral" }, { at: Math.round(dur * 0.6), expr: "worried" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.6), pose: "shrug" }]} squashAt={Math.round(dur * 0.6)} />
      </Blueprint>
      <Cam dur={dur} from={[0.12, 1.6, 3.9]} to={[0.12, 1.55, 3.4]} lookFrom={[0.12, 1.4, -1.6]} fov={52} />
    </Shot>
  );
};

/* ---------------------------------- 6 ---------------------------------- */
/** 53 cents in stamps go on her coat. */
export const ShotStamps: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <Lobby shadowAt={[-0.8, 0, -3.5]} />
    <Actor who="may" at={[-0.72, -3.42]} y={1.16} scale={S} expr="laughing" pose="cheer" face={0} />
    <Actor who="clerk" at={[-1.25, -4.15]} y={0.45} expr="smug" pose="reach" hold={<StampSheet />} holdWith="right" face={0.3} />
    <Actor who="papa" at={[0.35, -2.6]} expr="smug" pose="carry" hold={<Coin />} />
    <Cam dur={dur} from={[-0.35, 1.8, -1.9]} to={[-0.5, 1.75, -2.35]} lookFrom={[-0.8, 1.55, -3.6]} fov={44} />
  </Shot>
);

/* ---------------------------------- 7 ---------------------------------- */
/** The mail train crosses the trestle. */
export const ShotTrain: React.FC<ShotProps> = ({ dur }) => {
  const x0 = -6, x1 = -6 + dur * 0.09;
  return (
    <Shot>
      <Trestle />
      <Cam dur={dur} from={[x0 + 12, 3.2, 17]} to={[x1 + 12, 4.0, 15]} lookFrom={[x0 - 3, 7, 0]} lookTo={[x1 - 3, 7.2, 0]} fov={50} />
    </Shot>
  );
};

/** May tucked between the mail sacks; cousin Leonard sorts letters. variant "cousin". */
export const ShotMailCar: React.FC<ShotProps> = ({ dur, variant }) => {
  const cousin = variant === "cousin";
  return (
    <Shot>
      <MailCar shadowAt={[1.2, 0, -0.2]} />
      <Actor who="may" at={cousin ? [0.85, 0.15] : [1.95, 0.7]} y={0} scale={S} expr={cousin ? "laughing" : [{ at: 0, expr: "neutral" }, { at: 10, expr: "laughing" }]} pose={cousin ? "wave" : "idle"} />
      <Actor who="mochel" at={cousin ? [0.1, -0.55] : [-1.2, -0.7]} expr={cousin ? [{ at: 0, expr: "neutral" }, { at: 12, expr: "smug" }] : "neutral"} pose={cousin ? [{ at: 0, pose: "reach" }, { at: 12, pose: "wave" }] : "reach"} hold={<Paper />} squashAt={cousin ? 12 : undefined} face={cousin ? 0.25 : 0.3} />
      {cousin ? (
        <Cam dur={dur} from={[0.6, 1.5, 1.25]} to={[0.5, 1.45, 0.95]} lookFrom={[0.4, 1.15, -0.6]} fov={54} />
      ) : (
        <Cam dur={dur} from={[0.35, 1.2, 1.15]} to={[0.5, 1.15, 1.08]} lookFrom={[1.95, 0.78, 0.55]} fov={52} />
      )}
    </Shot>
  );
};

/* ---------------------------------- 9 ---------------------------------- */
/** Leonard walks May up to Grandma's door. */
export const ShotDeliver: React.FC<ShotProps> = ({ dur }) => (
  <Shot bloom={0.7}>
    <Porch shadowAt={[0.8, 0.4, 0.3]} />
    <Actor who="mochel" path={{ pts: [[2.9, 1.1], [0.95, 0.15]], from: 0, to: Math.round(dur * 0.7) }} y={0.4} expr="smug" pose="idle" />
    <Actor who="may" path={{ pts: [[3.4, 1.2], [1.5, 0.45]], from: 0, to: Math.round(dur * 0.7) }} y={0.4} scale={S} expr="laughing" pose="wave" />
    <Actor who="grandma" at={[-0.3, -0.85]} y={0.4} scale={0.95} expr={[{ at: 0, expr: "shocked" }, { at: Math.round(dur * 0.45), expr: "laughing" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.45), pose: "cheer" }]} squashAt={Math.round(dur * 0.45)} />
    <Cam dur={dur} from={[3.0, 1.75, 5.0]} to={[2.3, 1.65, 4.2]} lookFrom={[0.6, 1.3, -0.4]} fov={50} />
  </Shot>
);

/* ---------------------------------- 10 --------------------------------- */
/** The newspaper headline. */
export const ShotNews: React.FC<ShotProps> = ({ dur }) => (
  <Shot>
    <NewsTable />
    <Cam dur={dur} from={[0.15, 1.85, 0.35]} to={[0.08, 1.55, 0.0]} lookFrom={[0.05, 0.89, -0.42]} lookTo={[0.05, 0.89, -0.4]} fov={44} />
  </Shot>
);

/** The whole country laughs: townsfolk with newspapers on the boardwalk. */
export const ShotTownLaugh: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const folk: [Who, [number, number], number][] = [
    ["towns1", [-1.6, 1.6], 0.2],
    ["towns2", [-0.55, 2.2], 1.1],
    ["towns4", [0.55, 1.9], 2.0],
    ["towns3", [1.6, 1.5], 2.8],
    ["conductor", [0.0, 2.9], 0.6],
  ];
  return (
    <Shot>
      <PostExterior shadowAt={[0, 0, 2]} />
      {folk.map(([w, at, ph]) => (
        <Actor key={w} who={w} at={at} y={0.12 + Math.abs(Math.sin(f * 0.42 + ph)) * 0.04} expr="laughing" pose={w === "conductor" ? "point" : "carry"} hold={w === "conductor" ? undefined : <Paper />} />
      ))}
      <Cam dur={dur} from={[0.6, 1.55, 7.6]} to={[0.4, 1.6, 6.7]} lookFrom={[0, 1.7, 1.2]} fov={50} />
    </Shot>
  );
};

/* ---------------------------------- 11-12 ------------------------------ */
/** The boss doesn't laugh. variant "demerits": he slams the stamp. */
export const ShotBoss: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const slam = variant === "demerits";
  return (
    <Shot>
      <Office kind="boss" stampP={slam ? ramp(f, 4, dur * 0.7) : 0} shadowAt={[0, 0, -1.2]} />
      <Actor who="boss" at={[0, -2.05]} expr={slam ? "shocked" : "deadpan"} pose={slam ? [{ at: 0, pose: "point" }, { at: Math.round(dur * 0.5), pose: "hips" }] : "hips"} squashAt={slam ? 2 : undefined} face={0} />
      {slam ? null : <Actor who="mochel" at={[-0.6, -0.35]} expr="worried" pose="idle" face={0.4} />}
      {slam ? (
        <Cam dur={dur} from={[0.25, 1.62, 0.55]} to={[0.2, 1.58, 0.25]} lookFrom={[0.15, 1.15, -1.6]} fov={48} shake={0.012} />
      ) : (
        <Cam dur={dur} from={[0.4, 1.55, 2.5]} to={[0.25, 1.5, 2.0]} lookFrom={[-0.2, 1.2, -1.5]} fov={52} />
      )}
    </Shot>
  );
};

/* ---------------------------------- 13 --------------------------------- */
/** The Postmaster General bans mailing people. */
export const ShotBan: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Shot>
      <Office kind="washington" stampP={ramp(f, dur * 0.25, dur * 0.85)} shadowAt={[0, 0, -1.2]} />
      <Actor who="postmaster" at={[0, -2.05]} expr={[{ at: 0, expr: "neutral" }, { at: Math.round(dur * 0.5), expr: "deadpan" }]} pose="hips" face={0} />
      <Cam dur={dur} from={[0.55, 1.65, 1.7]} to={[0.3, 1.5, 0.9]} lookFrom={[0.1, 1.15, -1.5]} fov={48} />
    </Shot>
  );
};

/* ---------------------------------- 14 --------------------------------- */
/** Finale: the whole cast at dusk outside the post office, confetti. */
export const ShotFinale: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const cast: [Who, [number, number], "laughing" | "smug" | "deadpan", number][] = [
    ["clerk", [-2.4, 1.5], "laughing", 1],
    ["papa", [-1.55, 1.9], "laughing", 1],
    ["mama", [-0.8, 2.15], "laughing", 1],
    ["grandma", [0.8, 2.15], "laughing", 0.95],
    ["mochel", [1.55, 1.9], "smug", 1],
    ["boss", [2.4, 1.5], "deadpan", 1],
  ];
  return (
    <Shot bloom={0.8}>
      <PostExterior dusk confetti shadowAt={[0, 0, 2]} />
      {cast.map(([w, at, e, s], i) => (
        <Actor key={w} who={w} at={at} y={0.12} scale={s} expr={e} pose={w === "boss" ? "hips" : "cheer"} face={0} squashAt={4 + i * 2} />
      ))}
      <Actor who="may" at={[0, 2.85]} y={0.12 + Math.abs(Math.sin(f * 0.35)) * 0.05} scale={S} expr="laughing" pose="wave" face={0} />
      <Cam dur={dur} from={[0.0, 1.4, 9.6]} to={[0.0, 1.45, 8.4]} lookFrom={[0, 1.75, 1.2]} fov={52} />
    </Shot>
  );
};

export type { V3 };
export { interpolate };
