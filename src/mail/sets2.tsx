import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Pine, Snow } from "../ice/sets";
import { FONT, Lights, rng, shade, useCanvasTexture, usePlanks, V3 } from "../three/common";
import { Sky } from "../three/sea";
import { Beam, GlossFloor, useMarble, usePanels, useRepeat, useSpeckle, useText } from "./look";
import { Bench, Box, BRASS, Clock, Confetti, GlassText, House, Mountains, MotorCar, Pendant, Plant, Plaque, Town, Tree, Wall } from "./props";

const ramp = (f: number, a: number, b: number) => Math.min(1, Math.max(0, (f - a) / (b - a)));

/* ------------------------------- textures ------------------------------- */
const useBrick = (rx: number, ry: number, base = "#A8552F") => {
  const t = useCanvasTexture(
    512,
    512,
    (ctx) => {
      const r = rng(61);
      ctx.fillStyle = "#D8C8B0";
      ctx.fillRect(0, 0, 512, 512);
      const bh = 32, bw = 96;
      for (let y = 0; y < 512 / bh; y++)
        for (let x = -1; x < 512 / bw + 1; x++) {
          ctx.fillStyle = shade(base, (r() - 0.5) * 0.22);
          ctx.fillRect(x * bw + (y % 2) * (bw / 2) + 3, y * bh + 3, bw - 6, bh - 6);
        }
    },
    [base],
  );
  return useRepeat(t, rx, ry);
};

const useClapboard = (rx: number, ry: number, base: string) => {
  const t = useCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        const g = ctx.createLinearGradient(0, y, 0, y + 32);
        g.addColorStop(0, shade(base, 0.08));
        g.addColorStop(0.85, shade(base, -0.06));
        g.addColorStop(1, shade(base, -0.3));
        ctx.fillStyle = g;
        ctx.fillRect(0, y, 256, 32);
      }
    },
    [base],
  );
  return useRepeat(t, rx, ry);
};

/** Stars-and-stripes flag (48 stars in 1914, drawn as a star field). */
const Flag: React.FC<{ p: V3; ry?: number; s?: number }> = ({ p, ry = 0, s = 1 }) => {
  const f = useCurrentFrame();
  const tex = useCanvasTexture(
    512,
    300,
    (ctx) => {
      for (let i = 0; i < 13; i++) {
        ctx.fillStyle = i % 2 ? "#F4F0E6" : "#B22234";
        ctx.fillRect(0, (i * 300) / 13, 512, 300 / 13 + 1);
      }
      ctx.fillStyle = "#3C3B6E";
      ctx.fillRect(0, 0, 220, (300 / 13) * 7);
      ctx.fillStyle = "#F4F0E6";
      for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) {
        ctx.beginPath();
        ctx.arc(14 + c * 27, 14 + r * 25, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [],
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(1.5, 0.88, 24, 6), []);
  useMemo(() => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + 0.75;
      pos.setZ(i, Math.sin(x * 4 - f * 0.18) * 0.06 * x);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, f]);
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh position={[0, -2.5, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 5.6, 8]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
      <mesh position={[0.77, -0.05, 0]} geometry={geo} castShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <sphereGeometry args={[0.08, 12, 8]} />
        <meshStandardMaterial {...BRASS} />
      </mesh>
    </group>
  );
};

const LampPost: React.FC<{ p: V3; lit?: boolean }> = ({ p, lit }) => (
  <group position={p}>
    <Box p={[0, 0.2, 0]} s={[0.3, 0.4, 0.3]} c="#1E2228" rough={0.5} metal={0.4} />
    <mesh position={[0, 1.8, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.07, 3.2, 10]} />
      <meshStandardMaterial color="#1E2228" roughness={0.5} metalness={0.4} />
    </mesh>
    <mesh position={[0, 3.55, 0]}>
      <sphereGeometry args={[0.22, 18, 12]} />
      <meshStandardMaterial color="#FFF2D8" emissive="#FFC878" emissiveIntensity={lit ? 2.6 : 0.3} />
    </mesh>
    {lit ? <pointLight position={[0, 3.4, 0.3]} color="#FFC07A" intensity={6} distance={9} decay={1.6} /> : null}
  </group>
);

const Awning: React.FC<{ p: V3; w: number; a?: string; b?: string }> = ({ p, w, a = "#C8402F", b = "#F2E6C8" }) => (
  <group position={p}>
    {Array.from({ length: Math.round(w / 0.3) }, (_, k) => (
      <mesh key={k} position={[-w / 2 + 0.15 + k * 0.3, 0, 0.45]} rotation={[0.55, 0, 0]} castShadow>
        <boxGeometry args={[0.3, 0.02, 1.0]} />
        <meshStandardMaterial color={k % 2 ? b : a} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

/** Storefront with false front, sign, windows. Faces +z. */
const Store: React.FC<{ p: V3; w: number; h: number; c: string; sign: string; signBg?: string; awning?: string; lit?: boolean }> = ({ p, w, h, c, sign, signBg = "#2B3A2E", awning, lit }) => {
  const clap = useClapboard(w / 2, h / 2, c);
  return (
    <group position={p}>
      <mesh position={[0, h / 2, -2]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 4]} />
        <meshStandardMaterial map={clap} roughness={0.9} />
      </mesh>
      <Box p={[0, h + 0.05, -0.02]} s={[w + 0.2, 0.18, 0.2]} c={shade(c, -0.3)} />
      <Plaque lines={[sign]} p={[0, h - 0.7, 0.03]} w={w * 0.78} h={0.6} bg={signBg} fg="#F2D27A" frame="#3A2414" />
      {[-w / 3.2, w / 3.2].map((x) => (
        <group key={x} position={[x, 1.5, 0.01]}>
          <mesh>
            <planeGeometry args={[1.3, 1.7]} />
            <meshStandardMaterial color={lit ? "#FFD08A" : "#46506A"} emissive={lit ? "#FFB060" : "#1A2030"} emissiveIntensity={lit ? 1.1 : 0.4} roughness={0.15} metalness={0.3} />
          </mesh>
          <Box p={[0, 0, 0.02]} s={[1.4, 0.06, 0.05]} c="#F4EEE2" cast={false} />
          <Box p={[0, 0, 0.02]} s={[0.06, 1.8, 0.05]} c="#F4EEE2" cast={false} />
        </group>
      ))}
      <Box p={[0, 1.15, 0.02]} s={[0.9, 2.3, 0.05]} c="#5A2E16" />
      {awning ? <Awning p={[0, 2.75, 0.05]} w={w * 0.9} a={awning} /> : null}
    </group>
  );
};

/* ------------------------------------------------------------------------ *
 *  POST OFFICE EXTERIOR — brick building, columns, flag, boardwalk, snow.   *
 *  Facade at z = 0 facing +z, door at x = 0. Street at z 3..9.              *
 * ------------------------------------------------------------------------ */
export const PostExterior: React.FC<{ dusk?: boolean; shadowAt?: V3; confetti?: boolean }> = ({ dusk, shadowAt = [0, 0, 2.5], confetti }) => {
  const brick = useBrick(5, 4);
  const walk = useSpeckle("#C9BFAE", ["#B4A994", "#DDD4C4"], 7, 10, 2, 5);
  const road = useSpeckle("#9A8A74", ["#8A7A64", "#B0A08A", "#F2F4F6"], 8, 14, 14);
  const snow = useSpeckle("#EEF3F7", ["#FFFFFF", "#D6E2EC"], 9, 30, 30);
  const W = 10, H = 7.2;
  return (
    <>
      {dusk ? (
        <>
          <Lights bg="#E8A07A" fog={["#C88A7A", 40, 160]} sun={2.2} keyPos={[-12, 4, 10]} keyColor="#FF9A5A" hemi={0.55} sky="#8A6AA8" ground="#3A2A30" shadowAt={shadowAt} shadowSize={8} />
          <Sky top="#2E3466" horizon="#FF9A62" glow="#FFD08A" glowX={0.2} clouds={0.5} cloudColor="#F08A6A" />
        </>
      ) : (
        <>
          <Lights bg="#BFD8EE" fog={["#CFE0EE", 50, 220]} sun={3.6} keyPos={[-10, 7, 12]} keyColor="#FFE2B8" hemi={0.95} sky="#BFD8FF" ground="#8A7A6A" shadowAt={shadowAt} shadowSize={8} />
          <Sky top="#3F7FD0" horizon="#DCEBF6" glow="#FFF6E0" glowX={0.2} clouds={0.45} cloudColor="#FFFFFF" />
        </>
      )}
      {/* ground: boardwalk, street, snow banks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 2.0]} receiveShadow>
        <planeGeometry args={[40, 3.6]} />
        <meshStandardMaterial map={walk} roughness={0.85} />
      </mesh>
      <Box p={[0, 0.06, 3.8]} s={[40, 0.12, 0.15]} c="#8A8478" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 9]} receiveShadow>
        <planeGeometry args={[60, 10.4]} />
        <meshStandardMaterial map={road} roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -20]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial map={snow} roughness={0.9} />
      </mesh>
      {[-9, -6.5, 6.5, 9].map((x, i) => (
        <mesh key={x} position={[x, 0.05, 4.2]} scale={[1.2, 0.25, 0.5]} receiveShadow castShadow>
          <sphereGeometry args={[1, 16, 8]} />
          <meshStandardMaterial color="#F4F7FA" roughness={0.85} />
        </mesh>
      ))}
      {/* the post office */}
      <mesh position={[0, H / 2, -3]} castShadow receiveShadow>
        <boxGeometry args={[W, H, 6]} />
        <meshStandardMaterial map={brick} roughness={0.9} />
      </mesh>
      <Box p={[0, H + 0.2, 0.1]} s={[W + 0.4, 0.4, 0.4]} c="#E8DCC6" rough={0.7} />
      <Box p={[0, H - 0.25, 0.08]} s={[W + 0.2, 0.18, 0.25]} c="#D8CAB0" rough={0.7} />
      <Box p={[0, 3.45, 0.08]} s={[W + 0.1, 0.2, 0.22]} c="#D8CAB0" rough={0.7} />
      <Plaque lines={["UNITED STATES POST OFFICE"]} p={[0, 4.1, 0.1]} w={6.2} h={0.6} bg="#1E2A22" fg="#E8B64A" frame={BRASS.color} glow={dusk ? 0.6 : 0.15} />
      {/* columns + door */}
      {[-1.25, 1.25].map((x) => (
        <group key={x} position={[x, 0, 0.45]}>
          <mesh position={[0, 1.75, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.22, 3.1, 20]} />
            <meshStandardMaterial color="#EFE6D4" roughness={0.6} />
          </mesh>
          <Box p={[0, 0.25, 0]} s={[0.55, 0.3, 0.55]} c="#E2D6C0" />
          <Box p={[0, 3.32, 0]} s={[0.55, 0.22, 0.55]} c="#E2D6C0" />
        </group>
      ))}
      <Box p={[0, 3.45, 0.45]} s={[3.2, 0.22, 0.7]} c="#E8DCC6" />
      <Box p={[0, 1.45, 0.02]} s={[1.7, 2.7, 0.08]} c="#4A2410" rough={0.5} />
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 1.75, 0.07]}>
          <planeGeometry args={[0.6, 1.7]} />
          <meshStandardMaterial color={dusk ? "#FFCC88" : "#E8C890"} emissive="#FFB060" emissiveIntensity={dusk ? 1.4 : 0.35} roughness={0.15} metalness={0.3} />
        </mesh>
      ))}
      {[0.12, 0.3].map((y, i) => (
        <Box key={y} p={[0, y / 2 + 0.06, 0.55 + i * 0.35]} s={[3.0 - i * 0.4, y, 0.4]} c="#D8CDB8" rough={0.7} />
      ))}
      {/* ground-floor windows with gold lettering */}
      {[-3.4, 3.4].map((x) => (
        <group key={x} position={[x, 1.85, 0.02]}>
          <Box p={[0, 0, 0]} s={[2.3, 2.5, 0.08]} c="#5A2E16" rough={0.5} />
          <mesh position={[0, 0, 0.05]}>
            <planeGeometry args={[2.05, 2.25]} />
            <meshStandardMaterial color={dusk ? "#FFC880" : "#5A6880"} emissive={dusk ? "#FFA850" : "#20283A"} emissiveIntensity={dusk ? 1.2 : 0.5} roughness={0.1} metalness={0.4} />
          </mesh>
          <Box p={[0, 0, 0.07]} s={[0.06, 2.25, 0.04]} c="#5A2E16" cast={false} />
          <GlassText lines={x < 0 ? ["U.S. MAIL"] : ["PARCEL POST"]} p={[0, 0.35, 0.09]} w={1.9} h={0.4} color="#F2C04A" />
          <Box p={[0, -1.3, 0.12]} s={[2.4, 0.12, 0.3]} c="#E2D6C0" />
        </group>
      ))}
      {/* upper windows */}
      {[-3.6, -1.2, 1.2, 3.6].map((x) => (
        <group key={x} position={[x, 5.3, 0.02]}>
          <Box p={[0, 0, 0]} s={[1.1, 1.6, 0.06]} c="#E8DCC6" />
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[0.9, 1.4]} />
            <meshStandardMaterial color={dusk ? "#FFD08A" : "#5A6880"} emissive={dusk ? "#FFB060" : "#1A2030"} emissiveIntensity={dusk ? 1.0 : 0.4} roughness={0.1} metalness={0.4} />
          </mesh>
          <Box p={[0, 0, 0.06]} s={[0.9, 0.05, 0.03]} c="#F4EEE2" cast={false} />
        </group>
      ))}
      <Flag p={[4.2, H + 2.6, 0.2]} ry={-0.25} />
      {/* snow on the roof edge */}
      <Box p={[0, H + 0.45, -0.2]} s={[W + 0.5, 0.12, 0.8]} c="#F4F7FA" cast={false} />
      {/* neighbours */}
      <Store p={[-9.4, 0, -0.5]} w={8} h={5.4} c="#C8B48A" sign="GENERAL STORE" awning="#2E6E5A" lit={dusk} />
      <Store p={[9.6, 0, -0.5]} w={8.4} h={5.0} c="#9AB0B8" sign="DRY GOODS" signBg="#5A2A22" awning="#C8402F" lit={dusk} />
      <LampPost p={[-5.6, 0.12, 3.4]} lit={dusk} />
      <LampPost p={[5.6, 0.12, 3.4]} lit={dusk} />
      <Bench p={[-3.4, 0.12, 1.2]} ry={0} len={1.6} />
      <Plant p={[-1.9, 0.12, 0.9]} s={1.0} />
      <Plant p={[1.9, 0.12, 0.9]} s={1.0} />
      <MotorCar p={[6.5, 0, 6.2]} ry={Math.PI} c="#1E2430" />
      {/* the far side of the street + mountains */}
      <Town p={[0, 0, 18]} ry={Math.PI} snow seed={11} />
      <Mountains p={[0, 0, -90]} />
      <Mountains p={[0, 0, 120]} ry={Math.PI} />
      {[-15, 15].map((x) => (
        <Tree key={x} p={[x, 0, -1]} s={1.3} snow bare />
      ))}
      {confetti ? <Confetti count={220} area={[9, 6, 4]} center={[0, 3.2, 2.5]} envelopes={false} /> : null}
      {confetti ? <Confetti count={40} area={[9, 6, 4]} center={[0.3, 3.2, 2.5]} envelopes size={0.08} /> : null}
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  STUDIO — warm beige cyclorama with glossy tiles (explainer inserts).     *
 * ------------------------------------------------------------------------ */
export const Studio: React.FC<{ children?: React.ReactNode; shadowAt?: V3 }> = ({ children, shadowAt = [0, 0, -1] }) => {
  const tiles = useMarble(5, 5, "#EAD7B4", "#C9A877");
  return (
    <>
      <Lights bg="#EAD3AE" fog={["#E8D0A8", 12, 40]} sun={3.2} keyPos={[-4, 7, 6]} keyColor="#FFE6C2" hemi={0.95} sky="#FFF0DA" ground="#B8946A" shadowAt={shadowAt} shadowSize={5} />
      <GlossFloor w={20} d={14} position={[0, 0, -2]} map={tiles} gloss={0.2} roughness={0.35} />
      {/* curved backdrop */}
      <mesh position={[0, 0, -2]} rotation={[0, 0, 0]} receiveShadow>
        <cylinderGeometry args={[7, 7, 14, 48, 1, true, Math.PI * 0.6, Math.PI * 0.8]} />
        <meshStandardMaterial color="#E9D2A8" roughness={0.95} side={THREE.BackSide} />
      </mesh>
      <pointLight position={[3, 3, 2]} color="#FFD2A0" intensity={2} distance={12} decay={1.4} />
      {children}
    </>
  );
};

/** Tabletop diorama: Grangeville — snowy mountains — Lewiston, with the rail line. */
export const Diorama: React.FC<{ p?: V3; s?: number; train?: number }> = ({ p = [0, 0, -1], s = 1, train = 0 }) => {
  const snow = useSpeckle("#EEF3F6", ["#FFFFFF", "#D6E2EC", "#B8C8D8"], 21, 3, 3);
  const route = useMemo(() => new THREE.CatmullRomCurve3([new THREE.Vector3(-1.6, 0.06, 0.5), new THREE.Vector3(-0.9, 0.08, 0.15), new THREE.Vector3(-0.3, 0.1, 0.45), new THREE.Vector3(0.3, 0.08, 0.05), new THREE.Vector3(0.9, 0.06, 0.4), new THREE.Vector3(1.6, 0.05, 0.1)]), []);
  const tube = useMemo(() => new THREE.TubeGeometry(route, 80, 0.02, 6, false), [route]);
  const tp = route.getPointAt(Math.min(0.999, train));
  const tt = route.getTangentAt(Math.min(0.999, train));
  const peaks = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: 11 }, (_, i) => [-1.0 + i * 0.2 + (r() - 0.5) * 0.1, -0.35 - r() * 0.35, 0.25 + r() * 0.3] as const);
  }, []);
  return (
    <group position={p} scale={s}>
      <Box p={[0, -0.12, 0]} s={[3.8, 0.24, 1.9]} c="#7A4A2A" rough={0.6} />
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[3.7, 1.8]} />
        <meshStandardMaterial map={snow} roughness={0.9} />
      </mesh>
      {peaks.map(([x, z, h], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, h / 2, 0]} castShadow>
            <coneGeometry args={[0.26, h, 7]} />
            <meshStandardMaterial color="#6E7E96" roughness={0.95} flatShading />
          </mesh>
          <mesh position={[0, h * 0.8, 0]}>
            <coneGeometry args={[0.105, h * 0.4, 7]} />
            <meshStandardMaterial color="#F4F7FA" roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
      {[[-1.1, 0.6], [-1.2, -0.6], [1.0, -0.65], [0.6, -0.7]].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]} scale={0.18}>
          <Pine position={[0, 0, 0]} s={0.6} />
        </group>
      ))}
      <mesh geometry={tube} castShadow>
        <meshStandardMaterial color="#5A3A22" roughness={0.7} />
      </mesh>
      {/* towns */}
      {([[-1.55, 0.35, "GRANGEVILLE"], [1.55, 0.0, "LEWISTON"]] as const).map(([x, z, n]) => (
        <group key={n} position={[x, 0, z]}>
          {[0, 1, 2, 3].map((k) => (
            <House key={k} p={[(k % 2) * 0.22 - 0.11, 0, Math.floor(k / 2) * 0.22 - 0.11]} w={0.16} d={0.14} h={0.11} c={["#E8D8B0", "#D9E4E8", "#E6C9A8", "#C8D8C0"][k]} snow seed={k} />
          ))}
          <Plaque lines={[n]} p={[0, 0.42, -0.1]} w={0.62} h={0.13} bg="#1F2A3A" fg="#F4ECD8" size={120} />
        </group>
      ))}
      {/* little train on the line */}
      <group position={[tp.x, tp.y + 0.04, tp.z]} rotation={[0, Math.atan2(-tt.z, tt.x), 0]}>
        <Box p={[0, 0, 0]} s={[0.14, 0.06, 0.06]} c="#1A1A1E" metal={0.4} rough={0.4} />
        <Box p={[-0.11, 0, 0]} s={[0.08, 0.06, 0.06]} c="#2E5A3A" />
        <mesh position={[0.05, 0.05, 0]}>
          <cylinderGeometry args={[0.012, 0.015, 0.04, 8]} />
          <meshStandardMaterial color="#1A1A1E" />
        </mesh>
      </group>
      <Plaque lines={["73 MILES"]} p={[0, 0.82, -0.2]} w={0.9} h={0.24} bg="#7A2E22" fg="#FFE8B8" frame={BRASS.color} size={140} glow={0.3} />
    </group>
  );
};

/** A giant train ticket card on a stand. */
export const BigTicket: React.FC<{ p: V3; ry?: number; s?: number; stamp?: number }> = ({ p, ry = 0, s = 1, stamp = 0 }) => {
  const tex = useCanvasTexture(
    1024,
    480,
    (ctx) => {
      ctx.fillStyle = "#F2E2B8";
      ctx.fillRect(0, 0, 1024, 480);
      ctx.strokeStyle = "#7A2E22";
      ctx.lineWidth = 12;
      ctx.strokeRect(20, 20, 984, 440);
      ctx.setLineDash([14, 12]);
      ctx.beginPath();
      ctx.moveTo(760, 30);
      ctx.lineTo(760, 450);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#2B1E1A";
      ctx.textAlign = "center";
      ctx.font = `64px ${FONT}`;
      ctx.fillText("CAMAS PRAIRIE R.R.", 390, 110);
      ctx.font = `48px ${FONT}`;
      ctx.fillText("GRANGEVILLE  →  LEWISTON", 390, 200);
      ctx.font = `110px ${FONT}`;
      ctx.fillText("ONE FARE", 390, 340);
      ctx.font = `60px ${FONT}`;
      ctx.fillText("ADMIT", 890, 200);
      ctx.fillText("ONE", 890, 280);
    },
    [],
  );
  const stampT = useText(["TOO MUCH!"], 512, 160, null, "#C0302A", 100, { border: "#C0302A" });
  return (
    <group position={p} rotation={[0, ry, 0]} scale={s}>
      <mesh castShadow>
        <boxGeometry args={[2.1, 1.0, 0.03]} />
        <meshStandardMaterial color="#F2E2B8" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={[2.1, 1.0]} />
        <meshStandardMaterial map={tex} roughness={0.8} emissive="#FFFFFF" emissiveMap={tex} emissiveIntensity={0.12} />
      </mesh>
      {stamp > 0 ? (
        <mesh position={[-0.15, -0.1, 0.03]} rotation={[0, 0, -0.18]} scale={0.7 + 0.3 * (1 - stamp) + 0.3}>
          <planeGeometry args={[1.3, 0.4]} />
          <meshBasicMaterial map={stampT} transparent opacity={Math.min(1, stamp * 2)} toneMapped={false} />
        </mesh>
      ) : null}
      <Box p={[0, -0.75, -0.1]} s={[0.08, 0.6, 0.08]} c={BRASS.color} metal={0.8} rough={0.3} />
      <Box p={[0, -1.05, -0.1]} s={[0.6, 0.05, 0.4]} c={BRASS.color} metal={0.8} rough={0.3} />
    </group>
  );
};

/* ------------------------------------------------------------------------ *
 *  BLUEPRINT ROOM — glowing grid (the X-ray / rules explainer).            *
 * ------------------------------------------------------------------------ */
const useGrid = (rx: number, ry: number) => {
  const t = useCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#0E2A6E";
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(120,200,255,0.9)";
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, 256, 256);
      ctx.strokeStyle = "rgba(120,200,255,0.25)";
      ctx.lineWidth = 1;
      for (let k = 1; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 64, 0);
        ctx.lineTo(k * 64, 256);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, k * 64);
        ctx.lineTo(256, k * 64);
        ctx.stroke();
      }
    },
    [],
  );
  return useRepeat(t, rx, ry);
};

export const Blueprint: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const g1 = useGrid(10, 7);
  const g2 = useGrid(10, 5);
  return (
    <>
      <Lights bg="#0A1E52" fog={["#0A1E52", 8, 22]} sun={1.4} keyPos={[2, 6, 5]} keyColor="#BFE2FF" hemi={1.1} sky="#8FC8FF" ground="#0A1E52" shadowAt={[0, 0, -1]} shadowSize={4} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[20, 14]} />
        <meshStandardMaterial map={g1} emissive="#FFFFFF" emissiveMap={g1} emissiveIntensity={0.55} roughness={0.4} />
      </mesh>
      <mesh position={[0, 5, -4]} receiveShadow>
        <planeGeometry args={[20, 10]} />
        <meshStandardMaterial map={g2} emissive="#FFFFFF" emissiveMap={g2} emissiveIntensity={0.55} roughness={0.6} />
      </mesh>
      <pointLight position={[0, 2.5, 1.5]} color="#9AD0FF" intensity={2.2} distance={8} decay={1.3} />
      {children}
    </>
  );
};

/** Hologram parcels on a scale with a 50 LB limit line. */
export const HoloLimit: React.FC<{ p?: V3; fill?: number }> = ({ p = [0.9, 0, -1.6], fill = 1 }) => {
  const lbl = useText(["50 LB LIMIT"], 512, 128, null, "#FF6A5A", 90);
  const n = Math.round(fill * 6);
  return (
    <group position={p}>
      <Box p={[0, 0.1, 0]} s={[1.2, 0.2, 0.9]} c="#4FA8FF" rough={0.3} emissive="#2E7AE0" ei={0.8} />
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[((i % 2) - 0.5) * 0.5, 0.42 + Math.floor(i / 2) * 0.44, 0]} castShadow>
          <boxGeometry args={[0.46, 0.4, 0.5]} />
          <meshStandardMaterial color="#8FD0FF" transparent opacity={0.55} emissive="#4FA8FF" emissiveIntensity={0.9} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, 1.55, 0.3]}>
        <boxGeometry args={[1.8, 0.03, 0.03]} />
        <meshBasicMaterial color="#FF5A4A" toneMapped={false} />
      </mesh>
      <mesh position={[0, 1.75, 0.3]}>
        <planeGeometry args={[1.3, 0.32]} />
        <meshBasicMaterial map={lbl} transparent toneMapped={false} />
      </mesh>
    </group>
  );
};

/** The giant 1913 parcel-post rulebook, floating open. */
export const RuleBook: React.FC<{ p?: V3; reveal?: number; s?: number }> = ({ p = [0.75, 1.45, -1.8], reveal = 1, s: sc = 1 }) => {
  const page = useCanvasTexture(
    1024,
    720,
    (ctx) => {
      ctx.fillStyle = "#F4ECD6";
      ctx.fillRect(0, 0, 1024, 720);
      ctx.fillStyle = "#C9B890";
      ctx.fillRect(506, 0, 12, 720);
      ctx.fillStyle = "#2B1E1A";
      ctx.textAlign = "center";
      ctx.font = `46px ${FONT}`;
      ctx.fillText("PARCEL POST RULES", 256, 70);
      ctx.fillText("1913", 768, 70);
      ctx.textAlign = "left";
      ctx.font = `44px ${FONT}`;
      const L = ["BOOKS", "EGGS", "TOOLS", "BUTTER", "SEEDS"];
      const R = ["CLOTHES", "PLANTS", "MEDICINE", "CANDY"];
      const show = Math.round(reveal * (L.length + R.length + 1));
      L.forEach((t, i) => {
        if (i < show) {
          ctx.fillStyle = "#2E7A3A";
          ctx.fillText("✓", 60, 160 + i * 100);
          ctx.fillStyle = "#2B1E1A";
          ctx.fillText(t, 120, 160 + i * 100);
        }
      });
      R.forEach((t, i) => {
        if (i + L.length < show) {
          ctx.fillStyle = "#2E7A3A";
          ctx.fillText("✓", 570, 160 + i * 100);
          ctx.fillStyle = "#2B1E1A";
          ctx.fillText(t, 630, 160 + i * 100);
        }
      });
      if (show > L.length + R.length) {
        ctx.fillStyle = "#C0302A";
        ctx.fillText("CHILDREN ... ?", 570, 160 + R.length * 100);
      }
    },
    [Math.round(reveal * 10)],
  );
  return (
    <group position={p} rotation={[-0.22, -0.08, 0]} scale={sc}>
      {/* covers sit flat behind the pages so nothing hides the text */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.6, 0, -0.06]} castShadow>
          <boxGeometry args={[1.24, 1.64, 0.06]} />
          <meshStandardMaterial color="#7A1E22" roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.0]}>
        <planeGeometry args={[2.2, 1.5]} />
        <meshStandardMaterial map={page} roughness={0.8} emissive="#FFFFFF" emissiveMap={page} emissiveIntensity={0.35} />
      </mesh>
      <pointLight position={[0, 0.4, 1]} color="#BFE6FF" intensity={1.6} distance={4} />
    </group>
  );
};

/* ------------------------------------------------------------------------ *
 *  RAILWAY — steam train on a trestle across a snowy canyon, morning sun.   *
 * ------------------------------------------------------------------------ */
const Steam: React.FC<{ p: V3; count?: number }> = ({ p, count = 14 }) => {
  const f = useCurrentFrame();
  return (
    <group position={p}>
      {Array.from({ length: count }, (_, i) => {
        const t = ((f * 0.02 + i / count) % 1 + 1) % 1;
        return (
          <mesh key={i} position={[-t * 3.2, t * 2.4, Math.sin(i * 2.1) * 0.2 * t]} scale={0.25 + t * 0.9}>
            <sphereGeometry args={[0.5, 12, 10]} />
            <meshStandardMaterial color="#F4F2EE" transparent opacity={0.85 * (1 - t)} roughness={1} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

const Wheel: React.FC<{ p: V3; r: number; spin: number; c?: string }> = ({ p, r, spin, c = "#B8342E" }) => (
  <group position={p} rotation={[0, 0, -spin]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[r, r, 0.12, 20]} />
      <meshStandardMaterial color={c} roughness={0.5} metalness={0.3} />
    </mesh>
    <Box p={[0, 0, 0.07]} s={[r * 1.9, 0.06, 0.02]} c="#2B2420" cast={false} />
  </group>
);

/** Locomotive + tender + mail car + coach, facing +x. Rail top at y = 0. */
export const Train: React.FC<{ p: V3; ry?: number; spin?: number; mailText?: boolean }> = ({ p, ry = 0, spin = 0, mailText = true }) => {
  const mail = useText(["RAILWAY POST OFFICE"], 1024, 128, null, "#E8C46A", 92);
  const usm = useText(["U.S. MAIL"], 512, 128, null, "#E8C46A", 96);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* locomotive */}
      <group position={[0, 0, 0]}>
        <mesh position={[0.6, 1.35, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.62, 0.62, 3.4, 24]} />
          <meshStandardMaterial color="#1E1E24" roughness={0.35} metalness={0.5} />
        </mesh>
        {[-0.3, 0.6, 1.5].map((x) => (
          <mesh key={x} position={[x, 1.36, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.635, 0.635, 0.06, 24]} />
            <meshStandardMaterial {...BRASS} />
          </mesh>
        ))}
        <mesh position={[1.9, 2.25, 0]} castShadow>
          <cylinderGeometry args={[0.26, 0.18, 0.75, 16]} />
          <meshStandardMaterial color="#1E1E24" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0.6, 2.05, 0]}>
          <sphereGeometry args={[0.24, 16, 10]} />
          <meshStandardMaterial {...BRASS} />
        </mesh>
        <mesh position={[2.35, 1.35, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.55, 0.62, 0.1, 24]} />
          <meshStandardMaterial color="#2B2B32" metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[2.42, 1.95, 0]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshStandardMaterial color="#FFF2C8" emissive="#FFD890" emissiveIntensity={1.8} />
        </mesh>
        {/* cowcatcher */}
        <mesh position={[2.65, 0.45, 0]} rotation={[0, 0, -0.7]} castShadow>
          <boxGeometry args={[0.7, 0.08, 1.2]} />
          <meshStandardMaterial color="#B8342E" roughness={0.5} />
        </mesh>
        {/* cab */}
        <Box p={[-1.55, 1.75, 0]} s={[1.3, 1.6, 1.5]} c="#2E2A30" rough={0.4} metal={0.3} />
        <Box p={[-1.55, 2.62, 0]} s={[1.5, 0.12, 1.7]} c="#1A1A1E" />
        {[-0.75, 0.75].map((z) => (
          <mesh key={z} position={[-1.55, 2.0, z * 1.01]}>
            <planeGeometry args={[0.6, 0.5]} />
            <meshStandardMaterial color="#FFD08A" emissive="#FFB060" emissiveIntensity={0.8} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <Box p={[0.3, 0.55, 0]} s={[4.2, 0.35, 1.1]} c="#1A1A1E" />
        {[-0.6, 0.5, 1.6].map((x) => [-0.62, 0.62].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.55, z]} r={0.52} spin={spin} />))}
        {[2.3, -1.6].map((x) => [-0.62, 0.62].map((z) => <Wheel key={`s${x}${z}`} p={[x, 0.3, z]} r={0.28} spin={spin * 1.8} />))}
        <Steam p={[1.9, 2.7, 0]} />
      </group>
      {/* tender */}
      <group position={[-3.3, 0, 0]}>
        <Box p={[0, 1.2, 0]} s={[2.0, 1.4, 1.5]} c="#1E1E24" rough={0.4} metal={0.3} />
        <Box p={[0, 1.95, 0]} s={[1.8, 0.15, 1.3]} c="#2A2420" />
        {[-0.6, 0.6].map((x) => [-0.62, 0.62].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.35, z]} r={0.32} spin={spin * 1.6} c="#1A1A1E" />))}
      </group>
      {/* mail car */}
      <group position={[-7.6, 0, 0]}>
        <Box p={[0, 1.55, 0]} s={[6.0, 2.1, 1.8]} c="#2E4A3A" rough={0.6} />
        <Box p={[0, 2.68, 0]} s={[6.2, 0.18, 2.0]} c="#1A1A1E" />
        {mailText ? (
          <>
            <mesh position={[0, 2.25, 0.905]}>
              <planeGeometry args={[4.6, 0.5]} />
              <meshBasicMaterial map={mail} transparent toneMapped={false} />
            </mesh>
            <mesh position={[0, 1.3, 0.905]}>
              <planeGeometry args={[1.8, 0.45]} />
              <meshBasicMaterial map={usm} transparent toneMapped={false} />
            </mesh>
          </>
        ) : null}
        <Box p={[1.8, 1.4, 0.91]} s={[1.0, 1.5, 0.02]} c="#24382C" />
        {[-2.3, -1.4, 2.6].map((x) => (
          <mesh key={x} position={[x, 2.0, 0.905]}>
            <planeGeometry args={[0.5, 0.45]} />
            <meshStandardMaterial color="#FFD08A" emissive="#FFB060" emissiveIntensity={0.9} />
          </mesh>
        ))}
        <Box p={[0, 0.4, 0]} s={[5.6, 0.25, 1.2]} c="#1A1A1E" />
        {[-2.2, -1.5, 1.5, 2.2].map((x) => [-0.62, 0.62].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.32, z]} r={0.3} spin={spin * 1.7} c="#1A1A1E" />))}
      </group>
      {/* coach */}
      <group position={[-14.0, 0, 0]}>
        <Box p={[0, 1.55, 0]} s={[6.0, 2.1, 1.8]} c="#7A2E22" rough={0.6} />
        <Box p={[0, 2.68, 0]} s={[6.2, 0.18, 2.0]} c="#1A1A1E" />
        {[-2.2, -1.2, -0.2, 0.8, 1.8].map((x) => (
          <mesh key={x} position={[x, 1.85, 0.905]}>
            <planeGeometry args={[0.6, 0.6]} />
            <meshStandardMaterial color="#FFD08A" emissive="#FFB060" emissiveIntensity={0.9} />
          </mesh>
        ))}
        <Box p={[0, 0.4, 0]} s={[5.6, 0.25, 1.2]} c="#1A1A1E" />
        {[-2.2, -1.5, 1.5, 2.2].map((x) => [-0.62, 0.62].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.32, z]} r={0.3} spin={spin * 1.7} c="#1A1A1E" />))}
      </group>
    </group>
  );
};

/** Wooden trestle over a frozen creek, pines, snowy hills, the moving train. */
export const Trestle: React.FC<{ speed?: number }> = ({ speed = 0.09 }) => {
  const f = useCurrentFrame();
  const snow = useSpeckle("#EEF3F7", ["#FFFFFF", "#D6E2EC", "#C2D2E2"], 31, 40, 40);
  const x = -6 + f * speed;
  const Y = 6; // deck height
  const bents = useMemo(() => Array.from({ length: 13 }, (_, i) => -30 + i * 5), []);
  const pines = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 70 }, () => {
      const px = (r() - 0.5) * 120, pz = -10 - r() * 60;
      return [px, pz, 1.2 + r() * 1.6] as const;
    }).concat(Array.from({ length: 14 }, () => [(r() - 0.5) * 60, 8 + r() * 10, 1 + r()] as const));
  }, []);
  return (
    <>
      <Lights bg="#D8E6F2" fog={["#DCE6EE", 30, 170]} sun={3.6} keyPos={[14, 9, 10]} keyColor="#FFD8A8" hemi={0.9} sky="#CFE2FF" ground="#8C96A8" shadowAt={[x - 6, Y, 0]} shadowSize={14} />
      <Sky top="#4F86C8" horizon="#F2E6D8" glow="#FFE8C0" glowX={0.65} clouds={0.4} cloudColor="#FFFFFF" />
      {/* valley floor + hills */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -20]} receiveShadow>
        <planeGeometry args={[260, 200]} />
        <meshStandardMaterial map={snow} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[260, 4]} />
        <meshPhysicalMaterial color="#A8CCE0" roughness={0.08} clearcoat={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 40, 0, -2]} scale={[18, 7, 16]} castShadow receiveShadow>
          <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#E8EEF4" roughness={0.9} flatShading />
        </mesh>
      ))}
      <Mountains p={[0, 0, -110]} count={10} />
      {pines.map(([px, pz, s], i) => (
        <Pine key={i} position={[px, 0, pz]} s={s} />
      ))}
      {/* trestle */}
      {bents.map((bx) => (
        <group key={bx} position={[bx, 0, 0]}>
          {[-0.9, 0.9].map((z) => (
            <mesh key={z} position={[0, Y / 2, z]} rotation={[z > 0 ? -0.08 : 0.08, 0, 0]} castShadow>
              <boxGeometry args={[0.22, Y, 0.22]} />
              <meshStandardMaterial color="#6B4A30" roughness={0.9} />
            </mesh>
          ))}
          {[1.5, 3.2, 4.8].map((y) => (
            <Box key={y} p={[0, y, 0]} s={[0.16, 0.16, 2.1]} c="#5A3E28" />
          ))}
          <mesh position={[0, Y / 2, 0]} rotation={[0.62, 0, 0]} castShadow>
            <boxGeometry args={[0.12, Y * 1.1, 0.12]} />
            <meshStandardMaterial color="#5A3E28" roughness={0.9} />
          </mesh>
        </group>
      ))}
      <Box p={[0, Y - 0.1, 0]} s={[64, 0.25, 2.0]} c="#5A3E28" />
      {[-0.55, 0.55].map((z) => (
        <Box key={z} p={[0, Y + 0.06, z]} s={[64, 0.08, 0.08]} c="#8A8A92" metal={0.7} rough={0.3} />
      ))}
      <Train p={[x, Y + 0.1, 0]} spin={f * 0.25} />
      <Snow count={250} area={[60, 20, 30]} center={[x, 8, 0]} speed={0.006} size={0.09} />
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  MAIL CAR INTERIOR — pigeonholes, sacks, swinging lanterns, open door.   *
 *  Car along x (-4..4), width z (-1.4..1.4). Door on +z side at x = 1.     *
 * ------------------------------------------------------------------------ */
const Sack: React.FC<{ p: V3; r?: V3; s?: number; label?: boolean }> = ({ p, r = [0, 0, 0], s = 1, label = true }) => {
  const usm = useText(["U.S. MAIL"], 256, 96, null, "#3A2A1E", 64);
  return (
    <group position={p} rotation={r} scale={s}>
      <mesh scale={[0.42, 0.5, 0.34]} castShadow receiveShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#C9B48A" roughness={1} />
      </mesh>
      <mesh position={[0, 0.5, 0]} scale={[0.12, 0.14, 0.12]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#B8A078" roughness={1} />
      </mesh>
      {label ? (
        <mesh position={[0, 0, 0.335]}>
          <planeGeometry args={[0.42, 0.16]} />
          <meshStandardMaterial map={usm} transparent roughness={1} />
        </mesh>
      ) : null}
    </group>
  );
};

export const MailCar: React.FC<{ shadowAt?: V3; rock?: boolean }> = ({ shadowAt = [0.5, 0, 0], rock = true }) => {
  const f = useCurrentFrame();
  const floor = usePlanks("#8A6040", "#3E2614", 8, [4, 1.5]);
  const wallT = usePanels(4, 1, "#5A3A22");
  const cubby = useCanvasTexture(
    256,
    256,
    (ctx) => {
      const r = rng(5);
      ctx.fillStyle = "#3A2414";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "#1E120A";
      ctx.fillRect(12, 12, 232, 232);
      const n = Math.floor(r() * 4) + 1;
      for (let k = 0; k < n; k++) {
        ctx.fillStyle = ["#B8AE98", "#A89C84", "#9EA6AE", "#B0A08C"][k % 4];
        ctx.fillRect(28 + k * 10, 120 - k * 18, 180, 110);
      }
    },
    [],
  );
  const cub = useMemo(() => {
    const c = cubby.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.repeat.set(14, 6);
    c.needsUpdate = true;
    return c;
  }, [cubby]);
  const sway = rock ? Math.sin(f * 0.12) * 0.008 : 0;
  const passX = (f * 0.25) % 12;
  return (
    <>
      <Lights bg="#2A1E14" fog={["#2E2016", 6, 16]} sun={5.5} keyPos={[3, 3.2, 8]} keyColor="#FFD6A0" hemi={0.45} sky="#E8D8C0" ground="#2A1A10" shadowAt={shadowAt} shadowSize={4.5} />
      <group rotation={[sway, 0, sway * 0.6]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[9, 2.8]} />
          <meshStandardMaterial map={floor} roughness={0.7} />
        </mesh>
        {/* back wall: pigeonholes */}
        <mesh position={[0, 1.5, -1.4]} receiveShadow>
          <planeGeometry args={[9, 3]} />
          <meshStandardMaterial map={wallT} roughness={0.8} />
        </mesh>
        <Box p={[-0.4, 1.75, -1.32]} s={[5.6, 2.3, 0.16]} c="#4A2A16" />
        <mesh position={[-0.4, 1.75, -1.235]}>
          <planeGeometry args={[5.4, 2.1]} />
          <meshStandardMaterial map={cub} roughness={0.8} />
        </mesh>
        <Box p={[-0.4, 0.95, -1.05]} s={[5.6, 0.06, 0.6]} c="#6B4428" />
        {/* front wall (+z) with the open sliding door */}
        <Wall p={[0, 0, 1.4]} ry={Math.PI} len={9} h={3} t={0.12} wins={[{ c: -1.0, w: 1.6, y0: 0.02, y1: 2.4 }]} plaster="#6B4428" wood="#5A3A22" rail={1.0} outside="#2E4A3A" />
        {/* end walls */}
        {[-4.5, 4.5].map((x) => (
          <mesh key={x} position={[x, 1.5, 0]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} receiveShadow>
            <planeGeometry args={[2.8, 3]} />
            <meshStandardMaterial map={wallT} roughness={0.8} />
          </mesh>
        ))}
        {/* curved roof */}
        <mesh position={[0, 2.7, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[1.5, 1.5, 9, 24, 1, true, Math.PI * 0.18, Math.PI * 0.64]} />
          <meshStandardMaterial color="#C8A878" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {[-3, -1, 1, 3].map((x) => (
          <Box key={x} p={[x, 2.95, 0]} s={[0.08, 0.08, 2.6]} c="#5A3A22" />
        ))}
        {/* hanging lanterns */}
        {[-2.6, 1.8].map((x, i) => {
          const a = Math.sin(f * 0.12 + i) * 0.12;
          return (
            <group key={x} position={[x, 2.9, 0]} rotation={[a, 0, a * 0.5]}>
              <mesh position={[0, -0.25, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.5, 4]} />
                <meshStandardMaterial color="#222" />
              </mesh>
              <mesh position={[0, -0.6, 0]}>
                <cylinderGeometry args={[0.1, 0.12, 0.25, 10]} />
                <meshStandardMaterial color="#FFE2A8" emissive="#FFC070" emissiveIntensity={2.2} transparent opacity={0.9} />
              </mesh>
              <mesh position={[0, -0.45, 0]}>
                <coneGeometry args={[0.13, 0.1, 10]} />
                <meshStandardMaterial color="#2A2A2E" metalness={0.5} />
              </mesh>
              <pointLight position={[0, -0.6, 0]} color="#FFB868" intensity={2.2} distance={5} decay={1.4} />
            </group>
          );
        })}
        {/* mail sacks */}
        <Sack p={[2.2, 0.48, -0.7]} r={[0, 0.3, 0.1]} />
        <Sack p={[2.85, 0.48, -0.5]} r={[0, -0.4, -0.15]} />
        <Sack p={[2.5, 0.48, 0.2]} r={[0, 0.8, 0.05]} />
        <Sack p={[2.6, 1.05, -0.35]} r={[0.2, 0.1, 1.3]} s={0.9} />
        <Sack p={[3.4, 0.48, 0.4]} r={[0, 1.2, 0]} />
        <Sack p={[-3.6, 0.48, 0.6]} r={[0, 0.4, 0]} />
        <Sack p={[-3.2, 0.42, 0.1]} r={[0.1, -0.5, 1.4]} s={0.9} label={false} />
        {/* the outside sliding past */}
        <group position={[-1.0, 0, 6]}>
          {[-8, -4, 0, 4, 8].map((k) => (
            <Pine key={k} position={[k - passX + 6, -1.2, 3 + (k % 3)]} s={1.5} />
          ))}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 4]}>
            <planeGeometry args={[60, 20]} />
            <meshStandardMaterial color="#EEF3F7" roughness={0.9} />
          </mesh>
          <Mountains p={[0, -1.2, 70]} ry={Math.PI} />
        </group>
        <Beam from={[-1.0, 1.4, 1.6]} dir={[-3, -3.2, -8]} len={4} w={1.4} h={2.2} opacity={0.14} />
      </group>
      <Sky top="#5A8AC8" horizon="#F2E6D8" glow="#FFE8C0" glowX={0.3} clouds={0.4} />
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  GRANDMA'S PORCH, Lewiston — sunset, railing, rocking chair, river.       *
 *  House wall at z = -1.6 facing +z; porch floor z -1.6..1.6.               *
 * ------------------------------------------------------------------------ */
export const Porch: React.FC<{ shadowAt?: V3 }> = ({ shadowAt = [0, 0.3, 0] }) => {
  const f = useCurrentFrame();
  const deck = usePlanks("#9A6A40", "#4A2E18", 10, [3, 2]);
  const clap = useClapboard(4, 2, "#E8DCC4");
  const rock = Math.sin(f * 0.08) * 0.12;
  const Yd = 0.4; // porch deck height
  return (
    <>
      <Lights bg="#F0A070" fog={["#E89A78", 25, 140]} sun={4.2} keyPos={[-10, 3.2, 6]} keyColor="#FF9A50" hemi={0.6} sky="#B88AC8" ground="#4A2A2A" shadowAt={shadowAt} shadowSize={5} />
      <Sky top="#3A3A7A" horizon="#FF9A5A" glow="#FFE0A0" glowX={0.12} clouds={0.55} cloudColor="#F49A72" />
      {/* matte boards: no mirror reflection on the porch */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, Yd + 0.003, 0]} receiveShadow>
        <planeGeometry args={[8, 3.4]} />
        <meshStandardMaterial map={deck} roughness={0.75} />
      </mesh>
      <Box p={[0, Yd / 2, 0]} s={[8, Yd, 3.4]} c="#6B4428" />
      {/* steps */}
      {[0, 1].map((i) => (
        <Box key={i} p={[1.6, Yd - 0.14 - i * 0.14, 1.95 + i * 0.3]} s={[1.4, 0.12, 0.32]} c="#8A5E38" />
      ))}
      {/* house wall + door + window */}
      <mesh position={[0, Yd + 1.8, -1.75]} castShadow receiveShadow>
        <boxGeometry args={[8, 3.6, 0.2]} />
        <meshStandardMaterial map={clap} roughness={0.9} />
      </mesh>
      <group position={[-0.3, Yd, -1.63]}>
        <Box p={[0, 1.15, 0]} s={[1.0, 2.3, 0.06]} c="#2E5A4A" rough={0.5} />
        <Box p={[0, 1.15, -0.01]} s={[1.18, 2.45, 0.04]} c="#F4EEE2" />
        <mesh position={[0, 1.6, 0.035]}>
          <planeGeometry args={[0.5, 0.6]} />
          <meshStandardMaterial color="#FFD08A" emissive="#FFB060" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0.36, 1.1, 0.05]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          <meshStandardMaterial {...BRASS} />
        </mesh>
        <Plaque lines={["VENNIGERHOLZ"]} p={[0, 2.5, 0.05]} w={0.9} h={0.16} bg="#2B1E1A" fg="#E8C46A" size={90} />
      </group>
      {[-2.6, 2.4].map((x) => (
        <group key={x} position={[x, Yd + 1.6, -1.63]}>
          <Box p={[0, 0, 0]} s={[1.3, 1.5, 0.06]} c="#F4EEE2" />
          <mesh position={[0, 0, 0.04]}>
            <planeGeometry args={[1.1, 1.3]} />
            <meshStandardMaterial color="#FFD08A" emissive="#FFB060" emissiveIntensity={1.0} />
          </mesh>
          <Box p={[0, 0, 0.06]} s={[0.05, 1.3, 0.03]} c="#F4EEE2" cast={false} />
          <Box p={[0, 0, 0.06]} s={[1.1, 0.05, 0.03]} c="#F4EEE2" cast={false} />
        </group>
      ))}
      {/* porch roof + posts + railing */}
      <Box p={[0, Yd + 3.0, 0.1]} s={[8.2, 0.14, 3.8]} c="#5A3A22" />
      {[-3.8, -1.0, 2.6, 3.8].map((x) => (
        <Box key={x} p={[x, Yd + 1.5, 1.55]} s={[0.14, 3.0, 0.14]} c="#F4EEE2" />
      ))}
      {[[-3.8, -1.0], [2.6, 3.8]].map(([a, b], k) => (
        <group key={k}>
          <Box p={[(a + b) / 2, Yd + 0.95, 1.55]} s={[b - a, 0.08, 0.1]} c="#F4EEE2" />
          <Box p={[(a + b) / 2, Yd + 0.12, 1.55]} s={[b - a, 0.06, 0.08]} c="#F4EEE2" />
          {Array.from({ length: Math.floor((b - a) / 0.18) }, (_, i) => (
            <Box key={i} p={[a + 0.09 + i * 0.18, Yd + 0.53, 1.55]} s={[0.04, 0.8, 0.04]} c="#F4EEE2" />
          ))}
        </group>
      ))}
      {/* rocking chair */}
      <group position={[-2.6, Yd, -0.6]} rotation={[rock, 0.5, 0]}>
        {[-0.25, 0.25].map((x) => (
          <mesh key={x} position={[x, 0.05, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.6, 0.025, 6, 20, Math.PI * 0.32]} />
            <meshStandardMaterial color="#5A3018" />
          </mesh>
        ))}
        <Box p={[0, 0.45, 0]} s={[0.55, 0.05, 0.5]} c="#6B3A1E" />
        <Box p={[0, 0.5, 0]} s={[0.5, 0.06, 0.45]} c="#B8342E" rough={0.95} />
        {[-0.25, 0.25].map((x) => (
          <Box key={x} p={[x, 0.9, -0.24]} s={[0.05, 0.95, 0.05]} c="#6B3A1E" />
        ))}
        {[0.75, 1.0, 1.25].map((y) => (
          <Box key={y} p={[0, y, -0.24]} s={[0.5, 0.05, 0.04]} c="#6B3A1E" />
        ))}
        {[-0.25, 0.25].map((x) => (
          <Box key={`l${x}`} p={[x, 0.25, 0.1]} s={[0.04, 0.45, 0.04]} c="#6B3A1E" />
        ))}
      </group>
      <Plant p={[3.3, Yd, -1.2]} s={1.1} />
      {/* yard, river, far hills */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 12]} receiveShadow>
        <planeGeometry args={[100, 22]} />
        <meshStandardMaterial color="#8A8A5A" roughness={0.95} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 40]}>
        <planeGeometry args={[300, 36]} />
        <meshPhysicalMaterial color="#C8786A" roughness={0.06} metalness={0.2} clearcoat={1} />
      </mesh>
      {[-12, 8, 18].map((x, i) => (
        <Tree key={x} p={[x, 0, 6 + i * 2]} s={1.2} c="#5A6A3A" />
      ))}
      <group position={[0, 0, 75]} rotation={[0, Math.PI, 0]}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} position={[(i - 4) * 26, 0, 0]} scale={[22, 9 + (i % 3) * 3, 10]}>
            <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#7A5A6E" roughness={0.95} />
          </mesh>
        ))}
      </group>
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  OFFICE — panelled office with a big window, desk, banker lamp, flag.     *
 *  variant "boss": railway mail office; "washington": Postmaster General.  *
 *  Back wall z = -3 (window), desk at z = -1.2.                              *
 * ------------------------------------------------------------------------ */
export const Office: React.FC<{ kind: "boss" | "washington"; shadowAt?: V3; stampP?: number }> = ({ kind, shadowAt = [0, 0, -1], stampP = 0 }) => {
  const floorT = useMarble(3, 3, kind === "washington" ? "#E6D8C0" : "#D8C4A4", "#2E4A3A");
  const green = "#2E5A3A";
  const dc = kind === "washington";
  const doc = useCanvasTexture(
    512,
    680,
    (ctx) => {
      ctx.fillStyle = "#F4EEDC";
      ctx.fillRect(0, 0, 512, 680);
      ctx.fillStyle = "#2B1E1A";
      ctx.textAlign = "center";
      ctx.font = `44px ${FONT}`;
      ctx.fillText(dc ? "POST OFFICE DEPT." : "RAILWAY MAIL SERVICE", 256, 70);
      ctx.font = `34px ${FONT}`;
      ctx.fillText(dc ? "ORDER" : "DEMERIT NOTICE", 256, 130);
      ctx.globalAlpha = 0.35;
      for (let y = 180; y < 620; y += 34) ctx.fillRect(50, y, 412 - ((y * 7) % 90), 10);
      ctx.globalAlpha = 1;
    },
    [dc],
  );
  const stampT = useText(dc ? ["NO PEOPLE", "BY MAIL"] : ["500", "DEMERITS"], 512, 300, null, "#C0302A", 110, { border: "#C0302A" });
  return (
    <>
      <Lights bg="#E8C49A" sun={7.5} keyPos={[-3, 4.5, -9]} keyColor="#FFC88A" hemi={0.55} sky="#FFE6C8" ground="#4A2E1E" shadowAt={shadowAt} shadowSize={5} />
      <Sky top="#7FA6D6" horizon="#FFE0B0" glow="#FFF0C8" glowX={0.5} clouds={0.4} />
      <pointLight position={[0, 2.4, 1.0]} color="#FFC890" intensity={1.0} distance={8} decay={1.3} />
      <GlossFloor w={8} d={7} position={[0, 0, -0.5]} map={floorT} gloss={0.22} roughness={0.3} />
      <Wall p={[0, 0, -3]} len={8} h={3.8} wins={[{ c: 0.0, w: 2.2, y0: 0.9, y1: 3.2 }]} plaster={dc ? "#C8A27A" : "#9A6A48"} wood={dc ? "#5A3A22" : "#6E3E22"} />
      <Wall p={[-3.6, 0, -0.5]} ry={Math.PI / 2} len={7} h={3.8} plaster={dc ? "#C8A27A" : "#9A6A48"} wood={dc ? "#5A3A22" : "#6E3E22"} />
      <Wall p={[3.6, 0, -0.5]} ry={-Math.PI / 2} len={7} h={3.8} plaster={dc ? "#C8A27A" : "#9A6A48"} wood={dc ? "#5A3A22" : "#6E3E22"} />
      <Box p={[0, 3.85, -0.5]} s={[7.6, 0.1, 7.2]} c="#5A3420" />
      <Beam from={[0, 2.1, -3.1]} dir={[3, -4.5, 9]} len={6} w={2.2} h={2.2} opacity={0.12} />
      {/* outside the window */}
      {dc ? (
        <group position={[0, 0, -40]}>
          <mesh position={[0, 9, 0]} castShadow>
            <sphereGeometry args={[6, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#F4F0E8" roughness={0.6} />
          </mesh>
          <mesh position={[0, 4.5, 0]}>
            <cylinderGeometry args={[6.4, 6.6, 9, 32]} />
            <meshStandardMaterial color="#ECE6DA" roughness={0.7} />
          </mesh>
          <mesh position={[0, 16, 0]}>
            <cylinderGeometry args={[1.2, 1.4, 2.5, 16]} />
            <meshStandardMaterial color="#ECE6DA" />
          </mesh>
          <Box p={[0, 3, 4]} s={[44, 6, 8]} c="#E6DED0" rough={0.7} />
          {[-1, 1].map((s) => (
            <Tree key={s} p={[s * 14, 0, 12]} s={2} c="#5A7A3A" />
          ))}
        </group>
      ) : (
        <Town p={[0, 0, -20]} snow={false} seed={21} />
      )}
      {/* desk */}
      <group position={[0, 0, -1.3]}>
        <Box p={[0, 0.42, 0]} s={[2.2, 0.84, 1.0]} c="#5A2E16" rough={0.55} />
        <Box p={[0, 0.86, 0]} s={[2.3, 0.05, 1.08]} c="#4A2410" rough={0.4} />
        <Box p={[0, 0.89, 0.02]} s={[1.5, 0.01, 0.7]} c={green} rough={0.7} />
        {/* banker lamp */}
        <group position={[-0.8, 0.89, -0.25]}>
          <Box p={[0, 0.02, 0]} s={[0.22, 0.04, 0.16]} c={BRASS.color} metal={0.8} rough={0.3} />
          <Box p={[0, 0.2, 0]} s={[0.03, 0.36, 0.03]} c={BRASS.color} metal={0.8} rough={0.3} />
          <mesh position={[0, 0.4, 0.05]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.09, 0.12, 0.4, 16, 1, true, 0, Math.PI]} />
            <meshStandardMaterial color="#1E6A3A" roughness={0.3} side={THREE.DoubleSide} emissive="#1E6A3A" emissiveIntensity={0.4} />
          </mesh>
          <pointLight position={[0, 0.3, 0.08]} color="#FFE2A8" intensity={1.2} distance={2.5} />
        </group>
        {/* the document + rubber stamp */}
        <mesh position={[0.55, 0.9, 0.15]} rotation={[-Math.PI / 2, 0, 0.08]} receiveShadow>
          <planeGeometry args={[0.42, 0.56]} />
          <meshStandardMaterial map={doc} roughness={0.8} />
        </mesh>
        {stampP > 0.45 ? (
          <mesh position={[0.55, 0.905, 0.17]} rotation={[-Math.PI / 2, 0, -0.15]}>
            <planeGeometry args={[0.36, 0.22]} />
            <meshBasicMaterial map={stampT} transparent toneMapped={false} />
          </mesh>
        ) : null}
        <group position={stampP <= 0 ? [0.95, 0.9, 0.25] : [0.55, 0.9 + (stampP < 0.45 ? 0.35 - stampP * 0.7 : stampP < 0.6 ? 0.02 : (stampP - 0.6) * 0.8), 0.17]}>
          <Box p={[0, 0.03, 0]} s={[0.2, 0.05, 0.13]} c="#2B2B30" />
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.16, 10]} />
            <meshStandardMaterial color="#6B3A1E" />
          </mesh>
          <mesh position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.055, 12, 10]} />
            <meshStandardMaterial color="#8A1E1E" roughness={0.4} />
          </mesh>
        </group>
        <mesh position={[0.75, 0.94, -0.2]}>
          <cylinderGeometry args={[0.05, 0.06, 0.1, 12]} />
          <meshStandardMaterial color="#1E2430" roughness={0.2} />
        </mesh>
      </group>
      {/* flag, shelves, portrait, clock */}
      <Flag p={[-2.6, 2.6, -2.4]} ry={0.4} s={0.8} />
      <group position={[2.7, 0, -2.75]}>
        <Box p={[0, 1.3, 0]} s={[1.3, 2.6, 0.4]} c="#4A2410" />
        {[0.5, 1.1, 1.7, 2.3].map((y) =>
          Array.from({ length: 9 }, (_, i) => (
            <Box key={`${y}${i}`} p={[-0.55 + i * 0.135, y + 0.18, 0.08]} s={[0.1, 0.32 + (i % 3) * 0.04, 0.24]} c={["#7A1E22", "#2E4A6E", "#3A5A2E", "#8A6A2E", "#5A2E5A"][i % 5]} cast={false} />
          )),
        )}
      </group>
      {dc ? <Plaque lines={["POST OFFICE DEPARTMENT"]} p={[0, 3.45, -2.82]} w={3.6} h={0.3} bg="#2B1E1A" fg="#E8B64A" frame={BRASS.color} /> : <Plaque lines={["RAILWAY MAIL SERVICE"]} p={[0, 3.45, -2.82]} w={3.4} h={0.3} bg="#1F3A2E" fg="#F2D27A" frame={BRASS.color} />}
      <Clock p={[-2.2, 2.9, -2.82]} d={0.5} h={10} m={10} />
      {!dc ? (
        <group position={[-3.45, 1.9, -1.2]} rotation={[0, Math.PI / 2, 0]}>
          <Box p={[0, 0, -0.03]} s={[1.6, 1.1, 0.05]} c="#5A3418" />
          <mesh>
            <planeGeometry args={[1.45, 0.95]} />
            <meshStandardMaterial color="#20302A" roughness={0.9} />
          </mesh>
          <Plaque lines={["DEMERITS", "700 = FIRED"]} p={[0, 0.0, 0.01]} w={1.3} h={0.8} bg="#20302A" fg="#E8E4D8" frame="#20302A" glow={0.1} />
        </group>
      ) : null}
      <Pendant p={[0, 3.8, -0.4]} drop={0.8} intensity={0.8} />
    </>
  );
};

/* ------------------------------------------------------------------------ *
 *  NEWS — sunny breakfast table with the morning paper.                     *
 * ------------------------------------------------------------------------ */
export const NewsTable: React.FC<{ p?: number }> = ({ p = 0 }) => {
  const f = useCurrentFrame();
  const cloth = useCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#F4EEE2";
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = "rgba(184,52,46,0.55)";
      for (let k = 0; k < 8; k += 2) {
        ctx.fillRect(k * 32, 0, 32, 256);
        ctx.fillRect(0, k * 32, 256, 32);
      }
    },
    [],
  );
  useRepeat(cloth, 4, 3);
  const paper = useCanvasTexture(
    1024,
    1300,
    (ctx) => {
      const r = rng(3);
      ctx.fillStyle = "#EDE3CA";
      ctx.fillRect(0, 0, 1024, 1300);
      ctx.globalAlpha = 0.12;
      for (let i = 0; i < 2500; i++) {
        ctx.fillStyle = r() > 0.5 ? "#8A7450" : "#FFF";
        ctx.fillRect(r() * 1024, r() * 1300, 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#1E1814";
      ctx.textAlign = "center";
      ctx.font = `112px ${FONT}`;
      ctx.fillText("THE DAILY NEWS", 512, 140);
      ctx.fillRect(60, 170, 904, 8);
      ctx.font = `40px ${FONT}`;
      ctx.fillText("FEBRUARY 1914", 512, 230);
      ctx.font = `118px ${FONT}`;
      ctx.fillText("GIRL SENT", 512, 390);
      ctx.fillText("BY PARCEL", 512, 510);
      ctx.fillText("POST!", 512, 630);
      ctx.font = `50px ${FONT}`;
      ctx.fillStyle = "#9E2A22";
      ctx.fillText("53 CENTS IN STAMPS ON HER COAT", 512, 720);
      // illustration: little girl with stamps
      ctx.fillStyle = "#1E1814";
      ctx.beginPath();
      ctx.arc(300, 880, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(255, 940, 90, 160);
      ctx.fillStyle = "#EDE3CA";
      ctx.fillRect(272, 970, 24, 28);
      ctx.fillRect(306, 1010, 24, 28);
      ctx.fillStyle = "#1E1814";
      ctx.globalAlpha = 0.35;
      for (let y = 820; y < 1250; y += 30) ctx.fillRect(440, y, 500 - ((y * 13) % 120), 11);
      ctx.globalAlpha = 1;
    },
    [],
  );
  return (
    <>
      <Lights bg="#F2D2A8" sun={6} keyPos={[-6, 5, -4]} keyColor="#FFD4A0" hemi={0.75} sky="#FFF0DA" ground="#6A4A30" shadowAt={[0, 0.9, -0.5]} shadowSize={2} />
      <Sky top="#7FA6D6" horizon="#FFE0B0" glow="#FFF0C8" glowX={0.3} clouds={0.3} />
      <Wall p={[0, 0, -1.6]} len={6} h={3.2} wins={[{ c: -0.6, w: 1.6, y0: 1.0, y1: 2.8 }]} plaster="#E8C89A" wood="#7A4A2A" />
      <Town p={[0, 0, -16]} snow seed={31} />
      <mesh position={[0, 0.85, -0.5]} receiveShadow castShadow>
        <boxGeometry args={[2.4, 0.06, 1.6]} />
        <meshStandardMaterial map={cloth} roughness={0.9} />
      </mesh>
      <Box p={[0, 0.41, -0.5]} s={[2.2, 0.82, 1.4]} c="#5A3420" />
      <group position={[0.05, 0.89, -0.4]} rotation={[-Math.PI / 2 + 0.05, 0, 0.06]}>
        <mesh receiveShadow castShadow>
          <planeGeometry args={[0.72, 0.92]} />
          <meshStandardMaterial map={paper} roughness={0.9} emissive="#FFFFFF" emissiveMap={paper} emissiveIntensity={0.12} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* coffee cup with steam */}
      <group position={[0.68, 0.88, -0.75]}>
        <mesh position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.05, 0.12, 16]} />
          <meshStandardMaterial color="#F4F0E8" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.115, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 16]} />
          <meshStandardMaterial color="#4A2A14" roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.01, 20]} />
          <meshStandardMaterial color="#F4F0E8" roughness={0.3} />
        </mesh>
        {[0, 1, 2].map((i) => {
          const t = ((f * 0.02 + i / 3) % 1 + 1) % 1;
          return (
            <mesh key={i} position={[Math.sin(t * 6 + i) * 0.02, 0.15 + t * 0.3, 0]} scale={0.03 + t * 0.05}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshStandardMaterial color="#FFFFFF" transparent opacity={0.35 * (1 - t)} depthWrite={false} />
            </mesh>
          );
        })}
      </group>
      <Beam from={[-0.6, 1.9, -1.7]} dir={[6, -5, 4]} len={3.2} w={1.4} h={1.6} opacity={0.12} />
      <Plant p={[-1.0, 0.88, -0.9]} s={0.45} />
      {p > 0 ? null : null}
    </>
  );
};

export { ramp };
