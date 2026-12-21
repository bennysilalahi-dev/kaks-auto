import React from "react";

/* ======================================================================== *
 *  2D cartoon stickman rig in the style of the reference: a big white round *
 *  head with a thick ink outline and a drawn face (heavy brows, dot eyes,   *
 *  mustaches), a flat outlined costume with soft shading, black stick limbs *
 *  with round hands and small shoes. Origin = between the feet, y up = -.   *
 *  Everything is driven by props each frame (pose angles, walk phase,       *
 *  mouth, blink), so the same rig plays every character.                    *
 * ======================================================================== */

export const INK = "#171314";
/** reference-look switches (story engine): warm off-white heads with a soft shade, 3/4 faces, slimmer cel-shaded costumes, thinner limbs, meme extras (vein, sweat, lidded eyes) */
export const TOON_V2 = { on: false };
export type Expr = "neutral" | "smug" | "angry" | "shocked" | "happy" | "sneaky" | "worried" | "dazed" | "determined" | "love" | "shout" | "grin" | "sideeye" | "wink";
export type Who = "blood" | "bloodrogue" | "edwards" | "edwardsbandage" | "lizzie" | "son" | "hunt" | "perrot" | "wythe" | "guard" | "king" | "every" | "everysailor" | "gibson" | "pirate1" | "pirate2" | "mughal" | "gov" | "navy" | "musa" | "maliherald" | "malisoldier" | "sultan" | "emir" | "merchant" | "cairene1" | "cairene2" | "francis" | "randolph" | "sentry" | "scot" | "constable" | "sweetheart";

type Spec = {
  robe: string; robeDark: string; long?: boolean; // long robe hides most of the legs
  collar?: "bands" | "ruff" | "none" | "lace";
  trim?: string; buttons?: string; belt?: string; stripes?: string; ermine?: boolean; apron?: string; sash?: string;
  hat: "parson" | "crown" | "plume" | "bandana" | "cap" | "bonnet" | "tudor" | "tricorn" | "nightcap" | "turban" | "kufi" | "wrap" | "beanie" | "helm" | "kettle" | "leather" | "kerchief" | "aviator" | "pith" | "none";
  hatColor?: string;
  /** v3 cast: trousers, boots, gloves, chest pockets */ pants?: string; boots?: string; glove?: string; pockets?: boolean; hatBand?: string;
  hair?: "wig" | "bald" | "bun" | "messy" | "short" | "none"; hairColor?: string;
  stache?: "handlebar" | "thin" | "bushy" | "none"; beard?: "goatee" | "full" | "none"; facial?: string;
  saltire?: string; badge?: string; plume?: string; rope?: boolean;
  /** survival gear */ pack?: string; scarf?: string; goggles?: boolean; plaid?: string; frost?: boolean;
  skin?: string; eyepatch?: boolean; stubble?: boolean; specs?: boolean; keys?: boolean; bandage?: boolean; emblem?: boolean;
};
export const SPECS: Record<Who, Spec> = {
  blood: { robe: "#22232C", robeDark: "#121218", long: true, collar: "bands", buttons: "#6A6A78", hat: "parson", hatColor: "#1A1A20", hair: "short", hairColor: "#5A3A22", stache: "handlebar", beard: "none", facial: "#4A2E1A" },
  bloodrogue: { robe: "#7A4A2A", robeDark: "#5A341C", collar: "lace", sash: "#B8282E", buttons: "#D8B048", belt: "#2A1C12", hat: "plume", hatColor: "#3A2618", hair: "short", hairColor: "#5A3A22", stache: "handlebar", facial: "#4A2E1A" },
  edwards: { robe: "#2E5A3E", robeDark: "#1E3E2A", collar: "ruff", buttons: "#D8B048", belt: "#3A2616", hat: "none", hair: "bald", hairColor: "#EDEAE4", stache: "bushy", beard: "full", facial: "#EDEAE4", keys: true, specs: true },
  edwardsbandage: { robe: "#2E5A3E", robeDark: "#1E3E2A", collar: "ruff", buttons: "#D8B048", belt: "#3A2616", hat: "none", hair: "bald", hairColor: "#EDEAE4", stache: "bushy", beard: "full", facial: "#EDEAE4", keys: true, bandage: true, specs: true },
  lizzie: { robe: "#E07A9A", robeDark: "#B85A78", long: true, collar: "lace", apron: "#FBF6EC", hat: "bonnet", hatColor: "#FBF6EC", hair: "bun", hairColor: "#8A5A2E" },
  son: { robe: "#3E6AA8", robeDark: "#2A4E84", collar: "lace", buttons: "#E8E2D4", belt: "#2A1C12", hat: "none", hair: "messy", hairColor: "#C88A40" },
  hunt: { robe: "#F4F0E8", robeDark: "#D8D2C6", stripes: "#C8282E", belt: "#2A1C12", hat: "bandana", hatColor: "#C8282E", hair: "none", stache: "thin", facial: "#2A1C12" },
  perrot: { robe: "#6A5034", robeDark: "#4E3A24", collar: "none", belt: "#2A1C12", buttons: "#C8A050", hat: "cap", hatColor: "#3E4A2E", hair: "short", hairColor: "#2A1C12", beard: "goatee", stache: "thin", facial: "#2A1C12" },
  wythe: { robe: "#B8282E", robeDark: "#8A1C22", collar: "lace", buttons: "#E8C048", belt: "#F2EEE4", hat: "plume", hatColor: "#2A2026", hair: "short", hairColor: "#6A4A2A", stache: "thin", facial: "#4A2E1A" },
  guard: { robe: "#C8202A", robeDark: "#981820", collar: "ruff", trim: "#E8C048", emblem: true, belt: "#E8C048", hat: "tudor", hatColor: "#1A1A22", hair: "none", stache: "bushy", beard: "full", facial: "#5A3A22" },
  every: { robe: "#2A3E78", robeDark: "#1A2856", collar: "lace", sash: "#B8282E", buttons: "#E8C048", belt: "#2A1C12", trim: "#E8C048", hat: "tricorn", hatColor: "#1E1A1C", hair: "short", hairColor: "#2A1C14", stache: "thin", beard: "goatee", facial: "#2A1C14", stubble: true },
  everysailor: { robe: "#F2EEE4", robeDark: "#D4CEC0", stripes: "#2E4A8A", belt: "#5A3A20", hat: "bandana", hatColor: "#2E4A8A", hair: "none", stache: "thin", facial: "#2A1C14", stubble: true },
  gibson: { robe: "#F4F0E8", robeDark: "#D8D2C6", long: true, collar: "none", hat: "nightcap", hatColor: "#C8282E", hair: "none", stache: "bushy", facial: "#8A8078" },
  pirate1: { robe: "#8A3A2A", robeDark: "#6A2A1C", belt: "#2A1C12", buttons: "#C8A050", hat: "bandana", hatColor: "#2A6A3A", hair: "none", beard: "full", stache: "bushy", facial: "#3A2416", eyepatch: true },
  pirate2: { robe: "#F2EEE4", robeDark: "#D8D2C6", stripes: "#B8282E", belt: "#2A1C12", hat: "cap", hatColor: "#3A3A4A", hair: "short", hairColor: "#C87A30", stache: "handlebar", facial: "#C87A30" },
  mughal: { robe: "#1E8A7A", robeDark: "#146A5C", long: true, collar: "none", trim: "#E8C048", sash: "#E89A2A", hat: "turban", hatColor: "#F4EEDC", hair: "none", beard: "full", stache: "bushy", facial: "#1E1614" },
  gov: { robe: "#7A1E3A", robeDark: "#5A1428", collar: "lace", buttons: "#E8C048", trim: "#E8C048", hat: "tricorn", hatColor: "#2A1E20", hair: "wig", hairColor: "#EDEAE4", stache: "none", facial: "#8A8078" },
  navy: { robe: "#22306A", robeDark: "#161F4A", collar: "lace", buttons: "#E8C048", belt: "#F2EEE4", hat: "tricorn", hatColor: "#141018", hair: "short", hairColor: "#6A4A2A", stache: "thin", facial: "#4A2E1A" },
  // Mansa Musa (1324): white grand boubou with gold embroidery, green sash, gold crown (as on the 1375 Catalan Atlas)
  musa: { robe: "#F6F1E4", robeDark: "#D8CFBC", long: true, collar: "none", trim: "#E8B830", sash: "#2E8A4A", hat: "crown", hatColor: "#F2C440", hair: "none", beard: "full", stache: "thin", facial: "#1E1614", skin: "#9C6440" },
  maliherald: { robe: "#2E3E8A", robeDark: "#1E2A64", long: true, collar: "none", trim: "#E8B830", hat: "kufi", hatColor: "#F4EEDC", hair: "none", stache: "thin", facial: "#1E1614", skin: "#8A5634" },
  malisoldier: { robe: "#C8742A", robeDark: "#9A561C", belt: "#3A2414", hat: "wrap", hatColor: "#2E3E7A", hair: "none", beard: "goatee", facial: "#1E1614", skin: "#7A4A2C" },
  sultan: { robe: "#8A1E2E", robeDark: "#62141F", long: true, collar: "none", trim: "#E8C048", sash: "#E8C048", hat: "turban", hatColor: "#FBF6EC", hair: "none", beard: "full", stache: "bushy", facial: "#2A1C14", skin: "#E6BC92" },
  emir: { robe: "#2E6A9A", robeDark: "#1E4E74", long: true, collar: "none", sash: "#E8C048", hat: "turban", hatColor: "#F4EEDC", hair: "none", beard: "goatee", stache: "bushy", facial: "#2A1C14", skin: "#DDB088" },
  merchant: { robe: "#8A6A3A", robeDark: "#6A4E28", sash: "#B8282E", belt: "#3A2414", hat: "wrap", hatColor: "#E8DCC0", hair: "none", beard: "goatee", stache: "handlebar", facial: "#3A2A1C", skin: "#D4A27A" },
  cairene1: { robe: "#5A8A4A", robeDark: "#406A34", belt: "#3A2414", hat: "kufi", hatColor: "#B8282E", hair: "none", stache: "thin", facial: "#2A1C14", skin: "#C89066" },
  cairene2: { robe: "#D8C49A", robeDark: "#B8A478", stripes: "#9A7A4A", hat: "wrap", hatColor: "#F4EEDC", hair: "none", beard: "full", stache: "bushy", facial: "#4A3420", skin: "#E2B48A" },
  // Edinburgh 1314
  francis: { robe: "#D8A030", robeDark: "#B07E1C", belt: "#5A3A1C", hat: "beanie", hatColor: "#3E8A4A", hair: "none", stubble: true, facial: "#5A3A1C", rope: true },
  randolph: { robe: "#2E4E9A", robeDark: "#1E3670", saltire: "#F4F4F0", belt: "#3A2414", hat: "helm", hatColor: "#AEB6C2", plume: "#3E7AE0", hair: "none", beard: "full", stache: "bushy", facial: "#C8582A" },
  sentry: { robe: "#B8282E", robeDark: "#8A1A20", badge: "#E8B830", belt: "#3A2414", hat: "kettle", hatColor: "#9AA2AE", hair: "none", stubble: true, facial: "#4A3424" },
  scot: { robe: "#22305A", robeDark: "#161F40", belt: "#5A3A1C", hat: "leather", hatColor: "#7A4E2A", hair: "none", stache: "thin", facial: "#4A3020" },
  constable: { robe: "#8A1A24", robeDark: "#62121A", long: true, trim: "#E8B830", hat: "nightcap", hatColor: "#C8283A", hair: "none", stache: "handlebar", facial: "#3A2414" },
  sweetheart: { robe: "#6A8AD0", robeDark: "#4E6AAE", long: true, apron: "#F4EEDC", hat: "kerchief", hatColor: "#F08AA8", hair: "none" },
  king: { robe: "#B81E2A", robeDark: "#88141E", long: true, collar: "lace", ermine: true, trim: "#E8C048", hat: "crown", hatColor: "#E8B830", hair: "wig", hairColor: "#1E1614", stache: "thin", facial: "#1E1614" },
};

export type Arm = [number, number]; // shoulder angle, elbow angle (degrees; 0 = hanging down, + = forward/up toward facing side)
export type Pose = { L: Arm; R: Arm };
export const POSES: Record<string, Pose> = {
  // angles: + rotates the arm OUTWARD (away from the body), elbow - folds the forearm back inward
  idle: { L: [8, 6], R: [8, 6] },
  hips: { L: [42, -115], R: [42, -115] },
  wave: { L: [8, 6], R: [150, 30] },
  point: { L: [8, 6], R: [95, 5] },
  pointUp: { L: [8, 6], R: [160, 0] },
  shrug: { L: [65, 85], R: [65, 85] },
  cheer: { L: [150, 10], R: [150, 10] },
  carry: { L: [18, -95], R: [18, -95] },
  present: { L: [70, 10], R: [70, 10] },
  hammer: { L: [30, -90], R: [175, 25] },
  hammerDown: { L: [30, -90], R: [80, 20] },
  saw1: { L: [25, -95], R: [70, -40] },
  saw2: { L: [25, -95], R: [40, -10] },
  sneaky: { L: [16, -108], R: [16, -108] },
  think: { L: [42, -115], R: [22, -150] },
  chin: { L: [16, -100], R: [22, -152] },
  shout: { L: [-10, 20], R: [125, 15] },
  bow: { L: [-20, 10], R: [60, -100] },
  chained: { L: [20, -100], R: [20, -100] },
  run: { L: [-40, 60], R: [60, 70] },
  grab: { L: [80, 10], R: [80, 10] },
  stuff: { L: [12, -60], R: [12, -60] },
  scroll: { L: [40, -70], R: [40, -70] },
  hold: { L: [8, 6], R: [30, -70] },
  handshake: { L: [8, 6], R: [55, -25] },
  give: { L: [8, 6], R: [70, -15] },
  facepalm: { L: [8, 6], R: [25, -160] },
  armsUp: { L: [170, 0], R: [170, 0] },
  pointFwd: { L: [8, 6], R: [95, 5] },
  heart: { L: [20, -120], R: [20, -120] },
  shade: { L: [8, 6], R: [140, -150] },
  hug: { L: [30, -135], R: [30, -135] },
  row: { L: [60, -60], R: [60, -60] },
  drink: { L: [8, 6], R: [35, -150] },
  reach: { L: [8, 6], R: [120, 10] },
  climbL: { L: [150, 25], R: [115, -35] },
  climbR: { L: [115, -35], R: [150, 25] },
};

export type ToonProps = {
  who: Who; x: number; y: number; s?: number; flip?: boolean;
  expr?: Expr; talk?: number; pose?: Pose | string; walk?: number | null; run?: boolean;
  lean?: number; tilt?: number; bob?: number; blink?: number; squash?: number;
  holdR?: React.ReactNode; holdL?: React.ReactNode; fixR?: React.ReactNode; fixL?: React.ReactNode; holdRRot?: number; frame?: number; opacity?: number; bulge?: number; sit?: boolean; noGround?: boolean;
  /** 3/4 head turn toward the facing side (0 = to camera, 1 = strong three-quarter) */ turn?: number;
};

const HEAD_R = 64, HEAD_Y = -300;
const shadeHex = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + (k < 0 ? v * k : (255 - v) * k)))); return `#${[(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join("")}`; };
const SH_Y = -228, SH_X = 30, UPPER = 54, LOWER = 50;
const rad = (d: number) => (d * Math.PI) / 180;

/* ---------------------------------- face ---------------------------------- */
const Face: React.FC<{ spec: Spec; expr: Expr; talk: number; blink: number }> = ({ spec, expr, talk, blink }) => {
  const ey = HEAD_Y - 6, ex = 21;
  const browY = ey - 20;
  const eye = (sx: number) => {
    if (expr === "wink" && sx < 0) return <path key={sx} d={`M ${sx * ex - 11} ${ey + 2} Q ${sx * ex} ${ey - 10} ${sx * ex + 11} ${ey + 2}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    if (expr === "grin" || expr === "sideeye" || expr === "wink") {
      const look = expr === "sideeye" ? 5 : 3;
      return (
        <g key={sx}>
          <ellipse cx={sx * ex} cy={ey + 1} rx={13} ry={10} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
          <circle cx={sx * ex + look} cy={ey + 3} r={4.2} fill={INK} />
          <path d={`M ${sx * ex - 14} ${ey - 1} Q ${sx * ex} ${ey - 7} ${sx * ex + 14} ${ey - 1}`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    }
    if (expr === "dazed") return <g key={sx} stroke={INK} strokeWidth={5} strokeLinecap="round"><line x1={sx * ex - 7} y1={ey - 7} x2={sx * ex + 7} y2={ey + 7} /><line x1={sx * ex + 7} y1={ey - 7} x2={sx * ex - 7} y2={ey + 7} /></g>;
    if (expr === "happy" || expr === "love") return <path key={sx} d={`M ${sx * ex - 9} ${ey + 3} Q ${sx * ex} ${ey - 9} ${sx * ex + 9} ${ey + 3}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
    if (expr === "shocked") return <g key={sx}><ellipse cx={sx * ex} cy={ey} rx={12} ry={14} fill="#FFF" stroke={INK} strokeWidth={4} /><circle cx={sx * ex} cy={ey + 1} r={4.5} fill={INK} /></g>;
    if (blink > 0.5) return <line key={sx} x1={sx * ex - 8} y1={ey} x2={sx * ex + 8} y2={ey} stroke={INK} strokeWidth={4.5} strokeLinecap="round" />;
    if (TOON_V2.on && (expr === "sneaky" || expr === "smug")) {
      // half-lidded meme eye: white, low pupil, heavy upper lid
      const cx = sx * ex;
      return (
        <g key={sx}>
          <ellipse cx={cx} cy={ey + 1} rx={13} ry={10} fill="#FFFFFF" stroke={INK} strokeWidth={3.5} />
          <circle cx={cx + 3} cy={ey + 5} r={4.4} fill={INK} />
          <path d={`M ${cx - 15} ${ey + 1} Q ${cx} ${ey - 13} ${cx + 15} ${ey + 1} Q ${cx} ${ey - 2} ${cx - 15} ${ey + 1} Z`} fill={spec.skin ?? "#F4EFE6"} stroke={INK} strokeWidth={3} />
          <path d={`M ${cx - 15} ${ey + 1} Q ${cx} ${ey - 3} ${cx + 15} ${ey + 1}`} fill="none" stroke={INK} strokeWidth={5.5} strokeLinecap="round" />
        </g>
      );
    }
    const ry = expr === "sneaky" || expr === "smug" ? 5 : 9;
    return <g key={sx}>{spec.skin && <ellipse cx={sx * ex} cy={ey} rx={11} ry={ry + 4} fill="#FFFFFF" stroke={INK} strokeWidth={2} />}<ellipse cx={sx * ex} cy={ey} rx={7} ry={ry} fill={INK} /><circle cx={sx * ex - 2} cy={ey - ry * 0.4} r={2} fill="#FFF" /></g>;
  };
  const brow = (sx: number) => {
    const inner = sx * 8, outer = sx * 32;
    let yi = browY, yo = browY;
    if (expr === "angry" || expr === "determined" || expr === "shout") { yi = browY + 9; yo = browY - 6; }
    if (expr === "sneaky" || expr === "smug") { yi = browY + (sx > 0 ? 6 : 1); yo = browY - (sx > 0 ? 4 : 0) + 3; }
    if (expr === "worried") { yi = browY - 7; yo = browY + 5; }
    if (expr === "shocked") { yi = browY - 10; yo = browY - 8; }
    if (expr === "happy" || expr === "love") { yi = browY - 4; yo = browY - 4; }
    if (expr === "dazed") { yi = browY - 4; yo = browY + 2; }
    if (expr === "grin" || expr === "wink") { yi = browY + (sx > 0 ? -10 : 4); yo = browY + (sx > 0 ? -4 : 0); }
    if (expr === "sideeye") { yi = browY + 2; yo = browY + 2; }
    const col = spec.hair === "bald" || spec.hair === "none" ? (spec.facial ?? INK) : spec.hairColor ?? INK;
    return <path key={sx} d={`M ${outer} ${yo} Q ${(inner + outer) / 2} ${Math.min(yi, yo) - 4} ${inner} ${yi}`} fill="none" stroke={col === "#EDEAE4" ? "#9A948C" : INK} strokeWidth={8} strokeLinecap="round" />;
  };
  const my = HEAD_Y + 32;
  let mouth: React.ReactNode;
  const open = Math.max(talk, expr === "shocked" ? 0.8 : expr === "shout" ? 1 : 0);
  if (open > 0.08) mouth = <g><ellipse cx={0} cy={my + 2} rx={10 + 6 * open} ry={4 + 13 * open} fill="#5A1A1E" stroke={INK} strokeWidth={4} /><ellipse cx={0} cy={my + 6 + 9 * open} rx={6 + 3 * open} ry={2 + 4 * open} fill="#E06A6A" /></g>;
  else if (expr === "grin" || expr === "wink") mouth = (
    <g>
      <path d={`M -27 ${my - 8} Q 0 ${my - 2} 27 ${my - 10} Q 20 ${my + 16} 0 ${my + 17} Q -20 ${my + 16} -27 ${my - 8} Z`} fill="#FFFFFF" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      {[-15, -5, 5, 15].map((x) => <line key={x} x1={x} y1={my - 5} x2={x} y2={my + 10} stroke={INK} strokeWidth={2.5} />)}
      <path d={`M -26 ${my + 2} Q 0 ${my + 8} 26 ${my}`} fill="none" stroke={INK} strokeWidth={2.5} />
    </g>
  );
  else if (expr === "sideeye") mouth = <path d={`M -14 ${my + 2} L 14 ${my - 2}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
  else if (expr === "happy" || expr === "love") mouth = <path d={`M -16 ${my - 4} Q 0 ${my + 18} 16 ${my - 4} Z`} fill="#5A1A1E" stroke={INK} strokeWidth={4} strokeLinejoin="round" />;
  else if (expr === "smug" || expr === "sneaky") mouth = <path d={`M -14 ${my + 2} Q 4 ${my + 6} 16 ${my - 6}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
  else if (expr === "angry" || expr === "determined") mouth = <path d={`M -13 ${my + 5} Q 0 ${my - 3} 13 ${my + 5}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />;
  else if (expr === "worried") mouth = <path d={`M -12 ${my + 4} Q -4 ${my - 2} 2 ${my + 3} Q 8 ${my + 7} 13 ${my + 1}`} fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />;
  else if (expr === "dazed") mouth = <path d={`M -12 ${my} Q -6 ${my + 6} 0 ${my} Q 6 ${my - 6} 12 ${my}`} fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />;
  else mouth = <path d={`M -10 ${my} Q 0 ${my + 6} 10 ${my}`} fill="none" stroke={INK} strokeWidth={4.5} strokeLinecap="round" />;
  const fc = spec.facial ?? INK;
  return (
    <g>
      {(expr === "happy" || expr === "love" || expr === "shocked") && <g opacity={0.5}><ellipse cx={-38} cy={HEAD_Y + 18} rx={11} ry={7} fill="#F28C8C" /><ellipse cx={38} cy={HEAD_Y + 18} rx={11} ry={7} fill="#F28C8C" /></g>}
      {[-1, 1].map(eye)}
      {[-1, 1].map(brow)}
      {spec.beard === "full" && <path d={`M -44 ${HEAD_Y + 10} Q -46 ${HEAD_Y + 62} 0 ${HEAD_Y + 74} Q 46 ${HEAD_Y + 62} 44 ${HEAD_Y + 10} Q 30 ${HEAD_Y + 44} 0 ${HEAD_Y + 46} Q -30 ${HEAD_Y + 44} -44 ${HEAD_Y + 10} Z`} fill={fc} stroke={INK} strokeWidth={4} />}
      {spec.beard === "goatee" && <path d={`M -10 ${HEAD_Y + 44} Q 0 ${HEAD_Y + 70} 10 ${HEAD_Y + 44} Z`} fill={fc} stroke={INK} strokeWidth={3} />}
      {spec.stubble && <g fill={fc} opacity={0.35}>{Array.from({ length: 26 }, (_, i) => <circle key={i} cx={-34 + (i % 9) * 8.5} cy={HEAD_Y + 26 + Math.floor(i / 9) * 9 + (i % 2) * 3} r={1.8} />)}</g>}
      {mouth}
      {TOON_V2.on && (expr === "angry" || expr === "shout") && <g transform={`translate(34 ${HEAD_Y - 40})`} stroke="#D8202E" strokeWidth={4.5} strokeLinecap="round" fill="none"><path d="M -9 -3 Q -3 -3 -3 -9 M 3 -9 Q 3 -3 9 -3 M 9 3 Q 3 3 3 9 M -3 9 Q -3 3 -9 3" /></g>}
      {TOON_V2.on && (expr === "worried" || expr === "shocked") && <path d={`M -50 ${HEAD_Y - 30} q -9 14 0 20 q 9 -6 0 -20 Z`} fill="#BFE4FF" stroke={INK} strokeWidth={3} />}
      {spec.eyepatch && <g><path d={`M -58 ${ey - 40} L 52 ${ey + 18}`} stroke={INK} strokeWidth={4} /><ellipse cx={-ex} cy={ey} rx={16} ry={14} fill={INK} /></g>}
      {spec.specs && expr !== "dazed" && <g fill="none" stroke={INK} strokeWidth={3.5}><circle cx={-ex} cy={ey} r={15} fill="#DDEEF8" fillOpacity={0.35} /><circle cx={ex} cy={ey} r={15} fill="#DDEEF8" fillOpacity={0.35} /><path d={`M ${-ex + 15} ${ey} Q 0 ${ey - 6} ${ex - 15} ${ey} M ${-ex - 15} ${ey - 2} L -60 ${ey - 8} M ${ex + 15} ${ey - 2} L 60 ${ey - 8}`} /></g>}
      {spec.stache === "handlebar" && <path d={`M 0 ${my - 10} C -12 ${my - 18} -26 ${my - 10} -30 ${my - 2} C -34 ${my + 4} -40 ${my - 2} -38 ${my - 10} M 0 ${my - 10} C 12 ${my - 18} 26 ${my - 10} 30 ${my - 2} C 34 ${my + 4} 40 ${my - 2} 38 ${my - 10}`} fill="none" stroke={fc} strokeWidth={7} strokeLinecap="round" />}
      {spec.stache === "thin" && <path d={`M -18 ${my - 6} Q 0 ${my - 14} 18 ${my - 6}`} fill="none" stroke={fc} strokeWidth={5} strokeLinecap="round" />}
      {spec.stache === "bushy" && <path d={`M -24 ${my - 2} Q -12 ${my - 18} 0 ${my - 10} Q 12 ${my - 18} 24 ${my - 2} Q 12 ${my - 6} 0 ${my - 4} Q -12 ${my - 6} -24 ${my - 2} Z`} fill={fc} stroke={INK} strokeWidth={3} />}
    </g>
  );
};

/* ---------------------------------- hats / hair ---------------------------------- */
const HairBack: React.FC<{ spec: Spec }> = ({ spec }) => {
  if (spec.hair === "wig") {
    const c = spec.hairColor ?? INK;
    return (
      <g>
        {[-1, 1].map((sd) => (
          <g key={sd}>
            {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={sd * (56 + (k % 2) * 8)} cy={HEAD_Y - 20 + k * 26} r={22} fill={c} stroke={INK} strokeWidth={4} />)}
          </g>
        ))}
      </g>
    );
  }
  if (spec.hair === "bun") return <circle cx={0} cy={HEAD_Y - 62} r={22} fill={spec.hairColor} stroke={INK} strokeWidth={5} />;
  return null;
};
const HairFront: React.FC<{ spec: Spec }> = ({ spec }) => {
  const c = spec.hairColor ?? INK;
  if (spec.hair === "bald") return <g>{[-1, 1].map((sd) => <path key={sd} d={`M ${sd * 52} ${HEAD_Y - 28} q ${sd * 22} 10 ${sd * 14} 34 q ${sd * 10} 6 ${sd * 2} 22`} fill={c} stroke={INK} strokeWidth={4} />)}</g>;
  if (spec.hair === "messy") return <path d={`M -60 ${HEAD_Y - 18} Q -58 ${HEAD_Y - 70} -20 ${HEAD_Y - 66} L -10 ${HEAD_Y - 80} L 2 ${HEAD_Y - 64} L 18 ${HEAD_Y - 78} L 26 ${HEAD_Y - 60} Q 60 ${HEAD_Y - 60} 60 ${HEAD_Y - 18} Q 40 ${HEAD_Y - 42} 0 ${HEAD_Y - 40} Q -36 ${HEAD_Y - 40} -60 ${HEAD_Y - 18} Z`} fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />;
  if (spec.hair === "short") return <path d={`M -62 ${HEAD_Y - 12} Q -60 ${HEAD_Y - 66} 0 ${HEAD_Y - 66} Q 60 ${HEAD_Y - 66} 62 ${HEAD_Y - 12} Q 50 ${HEAD_Y - 40} 0 ${HEAD_Y - 44} Q -50 ${HEAD_Y - 40} -62 ${HEAD_Y - 12} Z`} fill={c} stroke={INK} strokeWidth={5} />;
  if (spec.hair === "wig") return <path d={`M -64 ${HEAD_Y - 6} Q -66 ${HEAD_Y - 72} 0 ${HEAD_Y - 70} Q 66 ${HEAD_Y - 72} 64 ${HEAD_Y - 6} Q 48 ${HEAD_Y - 46} 0 ${HEAD_Y - 48} Q -48 ${HEAD_Y - 46} -64 ${HEAD_Y - 6} Z`} fill={c} stroke={INK} strokeWidth={5} />;
  if (spec.hair === "bun") return <path d={`M -62 ${HEAD_Y - 6} Q -58 ${HEAD_Y - 66} 0 ${HEAD_Y - 66} Q 58 ${HEAD_Y - 66} 62 ${HEAD_Y - 6} Q 40 ${HEAD_Y - 46} 0 ${HEAD_Y - 48} Q -40 ${HEAD_Y - 46} -62 ${HEAD_Y - 6} Z`} fill={c} stroke={INK} strokeWidth={5} />;
  return null;
};
const Hat: React.FC<{ spec: Spec }> = ({ spec }) => {
  const c = spec.hatColor ?? INK, y = HEAD_Y - 52;
  switch (spec.hat) {
    case "parson":
      return <g><ellipse cx={0} cy={y + 4} rx={98} ry={16} fill={c} stroke={INK} strokeWidth={5} /><path d={`M -48 ${y + 2} L -44 ${y - 34} Q 0 ${y - 44} 44 ${y - 34} L 48 ${y + 2} Z`} fill={c} stroke={INK} strokeWidth={5} /><rect x={-46} y={y - 8} width={92} height={9} fill="#3A3A46" /></g>;
    case "crown":
      return (
        <g>
          <path d={`M -44 ${y + 8} Q 0 ${y - 40} 44 ${y + 8} Z`} fill="#A8141E" stroke={INK} strokeWidth={4} />
          <path d={`M -52 ${y + 14} L -54 ${y - 22} L -34 ${y - 2} L -18 ${y - 34} L 0 ${y - 6} L 18 ${y - 34} L 34 ${y - 2} L 54 ${y - 22} L 52 ${y + 14} Z`} fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <rect x={-52} y={y + 2} width={104} height={14} fill="#F4D060" stroke={INK} strokeWidth={4} />
          {[-30, 0, 30].map((x, i) => <circle key={x} cx={x} cy={y + 9} r={5} fill={["#2E62C8", "#D8202E", "#2E9A52"][i]} stroke={INK} strokeWidth={2} />)}
          {[-54, -18, 18, 54].map((x) => <circle key={x} cx={x} cy={y - (Math.abs(x) > 40 ? 22 : 34)} r={5} fill="#FBF6EC" stroke={INK} strokeWidth={2} />)}
          <path d={`M 0 ${y - 40} v -16 M -7 ${y - 50} h 14`} stroke={INK} strokeWidth={4} /><path d={`M 0 ${y - 40} v -16 M -7 ${y - 50} h 14`} stroke={c} strokeWidth={2} />
        </g>
      );
    case "plume":
      return <g><path d={`M 20 ${y - 20} C 60 ${y - 70} 110 ${y - 40} 96 ${y - 10} C 80 ${y - 30} 50 ${y - 30} 20 ${y - 20} Z`} fill="#F4F0E6" stroke={INK} strokeWidth={4} /><ellipse cx={0} cy={y + 4} rx={92} ry={18} fill={c} stroke={INK} strokeWidth={5} /><path d={`M -46 ${y + 2} Q -44 ${y - 40} 0 ${y - 42} Q 44 ${y - 40} 46 ${y + 2} Z`} fill={c} stroke={INK} strokeWidth={5} /><rect x={-45} y={y - 10} width={90} height={9} fill="#C8A040" /></g>;
    case "bandana":
      return <g><path d={`M -64 ${HEAD_Y - 6} Q -62 ${HEAD_Y - 70} 0 ${HEAD_Y - 70} Q 62 ${HEAD_Y - 70} 64 ${HEAD_Y - 6} Q 40 ${HEAD_Y - 30} 0 ${HEAD_Y - 32} Q -40 ${HEAD_Y - 30} -64 ${HEAD_Y - 6} Z`} fill={c} stroke={INK} strokeWidth={5} />{[[-34, -50], [-6, -58], [24, -54], [44, -30], [-48, -26], [8, -40]].map(([x, yy], i) => <circle key={i} cx={x} cy={HEAD_Y + yy} r={5} fill="#FBF6EC" />)}<path d={`M 58 ${HEAD_Y - 22} l 28 -14 l -6 22 Z M 58 ${HEAD_Y - 18} l 24 18 l -24 4 Z`} fill={c} stroke={INK} strokeWidth={4} strokeLinejoin="round" /></g>;
    case "cap":
      return <g><path d={`M -62 ${HEAD_Y - 18} Q -58 ${HEAD_Y - 74} 4 ${HEAD_Y - 72} Q 64 ${HEAD_Y - 68} 66 ${HEAD_Y - 22} Z`} fill={c} stroke={INK} strokeWidth={5} /><path d={`M 20 ${HEAD_Y - 24} Q 70 ${HEAD_Y - 30} 92 ${HEAD_Y - 18} Q 70 ${HEAD_Y - 12} 30 ${HEAD_Y - 14} Z`} fill={c} stroke={INK} strokeWidth={4} /></g>;
    case "bonnet":
      return <g><path d={`M -70 ${HEAD_Y + 6} Q -78 ${HEAD_Y - 80} 0 ${HEAD_Y - 82} Q 78 ${HEAD_Y - 80} 70 ${HEAD_Y + 6} Q 60 ${HEAD_Y - 50} 0 ${HEAD_Y - 54} Q -60 ${HEAD_Y - 50} -70 ${HEAD_Y + 6} Z`} fill={c} stroke={INK} strokeWidth={5} /><path d={`M -40 ${HEAD_Y + 50} q 10 20 0 30 M 40 ${HEAD_Y + 50} q -10 20 0 30`} stroke="#E07A9A" strokeWidth={6} fill="none" /></g>;
    case "tricorn":
      return (
        <g>
          <path d={`M -96 ${y + 10} Q -60 ${y - 6} 0 ${y - 4} Q 60 ${y - 6} 96 ${y + 10} Q 70 ${y - 30} 50 ${y - 52} Q 0 ${y - 30} -50 ${y - 52} Q -70 ${y - 30} -96 ${y + 10} Z`} fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          <path d={`M -88 ${y + 6} Q -60 ${y - 6} 0 ${y - 4} Q 60 ${y - 6} 88 ${y + 6}`} fill="none" stroke="#E8C048" strokeWidth={5} />
          <path d={`M -46 ${y - 40} Q 0 ${y - 70} 46 ${y - 40}`} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={6} />
          <circle cx={56} cy={y - 14} r={9} fill="#E8C048" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "nightcap":
      return <g><path d={`M -64 ${HEAD_Y - 14} Q -60 ${HEAD_Y - 74} 0 ${HEAD_Y - 72} Q 50 ${HEAD_Y - 70} 70 ${HEAD_Y - 40} Q 110 ${HEAD_Y - 20} 120 ${HEAD_Y + 30} Q 90 ${HEAD_Y - 20} 64 ${HEAD_Y - 14} Z`} fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" /><circle cx={122} cy={HEAD_Y + 36} r={14} fill="#FBF6EC" stroke={INK} strokeWidth={4} /><path d={`M -66 ${HEAD_Y - 14} Q 0 ${HEAD_Y - 30} 66 ${HEAD_Y - 14}`} stroke="#FBF6EC" strokeWidth={12} fill="none" /></g>;
    case "turban":
      return (
        <g>
          <path d={`M -68 ${HEAD_Y - 10} Q -76 ${HEAD_Y - 96} 0 ${HEAD_Y - 100} Q 76 ${HEAD_Y - 96} 68 ${HEAD_Y - 10} Q 40 ${HEAD_Y - 32} 0 ${HEAD_Y - 34} Q -40 ${HEAD_Y - 32} -68 ${HEAD_Y - 10} Z`} fill={c} stroke={INK} strokeWidth={5} />
          {[0, 1, 2].map((k) => <path key={k} d={`M -64 ${HEAD_Y - 24 - k * 22} Q 0 ${HEAD_Y - 60 - k * 22} 64 ${HEAD_Y - 24 - k * 22}`} stroke="#C8BFA8" strokeWidth={4} fill="none" />)}
          <circle cx={0} cy={HEAD_Y - 52} r={12} fill="#D8202E" stroke={INK} strokeWidth={3} />
          <path d={`M 0 ${HEAD_Y - 62} q 14 -40 30 -50 q -6 30 -24 52 Z`} fill="#FBF6EC" stroke={INK} strokeWidth={3} />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d={`M -64 ${HEAD_Y - 10} Q -68 ${HEAD_Y - 86} 0 ${HEAD_Y - 90} Q 68 ${HEAD_Y - 86} 64 ${HEAD_Y - 10} Z`} fill={c} stroke={INK} strokeWidth={5} />
          <rect x={-68} y={HEAD_Y - 30} width={136} height={26} rx={12} fill={shadeHex(c, -0.18)} stroke={INK} strokeWidth={5} />
          {Array.from({ length: 9 }, (_, i) => <line key={i} x1={-52 + i * 13} y1={HEAD_Y - 26} x2={-52 + i * 13} y2={HEAD_Y - 8} stroke={INK} strokeOpacity={0.35} strokeWidth={3} />)}
          <path d={`M -30 ${HEAD_Y - 60} Q 0 ${HEAD_Y - 72} 30 ${HEAD_Y - 60}`} stroke="#000" strokeOpacity={0.15} strokeWidth={5} fill="none" />
        </g>
      );
    case "helm":
      return (
        <g>
          {spec.plume && <path d={`M -4 ${HEAD_Y - 84} C 14 ${HEAD_Y - 150} 70 ${HEAD_Y - 150} 92 ${HEAD_Y - 104} C 62 ${HEAD_Y - 118} 40 ${HEAD_Y - 100} 22 ${HEAD_Y - 84} Z`} fill={spec.plume} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
          <path d={`M -68 ${HEAD_Y - 12} Q -68 ${HEAD_Y - 88} 0 ${HEAD_Y - 92} Q 68 ${HEAD_Y - 88} 68 ${HEAD_Y - 12} Z`} fill={c} stroke={INK} strokeWidth={5} />
          <path d={`M -40 ${HEAD_Y - 66} Q -20 ${HEAD_Y - 82} 4 ${HEAD_Y - 82}`} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={8} fill="none" strokeLinecap="round" />
          <rect x={-70} y={HEAD_Y - 26} width={140} height={16} rx={6} fill={shadeHex(c, -0.2)} stroke={INK} strokeWidth={4} />
          {[-50, -25, 25, 50].map((x) => <circle key={x} cx={x} cy={HEAD_Y - 18} r={3.5} fill="#5A6270" />)}
          <rect x={-6} y={HEAD_Y - 24} width={12} height={40} rx={4} fill={shadeHex(c, -0.1)} stroke={INK} strokeWidth={4} />
        </g>
      );
    case "kettle":
      return (
        <g>
          <path d={`M -50 ${HEAD_Y - 34} Q -50 ${HEAD_Y - 96} 0 ${HEAD_Y - 98} Q 50 ${HEAD_Y - 96} 50 ${HEAD_Y - 34} Z`} fill={c} stroke={INK} strokeWidth={5} />
          <path d={`M -24 ${HEAD_Y - 78} Q -8 ${HEAD_Y - 90} 12 ${HEAD_Y - 88}`} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={7} fill="none" strokeLinecap="round" />
          <ellipse cx={0} cy={HEAD_Y - 32} rx={94} ry={17} fill={shadeHex(c, -0.12)} stroke={INK} strokeWidth={5} />
          <line x1={-50} y1={HEAD_Y - 40} x2={50} y2={HEAD_Y - 40} stroke={INK} strokeWidth={3} />
        </g>
      );
    case "leather":
      return (
        <g>
          <path d={`M -66 ${HEAD_Y - 4} Q -70 ${HEAD_Y - 82} 0 ${HEAD_Y - 86} Q 70 ${HEAD_Y - 82} 66 ${HEAD_Y - 4} Q 40 ${HEAD_Y - 30} 0 ${HEAD_Y - 32} Q -40 ${HEAD_Y - 30} -66 ${HEAD_Y - 4} Z`} fill={c} stroke={INK} strokeWidth={5} />
          <path d={`M 0 ${HEAD_Y - 86} L 0 ${HEAD_Y - 34}`} stroke={INK} strokeOpacity={0.4} strokeWidth={3} strokeDasharray="6 5" />
        </g>
      );
    case "kerchief":
      return (
        <g>
          <path d={`M -72 ${HEAD_Y + 14} Q -80 ${HEAD_Y - 86} 0 ${HEAD_Y - 88} Q 80 ${HEAD_Y - 86} 72 ${HEAD_Y + 14} Q 62 ${HEAD_Y - 36} 0 ${HEAD_Y - 40} Q -62 ${HEAD_Y - 36} -72 ${HEAD_Y + 14} Z`} fill={c} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
          {[[-30, -62], [10, -72], [40, -54], [-8, -50]].map(([x, y], i) => <circle key={i} cx={x} cy={HEAD_Y + y} r={5} fill="#FFFFFF" opacity={0.8} />)}
          <path d={`M 64 ${HEAD_Y + 4} l 30 26 l -6 -34 Z M 66 ${HEAD_Y + 6} l 34 4 l -22 -24 Z`} fill={c} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
      );
    case "kufi":
      return <g><path d={`M -58 ${HEAD_Y - 26} Q -56 ${HEAD_Y - 80} 0 ${HEAD_Y - 82} Q 56 ${HEAD_Y - 80} 58 ${HEAD_Y - 26} Q 0 ${HEAD_Y - 40} -58 ${HEAD_Y - 26} Z`} fill={c} stroke={INK} strokeWidth={5} /><path d={`M -56 ${HEAD_Y - 34} Q 0 ${HEAD_Y - 50} 56 ${HEAD_Y - 34}`} stroke="#E8B830" strokeWidth={7} fill="none" />{[-30, 0, 30].map((x) => <circle key={x} cx={x} cy={HEAD_Y - 60} r={4} fill="#E8B830" />)}</g>;
    case "wrap":
      return (
        <g>
          <path d={`M -66 ${HEAD_Y - 12} Q -72 ${HEAD_Y - 90} 0 ${HEAD_Y - 92} Q 72 ${HEAD_Y - 90} 66 ${HEAD_Y - 12} Q 40 ${HEAD_Y - 32} 0 ${HEAD_Y - 34} Q -40 ${HEAD_Y - 32} -66 ${HEAD_Y - 12} Z`} fill={c} stroke={INK} strokeWidth={5} />
          {[0, 1].map((k) => <path key={k} d={`M -62 ${HEAD_Y - 28 - k * 24} Q 0 ${HEAD_Y - 64 - k * 24} 62 ${HEAD_Y - 28 - k * 24}`} stroke="#000" strokeOpacity={0.18} strokeWidth={4} fill="none" />)}
          <path d={`M 50 ${HEAD_Y - 30} q 30 10 26 50 q -14 -20 -30 -30 Z`} fill={c} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        </g>
      );
    case "tudor":
      return <g><ellipse cx={0} cy={y + 2} rx={78} ry={20} fill={c} stroke={INK} strokeWidth={5} /><path d={`M -60 ${y} Q -56 ${y - 30} 0 ${y - 34} Q 56 ${y - 30} 60 ${y} Z`} fill={c} stroke={INK} strokeWidth={5} /><path d={`M -58 ${y - 6} Q 0 ${y - 20} 58 ${y - 6}`} stroke="#C8202A" strokeWidth={7} fill="none" /><path d={`M -58 ${y - 13} Q 0 ${y - 27} 58 ${y - 13}`} stroke="#2E4A9A" strokeWidth={4} fill="none" /></g>;
    default:
      return null;
  }
};

/* ---------------------------------- body ---------------------------------- */
const Pack: React.FC<{ spec: Spec }> = ({ spec }) => {
  if (!spec.pack) return null;
  const c = spec.pack, top = -240;
  return (
    <g>
      <rect x={-78} y={top - 4} width={58} height={118} rx={16} fill={c} stroke={INK} strokeWidth={5} />
      <rect x={-74} y={top + 40} width={26} height={36} rx={7} fill={shadeHex(c, -0.2)} stroke={INK} strokeWidth={3} />
      <rect x={-88} y={top - 26} width={70} height={26} rx={13} fill="#5A6A3A" stroke={INK} strokeWidth={4} />
      <path d={`M -82 ${top - 13} L -24 ${top - 13}`} stroke={INK} strokeWidth={2} opacity={0.5} />
    </g>
  );
};
const Gear: React.FC<{ spec: Spec }> = ({ spec }) => {
  const top = -240;
  return (
    <g>
      {spec.pack && <path d={`M -22 ${top + 2} Q -6 ${top + 40} 4 ${top + 92}`} fill="none" stroke={INK} strokeWidth={13} strokeLinecap="round" />}
      {spec.pack && <path d={`M -22 ${top + 2} Q -6 ${top + 40} 4 ${top + 92}`} fill="none" stroke={shadeHex(spec.pack, -0.15)} strokeWidth={7} strokeLinecap="round" />}
      {spec.scarf && <g><path d={`M -36 ${top - 6} Q 0 ${top + 14} 36 ${top - 6} L 34 ${top + 12} Q 0 ${top + 32} -34 ${top + 12} Z`} fill={spec.scarf} stroke={INK} strokeWidth={4} strokeLinejoin="round" /><path d={`M 14 ${top + 18} L 24 ${top + 66} L 6 ${top + 64} L 2 ${top + 20} Z`} fill={spec.scarf} stroke={INK} strokeWidth={4} strokeLinejoin="round" /><path d={`M 8 ${top + 52} L 20 ${top + 54}`} stroke={INK} strokeWidth={2} opacity={0.5} /></g>}
    </g>
  );
};
const Goggles: React.FC<{ spec: Spec }> = ({ spec }) => !spec.goggles ? null : (
  <g>
    <path d={`M -64 ${HEAD_Y - 30} Q 0 ${HEAD_Y - 46} 64 ${HEAD_Y - 30}`} fill="none" stroke={INK} strokeWidth={9} />
    {[-22, 22].map((x) => <g key={x}><ellipse cx={x} cy={HEAD_Y - 40} rx={19} ry={14} fill="#F2A43A" stroke={INK} strokeWidth={5} /><ellipse cx={x - 5} cy={HEAD_Y - 44} rx={6} ry={4} fill="#FFFFFF" opacity={0.7} /></g>)}
  </g>
);

const Body: React.FC<{ spec: Spec; bulge: number }> = ({ spec, bulge }) => {
  const top = -240, hem = spec.long ? -62 : -118;
  const wTop = TOON_V2.on ? 31 : 34, wHem = spec.long ? (TOON_V2.on ? 56 : 62) : TOON_V2.on ? 43 : 50;
  const out = `M ${-wTop} ${top} Q ${-wTop - 10} ${top + 60} ${-wHem - bulge * 18} ${hem} L ${wHem + bulge * 18} ${hem} Q ${wTop + 10} ${top + 60} ${wTop} ${top} Z`;
  const id = `clip-${spec.robe.slice(1)}-${spec.long ? 1 : 0}`;
  return (
    <g>
      <defs><clipPath id={id}><path d={out} /></clipPath></defs>
      <path d={out} fill={spec.robe} />
      <g clipPath={`url(#${id})`}>
        {spec.stripes && [0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={-80} y={top + 8 + k * 22} width={160} height={11} fill={spec.stripes} />)}
        {spec.plaid && <g opacity={0.55}>{[-60, -36, -12, 12, 36, 60].map((x) => <rect key={`v${x}`} x={x - 3} y={top - 10} width={6} height={200} fill={spec.plaid} />)}{[0, 1, 2, 3, 4, 5, 6].map((k) => <rect key={`h${k}`} x={-80} y={top + 6 + k * 24} width={160} height={5} fill={spec.plaid} />)}<g opacity={0.5}>{[-48, -24, 0, 24, 48].map((x) => <rect key={`t${x}`} x={x - 1} y={top - 10} width={2} height={200} fill="#FBF6EC" />)}</g></g>}
        {spec.ermine && <g><rect x={-80} y={top - 4} width={160} height={46} fill="#FBF8F0" />{[-40, -18, 6, 28, 46, -30, 16].map((x, i) => <path key={i} d={`M ${x} ${top + 10 + (i % 2) * 16} l 3 8 l -6 0 Z`} fill={INK} />)}<rect x={-8} y={top + 40} width={16} height={hem - top} fill="#FBF8F0" /></g>}
        {spec.apron && <path d={`M -26 ${top + 40} L 26 ${top + 40} L 34 ${hem} L -34 ${hem} Z`} fill={spec.apron} stroke={INK} strokeWidth={3} />}
        {spec.trim && !spec.ermine && <g><rect x={-80} y={hem - 14} width={160} height={8} fill={spec.trim} /><rect x={-4} y={top} width={8} height={hem - top} fill={spec.trim} /></g>}
        {spec.saltire && <g strokeLinecap="round"><path d={`M -30 ${top + 22} L 30 ${top + 102} M 30 ${top + 22} L -30 ${top + 102}`} stroke={INK} strokeWidth={17} /><path d={`M -30 ${top + 22} L 30 ${top + 102} M 30 ${top + 22} L -30 ${top + 102}`} stroke={spec.saltire} strokeWidth={10} /></g>}
        {spec.badge && <g transform={`translate(0 ${top + 54})`}><circle r={19} fill={spec.badge} stroke={INK} strokeWidth={4} /><path d="M -9 6 L -9 -4 L -4 -9 L 2 -4 L 8 -9 L 8 6 Z" fill="#B8282E" /></g>}
        {spec.rope && <g transform={`translate(10 ${top + 46}) rotate(-28)`}><ellipse rx={40} ry={52} fill="none" stroke={INK} strokeWidth={15} /><ellipse rx={40} ry={52} fill="none" stroke="#8A5A2A" strokeWidth={9} /><ellipse rx={33} ry={45} fill="none" stroke="#A88040" strokeWidth={3} /></g>}
        {spec.emblem && <text x={0} y={top + 78} textAnchor="middle" fontFamily="Georgia" fontWeight="bold" fontSize={34} fill="#E8C048" stroke={INK} strokeWidth={1.5}>CR</text>}
        {TOON_V2.on ? (
          <g>
            {/* cel shade: crisp dark side away from the key, a fold shadow, a warm rim on the lit edge */}
            <path d={`M 4 ${top - 10} Q 26 ${top + 50} 18 ${hem + 10} L 90 ${hem + 10} L 90 ${top - 10} Z`} fill={spec.robeDark} opacity={0.82} />
            <path d={`M -6 ${top + 70} Q -2 ${top + 96} -10 ${hem + 4}`} stroke={spec.robeDark} strokeOpacity={0.6} strokeWidth={5} fill="none" strokeLinecap="round" />
            <path d={`M ${-wTop + 4} ${top + 8} Q ${-wTop - 4} ${top + 60} ${-wHem + 6} ${hem - 6}`} stroke="#FFF4DC" strokeOpacity={0.28} strokeWidth={7} fill="none" strokeLinecap="round" />
            <rect x={-80} y={hem - 9} width={160} height={9} fill={spec.robeDark} opacity={0.55} />
          </g>
        ) : (
          <g>
            <path d={`M 6 ${top - 10} Q 60 ${top + 60} 70 ${hem + 10} L 90 ${hem + 10} L 90 ${top - 10} Z`} fill={spec.robeDark} opacity={0.55} />
            <path d={`M -22 ${top + 6} Q -30 ${top + 60} -30 ${hem - 10}`} stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={10} fill="none" />
          </g>
        )}
        {spec.sash && <path d={`M -40 ${top + 20} L 40 ${top + 90} L 40 ${top + 106} L -40 ${top + 36} Z`} fill={spec.sash} stroke={INK} strokeWidth={3} />}
        {spec.belt && <rect x={-80} y={hem - (spec.long ? 100 : 40)} width={160} height={11} fill={spec.belt} stroke={INK} strokeWidth={2.5} />}
        {spec.belt && TOON_V2.on && <rect x={-9} y={hem - (spec.long ? 102 : 42)} width={18} height={15} rx={2} fill="none" stroke="#D8B048" strokeWidth={3.5} />}
        {spec.buttons && [0, 1, 2, 3].map((k) => <circle key={k} cx={0} cy={top + 22 + k * 24} r={4.5} fill={spec.buttons} stroke={INK} strokeWidth={1.5} />)}
      </g>
      <path d={out} fill="none" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      {spec.collar === "bands" && <g><path d={`M -14 ${top - 2} L 14 ${top - 2} L 10 ${top + 30} L 0 ${top + 34} L -10 ${top + 30} Z`} fill="#FBFBF8" stroke={INK} strokeWidth={3.5} /><line x1={0} y1={top + 2} x2={0} y2={top + 32} stroke={INK} strokeWidth={2} /></g>}
      {spec.collar === "ruff" && <g>{[-30, -15, 0, 15, 30].map((x) => <ellipse key={x} cx={x} cy={top + 2} rx={11} ry={8} fill="#FBFBF8" stroke={INK} strokeWidth={3} />)}</g>}
      {spec.collar === "lace" && <path d={`M -30 ${top} Q -20 ${top + 22} 0 ${top + 18} Q 20 ${top + 22} 30 ${top} Z`} fill="#FBFBF8" stroke={INK} strokeWidth={3.5} />}
      {spec.keys && <g transform={`translate(30 ${hem - 34})`}><circle r={10} fill="none" stroke="#C8A040" strokeWidth={4} /><path d="M 6 6 l 8 22 M 12 26 l 6 -2 M -4 8 l -4 22 M -6 26 l -6 0" stroke="#C8A040" strokeWidth={4} strokeLinecap="round" /></g>}
    </g>
  );
};

const limb = (x0: number, y0: number, a1: number, a2: number, l1: number, l2: number, side: number) => {
  // side: +1 = towards facing direction (x+). Angles measured from straight down, rotating toward +x.
  const x1 = x0 + Math.sin(rad(a1)) * l1 * side, y1 = y0 + Math.cos(rad(a1)) * l1;
  const x2 = x1 + Math.sin(rad(a1 + a2)) * l2 * side, y2 = y1 + Math.cos(rad(a1 + a2)) * l2;
  return { x1, y1, x2, y2, end: rad(a1 + a2) };
};

/** a held prop is drawn in hand space: origin at the hand, +y along the forearm */
export const Toon: React.FC<ToonProps> = ({ who, x, y, s = 1, flip = false, expr = "neutral", talk = 0, pose = "idle", walk = null, run = false, lean = 0, tilt = 0, bob = 0, blink, squash = 1, holdR, holdL, fixR, fixL, holdRRot, frame = 0, opacity = 1, bulge = 0, sit = false, noGround = false, turn = 0 }) => {
  const spec = SPECS[who];
  const V2 = TOON_V2.on;
  const P = typeof pose === "string" ? POSES[pose] ?? POSES.idle : pose;
  const bl = blink ?? ((frame + who.length * 17) % 97 < 4 ? 1 : 0);
  const ph = walk ?? 0;
  const amp = walk === null ? 0 : run ? 38 : 24;
  const legA = Math.sin(ph) * amp, legB = Math.sin(ph + Math.PI) * amp;
  const hipY = spec.long ? -66 : -112, legLen = spec.long ? 60 : 108;
  const stepBob = walk === null ? 0 : Math.abs(Math.cos(ph)) * (run ? 12 : 6);
  const breath = Math.sin(frame * 0.12 + who.length) * 2.5;
  const armSwing = walk === null ? 0 : Math.sin(ph) * (run ? 40 : 22);
  const L = limb(-SH_X, SH_Y, P.L[0] - armSwing, P.L[1], UPPER, LOWER, -1);
  const R = limb(SH_X, SH_Y, P.R[0] + armSwing, P.R[1], UPPER, LOWER, 1);
  const drop = sit ? (spec.long ? 26 : 50) : 0;
  const leg = (a: number, sx: number) => {
    if (sit) {
      const hy = hipY + drop;
      return (
        <g key={sx}>
          <path d={`M ${sx * 14} ${hy} L ${sx * 30} ${hy + 22} L ${sx * 32} -4`} fill="none" stroke={INK} strokeWidth={V2 ? 6.5 : 8} strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx={sx * 32 + sx * 6} cy={-2} rx={17} ry={8} fill="#2A1E1A" stroke={INK} strokeWidth={3} />
        </g>
      );
    }
    const knee = Math.max(0, -a) * 0.9 + (run ? 20 : 0);
    const k = limb(sx * 14, hipY, a, knee * (a < 0 ? 1 : 0.3), legLen * 0.52, legLen * 0.5, 1);
    return (
      <g key={sx}>
        <path d={`M ${sx * 14} ${hipY} L ${k.x1} ${k.y1} L ${k.x2} ${k.y2}`} fill="none" stroke={INK} strokeWidth={V2 ? 6.5 : 8} strokeLinecap="round" strokeLinejoin="round" />
        <ellipse cx={k.x2 + 9} cy={k.y2 + 2} rx={17} ry={8} fill="#2A1E1A" stroke={INK} strokeWidth={3} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s})`} opacity={opacity}>
      {!noGround && <ellipse cx={0} cy={4} rx={70} ry={12} fill="#000" opacity={0.18} />}
      <g transform={`translate(0 ${-stepBob - bob}) scale(${1 / Math.sqrt(squash)} ${squash}) rotate(${lean} 0 ${hipY})`}>
        {leg(legB, -1)}
        {leg(legA, 1)}
        <g transform={`translate(0 ${breath * 0.3 + drop})`}>
          {/* back arm */}
          <path d={`M ${-SH_X} ${SH_Y} L ${L.x1} ${L.y1} L ${L.x2} ${L.y2}`} fill="none" stroke={INK} strokeWidth={V2 ? 6.5 : 8} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={L.x2} cy={L.y2} r={V2 ? 8 : 9} fill={INK} />
          {fixL && <g transform={`translate(${L.x2} ${L.y2})`}>{fixL}</g>}
          {holdL && <g transform={`translate(${L.x2} ${L.y2}) rotate(${(L.end * 180) / Math.PI}) scale(-1 1)`}>{holdL}</g>}
          <Pack spec={spec} />
          <Body spec={spec} bulge={bulge} />
          <Gear spec={spec} />
          <g transform={`rotate(${tilt + breath * 0.4} 0 ${HEAD_Y + 40})`}>
            <HairBack spec={spec} />
            <circle cx={0} cy={HEAD_Y} r={HEAD_R} fill={spec.skin ?? (V2 ? "#F6F2EA" : "#FFFFFF")} stroke={INK} strokeWidth={7} />
            {V2 ? (
              <g>
                {/* soft form shade low on the head, away from the key light (top-left) */}
                <path d={`M ${-HEAD_R + 6} ${HEAD_Y + 18} A ${HEAD_R - 3} ${HEAD_R - 3} 0 0 0 ${HEAD_R - 3} ${HEAD_Y - 8} Q ${HEAD_R * 0.35} ${HEAD_Y + 44} ${-HEAD_R + 6} ${HEAD_Y + 18} Z`} fill={spec.skin ? "#3A1A08" : "#B8AC9E"} opacity={spec.skin ? 0.2 : 0.42} />
                <ellipse cx={-24} cy={HEAD_Y - 34} rx={18} ry={10} fill="#FFFFFF" opacity={0.35} transform={`rotate(-30 -24 ${HEAD_Y - 34})`} />
              </g>
            ) : <path d={`M 30 ${HEAD_Y - 50} A ${HEAD_R} ${HEAD_R} 0 0 1 30 ${HEAD_Y + 52} A 74 74 0 0 0 30 ${HEAD_Y - 50} Z`} fill={spec.skin ? "#3A1A08" : "#C8D4E4"} opacity={spec.skin ? 0.22 : 0.35} />}
            {spec.skin && <ellipse cx={-26} cy={HEAD_Y - 34} rx={16} ry={9} fill="#FFFFFF" opacity={0.18} transform={`rotate(-30 -26 ${HEAD_Y - 34})`} />}
            <HairFront spec={spec} />
            <g transform={V2 && turn ? `translate(${turn * 19} 0) scale(${1 - 0.16 * Math.abs(turn)} 1)` : undefined}><Face spec={spec} expr={expr} talk={talk} blink={bl} /></g>
            {spec.bandage && <g><path d={`M -62 ${HEAD_Y - 30} Q 0 ${HEAD_Y - 60} 62 ${HEAD_Y - 30} L 60 ${HEAD_Y - 14} Q 0 ${HEAD_Y - 44} -60 ${HEAD_Y - 14} Z`} fill="#FBF8F0" stroke={INK} strokeWidth={4} /><path d={`M 30 ${HEAD_Y - 48} l 10 12 l -12 4 Z`} fill="#E04040" /></g>}
            <Hat spec={spec} />
            <Goggles spec={spec} />
            {spec.frost && <g fill="#FFFFFF" stroke="#9EC4E0" strokeWidth={1.5}>{[[-40, 22], [-30, 34], [36, 26], [26, 36], [-10, 44], [12, 46]].map(([fx, fy], i) => <circle key={i} cx={fx} cy={HEAD_Y + fy} r={3.5} />)}</g>}
          </g>
          {/* front arm */}
          <path d={`M ${SH_X} ${SH_Y} L ${R.x1} ${R.y1} L ${R.x2} ${R.y2}`} fill="none" stroke={INK} strokeWidth={V2 ? 6.5 : 8} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={R.x2} cy={R.y2} r={V2 ? 8 : 9} fill={INK} />
          {fixR && <g transform={`translate(${R.x2} ${R.y2})`}>{fixR}</g>}
          {holdR && <g transform={`translate(${R.x2} ${R.y2}) rotate(${holdRRot ?? (-R.end * 180) / Math.PI})`}>{holdR}</g>}
        </g>
      </g>
    </g>
  );
};
