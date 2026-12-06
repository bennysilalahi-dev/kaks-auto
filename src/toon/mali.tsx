import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT } from "../three/common";
import { Clouds, Flagstones, Layer, rng, Rug, shade, Sky } from "./lib";
import { Sea } from "./pirate";
import { INK } from "./Toon";

/* ======================================================================== *
 *  Sets for the Mansa Musa Short (Mali Empire / Mamluk Cairo, 1324), in the *
 *  same illustrated 2D style: a Sudano-Sahelian mud palace with toron      *
 *  beams, the savanna, Saharan dunes with the caravan, Giza, the streets   *
 *  and market of Cairo, and the Sultan's striped-arch hall in the Citadel. *
 * ======================================================================== */

export const FLOOR = 1640;

/* ---------------------------------- props ---------------------------------- */
export const Baobab: React.FC<{ x: number; y: number; s?: number; flip?: boolean }> = ({ x, y, s = 1, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
    <path d="M -70 0 Q -60 -120 -50 -220 Q -90 -250 -130 -300 M 50 -220 Q 90 -260 120 -320 M -10 -230 Q -20 -290 -10 -340 M 20 -230 Q 40 -290 60 -330" stroke={INK} strokeWidth={22} strokeLinecap="round" fill="none" />
    <path d="M -70 0 Q -60 -120 -50 -220 Q -90 -250 -130 -300 M 50 -220 Q 90 -260 120 -320 M -10 -230 Q -20 -290 -10 -340 M 20 -230 Q 40 -290 60 -330" stroke="#8A6A4E" strokeWidth={12} strokeLinecap="round" fill="none" />
    <path d="M -80 0 Q -90 -130 -54 -230 L 56 -230 Q 92 -130 80 0 Z" fill="#9A7A5A" stroke={INK} strokeWidth={6} />
    <path d="M 20 -220 Q 40 -120 30 0" stroke="#000" strokeOpacity={0.15} strokeWidth={14} fill="none" />
    {[[-130, -305], [120, -325], [-10, -345], [60, -335], [-60, -280]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy} rx={70} ry={34} fill={i % 2 ? "#6A8A3A" : "#7A9A44"} stroke={INK} strokeWidth={5} />)}
  </g>
);
export const Acacia: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M 0 0 L 4 -120 L -40 -170 M 4 -120 L 50 -180" stroke={INK} strokeWidth={14} strokeLinecap="round" fill="none" />
    <path d="M 0 0 L 4 -120 L -40 -170 M 4 -120 L 50 -180" stroke="#6A4A2E" strokeWidth={7} strokeLinecap="round" fill="none" />
    <path d="M -150 -170 Q -80 -230 0 -220 Q 90 -235 160 -180 Q 60 -160 0 -168 Q -80 -160 -150 -170 Z" fill="#6A8A34" stroke={INK} strokeWidth={5} />
  </g>
);
/** the royal silk parasol of the Mali court, topped with a golden bird */
export const Parasol: React.FC<{ x: number; y: number; s?: number; tilt?: number }> = ({ x, y, s = 1, tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tilt})`}>
    <rect x={-6} y={-460} width={12} height={460} fill="#6A4424" stroke={INK} strokeWidth={4} />
    <path d="M -190 -400 Q -170 -520 0 -540 Q 170 -520 190 -400 Q 150 -420 115 -400 Q 75 -425 38 -400 Q 0 -425 -38 -400 Q -75 -425 -115 -400 Q -150 -420 -190 -400 Z" fill="#2E8A4A" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    <path d="M -150 -440 Q 0 -500 150 -440" stroke="#E8B830" strokeWidth={8} fill="none" />
    {[-115, -38, 38, 115].map((xx) => <g key={xx}><path d={`M ${xx} -400 l -8 30 l 16 0 Z`} fill="#E8B830" stroke={INK} strokeWidth={3} /></g>)}
    {/* golden bird */}
    <g transform="translate(0 -560)">
      <path d="M -34 0 Q -10 -36 26 -24 L 46 -34 L 36 -14 Q 30 8 -4 10 Q -24 10 -34 0 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      <path d="M -8 -6 Q -30 -40 -58 -36 Q -40 -14 -14 2 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} />
      <circle cx={22} cy={-20} r={3} fill={INK} />
    </g>
  </g>
);
/** gold bar, origin at the bottom centre */
export const GoldBar: React.FC<{ x: number; y: number; s?: number; rot?: number }> = ({ x, y, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -60 0 L -44 -34 L 44 -34 L 60 0 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    <path d="M -44 -34 L 44 -34 L 38 -24 L -38 -24 Z" fill="#FFF2A8" opacity={0.7} />
  </g>
);
/** gold nugget the king holds (as on the Catalan Atlas) */
export const Nugget: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <circle r={60} fill="url(#glowGold)" />
    <path d="M -26 -4 Q -30 -26 -8 -30 Q 14 -36 26 -18 Q 34 4 18 20 Q -4 32 -20 18 Q -32 8 -26 -4 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} />
    <path d="M -12 -18 Q 0 -24 10 -18" stroke="#FFF6C0" strokeWidth={5} strokeLinecap="round" fill="none" />
  </g>
);
export const Sack: React.FC<{ x: number; y: number; s?: number; spill?: boolean; empty?: boolean }> = ({ x, y, s = 1, spill, empty }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d={empty ? "M -40 0 Q -50 -30 -30 -50 Q 0 -40 30 -50 Q 50 -30 40 0 Z" : "M -46 0 Q -62 -60 -34 -100 Q 0 -118 34 -100 Q 62 -60 46 0 Z"} fill="#C8A070" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    {!empty && <path d="M -30 -100 Q 0 -86 30 -100" stroke="#8A6A3A" strokeWidth={5} fill="none" />}
    {spill && !empty && [[-8, -104], [10, -110], [26, -98]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={13} fill="url(#gold)" stroke={INK} strokeWidth={3} />)}
  </g>
);

/** camel in side view, facing +x, origin between the feet. walk = phase. load: gold sacks / chests */
export const Camel: React.FC<{ x: number; y: number; s?: number; walk?: number | null; load?: "gold" | "empty" | "none"; flip?: boolean; expr?: "smug" | "neutral" | "tired"; chew?: number; necklace?: boolean }> = ({ x, y, s = 1, walk = null, load = "none", flip, expr = "neutral", chew = 0, necklace }) => {
  const ph = walk ?? 0;
  const amp = walk === null ? 0 : 22;
  const bob = walk === null ? 0 : Math.abs(Math.sin(ph)) * 6;
  const leg = (lx: number, a: number, k: number) => (
    <g key={lx} transform={`translate(${lx} -190) rotate(${a})`}>
      <path d={`M 0 0 L ${-4 + k} 100 L 0 190`} stroke={INK} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={`M 0 0 L ${-4 + k} 100 L 0 190`} stroke="#D8A868" strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <ellipse cx={8} cy={192} rx={22} ry={9} fill="#5A3A20" stroke={INK} strokeWidth={3} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={4} rx={190} ry={16} fill="#000" opacity={0.18} />
      <g transform={`translate(0 ${-bob})`}>
        {leg(-120, -Math.sin(ph + Math.PI) * amp, 6)}
        {leg(100, -Math.sin(ph) * amp, 6)}
        {/* body + hump */}
        <path d="M -170 -200 Q -190 -280 -120 -300 Q -70 -400 10 -330 Q 60 -300 120 -300 Q 180 -290 170 -210 Q 160 -170 0 -170 Q -160 -170 -170 -200 Z" fill="#D8A868" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <path d="M -150 -200 Q 0 -160 150 -200" stroke="#B8884A" strokeWidth={14} fill="none" opacity={0.6} />
        {/* tail */}
        <path d="M -168 -250 Q -200 -230 -196 -190" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
        {/* neck + head */}
        <path d="M 140 -280 Q 200 -300 210 -380 Q 216 -440 250 -450 Q 300 -456 316 -430 Q 322 -410 300 -404 Q 270 -400 262 -380 Q 250 -300 180 -230 Z" fill="#D8A868" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        <ellipse cx={252} cy={-458} rx={9} ry={14} fill="#B8884A" stroke={INK} strokeWidth={3} />
        {expr === "tired" ? <path d="M 270 -438 l 16 0" stroke={INK} strokeWidth={5} strokeLinecap="round" /> : <g><circle cx={278} cy={-436} r={8} fill={INK} /><circle cx={276} cy={-439} r={2.5} fill="#FFF" /></g>}
        {expr === "smug" && <path d="M 266 -450 l 22 6" stroke={INK} strokeWidth={5} strokeLinecap="round" />}
        <path d={`M 300 ${-416 + chew * 4} Q 310 ${-410 + chew * 6} 316 ${-418}`} stroke={INK} strokeWidth={4} fill="none" strokeLinecap="round" />
        {necklace && <g><path d="M 196 -360 Q 230 -330 256 -384" stroke="#E8B830" strokeWidth={8} fill="none" /><circle cx={226} cy={-344} r={14} fill="url(#gold)" stroke={INK} strokeWidth={3} /></g>}
        {leg(-90, -Math.sin(ph) * amp, 0)}
        {leg(130, -Math.sin(ph + Math.PI) * amp, 0)}
        {/* blanket + load */}
        <path d="M -110 -300 Q -40 -350 40 -320 L 60 -230 Q -30 -210 -120 -240 Z" fill="#B8282E" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d="M -112 -250 Q -30 -222 58 -242" stroke="#E8B830" strokeWidth={8} fill="none" />
        {load !== "none" && (
          <g>
            <Sack x={-70} y={-250} s={0.95} spill={load === "gold"} empty={load === "empty"} />
            <Sack x={20} y={-250} s={1.05} spill={load === "gold"} empty={load === "empty"} />
            {load === "gold" && <g><circle cx={-20} cy={-330} r={70} fill="url(#glowGold)" opacity={0.6} /><GoldBar x={-30} y={-340} s={0.7} rot={-8} /></g>}
          </g>
        )}
      </g>
    </g>
  );
};

/** a money-changer's price board: GOLD = n dirhams, with a little chart */
export const PriceBoard: React.FC<{ x: number; y: number; s?: number; price: number; trend?: number; title?: string }> = ({ x, y, s = 1, price, trend = 0, title = "1 GOLD COIN" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-230} y={-200} width={460} height={400} rx={14} fill="#5A3A20" stroke={INK} strokeWidth={8} />
    <rect x={-206} y={-176} width={412} height={352} rx={8} fill="#2E3A2E" stroke={INK} strokeWidth={4} />
    <text x={0} y={-118} textAnchor="middle" fontFamily={FONT} fontSize={44} fill="#F4EEDC">{title}</text>
    <text x={0} y={-24} textAnchor="middle" fontFamily={FONT} fontSize={96} fill={trend < 0 ? "#FF7A6A" : "#FFE680"} stroke={INK} strokeWidth={4} paintOrder="stroke">{`= ${price}`}</text>
    <text x={0} y={22} textAnchor="middle" fontFamily={FONT} fontSize={34} fill="#C8D4C0">DIRHAMS</text>
    <polyline points={`-170,${110} -110,${100} -50,${106} 10,${96 + Math.max(0, -trend) * 0}`} fill="none" stroke="#F4EEDC" strokeWidth={6} strokeLinejoin="round" />
    {trend !== 0 && <g><polyline points={`10,96 ${10 + 160 * Math.min(1, Math.abs(trend))},${96 + 60 * Math.min(1, Math.abs(trend))}`} fill="none" stroke="#FF5A4A" strokeWidth={8} strokeLinecap="round" />{Math.abs(trend) >= 1 && <path d="M 170 156 l -30 -2 l 20 -24 Z" fill="#FF5A4A" />}</g>}
  </g>
);
/** a hand-held balance scale, origin at the top hook */
export const Balance: React.FC<{ x: number; y: number; s?: number; tip?: number; left?: React.ReactNode; right?: React.ReactNode }> = ({ x, y, s = 1, tip = 0, left, right }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-8} y={0} width={16} height={60} fill="#B8882A" stroke={INK} strokeWidth={3} />
    <g transform={`translate(0 60) rotate(${tip})`}>
      <rect x={-180} y={-8} width={360} height={16} rx={8} fill="url(#goldH)" stroke={INK} strokeWidth={4} />
      {[-1, 1].map((sd) => (
        <g key={sd} transform={`translate(${sd * 170} 0) rotate(${-tip})`}>
          <path d="M 0 0 L -60 130 M 0 0 L 60 130" stroke={INK} strokeWidth={3} />
          <path d="M -80 130 Q 0 170 80 130 Z" fill="url(#gold)" stroke={INK} strokeWidth={4} />
          <g transform="translate(0 130)">{sd < 0 ? left : right}</g>
        </g>
      ))}
    </g>
  </g>
);
/** IOU note: unrolls, optional signature / stamp */
export const IOU: React.FC<{ x?: number; y?: number; s?: number; open?: number; signed?: number; amount?: string }> = ({ x = 0, y = 0, s = 1, open = 1, signed = 0, amount = "A LOT OF GOLD" }) => {
  const h = 40 + 320 * open;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-150} y={-h / 2} width={300} height={h} fill="#F4E8C8" stroke={INK} strokeWidth={5} />
      {open > 0.6 && (
        <g opacity={(open - 0.6) / 0.4}>
          <text x={0} y={-h / 2 + 76} textAnchor="middle" fontFamily={FONT} fontSize={68} fill="#8A1A1A">I.O.U.</text>
          <text x={0} y={-h / 2 + 130} textAnchor="middle" fontFamily={FONT} fontSize={28} fill="#3A2A1A">{amount}</text>
          {[0, 1, 2].map((i) => <path key={i} d={`M -110 ${-h / 2 + 168 + i * 28} q 55 -6 110 0 t 110 0`} stroke="#7A6A54" strokeWidth={4} fill="none" />)}
          {signed > 0 && <path d={`M -90 ${h / 2 - 50} q 20 -40 40 0 t 40 -10 q 20 -30 30 10 t 60 -14`} stroke="#1A1A6A" strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray="400" strokeDashoffset={400 * (1 - Math.min(1, signed))} />}
        </g>
      )}
      <rect x={-166} y={-h / 2 - 18} width={332} height={30} rx={15} fill="#E4D4AC" stroke={INK} strokeWidth={5} />
      <rect x={-166} y={h / 2 - 12} width={332} height={30} rx={15} fill="#E4D4AC" stroke={INK} strokeWidth={5} />
    </g>
  );
};
/** wall calendar flipping through years */
export const YearCal: React.FC<{ x: number; y: number; s?: number; year: number; flip?: number }> = ({ x, y, s = 1, year, flip = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-170} y={-200} width={340} height={380} rx={14} fill="#FBF6EC" stroke={INK} strokeWidth={7} />
    <rect x={-170} y={-200} width={340} height={90} rx={14} fill="#B8282E" stroke={INK} strokeWidth={7} />
    {[-90, 90].map((xx) => <rect key={xx} x={xx - 10} y={-224} width={20} height={50} rx={8} fill="#5A5A60" stroke={INK} strokeWidth={4} />)}
    <text x={0} y={-140} textAnchor="middle" fontFamily={FONT} fontSize={44} fill="#FFF">YEAR</text>
    <text x={0} y={60} textAnchor="middle" fontFamily={FONT} fontSize={130} fill={INK}>{year}</text>
    {flip > 0 && flip < 1 && <path d={`M -170 -110 L 170 -110 L ${170 - flip * 40} ${180 - flip * 300} L ${-170 + flip * 40} ${180 - flip * 300} Z`} fill="#EDE6D6" stroke={INK} strokeWidth={4} opacity={0.95} />}
  </g>
);
export const MosqueLamp: React.FC<{ x: number; y: number; s?: number; seed?: number }> = ({ x, y, s = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const fl = 0.85 + Math.sin(f * 0.4 + seed) * 0.1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <line x1={0} y1={-300} x2={0} y2={-40} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={10} r={130 * fl} fill="url(#glowF)" />
      <path d="M -30 -40 L 30 -40 L 22 0 Q 46 20 36 50 Q 0 70 -36 50 Q -46 20 -22 0 Z" fill="#E8F0D8" fillOpacity={0.7} stroke={INK} strokeWidth={4} />
      <path d="M -36 30 Q 0 40 36 30" stroke="#2E7A8A" strokeWidth={6} fill="none" />
      <path d="M -26 -24 L 26 -24" stroke="#B8282E" strokeWidth={5} />
      <ellipse cx={0} cy={30} rx={10} ry={14 * fl} fill="#FFD27A" />
    </g>
  );
};
export const Tent: React.FC<{ x: number; y: number; s?: number; c1?: string; c2?: string }> = ({ x, y, s = 1, c1 = "#F4EEDC", c2 = "#B8282E" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -200 0 L 0 -230 L 200 0 Z" fill={c1} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
    {[-1, 1].map((sd) => <path key={sd} d={`M 0 -230 L ${sd * 100} 0`} stroke={c2} strokeWidth={14} />)}
    <path d="M -40 0 L 0 -110 L 40 0 Z" fill="#3A2418" stroke={INK} strokeWidth={4} />
    <path d="M 0 -230 L 0 -290" stroke={INK} strokeWidth={6} />
    <path d="M 0 -290 L 60 -276 L 0 -262 Z" fill="#2E8A4A" stroke={INK} strokeWidth={3} />
  </g>
);
const Dome: React.FC<{ x: number; y: number; w: number; c?: string; stripes?: boolean }> = ({ x, y, w, c = "#D8C49A", stripes }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-w * 0.55} y={-10} width={w * 1.1} height={40} fill={shade(c, -0.08)} stroke={INK} strokeWidth={5} />
    <path d={`M ${-w / 2} -10 Q ${-w / 2} ${-w * 0.9} 0 ${-w * 1.05} Q ${w / 2} ${-w * 0.9} ${w / 2} -10 Z`} fill={c} stroke={INK} strokeWidth={5} />
    {stripes && [-0.3, 0, 0.3].map((k) => <path key={k} d={`M ${k * w} -10 Q ${k * w * 0.8} ${-w * 0.7} 0 ${-w * 1.05}`} stroke={shade(c, -0.25)} strokeWidth={5} fill="none" />)}
    <path d={`M 0 ${-w * 1.05} v -30`} stroke={INK} strokeWidth={5} />
    <path d={`M -10 ${-w * 1.05 - 40} a 10 10 0 1 0 20 0 a 6 6 0 1 1 -20 0`} fill="#E8B830" />
  </g>
);
const Minaret: React.FC<{ x: number; y: number; h: number; c?: string }> = ({ x, y, h, c = "#E8DCC0" }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-28} y={-h} width={56} height={h} fill={c} stroke={INK} strokeWidth={5} />
    <rect x={-38} y={-h * 0.62} width={76} height={14} fill={shade(c, -0.15)} stroke={INK} strokeWidth={4} />
    <rect x={-22} y={-h * 1.25} width={44} height={h * 0.25} fill={c} stroke={INK} strokeWidth={5} />
    <rect x={-32} y={-h * 1.02} width={64} height={12} fill={shade(c, -0.15)} stroke={INK} strokeWidth={4} />
    {[0.3, 0.5, 0.8].map((k) => <rect key={k} x={-8} y={-h * k} width={16} height={26} rx={8} fill="#3A2A22" />)}
    <path d={`M -26 ${-h * 1.25} Q -26 ${-h * 1.25 - 50} 0 ${-h * 1.25 - 66} Q 26 ${-h * 1.25 - 50} 26 ${-h * 1.25} Z`} fill={c} stroke={INK} strokeWidth={5} />
    <path d={`M 0 ${-h * 1.25 - 66} v -24`} stroke={INK} strokeWidth={4} />
  </g>
);

/* ======================================================================== */
/*  Sets                                                                    */
/* ======================================================================== */
/** A. the court of Mali: savanna, a great mud palace with toron beams, red-earth courtyard */
export const MaliCourt: React.FC<{ glow?: number }> = ({ glow = 0 }) => {
  const r = rng(5);
  return (
    <>
      <Layer d={0.1}><Sky top="#4E9ADA" bottom="#F8DCA8" /><Clouds y={-60} n={4} seed={11} speed={0.25} /><circle cx={240} cy={300} r={90} fill="#FFF2B0" stroke="#F2C860" strokeWidth={8} /></Layer>
      <Layer d={0.3}>
        <path d="M -500 1180 Q 200 1080 700 1140 Q 1200 1090 1600 1160 L 1600 1400 L -500 1400 Z" fill="#B8A050" stroke={INK} strokeWidth={5} />
        <Acacia x={-160} y={1170} s={0.9} />
        <Baobab x={1200} y={1180} s={0.9} />
      </Layer>
      <Layer d={0.55}>
        {/* the palace: adobe walls, buttress cones, toron beams */}
        <path d="M -380 1320 L -380 880 L 1460 880 L 1460 1320 Z" fill="#C8844A" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 13 }, (_, i) => { const x = -360 + i * 150; return <g key={i}><path d={`M ${x - 26} 1320 L ${x - 22} 860 Q ${x} 790 ${x + 22} 860 L ${x + 26} 1320 Z`} fill="#B8743E" stroke={INK} strokeWidth={5} />{[0, 1, 2, 3].map((k) => <rect key={k} x={x - 40 + (k % 2) * 6} y={920 + k * 90} width={22} height={9} fill="#5A3A20" stroke={INK} strokeWidth={2} />)}</g>; })}
        {/* central tower with the great door */}
        <path d="M 360 1320 L 360 700 L 400 640 L 440 700 L 480 600 L 520 520 L 560 600 L 600 700 L 640 640 L 680 700 L 680 1320 Z" fill="#B8743E" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={360 + (i % 4) * 86 - 14} y={740 + Math.floor(i / 4) * 120} width={26} height={10} fill="#5A3A20" stroke={INK} strokeWidth={2} />)}
        <path d="M 450 1320 L 450 1100 Q 520 1020 590 1100 L 590 1320 Z" fill="#3A2416" stroke={INK} strokeWidth={6} />
        {[300, 740].map((x) => <g key={x}><line x1={x} y1={880} x2={x} y2={700} stroke={INK} strokeWidth={6} /><path d={`M ${x} 700 L ${x + 90} 724 L ${x} 748 Z`} fill="#2E8A4A" stroke={INK} strokeWidth={4} /></g>)}
        {glow > 0 && <circle cx={520} cy={1180} r={500} fill="url(#glowGold)" opacity={glow} />}
      </Layer>
      <Layer d={1}>
        <rect x={-500} y={1460} width={2100} height={1000} fill="#C8763E" />
        <path d="M -500 1460 Q 540 1420 1600 1460" stroke={INK} strokeWidth={6} fill="none" />
        {Array.from({ length: 70 }, (_, i) => <ellipse key={i} cx={-400 + r() * 1900} cy={1500 + r() * 700} rx={8 + r() * 10} ry={4 + r() * 3} fill={shade("#C8763E", -0.12)} />)}
      </Layer>
    </>
  );
};

/** B. the Sahara: layered dunes, hot sky, optional far caravan silhouette */
export const Desert: React.FC<{ mood?: "day" | "sunset" | "dusk"; caravan?: boolean }> = ({ mood = "day", caravan = false }) => {
  const f = useCurrentFrame();
  const sky = { day: ["#4A9ADA", "#FBE8B8"], sunset: ["#5A3E8A", "#F8A060"], dusk: ["#2A2A5A", "#E07A5A"] }[mood];
  const sand = { day: ["#E8B868", "#DCA858", "#F0C478"], sunset: ["#D88A58", "#C87448", "#E8A068"], dusk: ["#8A5A5A", "#7A4A4E", "#A86A5E"] }[mood];
  return (
    <>
      <Layer d={0.08}>
        <Sky top={sky[0]} bottom={sky[1]} />
        <circle cx={mood === "day" ? 820 : 540} cy={mood === "day" ? 280 : 980} r={mood === "day" ? 100 : 160} fill={mood === "day" ? "#FFF6C8" : "#FFB860"} stroke={mood === "day" ? "#F8D870" : "#F08A40"} strokeWidth={8} />
        {mood !== "day" && <circle cx={540} cy={980} r={420} fill="url(#glowF)" opacity={0.6} />}
      </Layer>
      <Layer d={0.22}><path d="M -600 1100 Q -200 980 200 1060 Q 600 960 1000 1050 Q 1400 980 1700 1060 L 1700 1500 L -600 1500 Z" fill={sand[1]} stroke={INK} strokeWidth={5} /></Layer>
      {caravan && (
        <Layer d={0.3}>
          {Array.from({ length: 16 }, (_, i) => { const x = ((i * 120 + f * 1.2) % 2200) - 600; const yy = 1080 + Math.sin(x * 0.004) * 30; const st = Math.sin(f * 0.25 + i) * 6; return <g key={i} transform={`translate(${x} ${yy}) scale(0.18)`} opacity={0.85}><path d={`M -170 -200 Q -190 -280 -120 -300 Q -70 -400 10 -330 Q 60 -300 120 -300 L 210 -380 L 250 -450 L 316 -430 L 262 -380 L 180 -230 L 170 -210 Q 0 -170 -170 -200 Z M -130 -190 L ${-130 + st} 0 M -90 -190 L ${-90 - st} 0 M 100 -190 L ${100 + st} 0 M 140 -190 L ${140 - st} 0`} fill="#4A2E22" stroke="#4A2E22" strokeWidth={20} /></g>; })}
        </Layer>
      )}
      <Layer d={0.45}><path d="M -600 1260 Q -100 1120 400 1220 Q 900 1110 1700 1240 L 1700 1700 L -600 1700 Z" fill={sand[0]} stroke={INK} strokeWidth={5} /><path d="M -100 1170 Q 200 1200 400 1220" stroke={shade(sand[0], -0.15)} strokeWidth={8} fill="none" /></Layer>
      <Layer d={1}>
        <path d="M -600 1450 Q 400 1380 1700 1460 L 1700 2500 L -600 2500 Z" fill={sand[2]} stroke={INK} strokeWidth={6} />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M ${-400 + i * 260} ${1560 + (i % 3) * 120} q 60 -20 120 0 t 120 0`} stroke={shade(sand[2], -0.12)} strokeWidth={6} fill="none" strokeLinecap="round" />)}
      </Layer>
    </>
  );
};

/** C. Giza: the caravan's camp by the pyramids, Cairo across the Nile */
export const Giza: React.FC<{ mood?: "day" | "sunset" }> = ({ mood = "sunset" }) => {
  const sun = mood === "sunset";
  return (
    <>
      <Layer d={0.08}>
        <Sky top={sun ? "#4E4A9A" : "#4A9ADA"} bottom={sun ? "#F8B070" : "#FBE8B8"} />
        <circle cx={760} cy={sun ? 880 : 280} r={120} fill={sun ? "#FFC870" : "#FFF6C8"} stroke={sun ? "#F09A48" : "#F8D870"} strokeWidth={8} />
        {sun && <circle cx={760} cy={880} r={400} fill="url(#glowF)" opacity={0.55} />}
      </Layer>
      <Layer d={0.25}>
        {[[180, 1180, 420], [620, 1180, 520], [960, 1180, 300]].map(([x, y, h], i) => (
          <g key={i}>
            <path d={`M ${x - h * 0.95} ${y} L ${x} ${y - h} L ${x + h * 0.95} ${y} Z`} fill={sun ? "#E0A060" : "#E8C080"} stroke={INK} strokeWidth={6} strokeLinejoin="round" />
            <path d={`M ${x} ${y - h} L ${x + h * 0.95} ${y} L ${x + h * 0.2} ${y} Z`} fill="#000" opacity={0.16} />
            {Array.from({ length: 6 }, (_, k) => <path key={k} d={`M ${x - h * 0.95 * (k + 1) / 7} ${y - h + h * (k + 1) / 7} L ${x + h * 0.95 * (k + 1) / 7} ${y - h + h * (k + 1) / 7}`} stroke={INK} strokeOpacity={0.25} strokeWidth={3} />)}
          </g>
        ))}
        <path d="M -600 1170 L 1700 1170 L 1700 1400 L -600 1400 Z" fill={sun ? "#D8945A" : "#E2B070"} stroke={INK} strokeWidth={5} />
      </Layer>
      <Layer d={0.6}>
        {[[-140, 1380, 0.8, "#F4EEDC", "#B8282E"], [260, 1360, 0.95, "#E8D8B0", "#2E8A4A"], [880, 1370, 0.85, "#F4EEDC", "#2E3E8A"], [1250, 1390, 0.8, "#E8D8B0", "#B8282E"]].map(([x, y, s, a, b], i) => <Tent key={i} x={x as number} y={y as number} s={s as number} c1={a as string} c2={b as string} />)}
      </Layer>
      <Layer d={1}><path d="M -600 1440 Q 500 1400 1700 1450 L 1700 2500 L -600 2500 Z" fill={sun ? "#E0A468" : "#EEC88A"} stroke={INK} strokeWidth={6} /></Layer>
    </>
  );
};

/** D. Cairo: domes and minarets, mashrabiya houses, market stalls; market = stalls in front */
export const Cairo: React.FC<{ market?: boolean; gold?: number }> = ({ market = true, gold = 0 }) => {
  const r = rng(9);
  return (
    <>
      <Layer d={0.1}><Sky top="#4E9ADA" bottom="#F8E4B8" /><Clouds y={-40} n={4} seed={14} speed={0.3} /></Layer>
      <Layer d={0.3}>
        <rect x={-600} y={1000} width={2300} height={400} fill="#D8C49A" />
        <Minaret x={-120} y={1080} h={420} />
        <Dome x={180} y={1060} w={260} c="#C8B488" stripes />
        <Minaret x={430} y={1060} h={520} c="#E0D0AA" />
        <Dome x={720} y={1070} w={200} c="#D8C49A" />
        <Minaret x={960} y={1070} h={380} />
        <Dome x={1260} y={1080} w={240} c="#C8B488" stripes />
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x={-560 + i * 150} y={1000 + (i % 3) * 20} width={130} height={120} fill={i % 2 ? "#E8DCC0" : "#D8C8A0"} stroke={INK} strokeWidth={4} />)}
      </Layer>
      <Layer d={0.6}>
        {Array.from({ length: 9 }, (_, i) => {
          const x = -460 + i * 240, h = 300 + r() * 160, c = ["#E8D8B4", "#D8C090", "#F0E4C8"][i % 3];
          return (
            <g key={i}>
              <rect x={x} y={1400 - h} width={230} height={h} fill={c} stroke={INK} strokeWidth={5} />
              {/* ablaq stripes */}
              {[0, 1, 2].map((k) => <rect key={k} x={x} y={1400 - h + 30 + k * 26} width={230} height={10} fill="#B8743E" opacity={0.45} />)}
              {/* mashrabiya oriel */}
              <rect x={x + 60} y={1400 - h + 110} width={110} height={110} fill="#6A4424" stroke={INK} strokeWidth={5} />
              {Array.from({ length: 16 }, (_, k) => <circle key={k} cx={x + 74 + (k % 4) * 27} cy={1400 - h + 124 + Math.floor(k / 4) * 27} r={7} fill="#3A2414" />)}
              <path d={`M ${x + 80} 1400 L ${x + 80} 1310 Q ${x + 115} 1270 ${x + 150} 1310 L ${x + 150} 1400 Z`} fill="#3A2416" stroke={INK} strokeWidth={4} />
            </g>
          );
        })}
      </Layer>
      <Layer d={1}>
        <rect x={-600} y={1440} width={2300} height={1100} fill="#D8BC88" />
        <path d="M -600 1440 L 1700 1440" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 40 }, (_, i) => <ellipse key={i} cx={-500 + r() * 2100} cy={1500 + r() * 700} rx={14 + r() * 16} ry={6 + r() * 4} fill="#C8A874" />)}
        {market && [[-260, "#B8282E"], [1340, "#2E6A9A"]].map(([x, c], i) => (
          <g key={i}>
            <rect x={(x as number) - 190} y={1260} width={380} height={230} fill="#8A5A30" stroke={INK} strokeWidth={6} />
            <path d={`M ${(x as number) - 220} 1180 L ${(x as number) + 220} 1180 L ${(x as number) + 200} 1260 L ${(x as number) - 200} 1260 Z`} fill={c as string} stroke={INK} strokeWidth={6} />
            {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={(x as number) - 200 + k * 88} y={1180} width={40} height={80} fill="#FBF6EC" opacity={0.85} />)}
            {[[-120, "#E8743A"], [-40, "#7A9A44"], [40, "#D8202E"], [120, "#E8B830"]].map(([dx, cc], k) => <ellipse key={k} cx={(x as number) + (dx as number)} cy={1262} rx={34} ry={20} fill={cc as string} stroke={INK} strokeWidth={3} />)}
          </g>
        ))}
        {gold > 0 && Array.from({ length: Math.round(30 * gold) }, (_, i) => { const g = rng(i + 70); return <ellipse key={i} cx={-300 + g() * 1700} cy={1480 + g() * 500} rx={16} ry={8} fill="url(#gold)" stroke={INK} strokeWidth={2.5} />; })}
      </Layer>
    </>
  );
};

/** E. the Sultan's hall in the Citadel: striped ablaq arches, hanging lamps, carpet, dais */
export const SultanHall: React.FC = () => {
  return (
    <>
      <Layer d={0.4}>
        <rect x={-600} y={-200} width={2300} height={1900} fill="#E8DCC0" />
        {[-260, 160, 540, 920, 1300].map((x, i) => (
          <g key={i}>
            <path d={`M ${x - 150} 1500 L ${x - 150} 760 Q ${x} 520 ${x + 150} 760 L ${x + 150} 1500 Z`} fill={i === 2 ? "#2E6A7A" : "#3A5A6A"} stroke={INK} strokeWidth={6} />
            {Array.from({ length: 9 }, (_, k) => { const a = Math.PI - (k / 8) * Math.PI; const a2 = Math.PI - ((k + 1) / 8) * Math.PI; const R1 = 150, R2 = 196, cy = 760; return k < 8 ? <path key={k} d={`M ${x + Math.cos(a) * R1} ${cy - Math.sin(a) * R1 * 1.4} L ${x + Math.cos(a) * R2} ${cy - Math.sin(a) * R2 * 1.35} L ${x + Math.cos(a2) * R2} ${cy - Math.sin(a2) * R2 * 1.35} L ${x + Math.cos(a2) * R1} ${cy - Math.sin(a2) * R1 * 1.4} Z`} fill={k % 2 ? "#B8282E" : "#FBF6EC"} stroke={INK} strokeWidth={3} /> : null; })}
            {i !== 2 && Array.from({ length: 12 }, (_, k) => <path key={k} d={`M ${x - 150 + (k % 4) * 100} ${800 + Math.floor(k / 4) * 120} l 50 50 l -50 50 l -50 -50 Z`} fill="none" stroke="#5A8A9A" strokeWidth={4} transform={`translate(0 0)`} />)}
            <rect x={x - 196} y={760} width={44} height={740} fill="#D8C8A0" stroke={INK} strokeWidth={5} />
            <rect x={x + 152} y={760} width={44} height={740} fill="#D8C8A0" stroke={INK} strokeWidth={5} />
          </g>
        ))}
        {/* ablaq banding */}
        {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={-600} y={260 + k * 44} width={2300} height={22} fill={k % 2 ? "#B8282E" : "#2E2A2A"} opacity={0.75} />)}
        <rect x={-600} y={1500} width={2300} height={30} fill="#A8885A" stroke={INK} strokeWidth={5} />
      </Layer>
      <Layer d={0.7}>
        {[0, 300, 760, 1080].map((x, i) => <MosqueLamp key={i} x={x} y={620 + (i % 2) * 70} s={1.2} seed={i} />)}
      </Layer>
      <Layer d={1}>
        <Flagstones x={-600} y={1520} w={2300} h={1000} rows={8} seed={4} checker={["#E8DCC0", "#C8B48C"]} />
        <Rug x={240} y={1560} w={600} h={900} color="#8A1A24" trim="#E8B830" />
        {/* dais with cushions */}
        <rect x={260} y={1360} width={560} height={140} fill="#6A3A20" stroke={INK} strokeWidth={6} />
        <rect x={260} y={1360} width={560} height={26} fill="#E8B830" stroke={INK} strokeWidth={4} />
        <path d="M 300 1360 Q 300 1240 540 1230 Q 780 1240 780 1360 Z" fill="#2E6A4A" stroke={INK} strokeWidth={6} />
        <path d="M 330 1340 Q 540 1290 750 1340" stroke="#E8B830" strokeWidth={8} fill="none" />
      </Layer>
    </>
  );
};

/** F. the gold hills of Mali: savanna with a glittering mountain of gold */
export const GoldHills: React.FC = () => {
  const f = useCurrentFrame();
  const r = rng(31);
  return (
    <>
      <Layer d={0.1}><Sky top="#4E9ADA" bottom="#F8DCA8" /><Clouds y={-60} n={4} seed={21} speed={0.25} /></Layer>
      <Layer d={0.3}><path d="M -600 1200 Q 100 1100 700 1160 Q 1200 1110 1700 1180 L 1700 1500 L -600 1500 Z" fill="#B8A050" stroke={INK} strokeWidth={5} /><Baobab x={-200} y={1200} s={0.8} /><Acacia x={1260} y={1180} s={0.8} /></Layer>
      <Layer d={0.6}>
        <path d="M -300 1460 Q 0 1000 540 760 Q 1080 1000 1380 1460 Z" fill="#E8B030" stroke={INK} strokeWidth={7} />
        <circle cx={540} cy={1000} r={600} fill="url(#glowGold)" opacity={0.5} />
        {Array.from({ length: 130 }, (_, i) => { const t = r(), side = r() * 2 - 1; const y = 790 + t * 660; const half = (y - 760) / 700 * 820; const x = 540 + side * half * 0.95; return <ellipse key={i} cx={x} cy={y} rx={20} ry={11} fill={i % 6 ? "url(#gold)" : "#FFE680"} stroke={INK} strokeWidth={2.5} />; })}
        {Array.from({ length: 8 }, (_, i) => { const t = ((f / 30 + i * 0.37) % 1); return <g key={i} opacity={Math.sin(t * Math.PI)}><path d={`M ${200 + i * 90} ${900 + (i % 3) * 150} l 0 -${24 * t + 10} l 6 ${24 * t + 4} l ${24 * t + 10} 6 l -${24 * t + 4} 6 l -6 ${24 * t + 10} l -6 -${24 * t + 4} l -${24 * t + 10} -6 l ${24 * t + 4} -6 Z`} fill="#FFF8D0" /></g>; })}
      </Layer>
      <Layer d={1}><rect x={-600} y={1460} width={2300} height={1100} fill="#C8763E" /><path d="M -600 1460 Q 540 1420 1700 1460" stroke={INK} strokeWidth={6} fill="none" /></Layer>
    </>
  );
};
export { Sea };
