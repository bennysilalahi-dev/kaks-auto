import React from "react";
import { Character } from "./three/Character";
import { Cam, Lights, usePlanks } from "./three/common";
import { Ocean, Sky } from "./three/sea";
import { Stage } from "./three/Stage";

const Deck: React.FC = () => {
  const deck = usePlanks("#B07A45", "#5A3418", 10, [4, 4]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[9, 5]} />
      <meshStandardMaterial map={deck} roughness={0.9} />
    </mesh>
  );
};

/** Character sheet companion: the stickman cast standing in a lit 3D set (landscape 1600x900). */
export const CastPreview: React.FC = () => (
  <Stage>
    <Lights bg="#AEB0AA" fog={["#8F969A", 40, 260]} sun={3.0} keyPos={[-30, 20, -80]} keyColor="#FFE2B8" hemi={1.0} sky="#A9B8D0" ground="#14222C" />
    <Sky top="#3A4555" horizon="#AEB0AA" glow="#FFE7BE" glowX={0.75} />
    <Deck />
    <Character who="gus" position={[-1.2, 0, 0]} rotY={0.25} expr="worried" />
    <Character who="captain" position={[0, 0, -0.2]} expr="determined" />
    <Character who="prof" position={[1.2, 0, 0]} rotY={-0.25} expr="smug" />
    <Ocean deep="#0A1F2E" crest="#1F5E71" rough={1.2} size={160} seg={200} center={[0, -1.6, -10]} />
    <Cam dur={1} from={[0, 1.1, 4.2]} to={[0, 1.1, 4.2]} lookFrom={[0, 0.85, 0]} fov={34} />
  </Stage>
);
