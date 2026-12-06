import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CamPath } from "../blood3d/shots3d";
import { Grade } from "../every3d/grade";
import { Lights } from "../three/common";
import { Stage } from "../three/Stage";
import { Card } from "./card";

export const EdinTest: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage>
        <CamPath keys={[{ f: 0, p: [1.2, 1.3, 4.2], l: [0, 1.0, 0], fov: 44 }]} />
        <Lights bg="#8AA8C8" fog={["#8AA8C8", 20, 80]} sun={2.4} keyPos={[10, 14, 8]} keyColor="#FFE8C8" hemi={0.8} sky="#C8DCF8" ground="#6A5A48" shadowAt={[0, 0, 0]} shadowSize={8} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#8A7A64" /></mesh>
        <mesh position={[0, 2, -3]}><boxGeometry args={[6, 4, 1]} /><meshStandardMaterial color="#B8A07A" /></mesh>
        <Card who="francis" p={[-0.55, 0, 0]} expr="grin" talk={0} frame={f} />
        <Card who="randolph" p={[0.6, 0, -0.3]} expr="sideeye" frame={f} />
        <Card who="sentry" p={[1.6, 0, -1.2]} expr="wink" frame={f} />
        <Grade look="night" tone="neutral" threshold={1.0} />
      </Stage>
    </AbsoluteFill>
  );
};
