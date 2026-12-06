import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { FONT } from "../three/common";
import { Cell, FLOOR, Ireland, JewelHouse, Parlour, ParlourTable, Sheep, Spaniel, ThroneRoom, Throne, TowerGate, TowerYard, TowerYardFG } from "./bgs";
import { Layer, Scene } from "./lib";
import { Crown, Halberd, Mallet, Orb, Pouch } from "./props";
import { Expr, Toon, Who } from "./Toon";

const CAST: { who: Who; name: string; expr: Expr; pose: string }[] = [
  { who: "blood", name: "Blood (as a parson)", expr: "smug", pose: "hips" },
  { who: "bloodrogue", name: "Colonel Blood", expr: "sneaky", pose: "sneaky" },
  { who: "edwards", name: "Talbot Edwards", expr: "happy", pose: "wave" },
  { who: "lizzie", name: "Elizabeth", expr: "love", pose: "idle" },
  { who: "son", name: "Blood's 'nephew'", expr: "neutral", pose: "idle" },
  { who: "hunt", name: "Hunt", expr: "sneaky", pose: "stuff" },
  { who: "perrot", name: "Perrot", expr: "worried", pose: "shrug" },
  { who: "wythe", name: "Wythe Edwards", expr: "angry", pose: "point" },
  { who: "guard", name: "Yeoman Warder", expr: "determined", pose: "idle" },
  { who: "king", name: "King Charles II", expr: "smug", pose: "chin" },
];

export const BloodCast: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#EADBB8" }}>
      <svg width={2200} height={1000} viewBox="0 0 2200 1000">
        <defs>
          <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#FFE680" /><stop offset="50%" stopColor="#E8B030" /><stop offset="100%" stopColor="#B07818" /></linearGradient>
          <linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#B07818" /><stop offset="35%" stopColor="#FFE680" /><stop offset="60%" stopColor="#E8B030" /><stop offset="100%" stopColor="#9A6810" /></linearGradient>
          <linearGradient id="purple" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7A2A9A" /><stop offset="100%" stopColor="#3E1050" /></linearGradient>
        </defs>
        {CAST.map((c, i) => (
          <g key={c.who}>
            <Toon who={c.who} x={130 + i * 216} y={780} s={0.92} expr={c.expr} frame={f + 3} pose={c.who === "guard" ? "hold" : c.pose} fixR={c.who === "guard" ? <Halberd s={0.8} /> : undefined} />
            <text x={130 + i * 216} y={850} textAnchor="middle" fontFamily={FONT} fontSize={26} fill="#3A2614">{c.name}</text>
          </g>
        ))}
        <text x={1100} y={70} textAnchor="middle" fontFamily={FONT} fontSize={54} fill="#3A2614">THE CROWN JEWELS HEIST — 1671 · CAST</text>
        <g transform="translate(1960 940) scale(0.5)"><Crown /></g>
        <g transform="translate(1780 930) scale(0.45)"><Orb /></g>
        <g transform="translate(1660 920) rotate(-60) scale(0.6)"><Mallet /></g>
        <g transform="translate(2100 940) scale(0.5)"><Pouch /></g>
      </svg>
    </AbsoluteFill>
  );
};

/** quick look at every set, one per frame */
export const BloodSets: React.FC = () => {
  const f = useCurrentFrame();
  const bg = [
    <TowerYard key="a" />, <TowerGate key="b" />, <Parlour key="c" />, <JewelHouse key="d" grille={0.2} />, <Cell key="e" />, <ThroneRoom key="f" />, <Ireland key="g" />,
  ][f % 7];
  return (
    <AbsoluteFill>
      <Scene>
        {bg}
        <Layer d={1}>
          {f % 7 === 0 && <><Toon who="blood" x={360} y={FLOOR} s={1.6} expr="smug" pose="wave" frame={f} /><Toon who="edwards" x={730} y={FLOOR} s={1.6} flip expr="happy" pose="present" frame={f} /></>}
          {f % 7 === 1 && <><Toon who="bloodrogue" x={360} y={FLOOR + 80} s={1.6} expr="shocked" pose="run" walk={1.2} run frame={f} /><Toon who="guard" x={780} y={FLOOR + 60} s={1.6} flip expr="angry" pose="grab" frame={f} /></>}
          {f % 7 === 2 && <><ParlourTable x={540} y={FLOOR + 120} /><Toon who="lizzie" x={260} y={FLOOR + 40} s={1.55} expr="love" frame={f} /><Toon who="son" x={820} y={FLOOR + 40} s={1.55} flip expr="worried" frame={f} /></>}
          {f % 7 === 3 && <><Toon who="hunt" x={300} y={FLOOR + 100} s={1.6} expr="sneaky" pose="stuff" bulge={0.8} frame={f} /><Toon who="blood" x={760} y={FLOOR + 100} s={1.6} flip expr="determined" pose="hammer" holdR={<Mallet />} frame={f} /></>}
          {f % 7 === 4 && <Toon who="bloodrogue" x={540} y={FLOOR + 120} s={1.7} expr="angry" pose="shout" talk={0.8} frame={f} />}
          {f % 7 === 5 && <><Throne x={540} y={FLOOR - 120} s={1} /><Toon who="king" x={540} y={FLOOR - 160} s={1.45} expr="smug" pose="chin" frame={f} /><Spaniel x={260} y={FLOOR + 60} s={1.3} /><Spaniel x={840} y={FLOOR + 80} s={1.2} flip seed={3} /></>}
          {f % 7 === 6 && <><Toon who="bloodrogue" x={420} y={FLOOR + 100} s={1.6} expr="happy" pose="cheer" holdR={<Pouch hand />} frame={f} /><Sheep x={800} y={FLOOR + 60} s={1.4} flip /><Sheep x={140} y={FLOOR - 40} s={1} /></>}
        </Layer>
        {f % 7 === 0 && <TowerYardFG />}
      </Scene>
    </AbsoluteFill>
  );
};
