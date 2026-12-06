import React from "react";
import { Actor } from "../three/Actor";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "../mail/look";
import { StairTower, STAIR_C, STAIR } from "./sets";
import { stairPoint } from "./stone";

export const CastleTest: React.FC = () => {
  const p = stairPoint(STAIR_C, 10, 1.5, STAIR.rise, STAIR.da, STAIR.a0);
  return (
    <Stage>
      <StairTower shadowAt={[0, 0, -1]} />
      <Actor who="richard" at={[p[0], p[2]]} y={p[1]} expr="smug" pose="hips" />
      <Actor who="bogis" at={[-1.2, 2.4]} expr="laughing" pose="idle" />
      <Actor who="ensold1" at={[-2.4, 0.6]} expr="smug" pose="hips" />
      <Cam dur={60} from={[0.4, 1.4, 5.0]} to={[0.4, 1.4, 5.0]} lookFrom={[-1.0, 2.1, -2.0]} fov={56} />
      <Post />
    </Stage>
  );
};
