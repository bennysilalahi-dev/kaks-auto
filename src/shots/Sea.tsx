import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Character } from "../three/Character";
import { Cam, Lights, usePlanks } from "../three/common";
import { Ocean, Rail, Rain, seaHeight, Ship, Sky, Spray } from "../three/sea";
import { ShotProps, Stage } from "../three/Stage";

// Cinematic overcast sea (matches the reference): deep navy water, teal faces, grey sky with a low sun break.
const DAY = { deep: "#0A1F2E", crest: "#1F5E71", skyTop: "#3A4555", horizon: "#AEB0AA", glow: "#FFE7BE" };

/** Ship riding the swell: height and pitch come from the sea surface at its position. */
const RidingShip: React.FC<{ x: number; z: number; rough: number; wall?: { amp: number; z: number }; lantern?: boolean; rollAmp?: number }> = ({
  x,
  z,
  rough,
  wall,
  lantern,
  rollAmp = 1,
}) => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const h = seaHeight(x, z, t, rough, wall);
  const hF = seaHeight(x + 3, z, t, rough, wall);
  const hB = seaHeight(x - 3, z, t, rough, wall);
  const hL = seaHeight(x, z - 1.2, t, rough, wall);
  const hR = seaHeight(x, z + 1.2, t, rough, wall);
  return (
    <Ship
      position={[x, h - 0.5, z]}
      rot={[Math.atan2(hR - hL, 2.4) * rollAmp, 0.5, Math.atan2(hF - hB, 6)]}
      lantern={lantern}
    />
  );
};

/** Shot 4: wide ocean, a tiny ship as the wave wall stands up behind it. */
export const ShotWaveWall: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  // variant "rise-a" = first half of the rise, "rise-b" = second half (lets one rise span two lines)
  const [a0, a1, z0, z1] = variant === "rise-a" ? [3, 13, -42, -30] : variant === "rise-b" ? [13, 27, -30, -16] : [3, 27, -42, -16];
  const amp = interpolate(frame, [0, dur * 0.85], [a0, a1], { extrapolateRight: "clamp" });
  const wz = interpolate(frame, [0, dur], [z0, z1], { extrapolateRight: "clamp" });
  const wall = { amp, z: wz, width: 7, xSpan: 70 };
  return (
    <Stage>
      {/* sun low behind the wave (toward -z), so the water glints back at camera */}
      <Lights bg={DAY.horizon} fog={["#8F969A", 70, 300]} sun={3.2} keyPos={[-45, 22, -80]} keyColor="#FFE2B8" hemi={0.8} sky="#A9B8D0" ground="#14222C" />
      <Sky top={DAY.skyTop} horizon={DAY.horizon} glow={DAY.glow} glowX={0.84} />
      <Ocean deep={DAY.deep} crest={DAY.crest} rough={1.25} wall={wall} size={200} seg={240} center={[8, 0, 8]} />
      <Spray wall={wall} xSpan={45} />
      <Spray at={[0, 0.4, 0]} radius={4} count={260} />
      <RidingShip x={0} z={0} rough={1.2} wall={wall} />
      <Cam dur={dur} from={[30, 4.5, 44]} to={[24, 3.8, 36]} lookFrom={[0, 4, -10]} lookTo={[0, 13, -16]} fov={44} shake={0.05} />
    </Stage>
  );
};

/** Shot 5: on deck, the Captain and Gus stare up at the wall of water. */
export const ShotDeck: React.FC<ShotProps> = ({ dur, variant }) => {
  const frame = useCurrentFrame();
  const deck = usePlanks("#B07A45", "#5A3418", 10, [4, 4]);
  const calm = variant === "calm"; // before the wave: just sailing
  const roll = Math.sin(frame * 0.06) * (calm ? 0.03 : 0.05);
  const wall = { amp: calm ? 0 : 26, z: -16, width: 7, xSpan: 70 };
  return (
    <Stage>
      <Lights bg={DAY.horizon} fog={["#8F969A", 40, 260]} sun={3.0} keyPos={[-30, 20, -80]} keyColor="#FFE2B8" hemi={0.9} sky="#A9B8D0" ground="#14222C" />
      <Sky top={DAY.skyTop} horizon={DAY.horizon} glow={DAY.glow} glowX={0.72} />
      <group rotation={[0, 0, roll]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[8, 5]} />
          <meshStandardMaterial map={deck} roughness={0.9} />
        </mesh>
        <Rail z={-1.4} />
        <Character who="captain" position={[-0.45, 0, -0.3]} rotY={0.15} expr={calm ? "determined" : "shocked"} squashAt={calm ? undefined : 2} />
        <Character who="gus" position={[0.5, 0, -0.1]} rotY={-0.2} expr={calm ? "neutral" : "shocked"} squashAt={calm ? undefined : 5} tilt={calm ? 0 : 0.08} />
      </group>
      <Ocean deep={DAY.deep} crest={DAY.crest} rough={1.35} wall={wall} size={180} seg={220} center={[0, -2.2, -8]} />
      {calm ? null : <Spray wall={{ ...wall, amp: wall.amp - 2.2 }} xSpan={40} />}
      <Rain count={350} color="#F4F1EA" area={[10, 6, 6]} center={[0, 2.2, 0]} speed={1.6} />
      <Cam dur={dur} from={[0.15, 1.45, 3.9]} to={[0.05, 1.35, 3.4]} lookFrom={[0, 0.95, -2]} lookTo={calm ? [0, 0.95, -2] : [0, 1.25, -2]} fov={54} shake={0.02} />
    </Stage>
  );
};

/** Shot 13: night storm, a lone lantern-lit ship in heavy seas. */
export const ShotNightShip: React.FC<ShotProps> = ({ dur }) => (
  <Stage>
    <Lights bg="#0D1A2C" fog={["#14243A", 20, 110]} sun={0.6} keyPos={[-20, 15, -30]} keyColor="#9FB4FF" hemi={0.6} sky="#6E7FB8" ground="#1A2233" />
    <Sky top="#070D17" horizon="#26324A" clouds={0.85} cloudColor="#3A4660" />
    <Ocean deep="#050F1A" crest="#173E57" foam="#4E6478" rough={2.4} size={170} seg={220} center={[-4, 0, 6]} speed={1.2} gloss={0.9} />
    <RidingShip x={0} z={0} rough={2.4} lantern rollAmp={1.4} />
    <Rain count={600} area={[40, 24, 30]} center={[0, 8, 5]} speed={1.8} />
    <Cam dur={dur} from={[-14, 4, 20]} to={[-10, 3.5, 15]} lookFrom={[0, 2, 0]} fov={42} shake={0.06} />
  </Stage>
);
