import React from "react";
import { Actor } from "../three/Actor";
import { Cam, Lights } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { Sky } from "../three/sea";
import { EiffelTower } from "./tower";
import { Street, SIDEWALK_Y } from "./paris";

export const EiffelTest: React.FC = () => (
  <Stage>
    <Lights bg="#E8A878" fog={["#E8B890", 90, 1300]} sun={2.6} keyPos={[-2, 2.2, -6]} keyColor="#FFB070" hemi={0.9} sky="#9FB4FF" ground="#6B4E3A" shadowAt={[0, 0, 0]} shadowSize={12} />
    <Sky top="#4A5A9A" horizon="#F2B080" glow="#FFD8A0" glowX={0.5} radius={950} clouds={0.5} />
    <Street />
    <EiffelTower p={[0, 0, -380]} />
    <Actor who="lustig" at={[2, 2]} expr="smug" pose="hips" />
    <Actor who="poisson" at={[-5.6, 0]} y={SIDEWALK_Y} expr="laughing" />
    <Cam dur={60} from={[0.5, 1.3, 9]} to={[0.5, 1.3, 9]} lookFrom={[0, 9, -60]} fov={56} far={1200} />
    <Post />
  </Stage>
);
