import React, { createContext, useContext } from "react";
import { interpolate, Easing, useCurrentFrame } from "remotion";
import { INK } from "./Toon";

/* ======================================================================== *
 *  2D illustrated-set toolkit: a camera with parallax layers, plus painted  *
 *  set pieces (stone, bricks, planks, banners, torches, windows, clouds)    *
 *  and cartoon VFX (sparkles, dizzy stars, poofs, speed lines).             *
 * ======================================================================== */

export const W = 1080, H = 1920;
export const rng = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k))));
  const r = f(n >> 16), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};
export const ease = (f: number, a: number, b: number, from: number, to: number, e = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: e });
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const pop = (f: number, at: number, len = 8) => {
  const k = clamp01((f - at) / len);
  return k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k) + (Math.sin(k * Math.PI * 0.5) - 1) * (1 - k) * 0.0 + (k < 1 ? 0 : 0) - (1 - Math.sin(k * Math.PI * 0.5)) * 0;
};
/** springy 0→1 overshoot */
export const boing = (f: number, at: number, len = 10) => {
  const k = clamp01((f - at) / len);
  if (k <= 0) return 0;
  return 1 - Math.cos(k * Math.PI * 2.5) * Math.exp(-k * 5);
};

/* ---------------------------------- camera ---------------------------------- */
export type Cam = { x: number; y: number; z: number; r?: number; shake?: number };
const CamCtx = createContext<Cam>({ x: W / 2, y: H / 2, z: 1 });

/** world layer at parallax depth d (1 = the action plane, 0 = fixed to screen, >1 foreground) */
export const Layer: React.FC<{ d?: number; children: React.ReactNode }> = ({ d = 1, children }) => {
  const c = useContext(CamCtx);
  const z = 1 + (c.z - 1) * d;
  const cx = W / 2 + (c.x - W / 2) * d, cy = H / 2 + (c.y - H / 2) * d;
  return <g transform={`translate(${W / 2} ${H / 2}) rotate(${(c.r ?? 0) * d}) scale(${z}) translate(${-cx} ${-cy})`}>{children}</g>;
};

export const Scene: React.FC<{ cam?: Cam; children: React.ReactNode; vignette?: number; tint?: string; tintK?: number; grade?: string }> = ({ cam = { x: W / 2, y: H / 2, z: 1 }, children, vignette = 0.5, tint, tintK = 0 }) => {
  const f = useCurrentFrame();
  const sh = cam.shake ?? 0;
  const c = { ...cam, x: cam.x + (sh ? Math.sin(f * 2.1) * sh + Math.sin(f * 3.7) * sh * 0.5 : 0), y: cam.y + (sh ? Math.cos(f * 2.7) * sh : 0) };
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="vig" cx="50%" cy="46%" r="75%">
          <stop offset="55%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#0A0608" stopOpacity={vignette} />
        </radialGradient>
        <radialGradient id="glowW"><stop offset="0%" stopColor="#FFF4C8" stopOpacity={0.9} /><stop offset="100%" stopColor="#FFC860" stopOpacity={0} /></radialGradient>
        <radialGradient id="glowF"><stop offset="0%" stopColor="#FFD27A" stopOpacity={0.75} /><stop offset="45%" stopColor="#FF9A3C" stopOpacity={0.28} /><stop offset="100%" stopColor="#FF7A20" stopOpacity={0} /></radialGradient>
        <radialGradient id="glowGold"><stop offset="0%" stopColor="#FFF6C0" stopOpacity={0.95} /><stop offset="40%" stopColor="#FFD860" stopOpacity={0.4} /><stop offset="100%" stopColor="#FFC030" stopOpacity={0} /></radialGradient>
        <radialGradient id="soft"><stop offset="0%" stopColor="#FFF" stopOpacity={1} /><stop offset="100%" stopColor="#FFF" stopOpacity={0} /></radialGradient>
        <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFF6D8" stopOpacity={0.55} /><stop offset="100%" stopColor="#FFF6D8" stopOpacity={0} /></linearGradient>
        <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFE680" /><stop offset="50%" stopColor="#E8B030" /><stop offset="100%" stopColor="#B07818" /></linearGradient>
        <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#B07818" /><stop offset="35%" stopColor="#FFE680" /><stop offset="60%" stopColor="#E8B030" /><stop offset="100%" stopColor="#9A6810" /></linearGradient>
        <linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#A8142A" /><stop offset="100%" stopColor="#5A0A16" /></linearGradient>
        <linearGradient id="purple" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7A2A9A" /><stop offset="100%" stopColor="#3E1050" /></linearGradient>
        <filter id="blur4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={4} /></filter>
        <filter id="blur12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={12} /></filter>
      </defs>
      <CamCtx.Provider value={c}>{children}</CamCtx.Provider>
      {tint && <rect width={W} height={H} fill={tint} opacity={tintK} style={{ mixBlendMode: "multiply" }} />}
      <rect width={W} height={H} fill="url(#vig)" />
    </svg>
  );
};

/* ---------------------------------- set pieces ---------------------------------- */
export const Sky: React.FC<{ x?: number; y?: number; w?: number; h?: number; top?: string; bottom?: string }> = ({ x = -600, y = -600, w = 2400, h = 2400, top = "#5EA8E8", bottom = "#CDE8F6" }) => (
  <g><defs><linearGradient id={`sky${top.slice(1)}${bottom.slice(1)}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={top} /><stop offset="100%" stopColor={bottom} /></linearGradient></defs><rect x={x} y={y} width={w} height={h} fill={`url(#sky${top.slice(1)}${bottom.slice(1)})`} /></g>
);

export const Cloud: React.FC<{ x: number; y: number; s?: number; color?: string; o?: number }> = ({ x, y, s = 1, color = "#FFFFFF", o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <path d="M -120 30 Q -130 -10 -90 -20 Q -80 -70 -30 -60 Q 0 -100 50 -70 Q 100 -80 110 -30 Q 150 -20 140 20 Q 140 40 110 40 L -100 40 Q -125 40 -120 30 Z" fill={color} stroke={shade(color, -0.25)} strokeWidth={5} strokeLinejoin="round" />
    <path d="M -100 34 L 120 34" stroke={shade(color, -0.12)} strokeWidth={10} strokeLinecap="round" />
  </g>
);
export const Clouds: React.FC<{ y?: number; n?: number; seed?: number; spread?: number; speed?: number; s?: number }> = ({ y = 200, n = 5, seed = 1, spread = 1600, speed = 0.4, s = 1 }) => {
  const f = useCurrentFrame();
  const r = rng(seed);
  return <g>{Array.from({ length: n }, (_, i) => { const x0 = r() * spread - 260, yy = y + r() * 260, ss = (0.6 + r() * 0.7) * s; const x = ((x0 + f * speed * (0.6 + ss * 0.5) + 400) % (spread + 400)) - 400; return <Cloud key={i} x={x} y={yy} s={ss} o={0.95} />; })}</g>;
};

/** cut-stone wall: staggered blocks with colour jitter, mortar and inked outline */
export const StoneWall: React.FC<{ x: number; y: number; w: number; h: number; base?: string; rows?: number; seed?: number; bw?: number; outline?: boolean; light?: number }> = ({ x, y, w, h, base = "#B8A890", rows = 10, seed = 3, bw = 90, outline = true, light = 0 }) => {
  const r = rng(seed);
  const rh = h / rows;
  const blocks: React.ReactNode[] = [];
  for (let j = 0; j < rows; j++) {
    let cx = x - (j % 2 ? bw / 2 : 0) - r() * 20;
    while (cx < x + w) {
      const bwi = bw * (0.7 + r() * 0.6);
      const k = (r() - 0.5) * 0.18 + light * (1 - j / rows) * 0.2;
      const x0 = Math.max(x, cx), x1 = Math.min(x + w, cx + bwi);
      if (x1 - x0 > 4) {
        blocks.push(
          <g key={`${j}-${cx}`}>
            <rect x={x0 + 2} y={y + j * rh + 2} width={x1 - x0 - 4} height={rh - 4} rx={5} fill={shade(base, k)} />
            <rect x={x0 + 2} y={y + j * rh + 2} width={x1 - x0 - 4} height={5} rx={2} fill="#FFF" opacity={0.18} />
            <rect x={x0 + 2} y={y + (j + 1) * rh - 9} width={x1 - x0 - 4} height={7} rx={2} fill="#000" opacity={0.14} />
            {r() < 0.25 && <path d={`M ${x0 + 10 + r() * (x1 - x0 - 30)} ${y + j * rh + 8} l ${6 + r() * 10} ${rh * 0.35} l ${-4} ${rh * 0.25}`} stroke="#000" strokeOpacity={0.18} strokeWidth={2.5} fill="none" />}
          </g>,
        );
      }
      cx += bwi;
    }
  }
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={shade(base, -0.42)} />
      {blocks}
      {outline && <rect x={x} y={y} width={w} height={h} fill="none" stroke={INK} strokeWidth={6} />}
    </g>
  );
};

export const Planks: React.FC<{ x: number; y: number; w: number; h: number; base?: string; n?: number; vertical?: boolean; seed?: number }> = ({ x, y, w, h, base = "#8A5A34", n = 8, vertical = false, seed = 5 }) => {
  const r = rng(seed);
  const items: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const k = (r() - 0.5) * 0.16;
    const c = shade(base, k);
    if (vertical) {
      const pw = w / n;
      items.push(<g key={i}><rect x={x + i * pw} y={y} width={pw} height={h} fill={c} stroke={shade(base, -0.45)} strokeWidth={3} />{[0.2, 0.55, 0.8].map((q, m) => <path key={m} d={`M ${x + i * pw + pw * (0.3 + r() * 0.4)} ${y + h * q} q ${pw * 0.1} ${h * 0.06} 0 ${h * 0.12}`} stroke={shade(base, -0.3)} strokeWidth={2} fill="none" />)}</g>);
    } else {
      const ph = h / n;
      items.push(<g key={i}><rect x={x} y={y + i * ph} width={w} height={ph} fill={c} stroke={shade(base, -0.45)} strokeWidth={3} />{[0.25, 0.7].map((q, m) => <circle key={m} cx={x + w * ((q + r() * 0.3) % 1)} cy={y + i * ph + ph / 2} r={3} fill={shade(base, -0.5)} />)}<line x1={x + r() * w} y1={y + i * ph} x2={x + r() * w} y2={y + (i + 1) * ph} stroke={shade(base, -0.45)} strokeWidth={3} /></g>);
    }
  }
  return <g>{items}</g>;
};

/** floor of flagstones in a fake perspective: rows get taller toward the viewer */
export const Flagstones: React.FC<{ x: number; y: number; w: number; h: number; base?: string; rows?: number; seed?: number; checker?: [string, string] }> = ({ x, y, w, h, base = "#9A8E7E", rows = 7, seed = 9, checker }) => {
  const r = rng(seed);
  const out: React.ReactNode[] = [];
  let yy = y;
  const tot = Array.from({ length: rows }, (_, j) => 1 + j * 0.45).reduce((a, b) => a + b, 0);
  for (let j = 0; j < rows; j++) {
    const rh = (h * (1 + j * 0.45)) / tot;
    const cols = Math.max(4, Math.round(9 - j * 0.6));
    const cw = (w + 400) / cols;
    for (let i = 0; i < cols; i++) {
      const x0 = x - 200 + i * cw + (j % 2 ? cw / 2 : 0) - cw / 2;
      const c = checker ? ((i + j) % 2 ? checker[0] : checker[1]) : shade(base, (r() - 0.5) * 0.2);
      // perspective skew: columns fan out from the centre
      const cxm = x + w / 2;
      const sk = (v: number, yv: number) => cxm + (v - cxm) * (0.82 + 0.18 * ((yv - y) / h));
      out.push(<path key={`${j}-${i}`} d={`M ${sk(x0, yy)} ${yy} L ${sk(x0 + cw, yy)} ${yy} L ${sk(x0 + cw, yy + rh)} ${yy + rh} L ${sk(x0, yy + rh)} ${yy + rh} Z`} fill={c} stroke={shade(checker ? "#555555" : base, -0.5)} strokeWidth={4} strokeLinejoin="round" />);
    }
    yy += rh;
  }
  return (
    <g>
      <defs><clipPath id={`fl${seed}`}><rect x={x} y={y} width={w} height={h} /></clipPath></defs>
      <g clipPath={`url(#fl${seed})`}>{out}<rect x={x} y={y} width={w} height={h * 0.3} fill="#000" opacity={0.15} /></g>
    </g>
  );
};

export const Cobbles: React.FC<{ x: number; y: number; w: number; h: number; base?: string; seed?: number }> = ({ x, y, w, h, base = "#A89A86", seed = 4 }) => {
  const r = rng(seed);
  const out: React.ReactNode[] = [];
  let yy = y, j = 0;
  while (yy < y + h) {
    const rh = 22 + (yy - y) / h * 46;
    let xx = x - r() * 40;
    while (xx < x + w) {
      const cw = rh * (1.3 + r() * 0.7);
      out.push(<ellipse key={`${j}-${xx}`} cx={xx + cw / 2} cy={yy + rh / 2} rx={cw / 2 - 3} ry={rh / 2 - 3} fill={shade(base, (r() - 0.5) * 0.22)} stroke={shade(base, -0.45)} strokeWidth={3} />);
      xx += cw;
    }
    yy += rh; j++;
  }
  return <g><rect x={x} y={y} width={w} height={h} fill={shade(base, -0.4)} /><defs><clipPath id={`cb${seed}`}><rect x={x} y={y} width={w} height={h} /></clipPath></defs><g clipPath={`url(#cb${seed})`}>{out}</g></g>;
};

export const Battlements: React.FC<{ x: number; y: number; w: number; mh?: number; mw?: number; base?: string }> = ({ x, y, w, mh = 60, mw = 64, base = "#C8B898" }) => {
  const n = Math.floor(w / (mw * 1.6));
  const gap = (w - n * mw) / Math.max(1, n - 1);
  return <g>{Array.from({ length: n }, (_, i) => <g key={i}><rect x={x + i * (mw + gap)} y={y - mh} width={mw} height={mh + 4} fill={base} stroke={INK} strokeWidth={5} /><rect x={x + i * (mw + gap) + 4} y={y - mh + 4} width={mw - 8} height={7} fill="#FFF" opacity={0.2} /></g>)}</g>;
};

/** heraldic lion rampant, ~100 units tall, centred on 0,0 */
export const Lion: React.FC<{ color?: string; s?: number; x?: number; y?: number }> = ({ color = "#F2C440", s = 1, x = 0, y = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path
      d="M -6 -50 C -20 -58 -30 -48 -26 -36 C -36 -34 -38 -22 -28 -18 L -34 -8 L -46 -16 L -50 -6 L -38 2 C -30 6 -22 2 -16 -2 L -14 10 C -22 18 -26 30 -20 40 L -34 48 L -30 54 L -12 48 L -6 36 L 4 40 L 6 52 L 22 54 L 20 46 L 12 42 C 18 30 16 18 8 8 C 16 2 22 -8 20 -20 L 30 -26 L 38 -18 L 44 -24 L 34 -36 L 22 -32 C 16 -40 6 -46 -6 -50 Z M 10 30 C 30 26 42 34 40 50 C 48 40 46 22 30 18"
      fill={color} stroke={INK} strokeWidth={3} strokeLinejoin="round"
    />
    <circle cx={-14} cy={-38} r={2.6} fill={INK} />
    <path d="M -30 -20 l -10 -2 M -30 -20 l -8 4" stroke="#C8202A" strokeWidth={3} strokeLinecap="round" />
  </g>
);

export const Banner: React.FC<{ x: number; y: number; w?: number; h?: number; color?: string; emblem?: "lion" | "crown" | "rose" | "none"; seed?: number }> = ({ x, y, w = 150, h = 320, color = "#C8202A", emblem = "lion", seed = 0 }) => {
  const f = useCurrentFrame();
  const sw = Math.sin(f * 0.07 + seed) * 6;
  const d = `M ${x} ${y} L ${x + w} ${y} Q ${x + w + sw * 0.5} ${y + h * 0.5} ${x + w + sw} ${y + h} L ${x + w / 2 + sw} ${y + h - 46} L ${x + sw} ${y + h} Q ${x + sw * 0.5} ${y + h * 0.5} ${x} ${y} Z`;
  return (
    <g>
      <path d={d} fill={color} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M ${x + 12} ${y + 10} L ${x + w - 12} ${y + 10} L ${x + w - 12 + sw * 0.8} ${y + h - 18} L ${x + w / 2 + sw} ${y + h - 58} L ${x + 12 + sw * 0.8} ${y + h - 18} Z`} fill="none" stroke="#E8C048" strokeWidth={4} />
      <path d={`M ${x + w * 0.62} ${y} Q ${x + w * 0.7 + sw * 0.4} ${y + h * 0.5} ${x + w * 0.66 + sw} ${y + h - 26}`} stroke="#000" strokeOpacity={0.18} strokeWidth={18} fill="none" />
      {emblem === "lion" && <Lion x={x + w / 2 + sw * 0.5} y={y + h * 0.42} s={w / 130} />}
      {emblem === "crown" && <g transform={`translate(${x + w / 2 + sw * 0.5} ${y + h * 0.4}) scale(${w / 150})`}><path d="M -40 20 L -46 -24 L -22 0 L 0 -34 L 22 0 L 46 -24 L 40 20 Z" fill="#F2C440" stroke={INK} strokeWidth={4} strokeLinejoin="round" /><rect x={-42} y={16} width={84} height={14} fill="#F2C440" stroke={INK} strokeWidth={4} /></g>}
      {emblem === "rose" && <g transform={`translate(${x + w / 2 + sw * 0.5} ${y + h * 0.4}) scale(${w / 150})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={Math.sin((a * Math.PI) / 180) * 22} cy={-Math.cos((a * Math.PI) / 180) * 22} r={18} fill="#FBF6EC" stroke={INK} strokeWidth={3} />)}<circle r={14} fill="#F2C440" stroke={INK} strokeWidth={3} /></g>}
      <rect x={x - 16} y={y - 14} width={w + 32} height={16} rx={8} fill="#6A4424" stroke={INK} strokeWidth={4} />
      <circle cx={x - 18} cy={y - 6} r={10} fill="#E8C048" stroke={INK} strokeWidth={3} />
      <circle cx={x + w + 18} cy={y - 6} r={10} fill="#E8C048" stroke={INK} strokeWidth={3} />
    </g>
  );
};

/** wall torch with flickering flame and warm glow */
export const Torch: React.FC<{ x: number; y: number; s?: number; seed?: number; glow?: number }> = ({ x, y, s = 1, seed = 0, glow = 1 }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 0.9 + seed) * 0.08 + Math.sin(f * 1.7 + seed * 2) * 0.06;
  const lean = Math.sin(f * 0.5 + seed) * 4;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cx={0} cy={-50} r={230 * fl * glow} fill="url(#glowF)" />
      <path d="M -14 -10 L 14 -10 L 8 50 L -8 50 Z" fill="#5A3A22" stroke={INK} strokeWidth={4} />
      <rect x={-20} y={-18} width={40} height={14} rx={4} fill="#3A3A40" stroke={INK} strokeWidth={4} />
      <path d="M -10 50 L -30 70 M 10 50 L 30 70 L -30 70" stroke={INK} strokeWidth={5} fill="none" />
      <g transform={`scale(${fl} ${fl})`}>
        <path d={`M -20 -18 Q -26 -50 ${lean} -96 Q 26 -50 20 -18 Z`} fill="#FF8A2A" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d={`M -11 -18 Q -14 -42 ${lean * 0.7} -70 Q 14 -42 11 -18 Z`} fill="#FFD040" />
        <path d={`M -5 -18 Q -6 -32 ${lean * 0.4} -46 Q 6 -32 5 -18 Z`} fill="#FFF6C8" />
      </g>
    </g>
  );
};

export const Candle: React.FC<{ x: number; y: number; s?: number; seed?: number }> = ({ x, y, s = 1, seed = 0 }) => {
  const f = useCurrentFrame();
  const fl = 1 + Math.sin(f * 1.1 + seed) * 0.1;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle cy={-60} r={90 * fl} fill="url(#glowF)" />
      <rect x={-9} y={-44} width={18} height={44} fill="#FBF3DC" stroke={INK} strokeWidth={3.5} />
      <ellipse cy={0} rx={22} ry={7} fill="#C8A040" stroke={INK} strokeWidth={3} />
      <path d={`M -7 -46 Q -8 -62 ${Math.sin(f * 0.6 + seed) * 2} -76 Q 8 -62 7 -46 Z`} fill="#FFC040" stroke={INK} strokeWidth={2.5} transform={`scale(${fl})`} style={{ transformOrigin: "0px -46px" }} />
    </g>
  );
};

/** arched window: stone frame, panes, optional light beam spilling down to the right */
export const ArchWindow: React.FC<{ x: number; y: number; w: number; h: number; sky?: string; bars?: boolean; beam?: number; leaded?: boolean }> = ({ x, y, w, h, sky = "#9AD0F0", bars = false, beam = 0, leaded = false }) => {
  const d = `M ${x} ${y + h} L ${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L ${x + w} ${y + h} Z`;
  return (
    <g>
      {beam > 0 && <path d={`M ${x} ${y + w / 2} L ${x + w} ${y + w / 2} L ${x + w + h * 1.2} ${y + h * 3.2} L ${x + h * 0.7} ${y + h * 3.2} Z`} fill="url(#beam)" opacity={beam} />}
      <path d={`M ${x - 18} ${y + h + 14} L ${x - 18} ${y + w / 2} A ${w / 2 + 18} ${w / 2 + 18} 0 0 1 ${x + w + 18} ${y + w / 2} L ${x + w + 18} ${y + h + 14} Z`} fill="#8A7E6E" stroke={INK} strokeWidth={5} />
      <path d={d} fill={sky} stroke={INK} strokeWidth={5} />
      <path d={`M ${x + w * 0.15} ${y + h * 0.9} L ${x + w * 0.6} ${y + w * 0.25}`} stroke="#FFF" strokeOpacity={0.45} strokeWidth={10} />
      {leaded && <defs><clipPath id={`lw${x}${y}`}><path d={d} /></clipPath></defs>}
      {leaded && <g stroke="#3A3440" strokeWidth={3} clipPath={`url(#lw${x}${y})`}>{Array.from({ length: 7 }, (_, i) => <line key={`a${i}`} x1={x + (i - 3) * w * 0.3} y1={y + h} x2={x + (i + 1) * w * 0.3} y2={y} />)}{Array.from({ length: 7 }, (_, i) => <line key={`b${i}`} x1={x + (i + 1) * w * 0.3} y1={y + h} x2={x + (i - 3) * w * 0.3} y2={y} />)}</g>}
      {bars && Array.from({ length: 4 }, (_, i) => <line key={i} x1={x + ((i + 1) * w) / 5} y1={y + 10} x2={x + ((i + 1) * w) / 5} y2={y + h} stroke="#2A2A30" strokeWidth={9} strokeLinecap="round" />)}
      {!bars && !leaded && <g stroke="#5A4A3A" strokeWidth={7}><line x1={x + w / 2} y1={y} x2={x + w / 2} y2={y + h} /><line x1={x} y1={y + h * 0.55} x2={x + w} y2={y + h * 0.55} /></g>}
      {leaded && <path d={d} fill="none" stroke={INK} strokeWidth={5} />}
      <rect x={x - 24} y={y + h + 6} width={w + 48} height={18} fill="#9A8E7E" stroke={INK} strokeWidth={5} />
    </g>
  );
};

export const Door: React.FC<{ x: number; y: number; w: number; h: number; open?: number; color?: string }> = ({ x, y, w, h, open = 0, color = "#7A4A26" }) => {
  const arch = `M ${x} ${y + h} L ${x} ${y + w / 2} A ${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L ${x + w} ${y + h} Z`;
  const dw = w * (1 - open * 0.85);
  return (
    <g>
      <path d={`M ${x - 22} ${y + h} L ${x - 22} ${y + w / 2} A ${w / 2 + 22} ${w / 2 + 22} 0 0 1 ${x + w + 22} ${y + w / 2} L ${x + w + 22} ${y + h} Z`} fill="#8A7E6E" stroke={INK} strokeWidth={5} />
      <path d={arch} fill="#1A1210" stroke={INK} strokeWidth={5} />
      <defs><clipPath id={`door${x}${y}`}><path d={arch} /></clipPath></defs>
      <g clipPath={`url(#door${x}${y})`}>
        <g transform={`translate(${x} 0) scale(${dw / w} 1)`}>
          <Planks x={0} y={y} w={w} h={h} base={color} n={5} vertical seed={x} />
          {[0.25, 0.7].map((q) => <rect key={q} x={0} y={y + h * q} width={w} height={18} fill="#2A2A30" stroke={INK} strokeWidth={3} />)}
          {[0.25, 0.7].map((q) => [0.15, 0.5, 0.85].map((p) => <circle key={`${q}${p}`} cx={w * p} cy={y + h * q + 9} r={5} fill="#6A6A74" />))}
          <circle cx={w * 0.82} cy={y + h * 0.5} r={12} fill="none" stroke="#2A2A30" strokeWidth={6} />
        </g>
      </g>
    </g>
  );
};

export const Barrel: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -50 0 Q -64 -70 -50 -140 L 50 -140 Q 64 -70 50 0 Z" fill="#9A6A3A" stroke={INK} strokeWidth={5} />
    {[-30, -10, 10, 30].map((xx) => <path key={xx} d={`M ${xx} -138 Q ${xx * 1.25} -70 ${xx} -2`} stroke="#6A4424" strokeWidth={3} fill="none" />)}
    {[-120, -24].map((yy) => <path key={yy} d={`M -56 ${yy} Q 0 ${yy + 8} 56 ${yy}`} stroke="#3A3A40" strokeWidth={9} fill="none" />)}
    <ellipse cx={0} cy={-140} rx={50} ry={12} fill="#B07A44" stroke={INK} strokeWidth={4} />
    <path d="M 26 -130 Q 40 -70 26 -10" stroke="#FFF" strokeOpacity={0.2} strokeWidth={10} fill="none" />
  </g>
);
export const Crate: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-60} y={-110} width={120} height={110} fill="#B08048" stroke={INK} strokeWidth={5} />
    <path d="M -56 -106 L 56 -4 M 56 -106 L -56 -4" stroke="#7A5428" strokeWidth={9} />
    <rect x={-60} y={-110} width={120} height={16} fill="#8A6034" stroke={INK} strokeWidth={4} />
    <rect x={-60} y={-16} width={120} height={16} fill="#8A6034" stroke={INK} strokeWidth={4} />
  </g>
);

export const Drape: React.FC<{ x: number; y: number; w: number; h: number; color?: string; side?: 1 | -1 }> = ({ x, y, w, h, color = "#9A1424", side = 1 }) => {
  const f = useCurrentFrame();
  const sw = Math.sin(f * 0.05) * 4;
  const folds = 5;
  return (
    <g>
      <path d={`M ${x} ${y} L ${x + w} ${y} Q ${x + w - side * w * 0.3 + sw} ${y + h * 0.55} ${x + w * (side > 0 ? 0.55 : 0.45)} ${y + h} L ${x + (side > 0 ? 0 : w)} ${y + h} ${side > 0 ? "" : ""} Z`} fill={color} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
      {Array.from({ length: folds }, (_, i) => <path key={i} d={`M ${x + (w * (i + 0.6)) / (folds + 1)} ${y + 10} Q ${x + (w * (i + 0.5)) / (folds + 1) + sw} ${y + h * 0.6} ${x + (w * (i + 0.4)) / (folds + 1) * (side > 0 ? 0.6 : 1)} ${y + h - 10}`} stroke={shade(color, -0.35)} strokeWidth={8} fill="none" opacity={0.8} />)}
      <path d={`M ${x - 10} ${y} L ${x + w + 10} ${y}`} stroke="#E8C048" strokeWidth={14} strokeLinecap="round" />
      <path d={`M ${x - 10} ${y} L ${x + w + 10} ${y}`} stroke={INK} strokeWidth={3} strokeLinecap="round" opacity={0.6} />
    </g>
  );
};

export const Pillar: React.FC<{ x: number; y: number; w?: number; h: number; base?: string }> = ({ x, y, w = 90, h, base = "#D8CCB4" }) => (
  <g>
    <rect x={x - w / 2} y={y - h} width={w} height={h} fill={base} stroke={INK} strokeWidth={5} />
    {[-0.3, 0, 0.3].map((q) => <line key={q} x1={x + q * w} y1={y - h + 30} x2={x + q * w} y2={y - 30} stroke={shade(base, -0.25)} strokeWidth={5} />)}
    <rect x={x + w * 0.18} y={y - h} width={w * 0.32} height={h} fill="#000" opacity={0.1} />
    <rect x={x - w / 2 - 14} y={y - h - 6} width={w + 28} height={34} fill={shade(base, 0.08)} stroke={INK} strokeWidth={5} />
    <rect x={x - w / 2 - 14} y={y - 30} width={w + 28} height={34} fill={shade(base, 0.08)} stroke={INK} strokeWidth={5} />
  </g>
);

export const Rug: React.FC<{ x: number; y: number; w: number; h: number; color?: string; trim?: string }> = ({ x, y, w, h, color = "#8A1A24", trim = "#E8C048" }) => (
  <g>
    <path d={`M ${x + w * 0.12} ${y} L ${x + w * 0.88} ${y} L ${x + w} ${y + h} L ${x} ${y + h} Z`} fill={color} stroke={INK} strokeWidth={5} />
    <path d={`M ${x + w * 0.16} ${y + 12} L ${x + w * 0.84} ${y + 12} L ${x + w - 22} ${y + h - 14} L ${x + 22} ${y + h - 14} Z`} fill="none" stroke={trim} strokeWidth={5} />
    <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.18} ry={h * 0.25} fill="none" stroke={trim} strokeWidth={5} />
  </g>
);

/* ---------------------------------- VFX ---------------------------------- */
export const Sparkle: React.FC<{ x: number; y: number; s?: number; t?: number; color?: string }> = ({ x, y, s = 1, t = 1, color = "#FFF8D0" }) => {
  if (t <= 0) return null;
  const k = Math.sin(Math.min(1, t) * Math.PI) * s;
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) rotate(${t * 40})`}>
      <path d="M 0 -30 Q 4 -4 30 0 Q 4 4 0 30 Q -4 4 -30 0 Q -4 -4 0 -30 Z" fill={color} stroke="#E8B030" strokeWidth={2.5} />
    </g>
  );
};
/** a cluster of looping twinkles around a point */
export const Twinkles: React.FC<{ x: number; y: number; r?: number; n?: number; s?: number; seed?: number; speed?: number }> = ({ x, y, r = 120, n = 6, s = 1, seed = 2, speed = 1 }) => {
  const f = useCurrentFrame();
  const g = rng(seed);
  return <g>{Array.from({ length: n }, (_, i) => { const a = g() * 6.28, d = r * (0.3 + g() * 0.7), ph = g(); const t = ((f * 0.04 * speed + ph) % 1); return <Sparkle key={i} x={x + Math.cos(a) * d} y={y + Math.sin(a) * d} s={s * (0.5 + g() * 0.7)} t={t} />; })}</g>;
};
export const DizzyStars: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 80 }) => {
  const f = useCurrentFrame();
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.28} fill="none" stroke="#FFF" strokeOpacity={0.4} strokeWidth={3} strokeDasharray="10 12" />
      {[0, 1, 2, 3].map((i) => { const a = f * 0.18 + (i * Math.PI) / 2; return <g key={i} transform={`translate(${x + Math.cos(a) * r} ${y + Math.sin(a) * r * 0.28}) rotate(${f * 6})`}><path d="M 0 -18 L 5 -6 L 18 -6 L 8 3 L 12 16 L 0 8 L -12 16 L -8 3 L -18 -6 L -5 -6 Z" fill="#FFE040" stroke={INK} strokeWidth={3} strokeLinejoin="round" /></g>; })}
    </g>
  );
};
/** smoke poof: puffs expanding and fading over `len` frames from `at` */
export const Poof: React.FC<{ x: number; y: number; at: number; len?: number; s?: number; color?: string; n?: number }> = ({ x, y, at, len = 18, s = 1, color = "#F4F0EA", n = 9 }) => {
  const f = useCurrentFrame();
  const k = (f - at) / len;
  if (k < 0 || k > 1) return null;
  const g = rng(at + 7);
  return (
    <g opacity={1 - k * k}>
      {Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.28 + g(); const d = (40 + g() * 60) * s * (0.4 + k); return <circle key={i} cx={x + Math.cos(a) * d} cy={y + Math.sin(a) * d * 0.7} r={(36 + g() * 30) * s * (0.6 + k * 0.6)} fill={color} stroke={shade(color, -0.3)} strokeWidth={4} />; })}
    </g>
  );
};
export const DustCloud: React.FC<{ x: number; y: number; t: number; s?: number }> = ({ x, y, t, s = 1 }) => {
  const g = rng(11);
  return (
    <g opacity={Math.max(0, 1 - t * 0.8)}>
      {Array.from({ length: 14 }, (_, i) => { const a = g() * 6.28; const d = (30 + g() * 140) * (0.4 + t); return <circle key={i} cx={x + Math.cos(a) * d * s} cy={y - Math.abs(Math.sin(a)) * d * 0.6 * s} r={(30 + g() * 40) * s * (0.6 + t * 0.5)} fill="#E4D8C4" stroke="#B8A890" strokeWidth={4} />; })}
    </g>
  );
};
export const SpeedLines: React.FC<{ y: number; h: number; dir?: 1 | -1; o?: number; seed?: number }> = ({ y, h, dir = 1, o = 0.7, seed = 3 }) => {
  const f = useCurrentFrame();
  const g = rng(seed);
  return <g opacity={o}>{Array.from({ length: 16 }, (_, i) => { const yy = y + g() * h, len = 120 + g() * 260; const x = (((g() * 1400 - f * 60 * dir) % 1600) + 1600) % 1600 - 260; return <line key={i} x1={x} y1={yy} x2={x + len} y2={yy} stroke="#FFF" strokeWidth={4 + g() * 5} strokeLinecap="round" />; })}</g>;
};
export const Impact: React.FC<{ x: number; y: number; t: number; s?: number; color?: string }> = ({ x, y, t, s = 1, color = "#FFE040" }) => {
  if (t < 0 || t > 1) return null;
  const k = 0.4 + t * 0.9;
  const pts = Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; const r = (i % 2 ? 60 : 130) * k * s; return `${x + Math.cos(a) * r},${y + Math.sin(a) * r}`; }).join(" ");
  return <g opacity={1 - t * t}><polygon points={pts} fill={color} stroke={INK} strokeWidth={6} strokeLinejoin="round" /></g>;
};
export const Word: React.FC<{ x: number; y: number; text: string; s?: number; rot?: number; color?: string; t?: number }> = ({ x, y, text, s = 1, rot = -8, color = "#FFE040", t = 1 }) => {
  if (t <= 0) return null;
  const k = boing(t * 10, 0, 10);
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${k * s})`}>
      <text textAnchor="middle" dominantBaseline="middle" fontFamily="LilitaOne, Arial Black" fontSize={130} fill={color} stroke={INK} strokeWidth={14} paintOrder="stroke" letterSpacing={2}>{text}</text>
    </g>
  );
};
export const Heart: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = "#F0506E" }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M 0 18 C -30 -2 -34 -26 -16 -32 C -6 -35 0 -26 0 -20 C 0 -26 6 -35 16 -32 C 34 -26 30 -2 0 18 Z" fill={color} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
);
export const Sweat: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => (
  <path transform={`translate(${x} ${y + (t % 1) * 30})`} opacity={1 - (t % 1)} d="M 0 -16 Q 12 2 0 8 Q -12 2 0 -16 Z" fill="#9AD8F4" stroke={INK} strokeWidth={3} />
);
