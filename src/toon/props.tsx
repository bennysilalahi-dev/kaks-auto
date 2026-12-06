import React from "react";
import { useCurrentFrame } from "remotion";
import { INK } from "./Toon";
import { Twinkles } from "./lib";

/* ======================================================================== *
 *  Story props: St Edward's Crown, the Sovereign's Orb, the Sceptre, the    *
 *  mallet, the file/saw, a purse of coins, the royal pardon, a halberd.      *
 *  Drawn centred on their own origin unless noted ("hand" props hang along  *
 *  +y from the grip, so they follow the forearm).                           *
 * ======================================================================== */

/** St Edward's Crown, ~200 wide, origin at the bottom centre of the band. flat = 0..1 squashed by the mallet */
export const Crown: React.FC<{ x?: number; y?: number; s?: number; flat?: number; glint?: boolean }> = ({ x = 0, y = 0, s = 1, flat = 0, glint = true }) => {
  const sy = 1 - flat * 0.72, sx = 1 + flat * 0.35;
  const archH = 150 * (1 - flat * 0.2);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * sx} ${s * sy})`}>
      {/* purple cap */}
      <path d={`M -88 -40 Q -92 ${-archH + 10} 0 ${-archH + 4} Q 92 ${-archH + 10} 88 -40 Z`} fill="url(#purple)" stroke={INK} strokeWidth={5} />
      {/* arches */}
      <path d={`M -92 -46 Q -96 ${-archH - 10} 0 ${-archH - 6} Q 96 ${-archH - 10} 92 -46`} fill="none" stroke={INK} strokeWidth={22} />
      <path d={`M -92 -46 Q -96 ${-archH - 10} 0 ${-archH - 6} Q 96 ${-archH - 10} 92 -46`} fill="none" stroke="url(#gold)" strokeWidth={14} />
      <path d={`M 0 -46 L 0 ${-archH - 6}`} stroke={INK} strokeWidth={22} />
      <path d={`M 0 -46 L 0 ${-archH - 6}`} stroke="#F2C440" strokeWidth={14} />
      {[-0.55, -0.2, 0.2, 0.55].map((q) => <circle key={q} cx={q * 150} cy={-46 - (archH - 40) * Math.sqrt(1 - q * q) * 0.98} r={6} fill="#FBF8F0" stroke={INK} strokeWidth={2} />)}
      {/* monde + cross */}
      <circle cx={0} cy={-archH - 22} r={18} fill="url(#gold)" stroke={INK} strokeWidth={4} />
      <path d={`M -14 ${-archH - 56} h 28 M 0 ${-archH - 70} v 30`} stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <path d={`M -14 ${-archH - 56} h 28 M 0 ${-archH - 70} v 30`} stroke="#F2C440" strokeWidth={7} strokeLinecap="round" />
      {/* crosses-pattée and fleurs on the band */}
      {[-70, 0, 70].map((xx) => <path key={xx} d={`M ${xx - 18} -40 L ${xx - 10} -76 L ${xx} -70 L ${xx + 10} -76 L ${xx + 18} -40 Z`} fill="url(#gold)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />)}
      {[-35, 35].map((xx) => <path key={xx} d={`M ${xx - 12} -40 Q ${xx - 16} -62 ${xx} -70 Q ${xx + 16} -62 ${xx + 12} -40 Z`} fill="url(#gold)" stroke={INK} strokeWidth={4} />)}
      {[-70, 0, 70].map((xx, i) => <circle key={xx} cx={xx} cy={-58} r={6} fill={["#2E62C8", "#D8202E", "#2E9A52"][i]} stroke={INK} strokeWidth={2} />)}
      {/* gold band with gems + ermine */}
      <rect x={-96} y={-44} width={192} height={30} rx={6} fill="url(#goldH)" stroke={INK} strokeWidth={5} />
      {[-72, -36, 0, 36, 72].map((xx, i) => <ellipse key={xx} cx={xx} cy={-29} rx={9} ry={7} fill={["#D8202E", "#2E62C8", "#E8E4F4", "#2E9A52", "#D8202E"][i]} stroke={INK} strokeWidth={2.5} />)}
      <rect x={-100} y={-16} width={200} height={20} rx={10} fill="#FBF8F0" stroke={INK} strokeWidth={5} />
      {[-70, -30, 10, 50, 85].map((xx) => <path key={xx} d={`M ${xx} -10 l 3 8 l -6 0 Z`} fill={INK} />)}
      {glint && flat < 0.5 && <Twinkles x={0} y={-80} r={110} n={5} s={0.8} seed={7} />}
    </g>
  );
};

/** Sovereign's Orb, radius ~60, origin centre. dent squashes it a little */
export const Orb: React.FC<{ x?: number; y?: number; s?: number; glint?: boolean }> = ({ x = 0, y = 0, s = 1, glint = true }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={60} fill="url(#gold)" stroke={INK} strokeWidth={5} />
    <path d="M -60 0 Q 0 16 60 0" stroke={INK} strokeWidth={16} fill="none" />
    <path d="M -60 0 Q 0 16 60 0" stroke="#FFE680" strokeWidth={9} fill="none" />
    <path d="M 0 8 Q -10 -30 0 -60" stroke={INK} strokeWidth={14} fill="none" />
    <path d="M 0 8 Q -10 -30 0 -60" stroke="#FFE680" strokeWidth={7} fill="none" />
    {[-34, 0, 34].map((xx, i) => <circle key={xx} cx={xx} cy={6 + Math.abs(xx) * -0.1} r={6} fill={["#2E9A52", "#D8202E", "#2E62C8"][i]} stroke={INK} strokeWidth={2} />)}
    <ellipse cx={-22} cy={-28} rx={14} ry={9} fill="#FFF" opacity={0.6} transform="rotate(-30 -22 -28)" />
    <path d="M -14 -78 h 28 M 0 -96 v 36" stroke={INK} strokeWidth={14} strokeLinecap="round" />
    <path d="M -14 -78 h 28 M 0 -96 v 36" stroke="#F2C440" strokeWidth={7} strokeLinecap="round" />
    {glint && <Twinkles x={0} y={-10} r={70} n={3} s={0.6} seed={9} />}
  </g>
);

/** Sceptre with the Cross, length ~ 420 along +y from origin (origin = top). cut = 0..1 sawn through the middle */
export const Sceptre: React.FC<{ x?: number; y?: number; s?: number; rot?: number; half?: "top" | "bottom" | "both"; gap?: number }> = ({ x = 0, y = 0, s = 1, rot = 0, half = "both", gap = 0 }) => {
  const top = (
    <g>
      <path d="M -24 70 Q -40 30 0 -6 Q 40 30 24 70 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} />
      <circle cx={0} cy={36} r={12} fill="#C8E8F8" stroke={INK} strokeWidth={3} />
      <path d="M -14 -26 h 28 M 0 -44 v 40" stroke={INK} strokeWidth={13} strokeLinecap="round" />
      <path d="M -14 -26 h 28 M 0 -44 v 40" stroke="#F2C440" strokeWidth={6} strokeLinecap="round" />
      <rect x={-8} y={70} width={16} height={140} fill="url(#goldH)" stroke={INK} strokeWidth={4} />
      <rect x={-13} y={120} width={26} height={14} rx={5} fill="#F2C440" stroke={INK} strokeWidth={3} />
    </g>
  );
  const bottom = (
    <g transform={`translate(0 ${gap})`}>
      <rect x={-8} y={210} width={16} height={180} fill="url(#goldH)" stroke={INK} strokeWidth={4} />
      <rect x={-14} y={290} width={28} height={16} rx={5} fill="#F2C440" stroke={INK} strokeWidth={3} />
      <ellipse cx={0} cy={396} rx={16} ry={12} fill="#F2C440" stroke={INK} strokeWidth={4} />
    </g>
  );
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>{half !== "bottom" && top}{half !== "top" && bottom}</g>;
};

/** wooden mallet in hand space: handle along +y from the grip, head at the end */
export const Mallet: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) translate(0 -26)`}>
    <rect x={-8} y={0} width={16} height={150} rx={6} fill="#B07A44" stroke={INK} strokeWidth={4} />
    <rect x={-50} y={140} width={100} height={60} rx={12} fill="#8A5A30" stroke={INK} strokeWidth={5} />
    <rect x={-50} y={148} width={14} height={44} fill="#6A4424" />
    <rect x={36} y={148} width={14} height={44} fill="#6A4424" />
    <rect x={-40} y={146} width={60} height={8} rx={4} fill="#FFF" opacity={0.25} />
  </g>
);
/** a coarse file/saw blade in hand space */
export const Saw: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) translate(0 -20)`}>
    <rect x={-14} y={-4} width={28} height={48} rx={10} fill="#8A5A30" stroke={INK} strokeWidth={4} />
    <path d={`M -10 44 L 10 44 L 18 230 L -6 230 Z`} fill="#C8D0D8" stroke={INK} strokeWidth={4} />
    <path d={Array.from({ length: 12 }, (_, i) => `${i ? "L" : "M"} ${18 + (i % 2) * 8} ${54 + i * 15}`).join(" ")} stroke={INK} strokeWidth={3} fill="none" />
    <path d="M -2 50 L 2 220" stroke="#FFF" strokeOpacity={0.6} strokeWidth={3} />
  </g>
);
export const Halberd: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) translate(0 -260)`}>
    <rect x={-6} y={0} width={12} height={460} fill="#7A5230" stroke={INK} strokeWidth={4} />
    <path d="M 0 -60 L 10 0 L -10 0 Z" fill="#D8DEE6" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M 6 10 Q 70 10 66 60 Q 40 40 6 56 Z" fill="#D8DEE6" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M -6 18 L -40 30 L -6 44 Z" fill="#D8DEE6" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <rect x={-10} y={70} width={20} height={14} fill="#C8202A" stroke={INK} strokeWidth={3} />
  </g>
);
export const Coin: React.FC<{ x: number; y: number; s?: number; spin?: number }> = ({ x, y, s = 1, spin = 0 }) => {
  const k = Math.abs(Math.cos(spin)) * 0.85 + 0.15;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * k} ${s})`}>
      <circle r={26} fill="url(#gold)" stroke={INK} strokeWidth={4} />
      <circle r={17} fill="none" stroke="#A87018" strokeWidth={3} />
      <text y={9} textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize={24} fill="#A87018">£</text>
    </g>
  );
};
/** purse of coins, origin at the bottom. hand version hangs from the drawstring */
export const Pouch: React.FC<{ x?: number; y?: number; s?: number; hand?: boolean }> = ({ x = 0, y = 0, s = 1, hand = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) ${hand ? "translate(0 110)" : ""}`}>
    <path d="M -24 -100 Q -70 -70 -66 -30 Q -64 4 0 4 Q 64 4 66 -30 Q 70 -70 24 -100 Z" fill="#B0783A" stroke={INK} strokeWidth={5} />
    <path d="M -28 -100 Q 0 -88 28 -100 L 22 -118 Q 0 -108 -22 -118 Z" fill="#9A6630" stroke={INK} strokeWidth={4} />
    <path d="M -26 -98 Q 0 -86 26 -98" stroke="#E8C048" strokeWidth={5} fill="none" />
    <text x={0} y={-30} textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize={46} fill="#F2C440" stroke={INK} strokeWidth={2}>£</text>
    <path d="M -40 -70 Q -50 -40 -40 -16" stroke="#FFF" strokeOpacity={0.25} strokeWidth={9} fill="none" />
    {[-14, 6, 20].map((xx, i) => <circle key={i} cx={xx} cy={-118 - i * 4} r={10} fill="url(#gold)" stroke={INK} strokeWidth={3} />)}
  </g>
);
/** royal pardon scroll with the great seal; open = 0..1 unroll */
export const Pardon: React.FC<{ x?: number; y?: number; s?: number; open?: number; stamped?: number }> = ({ x = 0, y = 0, s = 1, open = 1, stamped = 0 }) => {
  const h = 40 + 300 * open;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-130} y={-h / 2} width={260} height={h} fill="#F4E8C8" stroke={INK} strokeWidth={5} />
      {open > 0.6 && (
        <g opacity={(open - 0.6) / 0.4}>
          <text x={0} y={-h / 2 + 62} textAnchor="middle" fontFamily="Georgia" fontStyle="italic" fontWeight="bold" fontSize={40} fill="#3A2A1A">Pardon</text>
          {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M -96 ${-h / 2 + 100 + i * 30} q 48 -6 96 0 t 96 0`} stroke="#7A6A54" strokeWidth={4} fill="none" />)}
          <text x={60} y={h / 2 - 26} textAnchor="middle" fontFamily="Georgia" fontStyle="italic" fontSize={28} fill="#3A2A1A">Charles R</text>
        </g>
      )}
      <rect x={-146} y={-h / 2 - 18} width={292} height={30} rx={15} fill="#E4D4AC" stroke={INK} strokeWidth={5} />
      <rect x={-146} y={h / 2 - 12} width={292} height={30} rx={15} fill="#E4D4AC" stroke={INK} strokeWidth={5} />
      {stamped > 0 && (
        <g transform={`translate(-60 ${h / 2 - 60}) scale(${stamped})`}>
          <circle r={40} fill="#B8141E" stroke={INK} strokeWidth={4} />
          <circle r={28} fill="none" stroke="#7A0A10" strokeWidth={4} />
          <path d="M -14 8 L -18 -12 L -7 -2 L 0 -16 L 7 -2 L 18 -12 L 14 8 Z" fill="#7A0A10" />
          <path d="M -20 36 L -30 70 L -16 62 L -6 74 L 0 38" fill="#B8141E" stroke={INK} strokeWidth={3} />
        </g>
      )}
    </g>
  );
};
/** the royal seal stamp, in hand space (handle at the grip, face at +y) */
export const Stamp: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) translate(0 -20)`}>
    <ellipse cx={0} cy={0} rx={18} ry={22} fill="#6A4424" stroke={INK} strokeWidth={4} />
    <rect x={-8} y={14} width={16} height={60} fill="#8A5A30" stroke={INK} strokeWidth={4} />
    <rect x={-36} y={72} width={72} height={24} rx={6} fill="url(#goldH)" stroke={INK} strokeWidth={4} />
  </g>
);
export const Quill: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d="M 0 60 Q -30 -40 10 -110 Q 30 -40 0 60 Z" fill="#FBF8F0" stroke={INK} strokeWidth={4} />
    <path d="M 0 60 L 6 -100" stroke="#B8B0A0" strokeWidth={3} />
  </g>
);
/** a big ring of keys (Talbot Edwards's) */
export const KeyRing: React.FC<{ x?: number; y?: number; s?: number }> = ({ x = 0, y = 0, s = 1 }) => {
  const f = useCurrentFrame();
  const sw = Math.sin(f * 0.2) * 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${sw})`}>
      <circle r={22} fill="none" stroke="#C8A040" strokeWidth={6} />
      {[-30, 0, 30].map((a) => <g key={a} transform={`rotate(${a}) translate(0 22)`}><rect x={-4} y={0} width={8} height={46} fill="#C8A040" stroke={INK} strokeWidth={2} /><rect x={0} y={34} width={16} height={6} fill="#C8A040" /><rect x={0} y={42} width={12} height={6} fill="#C8A040" /></g>)}
    </g>
  );
};
