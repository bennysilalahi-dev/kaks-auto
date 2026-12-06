import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { HallSet } from "../shots/Hall";
import { IceBlock } from "../sets/ice";
import { Actor, ExprKey, PoseKey } from "../three/Actor";
import type { Expr } from "../three/Character";
import type { Who } from "../three/Character";
import { Cam, V3 } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";
import { Cell, Desk, Hold, IceHouses, Pond, ramp, TropicDock, TropicSea, Wharf, Workshop } from "./sets";

const S = 1.25; // outdoor actor scale (blocks are ~0.5 m)

/** A hand saw that works back and forth (held prop). */
const Saw: React.FC = () => {
  const f = useCurrentFrame();
  const o = Math.sin(f * 0.45) * 0.12;
  return (
    <group position={[o * 0.3, -0.05, 0.1 + o]} rotation={[0.9, 0, 0]}>
      <mesh position={[0, 0, 0.25]}>
        <boxGeometry args={[0.012, 0.11, 0.55]} />
        <meshStandardMaterial color="#B8BCC4" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, -0.04]}>
        <boxGeometry args={[0.04, 0.12, 0.12]} />
        <meshStandardMaterial color="#6B4228" roughness={0.8} />
      </mesh>
    </group>
  );
};

/** Crowd member that bounces while laughing or cheering. */
const Bouncer: React.FC<{ who: Who; at: [number, number]; expr: ExprKey[] | Expr; pose: PoseKey[] | "cheer" | "hips" | "idle" | "pointL" | "point"; ph?: number; amp?: number; scale?: number }> = ({ who, at, expr, pose, ph = 0, amp = 0.035, scale = 1 }) => {
  const f = useCurrentFrame();
  return <Actor who={who} at={at} y={Math.abs(Math.sin(f * 0.42 + ph)) * amp} expr={expr} pose={pose} scale={scale} />;
};

/* --------------------------------- shots -------------------------------- */
/** Hook: Tudor on the snowy Boston wharf beside his ship full of ice. */
export const ShotHook: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Wharf shadowAt={[-0.6, 0, 0.6]} />
    <Actor who="tudor" at={[-0.6, 0.9]} scale={S} expr={[{ at: 0, expr: "smug" }]} pose={[{ at: 0, pose: "hips" }, { at: Math.round(dur * 0.45), pose: "pointL" }]} squashAt={Math.round(dur * 0.45)} />
    <Cam dur={dur} from={[1.9, 1.35, 5.4]} to={[1.3, 1.45, 4.0]} lookFrom={[-1.6, 1.4, -1.4]} lookTo={[-1.4, 1.5, -1.0]} fov={50} />
  </Stage>
);

/** "...to the tropics": the ice ship under a blazing sun. */
export const ShotSail: React.FC<ShotProps> = ({ dur, variant }) => {
  const sunset = variant === "sunset";
  return (
    <Stage>
      <TropicSea sunset={sunset} />
      <Cam
        dur={dur}
        from={sunset ? [-22, 5, 26] : [12, 3.2, 14]}
        to={sunset ? [-16, 4.5, 21] : [10, 2.8, 10.5]}
        lookFrom={sunset ? [0, 3, 0] : [0, 2.4, 0]}
        lookTo={sunset ? [dur * 0.04, 3, 0] : [dur * 0.04, 2.6, 0]}
        fov={sunset ? 40 : 46}
      />
    </Stage>
  );
};

/** "Ice? In the tropics? He's mad!": the critic and Boston's merchants laugh. */
export const ShotLaugh: React.FC<ShotProps> = ({ dur, variant }) => {
  const king = variant === "king";
  const crowd: [Who, [number, number], number][] = [
    ["towns1", [-1.9, -3.1], 0.3],
    ["towns2", [1.9, -3.2], 1.1],
    ["towns3", [-1.15, -2.55], 2.0],
    ["towns4", [1.2, -2.6], 2.9],
    ["towns5", [2.5, -2.1], 0.7],
  ];
  return (
    <Stage>
      <HallSet board={king ? "text:THE|ICE KING" : "text:ICE TO THE|TROPICS?!"} boardP={ramp(useCurrentFrame(), 0, dur * 0.4)} crowd={false} shadowAt={[0, 0, -2.6]} />
      {crowd.map(([w, at, ph]) => (
        <Bouncer key={w} who={w} at={at} expr={king ? [{ at: 0, expr: "shocked" }, { at: 10, expr: "laughing" }] : "laughing"} pose={king ? "cheer" : [{ at: 0, pose: "idle" }, { at: 5 + Math.round(ph * 3), pose: ph > 1.5 ? "hips" : "pointL" }]} ph={ph} />
      ))}
      {king ? (
        <Bouncer who="tudorking" at={[0, -2.1]} expr="laughing" pose="cheer" amp={0.05} scale={1.08} />
      ) : (
        <Bouncer who="critic" at={[0.05, -1.9]} expr="laughing" pose={[{ at: 0, pose: "hips" }, { at: 8, pose: "point" }]} amp={0.05} scale={1.08} />
      )}
      <Cam dur={dur} from={[0.45, 1.5, 2.7]} to={[0.25, 1.5, 1.9]} lookFrom={[0, 1.7, -3]} lookTo={[0, 1.75, -3]} fov={50} />
    </Stage>
  );
};

/** Close on the newly crowned Ice King. */
export const ShotCrown: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <HallSet board="text:THE|ICE KING" boardP={1} crowd={false} shadowAt={[0, 0, -2.6]} />
    <Bouncer who="towns3" at={[-1.0, -2.9]} expr="laughing" pose="cheer" ph={1} />
    <Bouncer who="towns2" at={[1.1, -3.0]} expr="laughing" pose="cheer" ph={2.2} />
    <Actor who="tudorking" at={[0, -2.1]} scale={1.08} expr={[{ at: 0, expr: "determined" }, { at: 10, expr: "smug" }]} pose={[{ at: 0, pose: "cheer" }, { at: 12, pose: "hips" }]} squashAt={12} />
    <Cam dur={dur} from={[0.35, 1.55, 0.3]} to={[0.15, 1.5, -0.2]} lookFrom={[0, 1.4, -2.4]} fov={44} />
  </Stage>
);

/** "Back then, nobody ships ice": the quiet, snowy harbour. */
export const ShotHarbor: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Wharf empty shadowAt={[0, 0, -2]} shadowSize={10} />
    <Cam dur={dur} from={[7, 5.5, 14]} to={[5, 4.6, 10.5]} lookFrom={[-4, 1, -8]} lookTo={[-4, 1.2, -9]} fov={46} />
  </Stage>
);

/** Tudor saws ice blocks out of his family's frozen pond. */
export const ShotPond: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Pond shadowAt={[-0.3, 0, -1.6]} />
    <Actor who="tudor" at={[-0.3, -1.55]} scale={S} expr="determined" pose="carry" hold={<Saw />} />
    <Cam dur={dur} from={[1.8, 1.25, 2.2]} to={[1.1, 1.15, 1.2]} lookFrom={[-1.2, 0.9, -2.2]} lookTo={[-0.9, 1.0, -2.0]} fov={50} />
  </Stage>
);

/** The Boston Gazette mocks him. variant "close": the quote fills the frame. */
export const ShotGazette: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const close = variant === "close";
  return (
    <Stage>
      <Desk kind="gazette" p={close ? 0.3 + ramp(f, 0, dur * 0.5) : 0} />
      {close ? (
        <Cam dur={dur} from={[0.03, 2.15, -0.05]} to={[0.02, 2.0, -0.12]} lookFrom={[0, 0.915, -0.4]} lookTo={[0, 0.915, -0.39]} fov={42} />
      ) : (
        <Cam dur={dur} from={[0.35, 1.9, 0.75]} to={[0.12, 1.65, 0.35]} lookFrom={[0, 0.9, -0.58]} lookTo={[0, 0.92, -0.6]} fov={40} />
      )}
    </Stage>
  );
};

/** Ice melting in the hold; Tudor ankle-deep in meltwater. */
export const ShotHold: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <Hold melt={0.35 + ramp(f, 0, dur) * 0.45} shadowAt={[0, 0, -0.6]} />
      <pointLight position={[0.5, 1.8, 1.0]} color="#FFE2C0" intensity={2.6} distance={4} decay={1.3} />
      <Actor who="tudor" at={[0.1, -0.5]} expr={[{ at: 0, expr: "worried" }, { at: Math.round(dur * 0.5), expr: "shocked" }]} pose={[{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.5), pose: "shrug" }]} squashAt={Math.round(dur * 0.5)} scale={1.05} />
      <Cam dur={dur} from={[0.9, 1.5, 2.4]} to={[0.6, 1.35, 1.7]} lookFrom={[0, 0.95, -1.2]} fov={50} shake={0.01} />
    </Stage>
  );
};

/** Martinique: nobody has seen ice; nobody buys. variant "shrug": the islander close. */
export const ShotMartinique: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const shrug = variant === "shrug";
  const melt = 0.25 + ramp(f, 0, dur) * 0.15 + (shrug ? 0.15 : 0);
  return (
    <Stage>
      <TropicDock shadowAt={[0.8, 0, 0.4]} melt={melt} />
      <Actor
        who="tudor"
        at={[0.0, 0.9]}
        scale={S}
        expr={shrug ? "worried" : [{ at: 0, expr: "smug" }, { at: Math.round(dur * 0.6), expr: "worried" }]}
        pose="carry"
        hold={<IceBlock size={[0.22, 0.16, 0.18]} />}
      />
      <Actor who="islander" at={[1.5, -0.3]} scale={S} expr={shrug ? [{ at: 0, expr: "deadpan" }] : [{ at: 0, expr: "neutral" }, { at: 12, expr: "shocked" }]} pose={shrug ? [{ at: 0, pose: "idle" }, { at: 6, pose: "shrug" }] : "idle"} squashAt={shrug ? 6 : 12} />
      <Actor who="towns2" at={[2.4, -1.5]} scale={S} expr={shrug ? "deadpan" : "worried"} pose={shrug ? [{ at: 0, pose: "idle" }, { at: 9, pose: "shrug" }] : "hips"} />
      {shrug ? (
        <Cam dur={dur} from={[1.3, 1.85, 3.2]} to={[1.45, 1.8, 2.6]} lookFrom={[1.7, 1.55, -0.6]} fov={46} />
      ) : (
        <Cam dur={dur} from={[0.75, 1.7, 6.2]} to={[0.75, 1.6, 5.2]} lookFrom={[0.75, 1.3, -0.6]} fov={50} />
      )}
    </Stage>
  );
};

/** The ledger: -$4,500 in red. */
export const ShotLedger: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <Stage>
      <Desk kind="ledger" p={ramp(f, 0, dur * 0.6)} />
      <Cam dur={dur} from={[0.25, 1.75, 0.45]} to={[0.08, 1.45, 0.12]} lookFrom={[0, 0.9, -0.6]} lookTo={[0, 0.92, -0.62]} fov={42} />
    </Stage>
  );
};

/** Back in Boston the crews refuse him. variant "jab": the dockhand laughs. */
export const ShotRefuse: React.FC<ShotProps> = ({ dur, variant }) => {
  const jab = variant === "jab";
  return (
    <Stage>
      <Wharf shadowAt={[-0.4, 0, 0.2]} empty />
      <Actor who="tudor" at={[0.5, 1.4]} scale={S} expr={jab ? "teary" : "worried"} pose="carry" hold={<IceBlock size={[0.3, 0.2, 0.24]} />} />
      <Bouncer who="dockhand" at={[-0.9, -0.3]} scale={S} expr={jab ? "laughing" : [{ at: 0, expr: "deadpan" }]} pose={jab ? [{ at: 0, pose: "hips" }, { at: 4, pose: "point" }] : "hips"} amp={jab ? 0.04 : 0} />
      <Bouncer who="towns4" at={[-1.8, -1.0]} scale={S} expr={jab ? "laughing" : "smug"} pose="hips" ph={1.3} amp={jab ? 0.04 : 0} />
      <Bouncer who="towns2" at={[0.1, -1.6]} scale={S} expr={jab ? "laughing" : "deadpan"} pose={jab ? "hips" : "idle"} ph={2.1} amp={jab ? 0.04 : 0} />
      {jab ? (
        <Cam dur={dur} from={[-0.1, 1.85, 2.2]} to={[-0.35, 1.8, 1.7]} lookFrom={[-1.0, 1.6, -0.4]} fov={46} />
      ) : (
        <Cam dur={dur} from={[2.4, 1.6, 4.3]} to={[1.9, 1.55, 3.4]} lookFrom={[-0.6, 1.3, -0.4]} fov={50} />
      )}
    </Stage>
  );
};

/** Debtors' prison. */
export const ShotCell: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Cell shadowAt={[0.2, 0, -0.8]} />
    <pointLight position={[0.6, 1.7, 0.6]} color="#FFD8A8" intensity={2.0} distance={3.5} decay={1.3} />
    <Actor who="tudor" at={[0.2, -0.8]} expr={[{ at: 0, expr: "teary" }]} pose="idle" scale={1.05} />
    <Cam dur={dur} from={[0.45, 1.45, 2.9]} to={[0.3, 1.35, 2.2]} lookFrom={[0.1, 1.1, -1]} fov={46} />
  </Stage>
);

/** He keeps testing: straw, shavings, sawdust. variant "macro": the sawdust box close. */
export const ShotTests: React.FC<ShotProps> = ({ dur, variant }) => {
  const f = useCurrentFrame();
  const macro = variant === "macro";
  return (
    <Stage>
      <Workshop p={macro ? 1 : ramp(f, 0, dur)} shadowAt={[0.2, 0, -1.4]} />
      <Actor who="tudor" at={[0.25, -1.9]} expr={macro ? "smug" : "determined"} pose={macro ? "hips" : [{ at: 0, pose: "idle" }, { at: Math.round(dur * 0.6), pose: "point" }]} />
      {macro ? (
        <Cam dur={dur} from={[1.75, 1.6, 0.3]} to={[1.55, 1.4, 0.0]} lookFrom={[1.3, 0.85, -1.1]} fov={42} />
      ) : (
        <Cam dur={dur} from={[-1.2, 1.55, 1.9]} to={[1.1, 1.5, 1.8]} lookFrom={[-0.6, 1.05, -1.3]} lookTo={[1.0, 1.05, -1.3]} fov={50} />
      )}
    </Stage>
  );
};

/** 1833: 180 tons loaded for Calcutta. */
export const ShotLoad: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Wharf shadowAt={[0.2, 0, 0.4]} shipName="TUSCANY" tons snow={350} />
    <Actor who="tudor" at={[0.3, 0.8]} scale={S} expr="determined" pose={[{ at: 0, pose: "idle" }, { at: 8, pose: "pointL" }]} squashAt={8} />
    <Cam dur={dur} from={[2.6, 1.7, 4.8]} to={[2.0, 1.6, 3.9]} lookFrom={[-1.6, 1.5, -0.6]} lookTo={[-1.8, 1.6, -0.8]} fov={50} />
  </Stage>
);

/** Calcutta: a hundred tons arrive, still frozen. */
export const ShotCalcutta: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <TropicDock calcutta shadowAt={[0.6, 0, 0.3]} />
    <Actor who="tudor" at={[0.0, 0.9]} scale={S} expr="smug" pose="hips" />
    <Actor who="colonist" at={[1.5, -0.4]} scale={S} expr={[{ at: 0, expr: "neutral" }, { at: 8, expr: "shocked" }]} pose={[{ at: 0, pose: "idle" }, { at: 8, pose: "cheer" }]} squashAt={8} />
    <Actor who="towns5" at={[2.4, -1.6]} scale={S} expr={[{ at: 0, expr: "neutral" }, { at: 14, expr: "shocked" }]} pose={[{ at: 0, pose: "idle" }, { at: 14, pose: "shrug" }]} />
    <Cam dur={dur} from={[0.75, 1.75, 6.2]} to={[0.75, 1.6, 5.1]} lookFrom={[0.75, 1.25, -0.8]} fov={50} />
  </Stage>
);

/** Ice houses rise in Calcutta, Bombay and Madras. */
export const ShotIceHouses: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <IceHouses />
    <Cam dur={dur} from={[-17, 8, 23]} to={[14, 7.5, 21]} lookFrom={[-11, 3.2, -6]} lookTo={[11, 3.2, -6]} fov={52} />
  </Stage>
);

/** Callback: the Ice King, smug on the wharf, while the critic slips on the ice. */
export const ShotSlip: React.FC<ShotProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const F: V3 = [-1.25, 0, -0.9];
  const slip = interpolate(f, [8, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const fall = -1.25 * Math.pow(slip, 1.6);
  return (
    <Stage>
      <Wharf shadowAt={[-0.2, 0, 0]} />
      <Actor who="tudorking" at={[0.75, 1.1]} scale={S} expr={[{ at: 0, expr: "smug" }, { at: 20, expr: "laughing" }]} pose={[{ at: 0, pose: "hips" }, { at: 20, pose: "shrug" }]} squashAt={20} />
      <group position={[F[0], 0.02 + slip * 0.05, F[2] + slip * 0.35]}>
        <group rotation={[fall, 0, 0]}>
          <group position={[-F[0], 0, -F[2]]}>
            <Actor who="critic" at={[F[0], F[2]]} scale={S} expr={[{ at: 0, expr: "smug" }, { at: 8, expr: "shocked" }]} pose={[{ at: 0, pose: "idle" }, { at: 8, pose: "cheer" }]} />
          </group>
        </group>
      </group>
      <IceBlock position={[-1.2, 0.05, -0.5]} size={[0.5, 0.1, 0.4]} rotation={[0, 0.4, 0]} />
      <Cam dur={dur} from={[0.6, 1.6, 4.9]} to={[0.45, 1.55, 4.3]} lookFrom={[-0.25, 1.15, -0.4]} fov={50} />
    </Stage>
  );
};
