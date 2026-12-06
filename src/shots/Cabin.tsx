import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Character } from "../three/Character";
import { Cam, clamp01, Dust, FONT, Lights, rng, useCanvasTexture, usePlanks } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";

const BOOK_POS: [number, number, number] = [0.7, 0.888, -0.9];

/** Open logbook. `write` reveals "100 FT"; `cross` draws a red strike through it. */
const Logbook: React.FC<{ write: number; cross?: number }> = ({ write, cross = 0 }) => {
  const right = useCanvasTexture(
    512,
    680,
    (ctx) => {
      ctx.fillStyle = "#F4E8CF";
      ctx.fillRect(0, 0, 512, 680);
      ctx.strokeStyle = "rgba(70,90,140,0.25)";
      ctx.lineWidth = 2;
      for (let y = 70; y < 680; y += 38) {
        ctx.beginPath();
        ctx.moveTo(30, y);
        ctx.lineTo(490, y);
        ctx.stroke();
      }
      const r = rng(3);
      ctx.strokeStyle = "rgba(60,40,30,0.75)";
      ctx.lineWidth = 3;
      for (let row = 0; row < 2; row++) {
        const y = 70 + row * 34;
        ctx.beginPath();
        ctx.moveTo(40, y);
        const end = 200 + r() * 260;
        for (let x = 40; x < end; x += 8) ctx.lineTo(x, y - 6 + Math.sin(x * 0.25 + row) * 5 * r());
        ctx.stroke();
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, 40 + 440 * write, 680);
      ctx.clip();
      ctx.translate(256, 200);
      ctx.rotate(-0.06);
      ctx.fillStyle = "#3A2418";
      ctx.font = `112px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("100 FT", 0, 0);
      ctx.restore();
      if (cross > 0) {
        ctx.strokeStyle = "#C2362B";
        ctx.lineWidth = 16;
        ctx.lineCap = "round";
        const a = clamp01(cross * 2);
        const b = clamp01(cross * 2 - 1);
        ctx.beginPath();
        ctx.moveTo(60, 110);
        ctx.lineTo(60 + 400 * a, 110 + 150 * a);
        ctx.stroke();
        if (b > 0) {
          ctx.beginPath();
          ctx.moveTo(460, 110);
          ctx.lineTo(460 - 400 * b, 110 + 150 * b);
          ctx.stroke();
        }
      }
    },
    [write, cross],
  );
  const left = useCanvasTexture(
    512,
    680,
    (ctx) => {
      ctx.fillStyle = "#EFE1C4";
      ctx.fillRect(0, 0, 512, 680);
      const r = rng(11);
      ctx.strokeStyle = "rgba(60,40,30,0.6)";
      ctx.lineWidth = 3;
      for (let row = 0; row < 13; row++) {
        const y = 80 + row * 42;
        ctx.beginPath();
        ctx.moveTo(40, y);
        const end = 180 + r() * 290;
        for (let x = 40; x < end; x += 8) ctx.lineTo(x, y - 5 + Math.sin(x * 0.3 + row * 2) * 5 * r());
        ctx.stroke();
      }
    },
    [],
  );
  const qx = -0.16 + 0.34 * write;
  return (
    <group position={BOOK_POS} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh position={[0, 0, -0.012]}>
        <boxGeometry args={[0.92, 0.64, 0.02]} />
        <meshStandardMaterial color="#5A2E1E" roughness={0.8} />
      </mesh>
      <mesh position={[0.22, 0, 0.004]} rotation={[0, -0.04, 0]}>
        <planeGeometry args={[0.42, 0.56]} />
        <meshStandardMaterial map={right} roughness={1} />
      </mesh>
      <mesh position={[-0.22, 0, 0.004]} rotation={[0, 0.04, 0]}>
        <planeGeometry args={[0.42, 0.56]} />
        <meshStandardMaterial map={left} roughness={1} />
      </mesh>
      {/* quill follows the writing */}
      <group position={[0.22 + qx, 0.12 + Math.sin(write * 40) * 0.01, 0.02]} rotation={[0.9, 0.3, -0.5]}>
        <mesh position={[0, 0, 0.12]}>
          <cylinderGeometry args={[0.004, 0.0015, 0.26, 6]} />
          <meshStandardMaterial color="#3A2418" />
        </mesh>
        <mesh position={[0.02, 0.0, 0.2]} rotation={[0, 0, 0.3]}>
          <planeGeometry args={[0.06, 0.2]} />
          <meshStandardMaterial color="#F7F2E8" side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
};

const CabinSet: React.FC = () => {
  const frame = useCurrentFrame();
  const floor = usePlanks("#9A6238", "#4A2A17", 8, [3, 3]);
  const wall = usePlanks("#7E4E2C", "#3E2414", 10, [2, 1]);
  const swing = Math.sin(frame * 0.07) * 0.12;
  return (
    <>
      <Lights bg="#2B1A14" fog={["#3A2418", 4, 12]} sun={1.4} keyPos={[3, 3, 2]} hemi={0.7} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial map={floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.6, -2]}>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      <mesh position={[-2.6, 1.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial map={wall} roughness={0.9} />
      </mesh>
      {[-1.6, -0.2, 1.2].map((z, i) => (
        <mesh key={i} position={[0, 3.0, z]}>
          <boxGeometry args={[10, 0.18, 0.22]} />
          <meshStandardMaterial color="#4A2A17" />
        </mesh>
      ))}
      {/* porthole */}
      <group position={[-0.9, 1.75, -1.98]}>
        <mesh>
          <torusGeometry args={[0.32, 0.06, 10, 28]} />
          <meshStandardMaterial color="#C9973F" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.01]}>
          <circleGeometry args={[0.3, 28]} />
          <meshBasicMaterial color="#5E7FA8" toneMapped={false} />
        </mesh>
      </group>
      {/* second porthole and a pinned sea chart behind the desk */}
      <group position={[0.6, 1.34, -1.98]}>
        <mesh>
          <torusGeometry args={[0.19, 0.04, 10, 28]} />
          <meshStandardMaterial color="#C9973F" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0, -0.01]}>
          <circleGeometry args={[0.18, 28]} />
          <meshBasicMaterial color={Math.floor(frame / 4) % 47 === 0 ? "#DDE8FF" : "#4E6F98"} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={[1.62, 1.38, -1.97]} rotation={[0, 0, 0.04]}>
        <planeGeometry args={[0.6, 0.45]} />
        <meshStandardMaterial color="#D9C49A" roughness={1} />
      </mesh>
      <mesh position={[1.62, 1.38, -1.965]} rotation={[0, 0, 0.04]}>
        <ringGeometry args={[0.08, 0.1, 24]} />
        <meshBasicMaterial color="#8A532C" toneMapped={false} />
      </mesh>
      {/* candle on the desk */}
      <group position={[0.18, 0.87, -1.15]}>
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.14, 12]} />
          <meshStandardMaterial color="#F2E6CF" />
        </mesh>
        <mesh position={[0, 0.17, 0]} scale={[1, 1 + Math.sin(frame * 0.8) * 0.15, 1]}>
          <coneGeometry args={[0.014, 0.05, 8]} />
          <meshBasicMaterial color="#FFC861" toneMapped={false} />
        </mesh>
        <pointLight position={[0, 0.2, 0]} color="#FFB060" intensity={0.9 + Math.sin(frame * 0.8) * 0.1} distance={2} decay={1.6} />
      </group>
      {/* desk */}
      <mesh position={[0.7, 0.42, -0.9]}>
        <boxGeometry args={[1.5, 0.84, 0.8]} />
        <meshStandardMaterial color="#6B3E22" roughness={0.85} />
      </mesh>
      <mesh position={[0.7, 0.85, -0.9]}>
        <boxGeometry args={[1.6, 0.04, 0.9]} />
        <meshStandardMaterial color="#8A532C" roughness={0.8} />
      </mesh>
      {/* ink pot + crate + barrel */}
      <mesh position={[1.25, 0.92, -0.75]}>
        <cylinderGeometry args={[0.05, 0.06, 0.1, 12]} />
        <meshStandardMaterial color="#1E2433" roughness={0.3} />
      </mesh>
      <mesh position={[-1.8, 0.3, -1.4]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
        <meshStandardMaterial color="#A06A3A" roughness={0.9} />
      </mesh>
      <mesh position={[1.9, 0.4, -1.5]}>
        <cylinderGeometry args={[0.32, 0.28, 0.8, 14]} />
        <meshStandardMaterial color="#7A4A2A" roughness={0.9} />
      </mesh>
      {/* swinging lantern */}
      <group position={[0.3, 2.9, -0.7]} rotation={[0, 0, swing]}>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.5, 4]} />
          <meshStandardMaterial color="#2B1E1A" />
        </mesh>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.22, 8]} />
          <meshBasicMaterial color="#FFD58A" toneMapped={false} />
        </mesh>
        <pointLight position={[0, -0.6, 0]} color="#FFB060" intensity={3.2 + Math.sin(frame * 0.9) * 0.3} distance={6} decay={1.4} />
      </group>
      <Dust count={90} area={[4, 2.5, 3]} center={[0.4, 1.4, -0.4]} />
    </>
  );
};

/** Shot 1: macro, the quill writes "100 FT" in the logbook. */
export const ShotLogbook: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const write = interpolate(frame, [8, dur * 0.85], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Stage>
      <CabinSet />
      <Logbook write={write} />
      <Cam dur={dur} from={[0.97, 1.42, 0.12]} to={[0.94, 1.36, -0.05]} lookFrom={[0.92, 1.06, -1.4]} lookTo={[0.92, 1.05, -1.4]} fov={40} />
    </Stage>
  );
};

/** Shot 2: knee-height glide past Gus's legs to the Captain at his desk. */
export const ShotCabinGlide: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <CabinSet />
    <Logbook write={1} />
    <Character who="gus" position={[-0.55, 0, 0.55]} rotY={0.5} expr="neutral" />
    <Character who="captain" position={[0.35, 0, -0.35]} rotY={-0.15} expr="deadpan" />
    <Cam dur={dur} from={[-1.5, 0.32, 2.5]} to={[-0.35, 0.62, 2.1]} lookFrom={[-0.6, 0.35, 0.4]} lookTo={[0.3, 1.0, -0.35]} fov={42} />
  </Stage>
);

/** Shot 3: two-shot, Gus reads the number (shocked), the Captain stays deadpan. */
export const ShotCabinTwo: React.FC<ShotProps> = ({ dur, marks }) => {
  const quote = marks[1] ?? Math.round(dur * 0.4);
  const frame = useCurrentFrame();
  return (
    <Stage>
      <CabinSet />
      <Logbook write={1} />
      <Character who="gus" position={[-0.6, 0, 0.1]} rotY={0.35} expr={frame >= quote ? "shocked" : "worried"} squashAt={quote} />
      <Character who="captain" position={[0.55, 0, -0.25]} rotY={-0.35} expr="deadpan" />
      <Cam dur={dur} from={[-0.6, 1.05, 3.4]} to={[0.45, 1.0, 3.2]} lookFrom={[0, 0.95, -0.1]} fov={42} />
    </Stage>
  );
};

/** Shot 11: the number gets crossed out. */
export const ShotCrossOut: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const cross = interpolate(frame, [6, dur * 0.75], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Stage>
      <CabinSet />
      <Logbook write={1} cross={cross} />
      <Cam dur={dur} from={[0.96, 1.4, 0.08]} to={[0.94, 1.36, -0.05]} lookFrom={[0.92, 1.05, -1.4]} fov={40} />
    </Stage>
  );
};

/** Callback ending: the Captain, smug, beside his logbook ("So much for a lively imagination."). */
export const ShotCallback: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <CabinSet />
    <Logbook write={1} />
    <Character who="captain" position={[0.15, 0, -0.35]} rotY={0.1} expr="smug" squashAt={Math.round(dur * 0.45)} />
    <Cam dur={dur} from={[0.05, 1.25, 2.3]} to={[0.12, 1.2, 1.55]} lookFrom={[0.15, 1.05, -0.35]} lookTo={[0.15, 1.1, -0.35]} fov={36} />
  </Stage>
);
