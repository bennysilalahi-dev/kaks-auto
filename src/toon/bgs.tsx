import React from "react";
import { useCurrentFrame } from "remotion";
import { INK } from "./Toon";
import {
  ArchWindow, Banner, Barrel, Battlements, Candle, Clouds, Cobbles, Crate, Door, Drape, Flagstones, Layer, Lion, Pillar, Planks, rng, Rug, shade, Sky, StoneWall, Torch,
} from "./lib";
import { Crown, Orb, Sceptre } from "./props";

/* ======================================================================== *
 *  Illustrated backgrounds for the Colonel Blood Short (1671). Each set is  *
 *  built from parallax layers inside a <Scene>; the action plane (d = 1)   *
 *  has its floor line around y = 1640.                                      *
 * ======================================================================== */

export const FLOOR = 1640;

/* ---------------------------------- small pieces ---------------------------------- */
const Raven: React.FC<{ x: number; y: number; s?: number; flip?: boolean; seed?: number }> = ({ x, y, s = 1, flip = false, seed = 0 }) => {
  const f = useCurrentFrame();
  const hop = Math.max(0, Math.sin(f * 0.09 + seed)) ** 8 * 18;
  const peck = Math.max(0, Math.sin(f * 0.05 + seed * 2)) ** 10 * 22;
  return (
    <g transform={`translate(${x} ${y - hop}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -30 -10 Q -10 -40 20 -30 L 46 -20 L 20 -14 Q 0 0 -30 -10 Z" fill="#16141A" stroke={INK} strokeWidth={3} />
      <path d="M -30 -12 L -58 -4 L -30 -2 Z" fill="#16141A" />
      <g transform={`rotate(${peck} 18 -30)`}>
        <circle cx={22} cy={-36} r={14} fill="#16141A" />
        <path d="M 32 -40 L 52 -34 L 32 -30 Z" fill="#2A2830" stroke={INK} strokeWidth={2} />
        <circle cx={25} cy={-39} r={3} fill="#FFF" />
      </g>
      <path d="M -4 -6 L -8 10 M 6 -8 L 6 10" stroke="#3A3A40" strokeWidth={3} />
    </g>
  );
};
export { Raven };

const Cupola: React.FC<{ x: number; y: number; w: number; round?: boolean }> = ({ x, y, w, round }) => (
  <g>
    <path d={`M ${x - w / 2} ${y} Q ${x - w / 2} ${y - w * 0.9} ${x} ${y - w * 1.05} Q ${x + w / 2} ${y - w * 0.9} ${x + w / 2} ${y} Z`} fill="#6E7E90" stroke={INK} strokeWidth={5} />
    <path d={`M ${x - w * 0.18} ${y - 6} Q ${x - w * 0.22} ${y - w * 0.7} ${x - 4} ${y - w * 0.98}`} stroke="#FFF" strokeOpacity={0.3} strokeWidth={8} fill="none" />
    {round && <path d={`M ${x - w / 2} ${y - w * 0.3} Q ${x} ${y - w * 0.36} ${x + w / 2} ${y - w * 0.3}`} stroke={INK} strokeWidth={3} fill="none" />}
    <rect x={x - w / 2 - 8} y={y - 6} width={w + 16} height={14} fill="#5A6A7A" stroke={INK} strokeWidth={4} />
    <line x1={x} y1={y - w * 1.05} x2={x} y2={y - w * 1.05 - 60} stroke={INK} strokeWidth={5} />
    <path d={`M ${x} ${y - w * 1.05 - 58} l 34 8 l -34 8 Z`} fill="#E8C048" stroke={INK} strokeWidth={3} />
    <circle cx={x} cy={y - w * 1.05 - 22} r={8} fill="#E8C048" stroke={INK} strokeWidth={3} />
  </g>
);
const NormanWin: React.FC<{ x: number; y: number; w?: number; h?: number; lit?: boolean }> = ({ x, y, w = 34, h = 70, lit }) => (
  <g>
    <path d={`M ${x - w / 2 - 8} ${y + h + 6} L ${x - w / 2 - 8} ${y + w / 2} A ${w / 2 + 8} ${w / 2 + 8} 0 0 1 ${x + w / 2 + 8} ${y + w / 2} L ${x + w / 2 + 8} ${y + h + 6} Z`} fill="#CFC4AC" stroke={INK} strokeWidth={3.5} />
    <path d={`M ${x - w / 2} ${y + h} L ${x - w / 2} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y + w / 2} L ${x + w / 2} ${y + h} Z`} fill={lit ? "#FFD27A" : "#2A2838"} stroke={INK} strokeWidth={3.5} />
  </g>
);
const RoyalStandard: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => {
  const f = useCurrentFrame();
  const w = (k: number) => Math.sin(f * 0.15 + k * 2.4) * 10 * k;
  const pt = (u: number, v: number) => `${x + u * 150 * s},${y + v * 96 * s + w(u)}`;
  const q = (u0: number, v0: number, c: string) => <polygon points={`${pt(u0, v0)} ${pt(u0 + 0.5, v0)} ${pt(u0 + 0.5, v0 + 0.5)} ${pt(u0, v0 + 0.5)}`} fill={c} stroke={INK} strokeWidth={3} />;
  return (
    <g>
      <line x1={x} y1={y - 10} x2={x} y2={y + 260 * s} stroke={INK} strokeWidth={7} />
      <circle cx={x} cy={y - 12} r={8} fill="#E8C048" stroke={INK} strokeWidth={3} />
      {q(0, 0, "#C8202A")}{q(0.5, 0, "#2A4AA8")}{q(0, 0.5, "#E8C040")}{q(0.5, 0.5, "#C8202A")}
      <polygon points={`${pt(0, 0)} ${pt(1, 0)} ${pt(1, 1)} ${pt(0, 1)}`} fill="none" stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};
const Bush: React.FC<{ x: number; y: number; s?: number; c?: string }> = ({ x, y, s = 1, c = "#4E8A3A" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -80 0 Q -100 -50 -60 -60 Q -50 -100 -10 -90 Q 20 -120 50 -86 Q 96 -84 90 -40 Q 110 -10 84 0 Z" fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
    <path d="M -50 -50 q 14 -10 26 0 M 10 -70 q 14 -10 26 0 M 40 -30 q 14 -10 26 0" stroke={shade(c, 0.3)} strokeWidth={5} fill="none" strokeLinecap="round" />
  </g>
);
export { Bush };

/* ======================================================================== */
/*  A. Tower of London — inner ward with the White Tower                    */
/* ======================================================================== */
export const TowerYard: React.FC<{ dusk?: boolean }> = ({ dusk }) => {
  const stone = "#E2D8C0";
  return (
    <>
      <Layer d={0.15}>
        <Sky top={dusk ? "#3A3A78" : "#4E9CE4"} bottom={dusk ? "#F0A070" : "#CFEAF8"} />
        <Clouds y={-120} n={6} seed={4} speed={0.35} s={1.1} />
      </Layer>
      <Layer d={0.4}>
        {/* distant London roofs and St Paul's-ish spire */}
        <path d="M -400 1090 L -300 1040 L -240 1060 L -180 1010 L -120 1050 L -40 1000 L 40 1040 L 120 990 L 200 1030 L 300 980 L 400 1030 L 520 990 L 640 1035 L 760 985 L 880 1030 L 1000 990 L 1120 1040 L 1240 1000 L 1400 1050 L 1500 1100 L 1500 1300 L -400 1300 Z" fill="#9AB8CC" />
        <path d="M 1040 1000 L 1040 880 L 1060 860 L 1080 880 L 1080 1000 Z M 1060 860 L 1060 800" stroke="#88A8BE" strokeWidth={6} fill="#88A8BE" />
      </Layer>
      <Layer d={0.62}>
        {/* the White Tower */}
        <g>
          <StoneWall x={150} y={430} w={780} h={760} base={stone} rows={16} bw={110} seed={21} light={0.6} />
          <rect x={150} y={430} width={780} height={760} fill="url(#beam)" opacity={0.15} />
          {/* pilaster buttresses */}
          {[150, 400, 660, 900].map((xx) => <rect key={xx} x={xx} y={430} width={30} height={760} fill={shade(stone, -0.08)} stroke={INK} strokeWidth={4} />)}
          {/* corner turrets */}
          <StoneWall x={110} y={300} w={140} h={890} base={shade(stone, -0.04)} rows={18} bw={70} seed={22} />
          <StoneWall x={830} y={300} w={140} h={890} base={shade(stone, -0.1)} rows={18} bw={70} seed={23} />
          <Battlements x={150} y={430} w={680} base={stone} />
          <Battlements x={110} y={300} w={140} mw={36} mh={44} base={stone} />
          <Battlements x={830} y={300} w={140} mw={36} mh={44} base={stone} />
          <Cupola x={180} y={256} w={130} />
          <Cupola x={900} y={256} w={130} round />
          <Cupola x={540} y={386} w={110} />
          {/* Norman windows in rows */}
          {[560, 800].map((yy) => [260, 330, 470, 540, 610, 750, 820].map((xx) => <NormanWin key={`${xx}${yy}`} x={xx} y={yy} lit={dusk && (xx * yy) % 7 === 0} />))}
          {[0, 1].map((i) => <NormanWin key={`t${i}`} x={i ? 900 : 180} y={480} w={26} h={56} />)}
          {/* the forebuilding stair */}
          <path d="M 600 1190 L 600 1060 L 760 1060 L 760 1190 Z" fill={shade(stone, -0.12)} stroke={INK} strokeWidth={5} />
          <path d="M 640 1190 L 640 1110 A 40 40 0 0 1 720 1110 L 720 1190 Z" fill="#3A2A22" stroke={INK} strokeWidth={4} />
          <RoyalStandard x={540} y={170} s={1} />
          <rect x={150} y={1120} width={780} height={70} fill="#000" opacity={0.12} />
        </g>
      </Layer>
      <Layer d={0.82}>
        {/* inner curtain wall with banners */}
        <StoneWall x={-400} y={1180} w={1900} h={260} base="#CDBFA2" rows={5} bw={100} seed={31} />
        <Battlements x={-400} y={1180} w={1900} base="#CDBFA2" />
        <path d="M -400 1440 L 1500 1440" stroke={INK} strokeWidth={6} />
        {[-40, 300, 640, 980].map((xx, i) => <Banner key={xx} x={xx} y={1210} w={120} h={210} seed={i * 1.3} emblem={i % 2 ? "crown" : "lion"} />)}
        {[150, 820].map((xx, i) => <Torch key={xx} x={xx} y={1340} s={0.7} seed={i * 3} glow={dusk ? 1.2 : 0.5} />)}
        <Raven x={1040} y={1180} s={0.9} flip seed={2} />
      </Layer>
      <Layer d={1}>
        {/* lawn and cobbled path */}
        <rect x={-500} y={1440} width={2100} height={900} fill="#6AA84E" />
        <path d="M -500 1440 L 1600 1440 L 1600 1480 Q 540 1500 -500 1480 Z" fill="#558E3E" />
        <Cobbles x={-500} y={1520} w={2100} h={1100} base="#B8AA94" seed={7} />
        <path d="M -500 1520 Q 540 1500 1600 1520" stroke={INK} strokeWidth={5} fill="none" />
        <Raven x={60} y={1560} s={1} seed={0} />
        <Raven x={180} y={1590} s={0.9} flip seed={4} />
      </Layer>
    </>
  );
};
/** foreground clutter for the courtyard */
export const TowerYardFG: React.FC = () => (
  <Layer d={1.25}>
    <Barrel x={-60} y={1960} s={1.4} />
    <Barrel x={1150} y={1990} s={1.5} />
    <Crate x={1010} y={2010} s={1.3} />
    <Bush x={-120} y={2050} s={1.6} />
  </Layer>
);

/* ======================================================================== */
/*  A2. The gate (Byward Tower) — for the chase                              */
/* ======================================================================== */
export const TowerGate: React.FC<{ port?: number }> = ({ port = 0.25 }) => {
  const f = useCurrentFrame();
  const stone = "#D8CCB2";
  return (
    <>
      <Layer d={0.15}><Sky top="#5AA4E8" bottom="#D8EEF8" /><Clouds y={-60} n={5} seed={9} speed={0.5} /></Layer>
      <Layer d={0.7}>
        {/* twin round towers + gate arch */}
        <StoneWall x={-400} y={760} w={1900} h={720} base="#CBBD9F" rows={12} bw={110} seed={41} />
        <Battlements x={-400} y={760} w={1900} base="#CBBD9F" />
        {[90, 990].map((cx, i) => (
          <g key={cx}>
            <StoneWall x={cx - 170} y={420} w={340} h={1060} base={i ? shade(stone, -0.12) : stone} rows={18} bw={80} seed={42 + i} light={0.4} />
            <path d={`M ${cx + 40} 420 L ${cx + 170} 420 L ${cx + 170} 1480 L ${cx + 40} 1480 Z`} fill="#000" opacity={0.12} />
            <Battlements x={cx - 170} y={420} w={340} mw={52} base={stone} />
            {[620, 900].map((yy) => <rect key={yy} x={cx - 8} y={yy} width={16} height={80} fill="#2A2838" stroke={INK} strokeWidth={3} />)}
          </g>
        ))}
        <path d="M 260 1480 L 260 1000 A 280 280 0 0 1 820 1000 L 820 1480 Z" fill={shade(stone, -0.05)} stroke={INK} strokeWidth={6} />
        <path d="M 320 1480 L 320 1030 A 220 220 0 0 1 760 1030 L 760 1480 Z" fill="#9ACBE8" stroke={INK} strokeWidth={6} />
        {/* the river and wharf beyond */}
        <rect x={320} y={1300} width={440} height={180} fill="#4E86B8" />
        {[0, 1, 2].map((k) => <path key={k} d={`M ${340 + ((f * 2 + k * 140) % 420)} ${1340 + k * 40} q 20 -8 40 0`} stroke="#CFE8F8" strokeWidth={4} fill="none" />)}
        {/* portcullis */}
        <defs><clipPath id="gatearch"><path d="M 320 1480 L 320 1030 A 220 220 0 0 1 760 1030 L 760 1480 Z" /></clipPath></defs>
        <g clipPath="url(#gatearch)" transform={`translate(0 ${-port * 460})`}>
          {Array.from({ length: 9 }, (_, i) => <rect key={i} x={330 + i * 52} y={780} width={14} height={720} fill="#3A3238" stroke={INK} strokeWidth={3} />)}
          {Array.from({ length: 12 }, (_, i) => <rect key={i} x={320} y={820 + i * 58} width={440} height={12} fill="#3A3238" stroke={INK} strokeWidth={3} />)}
          {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${330 + i * 52} 1500 l 7 22 l 7 -22`} fill="#3A3238" />)}
        </g>
        <Banner x={150} y={820} w={120} h={220} emblem="lion" seed={1} />
        <Banner x={810} y={820} w={120} h={220} emblem="lion" seed={2} />
      </Layer>
      <Layer d={1}>
        <Cobbles x={-500} y={1480} w={2100} h={1200} base="#B4A690" seed={12} />
        <path d="M -500 1480 L 1600 1480" stroke={INK} strokeWidth={6} />
      </Layer>
    </>
  );
};

/* ======================================================================== */
/*  B. The Edwards family parlour (above the Jewel House, Martin Tower)       */
/* ======================================================================== */
export const Parlour: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Layer d={0.85}>
        {/* plaster wall + wood panelling */}
        <rect x={-500} y={-200} width={2100} height={1500} fill="#E8D8B8" />
        {Array.from({ length: 30 }, (_, i) => { const g = rng(i + 3); return <circle key={i} cx={-400 + g() * 1900} cy={g() * 1000} r={30 + g() * 60} fill="#D8C4A0" opacity={0.25} />; })}
        <rect x={-500} y={260} width={2100} height={30} fill="#7A4A26" stroke={INK} strokeWidth={5} />
        <Planks x={-500} y={980} w={2100} h={330} base="#8A5430" n={14} vertical seed={8} />
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={-460 + i * 230} y={1010} width={190} height={270} rx={8} fill="none" stroke="#5A3418" strokeWidth={8} />)}
        <rect x={-500} y={960} width={2100} height={28} fill="#6A3E1E" stroke={INK} strokeWidth={5} />
        {/* leaded window with afternoon light */}
        <ArchWindow x={700} y={380} w={240} h={420} sky="#B8DCF0" leaded beam={0.8} />
        {/* portrait of the King */}
        <g transform="translate(400 470) scale(0.85)">
          <rect x={-130} y={-170} width={260} height={320} fill="#C8A040" stroke={INK} strokeWidth={6} />
          <rect x={-104} y={-144} width={208} height={268} fill="#2A3A2E" stroke={INK} strokeWidth={4} />
          <circle cx={0} cy={-40} r={46} fill="#F4EEE4" stroke={INK} strokeWidth={4} />
          {[-1, 1].map((sd) => [0, 1, 2].map((k) => <circle key={`${sd}${k}`} cx={sd * 46} cy={-50 + k * 30} r={20} fill="#1E1614" />))}
          <path d="M -60 120 Q -50 20 0 14 Q 50 20 60 120 Z" fill="#9A1A24" />
          <path d="M -14 -30 q 14 -6 28 0" stroke="#1E1614" strokeWidth={4} fill="none" />
          <circle cx={-14} cy={-46} r={4} fill={INK} /><circle cx={14} cy={-46} r={4} fill={INK} />
        </g>
        {/* fireplace */}
        <g transform="translate(120 1300)">
          <rect x={-200} y={-460} width={400} height={460} fill="#B8AC98" stroke={INK} strokeWidth={6} />
          <rect x={-240} y={-500} width={480} height={50} fill="#8A7E6E" stroke={INK} strokeWidth={6} />
          <path d="M -130 0 L -130 -280 Q 0 -340 130 -280 L 130 0 Z" fill="#1E1412" stroke={INK} strokeWidth={6} />
          <circle cx={0} cy={-90} r={260} fill="url(#glowF)" />
          {[0, 1, 2].map((k) => { const fl = Math.sin(f * 0.8 + k * 2) * 10; return <path key={k} d={`M ${-70 + k * 50} -20 Q ${-90 + k * 50} -110 ${-50 + k * 50 + fl} ${-180 + k * 10} Q ${-10 + k * 50} -110 ${-20 + k * 50} -20 Z`} fill={["#FF8A2A", "#FFB030", "#FF7020"][k]} stroke={INK} strokeWidth={3} />; })}
          <rect x={-100} y={-28} width={200} height={20} rx={8} fill="#5A3418" stroke={INK} strokeWidth={4} />
          <Candle x={-160} y={-500} s={1} seed={1} />
          <Candle x={160} y={-500} s={1} seed={2} />
        </g>
      </Layer>
      <Layer d={1}>
        <Planks x={-500} y={1300} w={2100} h={1300} base="#9A6A3E" n={10} seed={14} />
        <rect x={-500} y={1300} width={2100} height={60} fill="#000" opacity={0.18} />
        <Rug x={140} y={1560} w={800} h={260} />
      </Layer>
    </>
  );
};
/** parlour table with cups, drawn on the action plane */
export const ParlourTable: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-210} y={-190} width={420} height={30} rx={8} fill="#7A4A26" stroke={INK} strokeWidth={5} />
    <path d="M -230 -200 Q 0 -230 230 -200 L 210 -160 L -210 -160 Z" fill="#FBF6EC" stroke={INK} strokeWidth={4} />
    {[-170, 170].map((xx) => <rect key={xx} x={xx - 12} y={-160} width={24} height={160} fill="#6A3E1E" stroke={INK} strokeWidth={4} />)}
    <g transform="translate(-80 -205)"><path d="M -20 0 L -16 -50 L 16 -50 L 20 0 Z" fill="#C8C8D0" stroke={INK} strokeWidth={4} /><rect x={-24} y={-6} width={48} height={8} fill="#A8A8B0" stroke={INK} strokeWidth={3} /></g>
    <g transform="translate(60 -205)"><path d="M -32 0 Q -40 -60 0 -80 Q 40 -60 32 0 Z" fill="#3A6A3A" stroke={INK} strokeWidth={4} /><rect x={-8} y={-104} width={16} height={26} fill="#3A6A3A" stroke={INK} strokeWidth={4} /></g>
  </g>
);

/* ======================================================================== */
/*  D. The Jewel House basement                                              */
/* ======================================================================== */
export const JewelHouse: React.FC<{ grille?: number; jewels?: boolean; dark?: number }> = ({ grille = 1, jewels = true, dark = 0 }) => (
  <>
    <Layer d={0.8}>
      <StoneWall x={-500} y={-300} w={2100} h={1650} base="#8A8070" rows={22} bw={120} seed={61} outline={false} />
      {/* vaulted arch */}
      <path d="M -500 -300 L 1600 -300 L 1600 700 Q 1500 260 1180 220 L -100 220 Q -420 260 -500 700 Z" fill="#000" opacity={0.25} />
      <path d="M 120 1350 L 120 560 A 420 420 0 0 1 960 560 L 960 1350 Z" fill="#2A1E1E" stroke={INK} strokeWidth={8} />
      <path d="M 90 1350 L 90 560 A 450 450 0 0 1 990 560" fill="none" stroke="#B8AC98" strokeWidth={34} />
      <path d="M 90 1350 L 90 560 A 450 450 0 0 1 990 560 L 990 1350" fill="none" stroke={INK} strokeWidth={6} />
      {/* velvet shelf with the regalia */}
      <rect x={160} y={980} width={760} height={370} fill="url(#velvet)" stroke={INK} strokeWidth={6} />
      <path d="M 160 980 Q 300 1040 540 1000 Q 780 1040 920 980" fill="none" stroke="#E8C048" strokeWidth={8} />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M ${190 + i * 95} 1000 l 0 340`} stroke="#5A0A16" strokeWidth={6} opacity={0.6} />)}
      <rect x={140} y={950} width={800} height={40} fill="#6A3E1E" stroke={INK} strokeWidth={5} />
      {jewels && (
        <g>
          <circle cx={540} cy={820} r={360} fill="url(#glowGold)" opacity={0.75} />
          <rect x={430} y={880} width={220} height={70} rx={10} fill="#5A0A16" stroke={INK} strokeWidth={5} />
          <Crown x={540} y={880} s={1.05} />
          <Orb x={300} y={882} s={0.95} />
          <Sceptre x={780} y={560} s={0.95} rot={8} />
        </g>
      )}
      {/* iron grille, swings open */}
      <g transform={`translate(120 0) scale(${grille} 1)`} opacity={0.95}>
        {Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 105} y={470} width={10} height={880} fill="#2A2830" />)}
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={0} y={540 + i * 110} width={840} height={10} fill="#2A2830" />)}
      </g>
      <Torch x={-80} y={760} s={1.1} seed={1} glow={1.3} />
      <Torch x={1160} y={760} s={1.1} seed={4} glow={1.3} />
    </Layer>
    <Layer d={1}>
      <Flagstones x={-500} y={1350} w={2100} h={1250} base="#7A7064" seed={62} />
      <path d="M -500 1350 L 1600 1350" stroke={INK} strokeWidth={6} />
    </Layer>
    {dark > 0 && <Layer d={0}><rect x={0} y={0} width={1080} height={1920} fill="#0A0610" opacity={dark} /></Layer>}
  </>
);

/* ======================================================================== */
/*  E. Prison cell                                                           */
/* ======================================================================== */
export const Cell: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Layer d={0.85}>
        <StoneWall x={-500} y={-300} w={2100} h={1720} base="#7E7668" rows={22} bw={110} seed={71} outline={false} />
        <rect x={-500} y={-300} width={2100} height={1720} fill="#1A1A2A" opacity={0.25} />
        <ArchWindow x={620} y={420} w={180} h={200} sky="#9AC8E8" bars beam={1} />
        {/* chains */}
        {[180, 360].map((xx) => <g key={xx}><circle cx={xx} cy={900} r={14} fill="none" stroke="#4A4A52" strokeWidth={7} />{Array.from({ length: 6 }, (_, k) => <ellipse key={k} cx={xx + Math.sin(f * 0.05 + k) * 2} cy={926 + k * 26} rx={9} ry={14} fill="none" stroke="#5A5A62" strokeWidth={6} />)}<rect x={xx - 22} y={1080} width={44} height={22} rx={10} fill="none" stroke="#5A5A62" strokeWidth={7} /></g>)}
        {/* tally marks */}
        <g stroke="#3A342C" strokeWidth={5}>{[0, 1, 2, 3].map((k) => <line key={k} x1={880 + k * 18} y1={980} x2={880 + k * 18} y2={1050} />)}<line x1={870} y1={1040} x2={950} y2={990} /></g>
      </Layer>
      <Layer d={1}>
        <Flagstones x={-500} y={1420} w={2100} h={1200} base="#6E665A" seed={72} />
        <path d="M -500 1420 L 1600 1420" stroke={INK} strokeWidth={6} />
        {/* straw */}
        {Array.from({ length: 60 }, (_, i) => { const g = rng(i * 7 + 1); const x = 640 + g() * 520, y = 1600 + g() * 120, a = g() * 3.14; return <line key={i} x1={x} y1={y} x2={x + Math.cos(a) * 40} y2={y + Math.sin(a) * 12} stroke={i % 3 ? "#D8B860" : "#B8983E"} strokeWidth={5} strokeLinecap="round" />; })}
        {/* bucket */}
        <g transform="translate(110 1700)"><path d="M -44 0 L -54 -90 L 54 -90 L 44 0 Z" fill="#7A5A3A" stroke={INK} strokeWidth={5} /><path d="M -50 -60 L 50 -60 M -47 -24 L 47 -24" stroke="#3A3A40" strokeWidth={7} /><path d="M -54 -90 Q 0 -150 54 -90" fill="none" stroke="#3A3A40" strokeWidth={5} /></g>
        {/* rat */}
        <g transform={`translate(${1000 - ((f * 3) % 400)} 1720)`}><ellipse rx={34} ry={18} fill="#6A6070" stroke={INK} strokeWidth={3} /><circle cx={-32} cy={-4} r={13} fill="#6A6070" stroke={INK} strokeWidth={3} /><circle cx={-36} cy={-8} r={2.5} fill={INK} /><path d="M 32 0 Q 70 -10 80 10" stroke="#C88A8A" strokeWidth={4} fill="none" /><circle cx={-28} cy={-16} r={6} fill="#C88A8A" stroke={INK} strokeWidth={2} /></g>
      </Layer>
    </>
  );
};

/* ======================================================================== */
/*  F. Whitehall throne room                                                 */
/* ======================================================================== */
export const ThroneRoom: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Layer d={0.75}>
        <rect x={-500} y={-400} width={2100} height={1800} fill="#E8D8B8" />
        <rect x={-500} y={-400} width={2100} height={300} fill="#C8A060" />
        {Array.from({ length: 8 }, (_, i) => <rect key={i} x={-480 + i * 280} y={-380} width={240} height={250} fill="none" stroke="#8A6A30" strokeWidth={8} />)}
        {/* tall windows */}
        {[-260, 1340].map((xx) => <ArchWindow key={xx} x={xx - 110} y={180} w={220} h={640} sky="#CDE6F6" beam={0.6} />)}
        {/* cloth of estate behind the throne */}
        <path d="M 260 120 L 820 120 L 820 1180 L 260 1180 Z" fill="url(#velvet)" stroke={INK} strokeWidth={6} />
        <path d="M 220 60 L 860 60 L 860 180 Q 700 230 540 180 Q 380 230 220 180 Z" fill="#9A1424" stroke={INK} strokeWidth={6} />
        <path d="M 220 160 Q 380 210 540 160 Q 700 210 860 160" fill="none" stroke="#E8C048" strokeWidth={10} />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M ${250 + i * 50} 196 l 0 26`} stroke="#E8C048" strokeWidth={6} />)}
        {/* royal arms */}
        <g transform="translate(540 470)">
          <path d="M -110 -120 L 110 -120 L 110 20 Q 110 120 0 160 Q -110 120 -110 20 Z" fill="#E8C048" stroke={INK} strokeWidth={6} />
          <path d="M -96 -106 L 0 -106 L 0 26 L -96 26 Z" fill="#C8202A" />
          <path d="M 0 -106 L 96 -106 L 96 26 L 0 26 Z" fill="#2A4AA8" />
          <path d="M -96 26 L 0 26 L 0 148 Q -96 112 -96 26 Z" fill="#2A4AA8" />
          <path d="M 0 26 L 96 26 Q 96 112 0 148 Z" fill="#C8202A" />
          <Lion x={-48} y={-40} s={0.75} />
          <Lion x={48} y={86} s={0.62} />
          <path d="M 48 -70 L 32 -30 L 64 -30 Z M -48 70 L -64 110 L -32 110 Z" fill="#E8C048" stroke={INK} strokeWidth={3} />
          <path d="M -110 -120 L 110 -120 L 110 20 Q 110 120 0 160 Q -110 120 -110 20 Z" fill="none" stroke={INK} strokeWidth={6} />
          <g transform="translate(0 -150) scale(0.9)"><path d="M -44 20 L -50 -20 L -26 0 L 0 -30 L 26 0 L 50 -20 L 44 20 Z" fill="#F2C440" stroke={INK} strokeWidth={4} strokeLinejoin="round" /></g>
        </g>
        <Drape x={-500} y={-110} w={420} h={1300} color="#9A1424" />
        <Drape x={1180} y={-110} w={420} h={1300} color="#9A1424" side={-1} />
        <Pillar x={110} y={1360} h={1420} base="#E4D8C0" />
        <Pillar x={970} y={1360} h={1420} base="#E4D8C0" />
        {/* chandelier */}
        <g transform={`translate(540 ${-40}) rotate(${Math.sin(f * 0.03) * 1.5})`}>
          <line x1={0} y1={-400} x2={0} y2={0} stroke={INK} strokeWidth={6} />
          <path d="M -200 40 Q 0 120 200 40" fill="none" stroke="#C8A040" strokeWidth={12} />
          <path d="M -200 40 Q 0 120 200 40" fill="none" stroke={INK} strokeWidth={3} />
          {[-200, -100, 0, 100, 200].map((xx, i) => <Candle key={xx} x={xx} y={40 + (xx === 0 ? 40 : Math.abs(xx) === 100 ? 30 : 0)} s={0.8} seed={i} />)}
        </g>
      </Layer>
      <Layer d={1}>
        <Flagstones x={-500} y={1360} w={2100} h={1260} seed={81} checker={["#F2EEE4", "#3A3440"]} />
        <path d="M -500 1360 L 1600 1360" stroke={INK} strokeWidth={6} />
        <path d="M 400 1360 L 680 1360 L 970 2620 L 110 2620 Z" fill="#A81A28" stroke={INK} strokeWidth={5} />
        <path d="M 420 1360 L 660 1360 L 940 2620 M 140 2620 L 420 1360" stroke="#E8C048" strokeWidth={6} fill="none" />
      </Layer>
    </>
  );
};
/** dais and throne, on the action plane (origin = front centre of the dais top) */
export const Throne: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -300 0 L 300 0 L 300 30 L -300 30 Z" fill="#E4D8C0" stroke={INK} strokeWidth={6} />
    <path d="M -300 30 L 300 30 L 340 70 L -340 70 Z" fill="#D0C4AA" stroke={INK} strokeWidth={6} />
    <path d="M -340 70 L 340 70 L 340 100 L -340 100 Z" fill="#E4D8C0" stroke={INK} strokeWidth={6} />
    <path d="M -340 100 L 340 100 L 380 140 L -380 140 Z" fill="#D0C4AA" stroke={INK} strokeWidth={6} />
    <path d="M -120 0 L 120 0 L 150 140 L -150 140 Z" fill="#A81A28" stroke={INK} strokeWidth={5} />
    <path d="M -106 0 L -134 140 M 106 0 L 134 140" stroke="#E8C048" strokeWidth={5} />
    {[-300, 300].map((xx) => <g key={xx}><rect x={xx - 22} y={-60} width={44} height={60} fill="url(#gold)" stroke={INK} strokeWidth={4} /><circle cx={xx} cy={-70} r={16} fill="url(#gold)" stroke={INK} strokeWidth={4} /></g>)}
    <path d="M -110 0 L -120 -420 Q 0 -500 120 -420 L 110 0 Z" fill="url(#gold)" stroke={INK} strokeWidth={6} />
    <path d="M -80 -40 L -86 -380 Q 0 -440 86 -380 L 80 -40 Z" fill="url(#velvet)" stroke={INK} strokeWidth={5} />
    <circle cx={0} cy={-460} r={22} fill="#F2C440" stroke={INK} strokeWidth={4} />
    <rect x={-150} y={-170} width={60} height={30} rx={10} fill="url(#gold)" stroke={INK} strokeWidth={5} />
    <rect x={90} y={-170} width={60} height={30} rx={10} fill="url(#gold)" stroke={INK} strokeWidth={5} />
    <rect x={-120} y={-150} width={240} height={50} rx={12} fill="#A8142A" stroke={INK} strokeWidth={5} />
  </g>
);
/** King Charles spaniel, sitting; origin at the feet */
export const Spaniel: React.FC<{ x: number; y: number; s?: number; flip?: boolean; seed?: number }> = ({ x, y, s = 1, flip = false, seed = 0 }) => {
  const f = useCurrentFrame();
  const wag = Math.sin(f * 0.5 + seed) * 20;
  const tilt = Math.sin(f * 0.04 + seed) * 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d={`M -40 -20 Q -60 -40 -70 -60`} stroke="#FBF6EC" strokeWidth={14} strokeLinecap="round" transform={`rotate(${wag} -40 -20)`} />
      <path d="M -50 0 Q -60 -70 -10 -84 Q 40 -80 40 -30 L 40 0 Z" fill="#FBF6EC" stroke={INK} strokeWidth={4} />
      <path d="M -40 -30 Q -30 -70 0 -70 Q 10 -40 -10 -10 Z" fill="#B8642E" />
      <g transform={`rotate(${tilt} 20 -90)`}>
        <circle cx={20} cy={-100} r={30} fill="#FBF6EC" stroke={INK} strokeWidth={4} />
        <path d="M -6 -110 Q -24 -90 -14 -60 Q 0 -66 2 -96 Z M 46 -110 Q 64 -90 54 -60 Q 40 -66 38 -96 Z" fill="#B8642E" stroke={INK} strokeWidth={3} />
        <circle cx={10} cy={-104} r={5} fill={INK} /><circle cx={32} cy={-104} r={5} fill={INK} />
        <ellipse cx={21} cy={-90} rx={7} ry={5} fill={INK} />
      </g>
      <path d="M 20 0 L 20 -24 M 34 0 L 34 -24" stroke={INK} strokeWidth={4} />
    </g>
  );
};

/* ======================================================================== */
/*  G. Ireland — Blood's estate (£500 a year)                                 */
/* ======================================================================== */
export const Ireland: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <>
      <Layer d={0.1}>
        <Sky top="#58A6E8" bottom="#E4F4F8" />
        <circle cx={860} cy={260} r={110} fill="#FFE680" stroke="#F2C440" strokeWidth={8} />
        <circle cx={860} cy={260} r={300} fill="url(#glowW)" opacity={0.5} />
        {/* rainbow */}
        {["#E84040", "#F28A30", "#F2D040", "#5AB84E", "#4A86D8", "#7A5AC8"].map((c, i) => <path key={c} d={`M -100 1100 A ${700 - i * 26} ${560 - i * 22} 0 0 1 ${1300 - i * 52} 1100`} fill="none" stroke={c} strokeWidth={26} opacity={0.55} />)}
        <Clouds y={60} n={5} seed={14} speed={0.3} />
      </Layer>
      <Layer d={0.4}>
        <path d="M -500 1060 Q -100 880 300 1000 Q 700 860 1100 980 Q 1400 900 1700 1000 L 1700 1400 L -500 1400 Z" fill="#7AB860" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M ${-400 + i * 360} ${1080 - (i % 2) * 40} q 100 -40 200 0`} stroke="#5E9A4A" strokeWidth={6} fill="none" />)}
      </Layer>
      <Layer d={0.65}>
        <path d="M -500 1260 Q 0 1080 540 1180 Q 1000 1080 1700 1220 L 1700 1600 L -500 1600 Z" fill="#62A848" stroke={INK} strokeWidth={5} />
        {/* the manor house */}
        <g transform="translate(620 1200)">
          <rect x={-260} y={-260} width={520} height={260} fill="#E8DCC4" stroke={INK} strokeWidth={6} />
          <path d="M -290 -250 L 0 -420 L 290 -250 Z" fill="#5A5A6A" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
          {[-180, 180].map((xx) => <g key={xx}><path d={`M ${xx - 70} -260 L ${xx} -350 L ${xx + 70} -260 Z`} fill="#E8DCC4" stroke={INK} strokeWidth={5} /><rect x={xx - 26} y={-330} width={20} height={-0.1} /></g>)}
          {[-190, -90, 90, 190].map((xx) => <g key={xx}><rect x={xx - 28} y={-200} width={56} height={76} fill="#5A86B8" stroke={INK} strokeWidth={4} /><line x1={xx} y1={-200} x2={xx} y2={-124} stroke={INK} strokeWidth={3} /></g>)}
          <path d="M -40 0 L -40 -110 A 40 40 0 0 1 40 -110 L 40 0 Z" fill="#6A3E1E" stroke={INK} strokeWidth={5} />
          {[-120, 140].map((xx) => <g key={xx}><rect x={xx - 18} y={-470} width={36} height={130} fill="#B8AC98" stroke={INK} strokeWidth={4} /><circle cx={xx + 10} cy={-500 - ((f * 1.2) % 60)} r={14 + ((f * 1.2) % 60) * 0.3} fill="#F4F0EA" opacity={1 - ((f * 1.2) % 60) / 60} /></g>)}
          <path d="M -30 -20 L 30 -20" stroke="#E8C048" strokeWidth={0} />
        </g>
        {/* dry-stone walls */}
        <path d="M -500 1400 Q 200 1340 1700 1380" stroke="#A8A090" strokeWidth={26} fill="none" strokeDasharray="30 6" />
      </Layer>
      <Layer d={1}>
        <path d="M -500 1500 Q 540 1400 1700 1500 L 1700 2400 L -500 2400 Z" fill="#58A040" stroke={INK} strokeWidth={6} />
        {Array.from({ length: 40 }, (_, i) => { const g = rng(i + 90); const x = -400 + g() * 1900, y = 1560 + g() * 600; return <path key={i} d={`M ${x} ${y} l 6 -22 l 6 22 M ${x + 10} ${y} l 8 -16`} stroke="#3E7E2E" strokeWidth={4} fill="none" />; })}
        {Array.from({ length: 12 }, (_, i) => { const g = rng(i + 140); const x = -400 + g() * 1900, y = 1580 + g() * 500; return <g key={i}><circle cx={x} cy={y} r={7} fill={["#FBF6EC", "#F2D040", "#F28AA8"][i % 3]} stroke={INK} strokeWidth={2} /></g>; })}
      </Layer>
    </>
  );
};
export const Sheep: React.FC<{ x: number; y: number; s?: number; flip?: boolean; seed?: number }> = ({ x, y, s = 1, flip = false, seed = 0 }) => {
  const f = useCurrentFrame();
  const chew = Math.sin(f * 0.3 + seed) * 3;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {[-30, -10, 14, 34].map((xx) => <rect key={xx} x={xx - 5} y={-34} width={10} height={34} fill={INK} />)}
      {[[-40, -60], [-14, -76], [14, -74], [40, -60], [-26, -44], [0, -46], [26, -44]].map(([cx, cy], i) => <circle key={i} cx={cx} cy={cy} r={26} fill="#FBF8F2" stroke={INK} strokeWidth={4} />)}
      <circle cx={-14} cy={-62} r={30} fill="#FBF8F2" />
      <circle cx={14} cy={-60} r={30} fill="#FBF8F2" />
      <ellipse cx={66} cy={-70 + chew} rx={20} ry={26} fill="#2A2228" stroke={INK} strokeWidth={3} />
      <circle cx={72} cy={-76 + chew} r={4} fill="#FFF" />
      <ellipse cx={54} cy={-90 + chew} rx={12} ry={6} fill="#2A2228" transform={`rotate(-30 54 ${-90 + chew})`} />
    </g>
  );
};

/* ======================================================================== */
/*  Tavern-free plain set: a parchment map of London for the hook            */
/* ======================================================================== */
export const Parchment: React.FC<{ title?: string }> = ({ title }) => (
  <Layer d={0.5}>
    <rect x={-500} y={-500} width={2100} height={2900} fill="#E8D6AE" />
    {Array.from({ length: 40 }, (_, i) => { const g = rng(i + 400); return <circle key={i} cx={-400 + g() * 1900} cy={-400 + g() * 2700} r={40 + g() * 120} fill="#C8AE7E" opacity={0.18} />; })}
    {title && <text x={540} y={300} textAnchor="middle" fontFamily="Georgia" fontStyle="italic" fontWeight="bold" fontSize={90} fill="#5A3A1A">{title}</text>}
  </Layer>
);

export { Crate, Barrel, Door };
