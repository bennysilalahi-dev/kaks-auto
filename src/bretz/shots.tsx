import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Board, HallSet } from "../shots/Hall";
import { Actor } from "../three/Actor";
import { Cam } from "../three/common";
import { Medal3D } from "../three/Medal3D";
import { ShotProps, Stage } from "../three/Stage";
import { Boulder, CANYON_X, IceDam, LOWER_FLOOR, Scablands, scabHeight, Study, UPPER_FLOOR } from "./sets";

const ramp = (frame: number, a: number, b: number) =>
  interpolate(frame, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/* ----------------------------- Scablands shots --------------------------- */
const RIM_Z = 6;
const rimX = (z: number) => CANYON_X(z) + 31.5; // on the plateau, right at the canyon edge

/** Hook: Bretz on the canyon rim, the huge dry canyon dropping away behind him. */
export const ShotRim: React.FC<ShotProps> = ({ dur, variant }) => {
  const x = rimX(RIM_Z);
  const y = scabHeight(x, RIM_Z);
  const pointing = variant === "point";
  return (
    <Stage>
      <Scablands shadowAt={[x, y, RIM_Z]} />
      <Actor who="bretz" at={[x, RIM_Z]} y={y} scale={1.6} expr={pointing ? "determined" : "smug"} pose={pointing ? [{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.35), pose: "pointL" }] : [{ at: 0, pose: "idle" }, { at: 4, pose: "shade" }]} squashAt={pointing ? Math.round(dur * 0.4) : 6} />
      <Cam
        dur={dur}
        from={pointing ? [x + 2.2, y + 2.4, RIM_Z + 4.5] : [x + 2.4, y + 2.0, RIM_Z + 6.5]}
        to={pointing ? [x + 1.4, y + 2.2, RIM_Z + 3.6] : [x + 1.8, y + 2.2, RIM_Z + 4.8]}
        lookFrom={pointing ? [x - 6, y + 0.4, RIM_Z - 8] : [CANYON_X(RIM_Z - 60) + 24, y - 20, RIM_Z - 60]}
        lookTo={pointing ? [x - 8, y - 1.5, RIM_Z - 12] : [CANYON_X(RIM_Z - 70) + 24, y - 18, RIM_Z - 70]}
        fov={46}
      />
    </Stage>
  );
};

/** Wide flyover of the scablands canyon. */
export const ShotFlyover: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Scablands />
    <Cam dur={dur} from={[70, 42, 110]} to={[45, 34, 70]} lookFrom={[CANYON_X(0), -18, -10]} lookTo={[CANYON_X(-20), -20, -30]} fov={48} />
  </Stage>
);

/** Bretz walks the plateau near the canyon edge. */
export const ShotWalk: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const z = 20 - frame * 0.03;
  const x = rimX(z) + 3;
  return (
    <Stage>
      <Scablands shadowAt={[rimX(20 - dur * 0.015) + 3, scabHeight(rimX(20 - dur * 0.015) + 3, 20 - dur * 0.015), 20 - dur * 0.015]} shadowSize={8} />
      <Actor who="bretz" ground={scabHeight} path={{ pts: [[rimX(20) + 3, 20], [rimX(20 - dur * 0.03) + 3, 20 - dur * 0.03]], from: 0, to: dur }} expr="neutral" scale={1.6} />
      <Cam dur={dur} from={[x + 4.5, scabHeight(x, z) + 0.7, z + 3]} to={[x + 4, scabHeight(x, z) + 0.8, z + 1.5]} lookFrom={[x, scabHeight(x, z) + 1.4, z]} fov={44} />
    </Stage>
  );
};

/** "Dry waterfalls": the horseshoe cliff of the dry falls. */
export const ShotDryFalls: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Scablands />
    <Cam dur={dur} from={[CANYON_X(34), LOWER_FLOOR + 5, 34]} to={[CANYON_X(28), LOWER_FLOOR + 6, 28]} lookFrom={[CANYON_X(-20), UPPER_FLOOR - 10, -20]} lookTo={[CANYON_X(-20), UPPER_FLOOR - 8, -20]} fov={52} />
  </Stage>
);

/** "Giant ripples": low over the ridged canyon floor. */
export const ShotRipples: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Scablands />
    <Cam dur={dur} from={[CANYON_X(78), LOWER_FLOOR + 9, 78]} to={[CANYON_X(70), LOWER_FLOOR + 8, 68]} lookFrom={[CANYON_X(25), LOWER_FLOOR + 1, 25]} fov={50} />
  </Stage>
);

/** "Boulders in the middle of nowhere": tiny Bretz beside a giant erratic. */
export const ShotBoulder: React.FC<ShotProps> = ({ dur }) => {
  const bx = 43.2, bz = 26.5; // well in front of and beside the boulder (centre 52, 18)
  const y = scabHeight(bx, bz);
  return (
    <Stage>
      <Scablands shadowAt={[bx, y, bz]} />
      <Actor who="bretz" at={[bx, bz]} ground={scabHeight} expr="shocked" pose={[{ at: 0, pose: "idle" }, { at: 5, pose: "shrug" }]} scale={1.6} squashAt={4} />
      <Cam dur={dur} from={[bx - 2.6, y + 1.1, bz + 6.2]} to={[bx - 2.2, y + 1.0, bz + 5.2]} lookFrom={[bx + 2.2, y + 2.6, bz - 4]} lookTo={[bx + 2.6, y + 2.8, bz - 5]} fov={50} />
    </Stage>
  );
};

/** Pardee among the giant ripples at dusk: he finds the answer. */
export const ShotPardee: React.FC<ShotProps> = ({ dur }) => {
  const z = 40;
  const x = CANYON_X(z) - 2;
  const y = scabHeight(x, z);
  return (
    <Stage>
      <Scablands dusk shadowAt={[x, y, z]} />
      <Actor who="pardee" at={[x, z]} y={y} expr="determined" pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.45), pose: "point" }]} scale={1.6} squashAt={Math.round(dur * 0.5)} />
      <Cam dur={dur} from={[x + 3.5, y + 1.0, z + 5]} to={[x + 2.6, y + 1.3, z + 3.8]} lookFrom={[x, y + 1.5, z]} lookTo={[x - 1, y + 1.6, z - 2]} fov={44} />
    </Stage>
  );
};

/** Top geologists tour the canyon rim (1965). */
export const ShotTour: React.FC<ShotProps> = ({ dur }) => {
  const z = RIM_Z;
  const x = rimX(z);
  const y = scabHeight(x, z);
  return (
    <Stage>
      <Scablands shadowAt={[x, y, z]} shadowSize={8} />
      <Actor who="pardee" at={[x - 0.3, z + 1.0]} y={scabHeight(x - 0.3, z + 1.0)} expr="shocked" pose="pointL" scale={1.5} />
      <Actor who="elder" at={[x + 0.6, z - 1.9]} y={scabHeight(x + 0.6, z - 1.9)} expr="worried" pose="shrug" scale={1.5} />
      <Cam dur={dur} from={[x + 5, y + 2.2, z + 7]} to={[x + 4, y + 2.0, z + 5.5]} lookFrom={[x, y + 1.3, z]} lookTo={[x - 3, y + 0.5, z - 4]} fov={46} />
    </Stage>
  );
};

/** The flood racing down the canyon and over the dry falls. */
export const ShotFloodCanyon: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, 0, dur);
  const wall = { amp: 46, z: -40 + 70 * t, width: 10, xSpan: 45, fill: true };
  return (
    <Stage>
      <Scablands flood={wall} />
      <Cam dur={dur} from={[CANYON_X(70) + 4, 6, 70]} to={[CANYON_X(60) + 4, 5, 60]} lookFrom={[CANYON_X(0), LOWER_FLOOR + 10, 0]} lookTo={[CANYON_X(10), LOWER_FLOOR + 14, 10]} fov={50} shake={0.12} />
    </Stage>
  );
};

/* ------------------------------ Ice dam shots ---------------------------- */
/** The giant lake held back by the ice dam (seen from above the lake side). */
export const ShotLake: React.FC<ShotProps> = ({ dur, variant }) => (
  <Stage>
    <IceDam />
    {variant === "dam" ? (
      <Cam dur={dur} from={[24, 6, 70]} to={[18, 8, 55]} lookFrom={[0, 22, 0]} lookTo={[0, 30, 0]} fov={50} />
    ) : (
      <Cam dur={dur} from={[-30, 70, -170]} to={[-20, 64, -140]} lookFrom={[0, 40, -40]} lookTo={[0, 36, -10]} fov={48} />
    )}
  </Stage>
);

/** The dam bursts: ice blocks fly and a wall of water rushes at the camera. */
export const ShotBurst: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const burstAt = 8;
  const t = ramp(frame, burstAt, dur);
  const wall = { amp: frame < burstAt ? 0 : 40, z: -2 + 70 * t, width: 9, xSpan: 34, fill: true };
  return (
    <Stage>
      <IceDam burstAt={burstAt} flood={frame < burstAt ? undefined : wall} />
      <Cam dur={dur} from={[16, 10, 95]} to={[12, 12, 82]} lookFrom={[0, 22, 0]} lookTo={[0, 26, 10]} fov={50} shake={frame > burstAt ? 0.25 : 0.03} />
    </Stage>
  );
};

/* ------------------------------- Hall shots ------------------------------ */
const HALL_BOARD: Board = "text:SLOW|EROSION";

/** The establishment laughs (instant). */
export const ShotHallLaugh: React.FC<ShotProps> = ({ dur, variant }) => {
  const low = variant === "low";
  return (
    <Stage>
      <HallSet board={HALL_BOARD} boardP={1} laugh={1} />
      <Actor who="bretz" at={[0, -3.85]} expr={low ? "worried" : "neutral"} pose={low ? "shrug" : "idle"} />
      <Actor who="elder" at={[1.6, -4.2]} expr="laughing" pose={[{ at: 0, pose: "hips" }, { at: 3, pose: "pointL" }]} squashAt={4} />
      {low ? (
        <Cam dur={dur} from={[2.6, 1.0, 0.4]} to={[2.3, 1.15, -0.6]} lookFrom={[1.2, 1.5, -4.4]} lookTo={[1.0, 1.6, -4.4]} fov={44} />
      ) : (
        <Cam dur={dur} from={[-0.6, 3.3, 5.2]} to={[-0.2, 2.9, 4.0]} lookFrom={[0.4, 1.2, -3]} lookTo={[0.6, 1.2, -3.4]} fov={42} />
      )}
    </Stage>
  );
};

/** The Elder at the chalkboard delivering a jab (board text per variant). */
export const ShotElderBoard: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  const board: Board = variant === "water" ? "text:WHERE'S|THE WATER?" : HALL_BOARD;
  return (
    <Stage>
      <HallSet board={board} boardP={ramp(frame, 0, dur * 0.35)} />
      <Actor who="elder" at={[1.25, -5.3]} expr={variant === "water" ? "deadpan" : "smug"} pose={variant === "water" ? "shrug" : [{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.25), pose: "pointL" }]} squashAt={Math.round(dur * 0.3)} />
      <Cam dur={dur} from={[-0.3, 2.85, 3.6]} to={[0.2, 2.7, 2.7]} lookFrom={[0.1, 2.0, -5.94]} lookTo={[0.25, 2.0, -5.94]} fov={42} />
    </Stage>
  );
};

/** Close on the Elder (jab). */
export const ShotElderClose: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <HallSet board={HALL_BOARD} boardP={1} />
    <Actor who="bretz" at={[0, -3.85]} expr="worried" />
    <Actor who="elder" at={[1.6, -4.2]} expr="smug" pose="hips" squashAt={Math.round(dur * 0.3)} />
    <Cam dur={dur} from={[2.35, 1.3, -2.1]} to={[2.1, 1.22, -2.75]} lookFrom={[1.55, 1.2, -4.2]} fov={36} />
  </Stage>
);

/** Bretz presents to the establishment (wide). */
export const ShotMeeting: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <HallSet board={HALL_BOARD} boardP={1} />
    <Actor who="bretz" at={[0, -3.85]} expr="determined" pose={[{ at: 0, pose: "idle" }, { at: 10, pose: "point" }]} />
    <Actor who="elder" at={[1.9, -4.4]} expr="deadpan" pose="hips" />
    <Cam dur={dur} from={[0.3, 3.9, 7.4]} to={[0.1, 3.2, 5.4]} lookFrom={[0, 1.5, -4]} lookTo={[0, 1.4, -4]} fov={44} />
  </Stage>
);

/** Medal ceremony: old Bretz at the lectern, the room applauds. */
export const ShotMedal: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  if (variant === "insert") {
    // the medal itself, turning slowly in a warm light, the hall soft behind it
    return (
      <Stage>
        <HallSet board="text:PENROSE|MEDAL" boardP={1} laugh={0.6} />
        <group position={[-0.4, 1.78, -1.2]} rotation={[0.05, interpolate(frame, [0, dur], [-0.55, -0.05]), 0]} scale={3.6}>
          <Medal3D radius={0.06} />
        </group>
        <pointLight position={[0.4, 2.2, 0.2]} intensity={6} distance={6} color="#FFE2B0" />
        <pointLight position={[-0.3, 2.0, 0.4]} intensity={4} distance={4} decay={1.4} color="#FFE8C0" />
        <Cam dur={dur} from={[-0.35, 1.72, 0.75]} to={[-0.38, 1.68, 0.45]} lookFrom={[-0.4, 1.66, -1.2]} fov={40} />
      </Stage>
    );
  }
  const close = variant === "close";
  return (
    <Stage>
      <HallSet board="text:PENROSE|MEDAL" boardP={1} laugh={close ? 0.3 : 0.8} shadowAt={[-0.85, 0, -3.5]} />
      <Actor who="bretzold" at={[-0.85, -3.5]} medal expr={close ? "neutral" : "smug"} pose={close ? "idle" : [{ at: 0, pose: "idle" }, { at: 6, pose: "wave" }]} squashAt={close ? undefined : 6} />
      {close ? (
        <Cam dur={dur} from={[-0.6, 1.3, -1.7]} to={[-0.7, 1.25, -2.2]} lookFrom={[-0.85, 1.15, -3.5]} fov={36} />
      ) : (
        <Cam dur={dur} from={[-0.9, 2.6, 2.4]} to={[-0.8, 2.2, 1.0]} lookFrom={[-0.5, 1.3, -4]} fov={40} />
      )}
    </Stage>
  );
};

/* ------------------------------- Study shots ----------------------------- */
/** Bretz home, crushed (night, rain). */
export const ShotCrushed: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Study />
    <Actor who="bretz" at={[0.1, -0.3]} expr="teary" />
    <Cam dur={dur} from={[-0.3, 1.25, 2.4]} to={[-0.1, 1.2, 1.7]} lookFrom={[0.1, 1.1, -0.3]} fov={38} />
  </Stage>
);

/** His flood map gets crossed out. */
export const ShotMapCross: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  return (
    <Stage>
      <Study mapCross={ramp(frame, 3, dur * 0.8)} />
      <Cam dur={dur} from={[0.6, 2.35, 0.15]} to={[0.57, 2.2, -0.05]} lookFrom={[0.55, 0.9, -0.88]} fov={40} />
    </Stage>
  );
};

/** The 1965 telegram arrives on the desk (variant "read" = close on the text being revealed). */
export const ShotTelegram: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  const read = variant === "read";
  return (
    <Stage>
      <Study night={false} telegram={read ? ramp(frame, 2, dur * 0.75) : 0.01} />
      {read ? (
        <Cam dur={dur} from={[1.0, 2.25, 0.1]} to={[0.97, 2.1, -0.05]} lookFrom={[0.95, 0.9, -0.7]} fov={36} />
      ) : (
        <Cam dur={dur} from={[1.6, 1.6, 0.9]} to={[1.3, 1.45, 0.4]} lookFrom={[0.95, 0.9, -0.75]} fov={42} />
      )}
    </Stage>
  );
};

/** Callback: old Bretz, deadpan-smug, beside the telegram. */
export const ShotGloat: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Study night={false} telegram={1} />
    <Actor who="bretzold" at={[0.1, -0.3]} medal expr="smug" pose={[{ at: 0, pose: "hips" }, { at: Math.round(dur * 0.5), pose: "shrug" }]} squashAt={Math.round(dur * 0.55)} />
    <Cam dur={dur} from={[0.0, 1.25, 2.2]} to={[0.08, 1.2, 1.5]} lookFrom={[0.1, 1.08, -0.3]} lookTo={[0.1, 1.12, -0.3]} fov={36} />
  </Stage>
);

export { Boulder };
