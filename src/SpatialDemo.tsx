import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { Actor } from "./three/Actor";
import { Cam, FONT } from "./three/common";
import { Stage } from "./three/Stage";
import { DESERT_MARKS, DesertSummer, desertHeight, DOME } from "./sets/desert";
import { IceBlock, IcePit, iceWallSlots } from "./sets/ice";

const A = 150, B = 150, C = 130;
export const SPATIAL_FRAMES = A + B + C;

/** A big bush in the foreground, to prove the card is occluded correctly. */
const Bush: React.FC<{ x: number; z: number; s?: number }> = ({ x, z, s = 1.3 }) => (
  <group position={[x, desertHeight(x, z), z]} scale={s}>
    {[[0, 0.35, 0, 0.55], [0.4, 0.25, 0.1, 0.4], [-0.35, 0.24, -0.1, 0.42]].map(([px, py, pz, ps], k) => (
      <mesh key={k} position={[px, py, pz]} scale={[ps, ps * 0.75, ps]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={k ? "#8C8A42" : "#76763A"} roughness={1} flatShading />
      </mesh>
    ))}
  </group>
);

/** Shot A: walks across the sand to the ice house, stops, shades his eyes. */
const ShotWalk: React.FC = () => {
  const [sx, sz] = DESERT_MARKS.approachStart;
  return (
    <Stage>
      <Cam dur={A} from={[20, desertHeight(20, 22) + 2.2, 22]} to={[11.5, desertHeight(11.5, 2) + 1.7, 2]} lookFrom={[17, desertHeight(17, 9) + 1.4, 9]} lookTo={[6, 2.6, -12]} fov={44} />
      <DesertSummer />
      <Bush x={15.8} z={6.6} />
      <Actor
        who="keeper"
        ground={desertHeight}
        path={{ pts: [[sx, sz], [14, 3], [8, -4]], from: 0, to: 100 }}
        pose={[{ at: 0, pose: "idle" }, { at: 104, pose: "shade" }]}
        expr={[{ at: 0, expr: "neutral" }, { at: 106, expr: "determined" }]}
        squashAt={104}
        scale={1.25}
      />
    </Stage>
  );
};

/** Shot B: inside the ice house, carries a block and sets it on the wall. */
const ShotStack: React.FC = () => {
  const frame = useCurrentFrame();
  const cols = 7, rows = 4, block: [number, number, number] = [0.9, 0.55, 0.7];
  const slots = iceWallSlots(cols, rows, block);
  const built = 2 * cols - 1 + 3; // rows 0-1 done, three blocks into row 2
  const slot = slots[built]; // the next empty slot
  const wallZ = -3.2;
  const target: [number, number, number] = [slot[0], slot[1], wallZ];
  const stand: [number, number] = [slot[0] + 0.25, wallZ + 1.25];
  const pickUp = 70, landed = 92;
  const scale = 1.25;
  const t = interpolate(frame, [pickUp, landed], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const handPos: [number, number, number] = [stand[0], 0.66 * scale, stand[1] + 0.06];
  const free: [number, number, number] = [
    handPos[0] + (target[0] - handPos[0]) * t,
    handPos[1] + (target[1] - handPos[1]) * t + Math.sin(t * Math.PI) * 0.35,
    handPos[2] + (target[2] - handPos[2]) * t,
  ];
  return (
    <Stage>
      <Cam dur={B} from={[2.6, 1.55, 3.4]} to={[1.9, 1.4, 2.2]} lookFrom={[0.9, 1.0, -2.4]} lookTo={[0.7, 1.15, -2.6]} fov={44} />
      <IcePit wall={{ cols, rows, built: frame >= landed ? built + 1 : built }} />
      <Actor
        who="keeper"
        y={0}
        path={{ pts: [[2.6, 0.8], stand], from: 0, to: 60 }}
        pose={[{ at: 0, pose: "carry" }, { at: pickUp - 4, pose: "reach" }, { at: landed + 4, pose: "hips" }]}
        expr={[{ at: 0, expr: "determined" }, { at: landed + 6, expr: "smug" }]}
        hold={frame < pickUp ? <IceBlock size={[0.5, 0.3, 0.36]} position={[0, 0.02, 0]} /> : null}
        squashAt={landed + 4}
        scale={scale}
      />
      {frame >= pickUp && frame < landed ? <IceBlock size={block} position={free} /> : null}
      {/* foreground blocks: they sit between camera and actor */}
      <IceBlock size={[0.7, 0.42, 0.55]} position={[2.35, 0.21, 0.35]} rotation={[0, 0.3, 0]} />
      <IceBlock size={[0.7, 0.42, 0.55]} position={[3.1, 0.21, 0.6]} rotation={[0, -0.2, 0]} />
      <IceBlock size={[0.7, 0.42, 0.55]} position={[2.7, 0.64, 0.45]} rotation={[0, 0.1, 0]} />
    </Stage>
  );
};

/** Shot C: orbit around him on a dune slope: he keeps facing camera, feet stay on the sand. */
const ShotOrbit: React.FC = () => {
  const frame = useCurrentFrame();
  const [x, z] = DESERT_MARKS.duneTop;
  const y = desertHeight(x, z);
  const ang = interpolate(frame, [0, C], [0.2, 1.9]);
  const r = 5.5;
  const cam: [number, number, number] = [x + Math.sin(ang) * r, y + 1.8, z + Math.cos(ang) * r];
  return (
    <Stage>
      <Cam dur={1} from={cam} to={cam} lookFrom={[x, y + 1.2, z]} fov={46} />
      <DesertSummer sunDir={[-40, 30, -60]} />
      <Actor who="keeper" at={[x, z]} ground={desertHeight} pose={[{ at: 0, pose: "wave" }, { at: 70, pose: "cheer" }]} expr={[{ at: 0, expr: "smug" }, { at: 70, expr: "laughing" }]} squashAt={70} scale={1.25} />
      <IceBlock size={[0.9, 0.55, 0.7]} position={[x + 1.4, desertHeight(x + 1.4, z + 0.6) + 0.27, z + 0.6]} rotation={[0, 0.5, 0]} />
      <IceBlock size={[0.9, 0.55, 0.7]} position={[x - 1.5, desertHeight(x - 1.5, z - 0.4) + 0.27, z - 0.4]} rotation={[0, -0.3, 0]} />
    </Stage>
  );
};

const Label: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", top: 120, left: 60, right: 60, textAlign: "center", fontFamily: FONT, fontSize: 46, color: "#FFFFFF", WebkitTextStroke: "10px #120C0A", paintOrder: "stroke fill" }}>
    {text}
  </div>
);

export const SpatialDemo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#120C0A" }}>
    <Sequence durationInFrames={A}>
      <ShotWalk />
      <Label text="WALK PATH · FEET ON THE SAND · SHADE POSE" />
    </Sequence>
    <Sequence from={A} durationInFrames={B}>
      <ShotStack />
      <Label text="CARRY · STACK · FOREGROUND OCCLUSION" />
    </Sequence>
    <Sequence from={A + B} durationInFrames={C}>
      <ShotOrbit />
      <Label text="FACES CAMERA · GROUNDED ON DUNES" />
    </Sequence>
  </AbsoluteFill>
);

/** Set previews (no actors): desert summer wide, desert night with ice row, ice pit. */
export const SetPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const which = frame < 1 ? 0 : frame < 2 ? 1 : 2;
  return (
    <AbsoluteFill>
      <Stage>
        {which === 0 ? (
          <>
            <Cam dur={1} from={[30, 7, 34]} to={[30, 7, 34]} lookFrom={[-6, 6, -26]} fov={50} />
            <DesertSummer />
          </>
        ) : which === 1 ? (
          <>
            <Cam dur={1} from={[2, 3.2, 2]} to={[2, 3.2, 2]} lookFrom={[-18, 2, -22]} fov={50} />
            <DesertSummer night iceRow sunDir={[30, 40, 45]} />
          </>
        ) : (
          <>
            <Cam dur={1} from={[2.4, 1.8, 4.2]} to={[2.4, 1.8, 4.2]} lookFrom={[0, 1.6, -3]} fov={50} />
            <IcePit />
          </>
        )}
      </Stage>
    </AbsoluteFill>
  );
};

export { DOME };
