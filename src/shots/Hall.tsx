import React, { useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Character, Silhouette } from "../three/Character";
import { Cam, Dust, FONT, LabelCard, Lights, rng, useCanvasTexture, usePlanks } from "../three/common";
import { ShotProps, Stage } from "../three/Stage";

export type Board = "max" | "odds" | `text:${string}`;

/** Chalkboard with progressively chalked content. */
const Chalkboard: React.FC<{ kind: Board; p: number }> = ({ kind, p }) => {
  const tex = useCanvasTexture(
    1024,
    1024,
    (ctx) => {
      ctx.fillStyle = "#2F3B36";
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.strokeStyle = "#8A5A33";
      ctx.lineWidth = 30;
      ctx.strokeRect(0, 0, 1024, 1024);
      const r = rng(5);
      ctx.globalAlpha = 0.08;
      ctx.fillStyle = "#FFFFFF";
      for (let i = 0; i < 60; i++) ctx.fillRect(r() * 1024, r() * 1024, 60 + r() * 120, 3);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#F2EFE6";
      ctx.strokeStyle = "#F2EFE6";
      ctx.lineCap = "round";
      ctx.lineWidth = 7;
      if (kind.startsWith("text:")) {
        const lines = kind.slice(5).split("|");
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 1024 * Math.min(1, p * 1.25), 1024);
        ctx.clip();
        ctx.font = `${lines.some((l) => l.length > 10) ? 118 : 150}px ${FONT}`;
        ctx.textAlign = "center";
        lines.forEach((l, i) => ctx.fillText(l, 512, 330 + i * 190 - (lines.length - 2) * 80));
        ctx.restore();
      } else if (kind === "max") {
        // sea line with small waves, and a "30 FT" limit line
        const w = Math.min(1, p * 1.6);
        ctx.beginPath();
        for (let x = 80; x < 80 + 860 * w; x += 6) {
          const y = 860 - Math.abs(Math.sin(x * 0.03)) * 70;
          if (x === 80) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        if (p > 0.45) {
          ctx.setLineDash([24, 18]);
          ctx.beginPath();
          ctx.moveTo(80, 760);
          ctx.lineTo(80 + 860 * Math.min(1, (p - 0.45) * 3), 760);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 1024 * Math.min(1, p * 1.3), 700);
        ctx.clip();
        ctx.font = `150px ${FONT}`;
        ctx.textAlign = "center";
        ctx.fillText("MAX WAVE", 512, 290);
        ctx.fillText("≈ 30 FT", 512, 480);
        ctx.restore();
      } else {
        // bell curve with a tiny tail dot
        const w = Math.min(1, p * 1.5);
        ctx.beginPath();
        for (let x = 80; x < 80 + 860 * w; x += 4) {
          const u = (x - 380) / 110;
          const y = 900 - Math.exp(-(u * u) / 2) * 280;
          if (x === 80) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        if (p > 0.6) {
          ctx.fillStyle = "#F4B860";
          ctx.beginPath();
          ctx.arc(880, 896, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#F4B860";
          ctx.beginPath();
          ctx.moveTo(880, 868);
          ctx.lineTo(830, 760);
          ctx.stroke();
        }
        ctx.fillStyle = "#F2EFE6";
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, 1024 * Math.min(1, p * 1.25), 600);
        ctx.clip();
        ctx.font = `150px ${FONT}`;
        ctx.textAlign = "center";
        ctx.font = `128px ${FONT}`;
        ctx.fillText("1 IN", 512, 250);
        ctx.fillText("10,000 YEARS", 512, 430);
        ctx.restore();
      }
    },
    [kind, p],
  );
  return <LabelCard position={[0, 2.45, -5.94]} size={[2.8, 2.8]} tex={tex} />;
};

export const HallSet: React.FC<{ board: Board; boardP: number; laugh?: number; shadowAt?: [number, number, number]; crowd?: boolean }> = ({ board, boardP, laugh = 0, shadowAt = [0.6, 0, -4.0], crowd: showCrowd = true }) => {
  const floor = usePlanks("#A8713F", "#5A3418", 8, [5, 5]);
  const crowd = useMemo(() => {
    const r = rng(21);
    const cols = ["#5B4B7A", "#3E5A72", "#7A4B3E", "#4B4B4B", "#6E5A3A"];
    const hairs = ["#4A3426", "#2E2420", "#8C7A6A", "#6B4A2E"];
    const out: { p: [number, number, number]; c: string; hat: boolean; ph: number; hair: string }[] = [];
    [0, 1, 2, 3].forEach((row) => {
      for (let i = 0; i < 9; i++) {
        const x = -3.6 + i * 0.9 + (r() - 0.5) * 0.2;
        if (Math.abs(x) < 0.7 && row < 2) continue; // aisle
        out.push({ p: [x, 0.8 + row * 0.35, -0.6 + row * 1.0], c: cols[Math.floor(r() * cols.length)], hat: r() > 0.7, ph: r() * 6, hair: hairs[Math.floor(r() * hairs.length)] });
      }
    });
    return out;
  }, []);
  return (
    <>
      <Lights bg="#3A2A22" fog={["#4A372B", 7, 22]} sun={2.2} keyPos={[-6, 6, 2]} hemi={0.9} shadowAt={shadowAt} shadowSize={4} />
      <pointLight position={[0.6, 2.4, 0.5]} intensity={3.2} distance={10} decay={1.3} color="#FFE2C0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 16]} />
        <meshStandardMaterial map={floor} roughness={0.9} />
      </mesh>
      <mesh position={[0, 3, -6]}>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#E6D3B3" roughness={1} />
      </mesh>
      <mesh position={[0, 0.5, -5.95]}>
        <planeGeometry args={[14, 1]} />
        <meshStandardMaterial color="#8A5A33" roughness={1} />
      </mesh>
      {[-4.2, 4.2].map((x) => (
        <mesh key={x} position={[x, 3, -5.4]}>
          <cylinderGeometry args={[0.32, 0.38, 6, 14]} />
          <meshStandardMaterial color="#EFE2C8" roughness={0.9} />
        </mesh>
      ))}
      {/* tall windows on the left wall, with warm light shafts */}
      <mesh position={[-6, 3, -1]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#D8C3A0" roughness={1} />
      </mesh>
      {[-4.2, -1.6, 1].map((z) => (
        <group key={z}>
          <mesh position={[-5.98, 3.2, z]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[1.2, 3.2]} />
            <meshBasicMaterial color="#FFE3B0" toneMapped={false} />
          </mesh>
          <mesh position={[-3.4, 1.8, z + 0.6]} rotation={[0, Math.PI / 2, -0.55]}>
            <planeGeometry args={[1.3, 6.5]} />
            <meshBasicMaterial color="#FFD9A0" transparent opacity={0.09} depthWrite={false} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <Chalkboard kind={board} p={boardP} />
      {/* lectern with the logbook */}
      <mesh position={[0, 0.55, -3.4]}>
        <boxGeometry args={[0.9, 1.1, 0.5]} />
        <meshStandardMaterial color="#6B3E22" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.14, -3.38]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.55, 0.38, 0.03]} />
        <meshStandardMaterial color="#5A2E1E" />
      </mesh>
      {/* tiered benches + audience */}
      {[0, 1, 2, 3].map((row) => (
        <mesh key={row} position={[0, (0.45 + row * 0.35) / 2, -0.6 + row * 1.0]}>
          <boxGeometry args={[9, 0.45 + row * 0.35, 0.5]} />
          <meshStandardMaterial color="#7A4A2A" roughness={0.9} />
        </mesh>
      ))}
      {showCrowd && crowd.map((c, i) => (
        <Silhouette key={i} position={c.p} color={c.c} hat={c.hat} bobPhase={c.ph} laugh={laugh} head={c.hair} />
      ))}
      <Dust count={140} area={[9, 4, 9]} center={[-1, 2, -2]} />
    </>
  );
};

/** Shot 6: wide establishing, the Captain at the lectern before the academy. */
export const ShotHallWide: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <HallSet board="max" boardP={0} />
    <Character who="captain" position={[0, 0, -3.85]} expr="neutral" />
    <Character who="prof" position={[1.9, 0, -4.4]} rotY={-0.3} expr="deadpan" />
    <Cam dur={dur} from={[0.3, 3.9, 7.4]} to={[0.1, 3.2, 5.4]} lookFrom={[0, 1.5, -4]} lookTo={[0, 1.4, -4]} fov={44} />
  </Stage>
);

/** Shot 7: the Professor pushes up his glasses (smug squash) and barely looks. */
export const ShotProfClose: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <HallSet board="max" boardP={0} />
    <Character who="captain" position={[0, 0, -3.85]} expr="neutral" />
    <Character who="prof" position={[1.6, 0, -4.2]} rotY={-0.25} expr="smug" squashAt={Math.round(dur * 0.35)} />
    <Cam dur={dur} from={[2.35, 1.3, -2.1]} to={[2.1, 1.22, -2.75]} lookFrom={[1.55, 1.15, -4.2]} fov={34} />
  </Stage>
);

/** Shot 8: chalkboard insert, "MAX WAVE ≈ 30 FT". */
export const ShotBoardMax: React.FC<ShotProps> = ({ dur }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [4, dur * 0.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Stage>
      <HallSet board="max" boardP={p} />
      <Character who="prof" position={[1.25, 0, -5.3]} rotY={-0.2} expr="smug" squashAt={Math.round(dur * 0.55)} />
      <Cam dur={dur} from={[-0.3, 2.85, 3.6]} to={[0.2, 2.7, 2.7]} lookFrom={[0.1, 2.0, -5.94]} lookTo={[0.25, 2.0, -5.94]} fov={42} />
    </Stage>
  );
};

/** Shot 9: "A lively imagination, Captain." The Professor laughs, the room laughs. */
export const ShotLaugh: React.FC<ShotProps> = ({ dur, marks, variant }) => {
  const frame = useCurrentFrame();
  const roomAt = variant?.startsWith("instant") ? 4 : (marks[1] ?? Math.round(dur * 0.6));
  const laugh = interpolate(frame, [roomAt - 4, roomAt + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Stage>
      <HallSet board="max" boardP={1} laugh={laugh} />
      <Character who="captain" position={[0, 0, -3.85]} expr={frame > roomAt ? "worried" : "neutral"} />
      <Character who="prof" position={[1.6, 0, -4.2]} rotY={-0.25} expr={frame > roomAt - 10 ? "laughing" : "smug"} squashAt={roomAt - 10} />
      {variant === "instant-wide" ? (
        <Cam dur={dur} from={[-0.6, 3.3, 5.2]} to={[-0.2, 2.9, 4.0]} lookFrom={[0.4, 1.2, -3]} lookTo={[0.6, 1.2, -3.4]} fov={42} />
      ) : variant === "instant-low" ? (
        <Cam dur={dur} from={[2.6, 1.0, 0.4]} to={[2.3, 1.15, -0.6]} lookFrom={[1.2, 1.5, -4.4]} lookTo={[1.0, 1.6, -4.4]} fov={44} />
      ) : (
        <Cam dur={dur} from={[0.9, 2.5, 2.6]} to={[1.25, 2.1, 0.9]} lookFrom={[1.3, 1.1, -4.2]} lookTo={[1.45, 1.15, -4.2]} fov={30} />
      )}
    </Stage>
  );
};

/** Shot 10: Gus stares at his shoes (low shot on shuffling feet, tilt up). */
export const ShotGusShoes: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <HallSet board="max" boardP={1} laugh={0.6} />
    <Character who="gus" position={[-2.4, 0, -3.2]} rotY={0.2} expr="worried" walk={0.22} />
    <Cam dur={dur} from={[-2.25, 0.22, -2.15]} to={[-2.2, 0.95, -1.45]} lookFrom={[-2.4, 0.12, -3.2]} lookTo={[-2.4, 1.15, -3.2]} fov={40} />
  </Stage>
);

/** Shot 12: the odds on the board, "1 IN 10,000 YEARS". */
export const ShotBoardOdds: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  const p = variant === "close" ? 1 : interpolate(frame, [4, dur * 0.8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Stage>
      <HallSet board="odds" boardP={p} />
      {variant === "close" ? (
        <Cam dur={dur} from={[0.35, 1.75, -3.6]} to={[0.6, 1.6, -4.4]} lookFrom={[0.75, 1.55, -5.94]} lookTo={[0.85, 1.45, -5.94]} fov={42} />
      ) : (
        <Cam dur={dur} from={[0.5, 2.85, 3.7]} to={[0.15, 2.7, 2.8]} lookFrom={[0.05, 2.05, -5.94]} fov={42} />
      )}
    </Stage>
  );
};
