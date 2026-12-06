import React from "react";
import { Cam } from "../three/common";
import { Stage } from "../three/Stage";
import { Post } from "./look";

export const MailTest2: React.FC = () => (
  <Stage>
    <color attach="background" args={["#3366AA"]} />
    <ambientLight intensity={1} />
    <mesh position={[0, 1, 0]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#FF8800" emissive="#FF8800" emissiveIntensity={2} />
    </mesh>
    <Cam dur={60} from={[0, 1.5, 4]} to={[0, 1.5, 4]} lookFrom={[0, 1, 0]} fov={50} />
    <Post />
  </Stage>
);
