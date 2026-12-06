import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT } from "../three/common";
import { Barrel, Clouds, Cloud, Crate, Layer, Planks, rng, shade, Sky, StoneWall } from "./lib";
import { INK, Toon, type Who } from "./Toon";

/* ======================================================================== *
 *  Golden-Age-of-Piracy sets for the Henry Every Short (1694-96), in the   *
 *  same illustrated 2D style: ships in side view, a ship's deck with       *
 *  cannon and barrels, the captain's cabin, a Spanish harbour, the open    *
 *  sea, a treasure hold, a wall of WANTED posters, Nassau, a foggy dock.   *
 * ======================================================================== */

export const FLOOR = 1640;

/* ---------------------------------- sea ---------------------------------- */
export const Sea: React.FC<{ y: number; c1?: string; c2?: string; h?: number; seed?: number; speed?: number }> = ({ y, c1 = "#3E86B8", c2 = "#2A6A9A", h = 1400, seed = 0, speed = 1 }) => {
  const f = useCurrentFrame();
  const rows = 7;
  return (
    <g>
      <defs><linearGradient id={`sea${seed}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c1} /><stop offset="100%" stopColor={c2} /></linearGradient></defs>
      <rect x={-600} y={y} width={2400} height={h} fill={`url(#sea${seed})`} />
      {Array.from({ length: rows }, (_, j) => {
        const yy = y + 20 + j * j * 14 + j * 30;
        const amp = 6 + j * 3, wl = 90 + j * 30;
        const off = ((f * speed * (1.2 + j * 0.4)) % wl) * (j % 2 ? 1 : -1);
        let d = `M ${-600 + off} ${yy}`;
        for (let x = -600; x < 1800; x += wl) d += ` q ${wl / 4} ${-amp} ${wl / 2} 0 t ${wl / 2} 0`;
        return <path key={j} d={d} fill="none" stroke={shade(c1, 0.35 - j * 0.03)} strokeWidth={3 + j * 0.8} strokeLinecap="round" opacity={0.8} />;
      })}
    </g>
  );
};

/* ---------------------------------- flags ---------------------------------- */
const Flag: React.FC<{ x: number; y: number; kind: "english" | "jolly" | "mughal" | "spain"; s?: number }> = ({ x, y, kind, s = 1 }) => {
  const f = useCurrentFrame();
  const w = (u: number) => Math.sin(f * 0.18 - u * 4) * 6 * u;
  const pts = (u0: number, u1: number, v0: number, v1: number) => `M ${x + u0 * 120 * s} ${y + v0 * 80 * s + w(u0)} L ${x + u1 * 120 * s} ${y + v0 * 80 * s + w(u1)} L ${x + u1 * 120 * s} ${y + v1 * 80 * s + w(u1)} L ${x + u0 * 120 * s} ${y + v1 * 80 * s + w(u0)} Z`;
  const base = { english: "#FBF6EC", jolly: "#141216", mughal: "#1E8A4A", spain: "#E8C040" }[kind];
  return (
    <g>
      <path d={pts(0, 1, 0, 1)} fill={base} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {kind === "english" && <><path d={pts(0.42, 0.58, 0, 1)} fill="#C8202A" /><path d={pts(0, 1, 0.4, 0.6)} fill="#C8202A" /></>}
      {kind === "spain" && <path d={pts(0, 1, 0.25, 0.75)} fill="#C8202A" />}
      {kind === "mughal" && <circle cx={x + 60 * s} cy={y + 40 * s + w(0.5)} r={18 * s} fill="#F2C440" stroke={INK} strokeWidth={3} />}
      {kind === "jolly" && (
        <g transform={`translate(${x + 60 * s} ${y + 38 * s + w(0.5)}) scale(${s})`}>
          <path d="M -30 22 L 30 -4 M -30 -4 L 30 22" stroke="#FBF6EC" strokeWidth={9} strokeLinecap="round" />
          <circle cx={0} cy={-8} r={16} fill="#FBF6EC" />
          <rect x={-9} y={2} width={18} height={10} rx={3} fill="#FBF6EC" />
          <circle cx={-6} cy={-9} r={4} fill="#141216" /><circle cx={6} cy={-9} r={4} fill="#141216" />
        </g>
      )}
      <path d={pts(0, 1, 0, 1)} fill="none" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
};

/* ---------------------------------- ships (side view) ---------------------------------- */
export type ShipKind = "english" | "mughal";
/** side view sailing ship facing +x. origin = waterline at mid-hull. broken = mainmast falling (0..1) */
export const Ship: React.FC<{ x: number; y: number; s?: number; kind?: ShipKind; flag?: "english" | "jolly" | "mughal" | "spain"; broken?: number; name?: string; flip?: boolean; seed?: number; sails?: boolean; lit?: boolean; smoke?: number }> = ({ x, y, s = 1, kind = "english", flag = "english", broken = 0, name, flip = false, seed = 0, sails = true, lit = false, smoke = 0 }) => {
  const f = useCurrentFrame();
  const rock = Math.sin(f * 0.06 + seed) * 1.6;
  const bob = Math.sin(f * 0.05 + seed * 2) * 6;
  const M = kind === "mughal";
  const hull = M ? "#7A2A1E" : "#6A4424";
  const band = M ? "#1E7A5A" : "#E8C048";
  const sail = M ? "#F4ECD4" : "#F2EAD6";
  const L = M ? 720 : 560, H = M ? 160 : 130;
  const masts = M ? [-180, 60, 260] : [-150, 40, 200];
  const mastH = M ? [420, 520, 380] : [360, 440, 320];
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s}) rotate(${rock})`}>
      {/* masts, yards, sails */}
      {masts.map((mx, i) => {
        const fall = i === 1 ? broken : 0;
        return (
          <g key={i} transform={`rotate(${fall * 72} ${mx} ${-H - 60})`} opacity={fall > 0.98 ? 0 : 1}>
            <rect x={mx - 9} y={-H - mastH[i]} width={18} height={mastH[i]} fill="#5A3A20" stroke={INK} strokeWidth={4} />
            {sails && [0, 1].map((k) => {
              const top = -H - mastH[i] + 40 + k * mastH[i] * 0.42, sh = mastH[i] * 0.36, sw = (M ? 150 : 130) - k * 10 + (i === 1 ? 20 : 0);
              const bel = Math.sin(f * 0.1 + i + k) * 6 + 22;
              return (
                <g key={k}>
                  <path d={`M ${mx - sw} ${top} L ${mx + sw} ${top} Q ${mx + sw + 10} ${top + sh / 2} ${mx + sw - 6} ${top + sh} Q ${mx} ${top + sh + bel} ${mx - sw + 6} ${top + sh} Q ${mx - sw - 10} ${top + sh / 2} ${mx - sw} ${top} Z`} fill={sail} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
                  <path d={`M ${mx - sw * 0.5} ${top + 6} Q ${mx - sw * 0.45} ${top + sh * 0.6} ${mx - sw * 0.5} ${top + sh}`} stroke="#000" strokeOpacity={0.08} strokeWidth={14} fill="none" />
                  {M && k === 0 && <circle cx={mx} cy={top + sh * 0.5} r={26} fill="#1E8A4A" opacity={0.85} />}
                  <rect x={mx - sw - 14} y={top - 8} width={sw * 2 + 28} height={12} rx={6} fill="#6A4424" stroke={INK} strokeWidth={3} />
                </g>
              );
            })}
            {i === 1 && <Flag x={mx + 8} y={-H - mastH[i] - 10} kind={flag} s={M ? 1.1 : 0.9} />}
            {i !== 1 && <path d={`M ${mx} ${-H - mastH[i]} l 60 10 l -60 10 Z`} fill={M ? "#E89A2A" : "#C8202A"} stroke={INK} strokeWidth={3} />}
          </g>
        );
      })}
      {/* rigging */}
      <g stroke="#3A2A1A" strokeWidth={3} opacity={0.7}>
        {masts.map((mx, i) => <g key={i}><line x1={mx} y1={-H - mastH[i]} x2={mx - 90} y2={-H + 6} /><line x1={mx} y1={-H - mastH[i]} x2={mx + 90} y2={-H + 6} /></g>)}
        <line x1={masts[2]} y1={-H - mastH[2]} x2={L / 2 + 150} y2={-H - 40} />
      </g>
      {/* bowsprit */}
      <path d={`M ${L / 2 - 30} ${-H + 10} L ${L / 2 + 170} ${-H - 50}`} stroke="#5A3A20" strokeWidth={14} strokeLinecap="round" />
      {/* hull */}
      <path d={`M ${-L / 2 - 40} ${-H - (M ? 90 : 70)} L ${-L / 2 + 70} ${-H - (M ? 90 : 70)} L ${-L / 2 + 90} ${-H} L ${L / 2 - 20} ${-H} Q ${L / 2 + 30} ${-H} ${L / 2 + 50} ${-H - 40} L ${L / 2 + 70} ${-H - 10} Q ${L / 2 + 30} ${30} ${L / 2 - 80} ${60} L ${-L / 2 + 30} ${60} Q ${-L / 2 - 30} ${0} ${-L / 2 - 40} ${-H - (M ? 90 : 70)} Z`} fill={hull} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {Array.from({ length: 5 }, (_, k) => <path key={k} d={`M ${-L / 2 - 20 + k * 4} ${-H + 30 + k * 18} Q 0 ${-H + 38 + k * 18} ${L / 2 + 30 - k * 14} ${-H + 20 + k * 20}`} stroke={shade(hull, -0.35)} strokeWidth={3} fill="none" />)}
      <path d={`M ${-L / 2 - 30} ${-H + 18} Q 0 ${-H + 26} ${L / 2 + 40} ${-H + 4}`} stroke={band} strokeWidth={16} fill="none" />
      <path d={`M ${-L / 2 - 30} ${-H + 18} Q 0 ${-H + 26} ${L / 2 + 40} ${-H + 4}`} stroke={INK} strokeWidth={3} fill="none" opacity={0.5} />
      {/* gun ports */}
      {Array.from({ length: M ? 9 : 6 }, (_, k) => <g key={k}><rect x={-L / 2 + 70 + k * (M ? 72 : 76)} y={-H + 48} width={30} height={24} fill="#1A1210" stroke={INK} strokeWidth={3} />{!M && <rect x={-L / 2 + 74 + k * 76} y={-H + 56} width={34} height={9} fill="#2A2A30" />}</g>)}
      {/* stern windows / lanterns */}
      {[0, 1, 2].map((k) => <rect key={k} x={-L / 2 - 20 + k * 30} y={-H - (M ? 70 : 54)} width={20} height={26} fill={lit ? "#FFD27A" : "#2A3A5A"} stroke={INK} strokeWidth={3} />)}
      <circle cx={-L / 2 - 30} cy={-H - (M ? 110 : 90)} r={12} fill={lit ? "#FFD27A" : "#E8C048"} stroke={INK} strokeWidth={3} />
      {M && <path d={`M ${-L / 2 + 70} ${-H - 90} Q ${-L / 2 + 0} ${-H - 150} ${-L / 2 - 40} ${-H - 90}`} fill="#E8C048" stroke={INK} strokeWidth={4} />}
      {name && <text x={L / 2 - 120} y={-H + 110} fontFamily={FONT} fontSize={44} fill="#F2C440" stroke={INK} strokeWidth={2}>{name}</text>}
      {/* foam at the waterline */}
      <path d={`M ${-L / 2 - 20} 20 q 40 -14 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0 t 80 0`} fill="none" stroke="#FFFFFF" strokeWidth={8} opacity={0.8} strokeLinecap="round" />
      {smoke > 0 && <g opacity={1 - smoke}>{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={L / 2 - 120 - k * 70} cy={-H + 50 - smoke * 120 - k * 10} r={40 + smoke * 80} fill="#E8E4DC" stroke="#B8B0A4" strokeWidth={4} />)}</g>}
    </g>
  );
};

/* ---------------------------------- props ---------------------------------- */
export const Chest: React.FC<{ x: number; y: number; s?: number; open?: number; gold?: boolean; empty?: boolean }> = ({ x, y, s = 1, open = 0, gold = true, empty = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {open > 0 && gold && !empty && <g><circle cx={0} cy={-120} r={150} fill="url(#glowGold)" opacity={open} />{Array.from({ length: 14 }, (_, i) => <circle key={i} cx={-70 + (i % 7) * 23} cy={-112 - Math.floor(i / 7) * 16 - Math.sin(i) * 6} r={14} fill="url(#gold)" stroke={INK} strokeWidth={2.5} />)}</g>}
    <rect x={-100} y={-110} width={200} height={110} rx={8} fill="#8A5428" stroke={INK} strokeWidth={6} />
    {[-60, 60].map((xx) => <rect key={xx} x={xx - 9} y={-110} width={18} height={110} fill="#C8A040" stroke={INK} strokeWidth={3} />)}
    <rect x={-100} y={-62} width={200} height={14} fill="#5A3418" />
    <g transform={`rotate(${-open * 70} -100 -110)`}>
      <path d="M -100 -110 L -100 -150 Q 0 -200 100 -150 L 100 -110 Z" fill="#9A6230" stroke={INK} strokeWidth={6} />
      {[-60, 60].map((xx) => <path key={xx} d={`M ${xx - 9} -110 L ${xx - 9} -${160 + (xx < 0 ? 4 : 4)} L ${xx + 9} -${162} L ${xx + 9} -110 Z`} fill="#C8A040" stroke={INK} strokeWidth={3} />)}
      <rect x={-14} y={-130} width={28} height={30} rx={4} fill="#E8C048" stroke={INK} strokeWidth={3} />
    </g>
  </g>
);
export const GoldPile: React.FC<{ x: number; y: number; s?: number; seed?: number }> = ({ x, y, s = 1, seed = 1 }) => {
  const r = rng(seed);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M -220 0 Q -160 -150 0 -190 Q 160 -150 220 0 Z" fill="#E8B030" stroke={INK} strokeWidth={6} />
      {Array.from({ length: 46 }, (_, i) => { const a = r() * Math.PI, d = r(); const cx = Math.cos(a) * 200 * d, cy = -Math.sin(a) * 170 * d; return <ellipse key={i} cx={cx} cy={cy} rx={18} ry={10} fill={i % 5 ? "url(#gold)" : "#FFE680"} stroke={INK} strokeWidth={2.5} />; })}
      {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={-120 + i * 48} cy={-60 - (i % 3) * 40} r={9} fill={["#D8202E", "#2E62C8", "#2E9A52"][i % 3]} stroke={INK} strokeWidth={2} />)}
    </g>
  );
};
export const Tusk: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <path transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} d="M 0 0 Q 90 -10 150 -90 Q 160 -110 150 -120 Q 120 -40 0 -30 Z" fill="#FBF3DC" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
);
export const MoneyBag: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -30 -110 Q -90 -70 -80 -20 Q -70 6 0 6 Q 70 6 80 -20 Q 90 -70 30 -110 Z" fill="#C8A878" stroke={INK} strokeWidth={5} />
    <path d="M -34 -110 Q 0 -96 34 -110 L 28 -134 Q 0 -122 -28 -134 Z" fill="#B09060" stroke={INK} strokeWidth={4} />
    <text x={0} y={-30} textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize={54} fill="#5A3A1A">£</text>
  </g>
);
export const Bottle: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -22 0 L -22 -70 Q -22 -90 -8 -96 L -8 -126 L 8 -126 L 8 -96 Q 22 -90 22 -70 L 22 0 Z" fill="#3A6A3A" stroke={INK} strokeWidth={4} />
    <rect x={-10} y={-136} width={20} height={12} fill="#8A5A30" stroke={INK} strokeWidth={3} />
    <rect x={-18} y={-60} width={36} height={30} fill="#F4E8C8" stroke={INK} strokeWidth={2} />
    <path d="M -14 -84 L -14 -10" stroke="#FFF" strokeOpacity={0.4} strokeWidth={5} />
  </g>
);
export const Lantern: React.FC<{ x: number; y: number; s?: number; seed?: number }> = ({ x, y, s = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const sw = Math.sin(f * 0.05 + seed) * 6;
  const fl = 1 + Math.sin(f * 0.9 + seed) * 0.06;
  return (
    <g transform={`translate(${x} ${y}) rotate(${sw}) scale(${s})`}>
      <circle cx={0} cy={60} r={200 * fl} fill="url(#glowF)" />
      <line x1={0} y1={-60} x2={0} y2={0} stroke={INK} strokeWidth={4} />
      <path d="M -26 10 L 26 10 L 22 100 L -22 100 Z" fill="#FFD27A" stroke={INK} strokeWidth={5} />
      <path d="M -6 80 Q -8 56 0 40 Q 8 56 6 80 Z" fill="#FF9A30" />
      <path d="M -30 0 L 30 0 L 20 14 L -20 14 Z M -26 100 L 26 100 L 20 112 L -20 112 Z" fill="#2A2A30" stroke={INK} strokeWidth={3} />
    </g>
  );
};
/** ship's cannon, side view facing +x; fire = 0..1 muzzle flash + recoil */
export const Cannon: React.FC<{ x: number; y: number; s?: number; fire?: number; flip?: boolean; fuse?: number }> = ({ x, y, s = 1, fire = 0, flip = false, fuse = 0 }) => {
  const rec = fire > 0 ? Math.sin(Math.min(1, fire * 2) * Math.PI) * 30 : 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <g transform={`translate(${-rec} 0)`}>
        <path d="M -120 -110 L 130 -96 L 130 -56 L -120 -40 Q -150 -75 -120 -110 Z" fill="#2E2A30" stroke={INK} strokeWidth={6} />
        <rect x={110} y={-104} width={30} height={56} rx={6} fill="#3A3640" stroke={INK} strokeWidth={5} />
        <circle cx={-140} cy={-76} r={14} fill="#2E2A30" stroke={INK} strokeWidth={4} />
        <path d="M -100 -100 L 100 -90" stroke="#FFF" strokeOpacity={0.2} strokeWidth={8} />
        <rect x={-110} y={-44} width={200} height={40} fill="#7A4A26" stroke={INK} strokeWidth={5} />
        {[-80, 60].map((xx) => <g key={xx}><circle cx={xx} cy={-4} r={30} fill="#6A3E1E" stroke={INK} strokeWidth={5} /><circle cx={xx} cy={-4} r={8} fill={INK} /></g>)}
        {fuse > 0 && fire === 0 && <g><circle cx={-110} cy={-112} r={10 + Math.sin(fuse * 40) * 4} fill="#FFD040" /><circle cx={-110} cy={-112} r={30} fill="url(#glowF)" /></g>}
      </g>
      {fire > 0 && fire < 1 && (
        <g>
          <g transform={`translate(160 -76) scale(${0.5 + fire * 1.4})`} opacity={1 - fire}>
            {Array.from({ length: 8 }, (_, k) => <circle key={k} cx={30 + Math.cos(k) * 40 + k * 18} cy={Math.sin(k * 2) * 40} r={40 + k * 6} fill="#EDE8E0" stroke="#B8B0A4" strokeWidth={4} />)}
          </g>
          {fire < 0.3 && <path transform="translate(150 -76)" d="M 0 0 L 90 -60 L 70 -10 L 160 0 L 70 10 L 90 60 Z" fill="#FFD040" stroke="#FF8A20" strokeWidth={6} />}
        </g>
      )}
    </g>
  );
};
export const Wheel: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-14} y={0} width={28} height={180} fill="#6A3E1E" stroke={INK} strokeWidth={5} />
    <g transform={`rotate(${rot})`}>
      {Array.from({ length: 8 }, (_, k) => <g key={k} transform={`rotate(${k * 45})`}><rect x={-7} y={-120} width={14} height={240} fill="#8A5428" stroke={INK} strokeWidth={3} /><circle cx={0} cy={-130} r={11} fill="#8A5428" stroke={INK} strokeWidth={3} /></g>)}
      <circle r={88} fill="none" stroke={INK} strokeWidth={24} />
      <circle r={88} fill="none" stroke="#9A6230" strokeWidth={16} />
      <circle r={24} fill="#C8A040" stroke={INK} strokeWidth={4} />
    </g>
  </g>
);
export const Spyglass: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) rotate(-90)`}>
    <rect x={-10} y={-14} width={60} height={28} rx={4} fill="#8A5428" stroke={INK} strokeWidth={4} />
    <rect x={46} y={-18} width={70} height={36} rx={4} fill="#C8A040" stroke={INK} strokeWidth={4} />
    <rect x={112} y={-22} width={30} height={44} rx={4} fill="#C8A040" stroke={INK} strokeWidth={4} />
  </g>
);
/** WANTED poster; face of `who`, a reward line and an optional red stamp */
export const Wanted: React.FC<{ x: number; y: number; s?: number; who?: Who; reward?: string; stamp?: string; stampT?: number; rot?: number; f?: number }> = ({ x, y, s = 1, who = "every", reward = "£500 REWARD", stamp, stampT = 0, rot = 0, f = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-150} y={-200} width={300} height={400} fill="#F0DEB0" stroke={INK} strokeWidth={6} />
    <path d="M -150 -200 l 30 0 l -30 30 Z M 150 200 l -24 0 l 24 -24 Z" fill="#D8C090" />
    <text x={0} y={-140} textAnchor="middle" fontFamily={FONT} fontSize={66} fill="#4A2A14">WANTED</text>
    <rect x={-90} y={-115} width={180} height={190} fill="#E4CC98" stroke="#4A2A14" strokeWidth={4} />
    <g transform="translate(0 70) scale(0.42)"><Toon who={who} x={0} y={0} s={1} expr="smug" frame={f} /></g>
    <text x={0} y={120} textAnchor="middle" fontFamily={FONT} fontSize={30} fill="#4A2A14">{who === "every" ? "HENRY EVERY" : "PIRATE"}</text>
    <text x={0} y={168} textAnchor="middle" fontFamily={FONT} fontSize={36} fill="#B8202A">{reward}</text>
    {stamp && stampT > 0 && (
      <g transform={`translate(0 -10) rotate(-18) scale(${1 + (1 - Math.min(1, stampT)) * 0.8})`} opacity={Math.min(1, stampT * 2)}>
        <rect x={-150} y={-46} width={300} height={92} rx={10} fill="none" stroke="#C8202A" strokeWidth={10} />
        <text x={0} y={24} textAnchor="middle" fontFamily={FONT} fontSize={66} fill="#C8202A">{stamp}</text>
      </g>
    )}
    <circle cx={0} cy={-188} r={8} fill="#8A8A90" stroke={INK} strokeWidth={2} />
  </g>
);
export const PalmTree: React.FC<{ x: number; y: number; s?: number; seed?: number; flip?: boolean }> = ({ x, y, s = 1, seed = 0, flip = false }) => {
  const f = useCurrentFrame();
  const sw = Math.sin(f * 0.05 + seed) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -18 0 Q -10 -200 40 -420 L 62 -416 Q 14 -200 18 0 Z" fill="#8A6034" stroke={INK} strokeWidth={5} />
      {Array.from({ length: 8 }, (_, k) => <path key={k} d={`M 6 ${-40 - k * 48} q 20 -8 40 0`} stroke="#6A4424" strokeWidth={4} fill="none" />)}
      <g transform={`translate(50 -420) rotate(${sw})`}>
        {[-150, -110, -60, -20, 30, 80, 130, 170].map((a, k) => (
          <path key={k} transform={`rotate(${a})`} d="M 0 0 Q 70 -40 170 10 Q 90 -10 0 10 Z" fill={k % 2 ? "#3E9A3E" : "#2E8030"} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        ))}
        {[-14, 6, 20].map((xx, k) => <circle key={k} cx={xx} cy={14 + (k % 2) * 6} r={13} fill="#7A5228" stroke={INK} strokeWidth={3} />)}
      </g>
    </g>
  );
};

/* ======================================================================== */
/*  Sets                                                                    */
/* ======================================================================== */
/** A. a Spanish harbour (A Coruña) with the English ship at anchor */
export const Harbour: React.FC<{ mood?: "day" | "dusk" }> = ({ mood = "day" }) => {
  const dusk = mood === "dusk";
  const r = rng(3);
  return (
    <>
      <Layer d={0.12}><Sky top={dusk ? "#4A4A8A" : "#5AA2E2"} bottom={dusk ? "#F4A86A" : "#D4ECF8"} /><Clouds y={-80} n={5} seed={6} speed={0.3} /></Layer>
      <Layer d={0.35}>
        {/* the town on the hill: white walls, orange roofs, a church tower */}
        <path d="M -500 1100 Q 0 860 600 960 Q 1100 900 1600 1000 L 1600 1300 L -500 1300 Z" fill="#B8A878" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 22 }, (_, i) => { const x = -420 + i * 90 + r() * 30, yy = 1000 - Math.sin((i / 22) * Math.PI) * 120 + r() * 40, w = 70 + r() * 30, h = 60 + r() * 50; return <g key={i}><rect x={x} y={yy - h} width={w} height={h} fill={i % 4 ? "#F4EEE2" : "#F2E0B8"} stroke={INK} strokeWidth={4} /><path d={`M ${x - 8} ${yy - h} L ${x + w / 2} ${yy - h - 34} L ${x + w + 8} ${yy - h} Z`} fill="#D8703A" stroke={INK} strokeWidth={4} /><rect x={x + w / 2 - 10} y={yy - h + 18} width={20} height={24} fill="#3A4A6A" /></g>; })}
        <g transform="translate(860 880)"><rect x={-40} y={-200} width={80} height={200} fill="#F4EEE2" stroke={INK} strokeWidth={5} /><path d="M -50 -200 L 0 -280 L 50 -200 Z" fill="#D8703A" stroke={INK} strokeWidth={5} /><path d="M -14 -150 L -14 -116 A 14 14 0 0 1 14 -116 L 14 -150 Z" fill="#3A2A22" /><path d="M 0 -280 v -40 M -14 -308 h 28" stroke={INK} strokeWidth={5} /></g>
        <Flag x={-120} y={760} kind="spain" s={1} />
        <line x1={-120} y1={760} x2={-120} y2={960} stroke={INK} strokeWidth={6} />
      </Layer>
      <Layer d={0.6}>
        <Sea y={1240} c1={dusk ? "#5A7AA8" : "#3E8AC0"} c2={dusk ? "#2A3A6A" : "#2A6A9A"} seed={1} speed={0.6} />
        <Ship x={420} y={1330} s={0.95} kind="english" flag="english" seed={1} lit={dusk} />
      </Layer>
      <Layer d={1}>
        {/* stone quay */}
        <StoneWall x={-500} y={1500} w={2100} h={160} base="#B8AA8E" rows={3} bw={120} seed={5} />
        <Planks x={-500} y={1500} w={2100} h={30} base="#8A5A34" n={1} seed={2} />
        <rect x={-500} y={1660} width={2100} height={800} fill="#A8987A" />
        <StoneWall x={-500} y={1660} w={2100} h={700} base="#B4A486" rows={8} bw={140} seed={6} outline={false} />
        {[120, 900].map((x) => <g key={x}><rect x={x - 18} y={1440} width={36} height={70} rx={10} fill="#3A3640" stroke={INK} strokeWidth={4} /><rect x={x - 26} y={1432} width={52} height={16} rx={6} fill="#3A3640" stroke={INK} strokeWidth={4} /></g>)}
      </Layer>
    </>
  );
};

/** B. the ship's deck (like the reference): planks, mast, rigging, rails, cannon, barrels; sea and sky behind */
export const Deck: React.FC<{ mood?: "day" | "night" | "sunset" | "battle"; sea?: boolean; jolly?: boolean }> = ({ mood = "day", sea = true, jolly = false }) => {
  const f = useCurrentFrame();
  const sky = { day: ["#5AA2E2", "#D4ECF8"], night: ["#141A3A", "#3A3A6A"], sunset: ["#5A4A8A", "#F6A868"], battle: ["#6A7A8A", "#D8C8A8"] }[mood];
  const sway = Math.sin(f * 0.04) * 8;
  return (
    <>
      <Layer d={0.1}>
        <Sky top={sky[0]} bottom={sky[1]} />
        {mood === "night" && <g>{Array.from({ length: 50 }, (_, i) => { const r = rng(i + 3); return <circle key={i} cx={-300 + r() * 1700} cy={-300 + r() * 1100} r={1.5 + r() * 3} fill="#FFFFFF" opacity={0.4 + 0.6 * Math.abs(Math.sin(f * 0.05 + i))} />; })}<circle cx={820} cy={260} r={80} fill="#F4F0D8" /><circle cx={850} cy={240} r={70} fill={sky[0]} /></g>}
        {mood === "sunset" && <circle cx={560} cy={1080} r={170} fill="#FFD48A" opacity={0.9} />}
        {mood !== "night" && <Clouds y={-60} n={5} seed={8} speed={0.4} />}
      </Layer>
      {sea && <Layer d={0.3}><g transform={`translate(0 ${sway})`}><Sea y={1130} c1={mood === "night" ? "#2A3A6A" : mood === "sunset" ? "#5A6AA0" : "#3E8AC0"} c2={mood === "night" ? "#10162E" : "#1E4E7A"} seed={2} /></g></Layer>}
      <Layer d={0.75}>
        {/* mast with sail and rigging */}
        <rect x={680} y={-600} width={60} height={2100} fill="#6A4424" stroke={INK} strokeWidth={6} />
        <rect x={696} y={-600} width={14} height={2100} fill="#FFF" opacity={0.12} />
        {[-300, 260].map((yy) => <rect key={yy} x={280} y={yy} width={860} height={26} rx={12} fill="#6A4424" stroke={INK} strokeWidth={5} />)}
        <path d={`M 300 -274 L 1120 -274 Q ${1140 + sway} 0 1110 240 Q 710 ${300 + sway * 2} 310 240 Q ${280 - sway} 0 300 -274 Z`} fill={mood === "night" ? "#B8B4A8" : "#F2EAD6"} stroke={INK} strokeWidth={6} />
        {jolly && <g transform="translate(710 -20) scale(2.4)"><circle cx={0} cy={-8} r={16} fill="#141216" /><path d="M -30 22 L 30 -4 M -30 -4 L 30 22" stroke="#141216" strokeWidth={9} strokeLinecap="round" /></g>}
        {/* shrouds / ratlines */}
        {[-1, 1].map((sd) => <g key={sd} stroke="#3A2A1A" strokeWidth={5}>{[0, 1, 2].map((k) => <line key={k} x1={710} y1={300} x2={710 + sd * (420 + k * 60)} y2={1280} />)}{Array.from({ length: 8 }, (_, k) => <line key={k} x1={710 + sd * (60 + k * 52)} y1={420 + k * 110} x2={710 + sd * (150 + k * 52)} y2={420 + k * 110} strokeWidth={3} />)}</g>)}
        {/* rail + bulwark */}
        <rect x={-500} y={1190} width={2100} height={30} fill="#7A4A26" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 22 }, (_, i) => <rect key={i} x={-480 + i * 100} y={1220} width={22} height={110} fill="#8A5A30" stroke={INK} strokeWidth={4} />)}
        <Planks x={-500} y={1330} w={2100} h={110} base="#7A4A26" n={3} seed={7} />
        <rect x={-500} y={1330} width={2100} height={110} fill="#000" opacity={0.12} />
        <Lantern x={180} y={1120} s={0.8} seed={1} />
      </Layer>
      <Layer d={1}>
        {/* deck planks in perspective */}
        {Array.from({ length: 9 }, (_, j) => { const y0 = 1440 + j * j * 6 + j * 40, y1 = 1440 + (j + 1) * (j + 1) * 6 + (j + 1) * 40; return <g key={j}><rect x={-500} y={y0} width={2100} height={y1 - y0} fill={shade("#9A6A3E", (j % 2) * 0.05 - 0.02)} stroke="#5A3A20" strokeWidth={3} />{Array.from({ length: 6 }, (_, k) => <line key={k} x1={-400 + ((k * 397 + j * 211) % 1900)} y1={y0} x2={-400 + ((k * 397 + j * 211) % 1900)} y2={y1} stroke="#5A3A20" strokeWidth={3} />)}</g>; })}
        <rect x={-500} y={1440} width={2100} height={40} fill="#000" opacity={0.15} />
        <Barrel x={-30} y={1560} s={1.05} />
        <Barrel x={80} y={1600} s={0.95} />
        <Crate x={1060} y={1580} s={1.0} />
        {/* coil of rope */}
        <g transform="translate(980 1640)">{[0, 1, 2].map((k) => <ellipse key={k} cx={0} cy={-k * 12} rx={70 - k * 8} ry={22 - k * 2} fill="none" stroke="#C8A070" strokeWidth={12} />)}<ellipse cx={0} cy={-24} rx={56} ry={18} fill="none" stroke={INK} strokeWidth={3} /></g>
      </Layer>
    </>
  );
};

/** C. the captain's cabin at night */
export const Cabin: React.FC = () => (
  <>
    <Layer d={0.85}>
      <Planks x={-500} y={-300} w={2100} h={1700} base="#6A3E1E" n={16} vertical seed={9} />
      <rect x={-500} y={-300} width={2100} height={1700} fill="#1A1030" opacity={0.35} />
      {/* stern windows with moonlight */}
      {[300, 540, 780].map((x) => <g key={x}><rect x={x - 90} y={520} width={180} height={240} rx={10} fill="#22305A" stroke={INK} strokeWidth={8} /><path d={`M ${x} 520 L ${x} 760 M ${x - 90} 640 L ${x + 90} 640`} stroke={INK} strokeWidth={6} /><circle cx={x + 40} cy={580} r={2} fill="#FFF" /></g>)}
      <circle cx={600} cy={560} r={30} fill="#F4F0D8" />
      <path d="M 200 760 L 880 760 L 1100 1600 L 0 1600 Z" fill="#C8D8FF" opacity={0.08} />
      <Lantern x={940} y={300} s={1.1} seed={2} />
      {/* map on the wall */}
      <g transform="translate(-150 760) rotate(-4)"><rect x={-130} y={-100} width={260} height={200} fill="#E8D6AE" stroke={INK} strokeWidth={5} /><path d="M -90 -40 Q -40 -80 0 -30 Q 40 20 90 -10 M -80 40 Q -20 70 60 50" stroke="#7A5A3A" strokeWidth={5} fill="none" /><path d="M 40 10 l 10 10 m 0 -10 l -10 10" stroke="#C8202A" strokeWidth={5} /></g>
    </Layer>
    <Layer d={1}>
      <Planks x={-500} y={1400} w={2100} h={1000} base="#7A4A26" n={10} seed={11} />
      <rect x={-500} y={1400} width={2100} height={60} fill="#000" opacity={0.25} />
    </Layer>
  </>
);
/** the captain's bed (with blanket), drawn over the captain */
export const Bed: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-330} y={-60} width={660} height={60} fill="#5A3418" stroke={INK} strokeWidth={6} />
    <rect x={-340} y={-300} width={44} height={300} fill="#5A3418" stroke={INK} strokeWidth={6} />
    <path d="M -296 -120 Q 0 -190 330 -110 L 330 -50 L -296 -50 Z" fill="#8A2A3A" stroke={INK} strokeWidth={6} />
    {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${-200 + k * 130} -150 Q ${-170 + k * 130} -100 ${-200 + k * 130} -54`} stroke="#6A1A2A" strokeWidth={6} fill="none" />)}
  </g>
);

/** D. the open sea (wide), for ship-vs-ship shots */
export const OpenSea: React.FC<{ mood?: "day" | "battle" | "tropic" }> = ({ mood = "day" }) => (
  <>
    <Layer d={0.1}>
      <Sky top={mood === "battle" ? "#6A7E98" : "#4E9CE4"} bottom={mood === "battle" ? "#E2D2B0" : "#D8F0F8"} />
      <Clouds y={-40} n={6} seed={12} speed={0.5} />
    </Layer>
    <Layer d={0.5}><Sea y={1000} c1={mood === "tropic" ? "#3EB8C8" : "#3E86B8"} c2={mood === "tropic" ? "#1E7A9A" : "#1E4E7A"} h={1600} seed={3} /></Layer>
  </>
);

/** E. treasure hold */
export const Hold: React.FC = () => (
  <>
    <Layer d={0.85}>
      <Planks x={-500} y={-300} w={2100} h={1800} base="#5A3418" n={18} vertical seed={13} />
      {[200, 700].map((x) => <rect key={x} x={x - 40} y={-300} width={80} height={1800} fill="#4A2A14" stroke={INK} strokeWidth={6} />)}
      <rect x={-500} y={200} width={2100} height={60} fill="#4A2A14" stroke={INK} strokeWidth={6} />
      <Lantern x={450} y={330} s={1.1} seed={4} />
      <circle cx={540} cy={1250} r={520} fill="url(#glowGold)" opacity={0.6} />
    </Layer>
    <Layer d={1}>
      <Planks x={-500} y={1450} w={2100} h={1000} base="#6A3E1E" n={9} seed={14} />
      <GoldPile x={540} y={1560} s={1.6} seed={3} />
      <Chest x={150} y={1640} s={1.1} open={1} />
      <Chest x={940} y={1660} s={1.0} open={1} />
    </Layer>
  </>
);

/** F. a port wall plastered with WANTED posters */
export const PosterWall: React.FC<{ f: number }> = ({ f }) => (
  <>
    <Layer d={0.2}><Sky top="#7A9AC0" bottom="#E4E0D4" /></Layer>
    <Layer d={0.8}>
      <StoneWall x={-500} y={-200} w={2100} h={1700} base="#B8A88E" rows={18} bw={130} seed={17} outline={false} />
      {[[120, 420, -6], [520, 380, 4], [900, 460, -3], [300, 900, 3], [760, 940, -5], [-120, 880, 6], [1150, 880, -4]].map(([x, y, r], i) => <Wanted key={i} x={x} y={y} s={0.85} rot={r} f={f} reward={i % 2 ? "£1000 REWARD" : "£500 REWARD"} />)}
    </Layer>
    <Layer d={1}>
      <rect x={-500} y={1500} width={2100} height={900} fill="#9A8A70" />
      <StoneWall x={-500} y={1500} w={2100} h={900} base="#A89A80" rows={8} bw={160} seed={18} outline={false} />
    </Layer>
  </>
);

/** G. Nassau, New Providence: beach, palms, the little fort and the governor's porch */
export const Nassau: React.FC<{ porch?: boolean }> = ({ porch = false }) => (
  <>
    <Layer d={0.1}><Sky top="#3EA0E8" bottom="#D8F4F8" /><Clouds y={-40} n={5} seed={19} speed={0.3} /><circle cx={860} cy={240} r={110} fill="#FFF4A8" stroke="#F2D040" strokeWidth={8} /></Layer>
    <Layer d={0.35}>
      <Sea y={1080} c1="#46C4D0" c2="#1E8AA8" h={300} seed={4} speed={0.5} />
      <Ship x={220} y={1170} s={0.42} kind="english" flag="jolly" seed={3} />
    </Layer>
    <Layer d={0.65}>
      <path d="M -500 1300 Q 300 1220 1600 1290 L 1600 1600 L -500 1600 Z" fill="#F2DCA0" stroke={INK} strokeWidth={5} />
      {!porch && <g transform="translate(860 1290)"><StoneWall x={-160} y={-170} w={320} h={170} base="#E8DCC0" rows={4} bw={70} seed={20} /><path d="M -160 -170 l 0 -30 l 40 0 l 0 30 m 40 0 l 0 -30 l 40 0 l 0 30 m 40 0 l 0 -30 l 40 0 l 0 30 m 40 0 l 0 -30 l 40 0 l 0 30" fill="#E8DCC0" stroke={INK} strokeWidth={5} /><line x1={0} y1={-200} x2={0} y2={-330} stroke={INK} strokeWidth={6} /><Flag x={0} y={-330} kind="english" s={0.8} /></g>}
      <PalmTree x={-60} y={1330} s={1.1} seed={1} />
      <PalmTree x={1140} y={1320} s={1.2} seed={2} flip />
    </Layer>
    <Layer d={1}>
      <path d="M -500 1480 Q 500 1420 1600 1480 L 1600 2400 L -500 2400 Z" fill="#F4E2B0" />
      {Array.from({ length: 40 }, (_, i) => { const r = rng(i + 30); return <circle key={i} cx={-400 + r() * 1900} cy={1520 + r() * 700} r={3 + r() * 3} fill="#D8C090" />; })}
      {porch && (
        <g>
          <rect x={-500} y={900} width={2100} height={580} fill="#F4EEE2" stroke={INK} strokeWidth={6} />
          {[-260, 1340].map((x) => <rect key={x} x={x - 110} y={1050} width={220} height={300} fill="#5AA0C8" stroke={INK} strokeWidth={6} />)}
          {[-100, 300, 780, 1180].map((x) => <g key={x}><rect x={x - 24} y={900} width={48} height={580} fill="#FBF8F0" stroke={INK} strokeWidth={5} /><rect x={x - 34} y={900} width={68} height={30} fill="#E4DCC8" stroke={INK} strokeWidth={4} /></g>)}
          <path d="M -500 820 L 1600 820 L 1600 900 L -500 900 Z" fill="#C8703A" stroke={INK} strokeWidth={6} />
          <Planks x={-500} y={1480} w={2100} h={900} base="#B08048" n={8} seed={21} />
        </g>
      )}
    </Layer>
  </>
);

/** H. foggy dock at dawn: where Every disappears */
export const FogDock: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Layer d={0.1}><Sky top="#8A98B0" bottom="#DCE2E8" /></Layer>
      <Layer d={0.3}>
        <Sea y={1150} c1="#7A8EA8" c2="#4A5A78" h={400} seed={5} speed={0.3} />
        <Ship x={760} y={1230} s={0.5} kind="english" flag="english" seed={4} sails={false} />
      </Layer>
      <Layer d={1}>
        <Planks x={-500} y={1450} w={2100} h={1000} base="#7A6250" n={9} seed={22} />
        {[-80, 300, 700, 1100].map((x) => <rect key={x} x={x - 22} y={1300} width={44} height={170} fill="#5A4636" stroke={INK} strokeWidth={4} />)}
      </Layer>
      <Layer d={1.2}>
        {Array.from({ length: 10 }, (_, i) => { const r = rng(i + 50); const x = ((r() * 1800 + f * (0.6 + r())) % 2000) - 400; return <Cloud key={i} x={x} y={1100 + r() * 800} s={1.6 + r()} color="#EEF0F4" o={0.55} />; })}
      </Layer>
    </>
  );
};

/** I. parchment world map with the Fancy's route */
export const WorldMap: React.FC<{ route?: number; hunt?: number; f: number }> = ({ route = 1, hunt = 0, f }) => {
  const path = "M 380 600 C 300 800 260 1000 330 1200 C 380 1360 460 1420 520 1360 C 600 1240 700 1100 760 980";
  return (
    <>
      <Layer d={0.5}>
        <rect x={-500} y={-500} width={2100} height={2900} fill="#3A2A1A" />
        <rect x={20} y={280} width={1040} height={1360} rx={20} fill="#ECD8A8" stroke={INK} strokeWidth={8} />
        {Array.from({ length: 24 }, (_, i) => { const r = rng(i + 70); return <circle key={i} cx={60 + r() * 960} cy={320 + r() * 1280} r={30 + r() * 80} fill="#C8AE7E" opacity={0.18} />; })}
        {/* stylised coastlines: Europe, Africa, Arabia, India */}
        <path d="M 300 380 Q 420 340 520 400 Q 560 470 480 520 Q 420 560 380 600 Q 320 560 300 480 Z" fill="#C8B078" stroke="#6A4A2A" strokeWidth={5} />
        <path d="M 360 640 Q 520 620 600 700 Q 640 860 600 1000 Q 560 1180 480 1300 Q 420 1240 400 1100 Q 340 900 360 640 Z" fill="#C8B078" stroke="#6A4A2A" strokeWidth={5} />
        <path d="M 640 620 Q 760 640 800 720 Q 760 800 680 780 Q 640 720 640 620 Z" fill="#C8B078" stroke="#6A4A2A" strokeWidth={5} />
        <path d="M 840 700 Q 940 700 960 780 Q 920 900 880 960 Q 840 880 820 790 Z" fill="#C8B078" stroke="#6A4A2A" strokeWidth={5} />
        <text x={340} y={470} fontFamily={FONT} fontSize={30} fill="#5A3A1A">SPAIN</text>
        <text x={440} y={900} fontFamily={FONT} fontSize={34} fill="#5A3A1A">AFRICA</text>
        <text x={850} y={790} fontFamily={FONT} fontSize={30} fill="#5A3A1A">INDIA</text>
        <text x={640} y={1180} fontFamily="Georgia" fontStyle="italic" fontSize={34} fill="#3A5A7A">Indian Ocean</text>
        {/* compass rose */}
        <g transform="translate(180 1460)"><circle r={70} fill="none" stroke="#6A4A2A" strokeWidth={4} /><path d="M 0 -80 L 14 0 L 0 80 L -14 0 Z M -80 0 L 0 14 L 80 0 L 0 -14 Z" fill="#8A6A3A" stroke="#4A2A14" strokeWidth={3} /><text y={-90} textAnchor="middle" fontFamily={FONT} fontSize={28} fill="#4A2A14">N</text></g>
        {route > 0 && <path d={path} fill="none" stroke="#C8202A" strokeWidth={9} strokeDasharray="22 14" strokeLinecap="round" pathLength={1000} strokeDashoffset={0} style={{ strokeDasharray: `${route * 1000} 1000` }} />}
        {hunt > 0 && Array.from({ length: 9 }, (_, i) => { const r = rng(i + 90); const x = 120 + r() * 860, y = 380 + r() * 1150; const k = Math.min(1, Math.max(0, hunt * 3 - i * 0.25)); return k > 0 ? <g key={i} transform={`translate(${x} ${y}) scale(${k * 0.32}) rotate(${Math.sin(f * 0.05 + i) * 6})`}><Ship x={0} y={0} kind="english" flag="english" seed={i} /></g> : null; })}
      </Layer>
    </>
  );
};
