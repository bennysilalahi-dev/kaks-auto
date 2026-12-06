import React, { useLayoutEffect, useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Cam, FONT, Lights, rng, useCanvasTexture } from "../three/common";
import { Ocean, Rain, Sky, Spray } from "../three/sea";
import { ShotProps, Stage } from "../three/Stage";

const STORM = { deep: "#0B1F2D", crest: "#245F72", skyTop: "#252E3B", horizon: "#858A8F", glow: "#F3D3A6" };
const LEG = "#E39A3B";
const DECK_Y = 24;

/** Painted band on a platform leg: "DESIGN WAVE 64 FT". */
const DesignMark: React.FC = () => {
  const tex = useCanvasTexture(
    512,
    256,
    (ctx) => {
      ctx.fillStyle = "#F4F1EA";
      ctx.fillRect(0, 70, 512, 26);
      ctx.fillStyle = "#F4F1EA";
      ctx.font = `64px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("DESIGN WAVE", 256, 160);
      ctx.fillText("64 FT", 256, 225);
    },
    [],
  );
  return (
    <mesh position={[-6, 12.6, 7.05]}>
      <planeGeometry args={[4.4, 2.2]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
};

/** Steel gas platform standing in the sea. Mean water level at y = 0. */
const Platform: React.FC<{ flash?: number }> = ({ flash = 0 }) => {
  const frame = useCurrentFrame();
  const legs: [number, number][] = [
    [-6, -6],
    [6, -6],
    [-6, 6],
    [6, 6],
  ];
  return (
    <group>
      {legs.map(([x, z], i) => (
        <mesh key={i} position={[x, 5, z]}>
          <cylinderGeometry args={[0.85, 0.95, 40, 16]} />
          <meshStandardMaterial color={LEG} roughness={0.6} metalness={0.2} />
        </mesh>
      ))}
      {[4, 14].map((y) =>
        [
          [0, -6, 12, 0],
          [0, 6, 12, 0],
          [-6, 0, 12, Math.PI / 2],
          [6, 0, 12, Math.PI / 2],
        ].map(([x, z, len, ry], j) => (
          <mesh key={`${y}-${j}`} position={[x, y, z]} rotation={[0, ry, Math.PI / 2]}>
            <cylinderGeometry args={[0.25, 0.25, len, 8]} />
            <meshStandardMaterial color="#C27D2C" roughness={0.6} />
          </mesh>
        )),
      )}
      <mesh position={[0, DECK_Y + 1.5, 0]}>
        <boxGeometry args={[17, 3, 17]} />
        <meshStandardMaterial color="#6E7680" roughness={0.7} />
      </mesh>
      <mesh position={[0, DECK_Y + 0.1, 0]}>
        <boxGeometry args={[17.4, 0.3, 17.4]} />
        <meshStandardMaterial color={LEG} roughness={0.6} />
      </mesh>
      {[
        [-4, 4.2, -3, 5, 3, 4, "#8B939C"],
        [3.5, 4.8, 2, 4, 4.5, 5, "#C9D0D6"],
        [4, 3.6, -5, 3, 2.4, 3, "#E39A3B"],
      ].map(([x, h, z, w, hh, d, c], i) => (
        <mesh key={i} position={[x as number, DECK_Y + 3 + (hh as number) / 2, z as number]}>
          <boxGeometry args={[w as number, hh as number, d as number]} />
          <meshStandardMaterial color={c as string} roughness={0.7} />
        </mesh>
      ))}
      {/* flare boom */}
      <mesh position={[11, DECK_Y + 6, 0]} rotation={[0, 0, -0.9]}>
        <cylinderGeometry args={[0.2, 0.2, 12, 6]} />
        <meshStandardMaterial color="#9AA2AA" />
      </mesh>
      {[
        [-8, 5],
        [8, -8],
        [0, 8.6],
      ].map(([x, z], i) => (
        <group key={i} position={[x, DECK_Y + 3.4, z]}>
          <mesh>
            <sphereGeometry args={[0.22, 8, 6]} />
            <meshBasicMaterial color="#FFD27A" toneMapped={false} />
          </mesh>
          <pointLight color="#FFB86B" intensity={30 + Math.sin(frame * 0.5 + i) * 4} distance={18} decay={1.5} />
        </group>
      ))}
      {flash > 0 ? <ambientLight intensity={flash * 3} color="#DDE6FF" /> : null}
    </group>
  );
};

const flashAt = (frame: number, at: number) =>
  interpolate(frame - at, [0, 1, 3, 5, 9], [0, 1, 0.2, 0.7, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** Shot 14: storm hits the gas platform (wide, lightning). */
export const ShotPlatformWide: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  const approach = variant === "approach"; // establishing angle before the storm hits
  const f = approach ? 0 : flashAt(frame, 0); // lightning on the cut, with the boom
  return (
    <Stage>
      <Lights bg={STORM.horizon} fog={["#6E757C", 60, 300]} sun={2.4} keyPos={[-55, 25, -80]} keyColor="#FFDDB0" hemi={0.9} sky="#9FB0C8" ground="#131E28" />
      <Sky top={STORM.skyTop} horizon={STORM.horizon} glow={STORM.glow} glowX={0.84} />
      <Ocean deep={STORM.deep} crest={STORM.crest} rough={2.2} size={230} seg={240} center={[10, 0, 14]} />
      <Platform flash={f} />
      <Rain count={700} area={[80, 50, 60]} center={[10, 20, 30]} speed={2} />
      {approach ? (
        <Cam dur={dur} from={[-26, 3.5, 44]} to={[-20, 4.5, 36]} lookFrom={[0, 12, 0]} lookTo={[0, 15, 0]} fov={44} shake={0.04} />
      ) : (
        <Cam dur={dur} from={[44, 13, 58]} to={[34, 11, 46]} lookFrom={[0, 14, 0]} lookTo={[0, 15, 0]} fov={40} shake={0.08} />
      )}
    </Stage>
  );
};

/** Shot 15: glide beneath the deck to the laser, beam pointed straight down. */
export const ShotLaser: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const pulse = 0.85 + Math.sin(frame * 0.5) * 0.15;
  return (
    <Stage>
      <Lights bg={STORM.horizon} fog={["#6E757C", 40, 240]} sun={2.0} keyPos={[-40, 25, -80]} keyColor="#FFDDB0" hemi={0.9} sky="#9FB0C8" ground="#131E28" />
      <Sky top={STORM.skyTop} horizon={STORM.horizon} glow={STORM.glow} glowX={0.8} />
      <Ocean deep={STORM.deep} crest={STORM.crest} rough={2.2} size={170} seg={220} center={[2, 0, 6]} />
      <Platform />
      {/* laser rangefinder under the deck */}
      <group position={[2, DECK_Y - 0.4, 2]}>
        <mesh>
          <boxGeometry args={[1.0, 0.6, 1.0]} />
          <meshStandardMaterial color="#D9DEE3" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, -0.36, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.14, 16]} />
          <meshStandardMaterial color="#2B1E1A" />
        </mesh>
        <mesh position={[0, -DECK_Y / 2, 0]}>
          <cylinderGeometry args={[0.05, 0.05, DECK_Y, 8]} />
          <meshBasicMaterial color="#FF3B30" transparent opacity={0.85 * pulse} toneMapped={false} />
        </mesh>
        <pointLight position={[0, -0.6, 0]} color="#FF3B30" intensity={1.2} distance={3} />
      </group>
      <Rain count={500} area={[40, 30, 40]} center={[2, 14, 6]} speed={2} />
      <Cam dur={dur} from={[2, 9, 24]} to={[2.9, 21.4, 6.0]} lookFrom={[2, 15, 2]} lookTo={[2, 22.7, 2]} fov={44} shake={0.03} />
    </Stage>
  );
};

/** Platform instrument room: consoles, warm indicator lights, storm through the window. */
const ControlRoom: React.FC = () => {
  const frame = useCurrentFrame();
  const WALL = "#5A626C";
  const blink = (i: number) => (Math.floor(frame / 6 + i * 1.7) % 3 === 0 ? 1 : 0.25);
  return (
    <>
      <Lights bg="#2C3A55" fog={["#2C3444", 6, 160]} sun={1.1} keyPos={[0, 3, 3]} keyColor="#DCE6FF" hemi={0.9} sky="#B8C6E8" ground="#4A3A2E" />
      {/* outside: storm sea far below the window */}
      <Sky top={STORM.skyTop} horizon={STORM.horizon} glow={STORM.glow} glowX={0.75} />
      <group position={[0, -22, -40]}>
        <Ocean deep={STORM.deep} crest={STORM.crest} rough={2.2} size={200} seg={140} />
      </group>
      <Rain count={300} area={[8, 6, 3]} center={[0, 2, -2.6]} speed={2} />
      {/* floor + ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#3E444C" roughness={0.8} />
      </mesh>
      <mesh position={[0, 3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#4A5058" roughness={0.9} />
      </mesh>
      {/* back wall with a window opening (x -1.3..1.3, y 1.35..2.55) */}
      <mesh position={[0, 0.675, -1.6]}><planeGeometry args={[6, 1.35]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
      <mesh position={[0, 2.775, -1.6]}><planeGeometry args={[6, 0.45]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
      <mesh position={[-2.15, 1.95, -1.6]}><planeGeometry args={[1.7, 1.2]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
      <mesh position={[2.15, 1.95, -1.6]}><planeGeometry args={[1.7, 1.2]} /><meshStandardMaterial color={WALL} roughness={0.8} /></mesh>
      {[[0, 1.35], [0, 2.55]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, -1.58]}><boxGeometry args={[2.7, 0.08, 0.08]} /><meshStandardMaterial color={LEG} /></mesh>
      ))}
      {[-1.3, 0, 1.3].map((x) => (
        <mesh key={x} position={[x, 1.95, -1.58]}><boxGeometry args={[0.08, 1.28, 0.08]} /><meshStandardMaterial color={LEG} /></mesh>
      ))}
      {/* side walls with pipes */}
      {[-2.4, 2.4].map((x) => (
        <group key={x}>
          <mesh position={[x, 1.5, 0]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <planeGeometry args={[6, 3]} />
            <meshStandardMaterial color={WALL} roughness={0.8} />
          </mesh>
          {[0.6, 2.3].map((y) => (
            <mesh key={y} position={[x * 0.96, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 6, 8]} />
              <meshStandardMaterial color="#C27D2C" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {/* console desk */}
      <mesh position={[0, 0.5, -0.55]}>
        <boxGeometry args={[3.2, 1.0, 0.9]} />
        <meshStandardMaterial color="#6E7680" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.02, -0.55]}>
        <boxGeometry args={[3.3, 0.05, 1.0]} />
        <meshStandardMaterial color="#3C4654" roughness={0.5} />
      </mesh>
      {/* side consoles with blinking indicator lights and gauges */}
      {[-1.15, 1.15].map((x, k) => (
        <group key={x} position={[x, 1.05, -0.75]} rotation={[-0.5, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.8, 0.5, 0.06]} />
            <meshStandardMaterial color="#2E3640" roughness={0.5} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[-0.28 + (i % 3) * 0.28, 0.12 - Math.floor(i / 3) * 0.1, 0.035]}>
              <circleGeometry args={[0.025, 12]} />
              <meshBasicMaterial color={i % 2 ? "#FFB347" : "#7CFFB0"} transparent opacity={blink(i + k * 3)} toneMapped={false} />
            </mesh>
          ))}
          {[-0.2, 0.2].map((gx) => (
            <group key={gx} position={[gx, -0.12, 0.035]}>
              <mesh><circleGeometry args={[0.08, 20]} /><meshBasicMaterial color="#F3EAD6" toneMapped={false} /></mesh>
              <mesh position={[0, 0, 0.002]} rotation={[0, 0, Math.sin(frame * 0.2 + gx * 10 + k) * 0.8]}>
                <planeGeometry args={[0.008, 0.07]} />
                <meshBasicMaterial color="#C2362B" toneMapped={false} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <pointLight position={[0, 2.6, 0.6]} color="#DCE6FF" intensity={2.2} distance={6} decay={1.4} />
      <pointLight position={[-1.1, 1.4, -0.3]} color="#FFB86B" intensity={1.2} distance={2.5} />
      <pointLight position={[1.1, 1.4, -0.3]} color="#FFB86B" intensity={1.2} distance={2.5} />
    </>
  );
};

/** Shot 16: the chart draws a calm line... then a spike. "84 FT". */
export const ShotChart: React.FC<ShotProps> = ({ dur, marks }) => {
  const frame = useCurrentFrame();
  // 3 lines: [calm line, "Then a spike.", "Eighty-four feet."]; 2 lines: [".. then a spike.", "Eighty-four feet."]
  const spikeFrame = marks.length >= 3 ? marks[1] : (marks[1] ?? Math.round(dur * 0.6)) - 5;
  const labelFrame = marks.length >= 3 ? marks[2] : (marks[1] ?? Math.round(dur * 0.7));
  const N = 400;
  const spikeU = 0.62;
  const pts = useMemo(() => {
    const r = rng(77);
    const arr: number[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      let y = Math.sin(u * 60) * 0.03 + (r() - 0.5) * 0.025;
      const d = (u - spikeU) / 0.012;
      y += Math.exp(-d * d) * 0.42 - Math.exp(-((d - 1.6) ** 2)) * 0.12;
      arr.push(-0.75 + u * 1.5, y - 0.1, 0.004);
    }
    return new Float32Array(arr);
  }, []);
  // ribbon mesh (WebGL lines are 1px), so the pen line reads at phone size
  const geo = useMemo(() => {
    const W = 0.009;
    const v = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const j = Math.min(N - 1, i + 1), k = Math.max(0, i - 1);
      const dx = pts[j * 3] - pts[k * 3], dy = pts[j * 3 + 1] - pts[k * 3 + 1];
      const l = Math.hypot(dx, dy) || 1;
      const nx = (-dy / l) * W, ny = (dx / l) * W;
      v.set([pts[i * 3] + nx, pts[i * 3 + 1] + ny, 0.004, pts[i * 3] - nx, pts[i * 3 + 1] - ny, 0.004], i * 6);
    }
    const idx: number[] = [];
    for (let i = 0; i < N - 1; i++) idx.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(v, 3));
    g.setIndex(idx);
    return g;
  }, [pts]);
  const lineObj = useMemo(
    () => new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: "#2B1E1A", side: THREE.DoubleSide, toneMapped: false })),
    [geo],
  );
  // pen reaches the spike exactly when the narrator says "spike"
  const u = interpolate(frame, [0, spikeFrame, dur], [0.05, spikeU + 0.012, 0.95], { extrapolateRight: "clamp" });
  const count = Math.max(2, Math.floor(u * N));
  useLayoutEffect(() => {
    geo.setDrawRange(0, (count - 1) * 6);
  }, [geo, count]);
  const px = pts[(count - 1) * 3];
  const py = pts[(count - 1) * 3 + 1];
  const label = interpolate(frame - labelFrame, [0, 3, 6], [0, 1.15, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const grid = useCanvasTexture(
    1024,
    700,
    (ctx) => {
      ctx.fillStyle = "#F3EAD6";
      ctx.fillRect(0, 0, 1024, 700);
      ctx.strokeStyle = "rgba(200,90,70,0.28)";
      ctx.lineWidth = 2;
      for (let x = 0; x < 1024; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 700);
        ctx.stroke();
      }
      for (let y = 0; y < 700; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }
    },
    [],
  );
  const tag = useCanvasTexture(
    512,
    256,
    (ctx) => {
      ctx.fillStyle = "#C2362B";
      ctx.beginPath();
      ctx.roundRect(16, 40, 480, 170, 30);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = `130px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText("84 FT", 256, 172);
    },
    [],
  );
  return (
    <Stage>
      <ControlRoom />
      <group position={[0, 1.12, -0.35]} rotation={[-0.35, 0, 0]} scale={0.36}>
      <mesh position={[0, 0, -0.05]}>
        <boxGeometry args={[2.4, 1.6, 0.08]} />
        <meshStandardMaterial color="#3C4654" roughness={0.6} metalness={0.4} />
      </mesh>
      <mesh>
        <planeGeometry args={[1.9, 1.3]} />
        <meshStandardMaterial map={grid} roughness={1} />
      </mesh>
      <primitive object={lineObj} />
      <group position={[px, py, 0.02]} rotation={[0, 0, 0.5]}>
        <mesh position={[0.03, 0.1, 0]}>
          <cylinderGeometry args={[0.012, 0.004, 0.2, 8]} />
          <meshStandardMaterial color="#C9973F" metalness={0.5} roughness={0.3} />
        </mesh>
      </group>
      <mesh position={[0.25, 0.42, 0.05]} scale={label}>
        <planeGeometry args={[0.62, 0.31]} />
        <meshBasicMaterial map={tag} transparent toneMapped={false} />
      </mesh>
      </group>
      <Cam dur={spikeFrame + 6} from={[-0.35, 1.75, 2.9]} to={[0.04, 1.32, 0.95]} lookFrom={[0, 1.35, -0.6]} lookTo={[0.03, 1.13, -0.35]} fov={42} />
    </Stage>
  );
};

/** Shot 17: the wave rises past the "DESIGN WAVE 64 FT" mark, camera tilts up. */
export const ShotFinalWave: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, dur * 0.75], [0, 1], { extrapolateRight: "clamp" });
  const wall = { amp: 6 + 16 * t, z: -26 + 29 * t, width: 7, xSpan: 60 };
  return (
    <Stage>
      <Lights bg={STORM.horizon} fog={["#6E757C", 50, 260]} sun={2.4} keyPos={[-20, 25, -90]} keyColor="#FFDDB0" hemi={1.0} sky="#9FB0C8" ground="#131E28" />
      <Sky top={STORM.skyTop} horizon={STORM.horizon} glow={STORM.glow} glowX={0.79} />
      <Ocean deep={STORM.deep} crest={STORM.crest} rough={1.8} wall={wall} size={190} seg={240} center={[-4, 0, 12]} />
      <Spray wall={wall} xSpan={35} />
      <Platform />
      <DesignMark />
      <Rain count={500} area={[50, 40, 40]} center={[0, 16, 20]} speed={2} />
      <Cam dur={dur} from={[-1, 9, 26]} to={[0, 11, 31]} lookFrom={[-6, 12, 6]} lookTo={[-6, 15.5, 6]} fov={50} shake={0.1} />
    </Stage>
  );
};
