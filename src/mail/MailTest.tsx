import React from "react";
import { Actor } from "../three/Actor";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "./look";
import { Lobby } from "./sets";

export const MailTest: React.FC = () => (
  <Stage>
    <Lobby noShadowTest={false} />
    <Actor who="tudor" at={[0.5, -1.2]} expr="smug" pose="hips" />
    <Cam dur={60} from={[1.4, 1.5, 2.6]} to={[1.2, 1.45, 2.2]} lookFrom={[-0.2, 1.3, -3.2]} fov={50} />
    <Post />
  </Stage>
);
