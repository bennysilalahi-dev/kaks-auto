import React from "react";
import { useCurrentFrame } from "remotion";
import { Cam, Lights } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Halberd3, Mallet3 } from "./props3d";
import { Toon3D } from "./rig";
import { Cell3, Ireland3, irelandY, JewelHouse3, Parlour3, Sheep3, Spaniel3, THRONE, ThroneRoom3 } from "./rooms3d";
import { TowerComplex } from "./tower3d";

type V = [number, number, number];
export const Test3D: React.FC = () => {
  const f = useCurrentFrame() % 8;
  const cam = (from: V, look: V, fov = 42) => <Cam dur={1} from={from} to={from} lookFrom={look} fov={fov} far={4000} />;
  if (f <= 2) {
    const V: [V, V, number][] = [[[140, 95, 230], [0, 0, 10], 40], [[-14, 1.3, 36.5], [-7, 1.6, 30], 46], [[-60, 40, 130], [0, 5, 20], 38]];
    const [from, look, fov] = V[f];
    return (
      <Stage>
        <Lights bg="#C8DCEA" sun={2.2} keyPos={[60, 70, 50]} keyColor="#FFE2B8" shadowAt={f === 1 ? [-8, 0, 30] : [0, 0, 0]} shadowSize={f === 1 ? 18 : 90} hemi={0.85} sky="#BFD8FF" ground="#7A6A4A" />
        <TowerComplex />
        <Toon3D who="blood" p={[-8, 0, 30]} yaw={1.4} expr="smug" pose="handshake" />
        <Toon3D who="edwards" p={[-6.8, 0, 30]} yaw={-1.5} expr="happy" pose="handshake" />
        {cam(from, look, fov)}
        <Post />
      </Stage>
    );
  }
  return (
    <Stage>
      {f === 3 && <><JewelHouse3 grille={0.9} /><Toon3D who="blood" p={[0.8, 0, -1]} yaw={-0.3} expr="sneaky" pose="hammerUp" holdR={<Mallet3 />} /><Toon3D who="edwards" p={[-0.8, 0, -1.6]} yaw={0.4} expr="happy" pose="present" />{cam([0.5, 1.5, 3.2], [0, 1.2, -2.5], 50)}</>}
      {f === 4 && <><Parlour3 /><Toon3D who="lizzie" p={[-1.1, 0, 1.4]} yaw={0.5} expr="love" pose="heart" /><Toon3D who="son" p={[1.2, 0, 1.4]} yaw={-0.5} expr="worried" /><Toon3D who="blood" p={[2.2, 0, 1.0]} yaw={-0.6} expr="smug" pose="point" />{cam([0, 1.5, 4.6], [0, 1.1, 0], 50)}</>}
      {f === 5 && <><Cell3 /><Toon3D who="blood" p={[0, 0, 0]} yaw={0} expr="angry" pose="shout" talk={0.7} />{cam([0.4, 1.4, 4.2], [0, 1.2, 0], 45)}</>}
      {f === 6 && <><ThroneRoom3 /><Toon3D who="king" p={THRONE} yaw={0} sit expr="smug" pose="chin" /><Spaniel3 p={[-1.4, 0.75, -13.4]} ry={0.3} /><Toon3D who="guard" p={[1.6, 0, -9]} yaw={-0.4} expr="determined" pose="hold" holdR={<Halberd3 />} holdRRot={[0, 0, 0]} />{cam([0, 2.4, -3], [0, 1.6, -14], 44)}</>}
      {f === 7 && <><Ireland3 /><Toon3D who="bloodrogue" p={[0, irelandY(0, 0), 0]} expr="happy" pose="cheer" /><Sheep3 p={[1.8, irelandY(1.8, 1), 1]} ry={-0.6} /><Sheep3 p={[-2.2, irelandY(-2.2, -1), -1]} ry={0.8} />{cam([1.5, irelandY(0, 6) + 2.2, 6], [0, irelandY(0, 0) + 1.6, -6], 50)}</>}
      <Lights bg="#000000" sun={f === 7 ? 2.4 : 0.25} keyPos={[30, 40, 30]} keyColor="#FFE8C8" shadowAt={f === 7 ? [0, irelandY(0, 0), 0] : [0, 0, 0]} shadowSize={f === 7 ? 12 : 8} hemi={f === 7 ? 0.8 : 0.15} />
      <Post />
    </Stage>
  );
};
