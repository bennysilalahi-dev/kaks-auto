import React from "react";
import { INK } from "../toon/Toon";

/* Flat SVG hand props for the 2D card characters (drawn in the Toon rig's hand space). */
const S = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };
export const PROPS2D: Record<string, React.FC> = {
  sword: () => <g><rect x={-5} y={-150} width={10} height={140} fill="#C8D0D8" {...S} strokeWidth={3} /><rect x={-22} y={-14} width={44} height={9} fill="#8A6A3A" {...S} strokeWidth={3} /><rect x={-5} y={-5} width={10} height={26} fill="#5A3A1C" {...S} strokeWidth={3} /></g>,
  knife: () => <g><path d="M -4 -70 L 6 -70 L 6 -12 L -4 -12 Z" fill="#D8DEE4" {...S} strokeWidth={3} /><rect x={-7} y={-12} width={16} height={30} rx={4} fill="#5A3A1C" {...S} strokeWidth={3} /></g>,
  apple: () => <g><circle cx={0} cy={6} r={16} fill="#D8282E" {...S} /><path d="M 0 -8 q 4 -10 10 -12" stroke="#5A3A1C" strokeWidth={4} fill="none" /></g>,
  rock: () => <path d="M -16 4 L -10 -12 L 8 -14 L 18 0 L 10 14 L -8 14 Z" fill="#6A6870" {...S} />,
  lantern: () => <g><rect x={-14} y={-10} width={28} height={36} rx={4} fill="#FFD27A" {...S} /><path d="M -14 -10 L 0 -24 L 14 -10" fill="#3A3030" {...S} /></g>,
  flower: () => <g><path d="M 0 30 Q 4 0 0 -26" stroke="#3E8A3A" strokeWidth={5} fill="none" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={Math.cos((i / 5) * Math.PI * 2) * 10} cy={-30 + Math.sin((i / 5) * Math.PI * 2) * 10} r={8} fill="#F07AA0" stroke={INK} strokeWidth={2.5} />)}<circle cx={0} cy={-30} r={6} fill="#F2C440" stroke={INK} strokeWidth={2} /></g>,
  staff: () => <rect x={-5} y={-170} width={10} height={220} rx={4} fill="#8A5A2A" {...S} strokeWidth={3} />,
  stick: () => <path d="M -3 -150 L 3 -150 L 5 50 L -5 50 Z" fill="#7A5230" {...S} strokeWidth={3} />,
  spear: () => <g><rect x={-4} y={-150} width={8} height={200} fill="#7A5230" {...S} strokeWidth={3} /><path d="M -10 -150 L 0 -185 L 10 -150 Z" fill="#B8C0C8" {...S} strokeWidth={3} /></g>,
  gold: () => <path d="M -16 6 L -10 -10 L 12 -12 L 18 4 L 6 14 L -10 12 Z" fill="#F2C440" {...S} />,
  goblet: () => <g><path d="M -14 -24 L 14 -24 L 8 0 L -8 0 Z" fill="#E8B830" {...S} /><rect x={-3} y={0} width={6} height={16} fill="#E8B830" {...S} strokeWidth={3} /><rect x={-12} y={14} width={24} height={6} fill="#E8B830" {...S} strokeWidth={3} /></g>,
  pouch: () => <g><path d="M -16 -6 Q -22 22 0 24 Q 22 22 16 -6 Z" fill="#8A5A2A" {...S} /><path d="M -10 -10 L 10 -10" stroke={INK} strokeWidth={5} /></g>,
  scroll: () => <g><rect x={-22} y={-10} width={44} height={20} rx={8} fill="#F2E6C4" {...S} /><line x1={-14} y1={-2} x2={14} y2={-2} stroke="#A08A6A" strokeWidth={2} /><line x1={-14} y1={4} x2={10} y2={4} stroke="#A08A6A" strokeWidth={2} /></g>,
  map: () => <g><path d="M -26 -18 L -8 -22 L 8 -18 L 26 -22 L 26 18 L 8 22 L -8 18 L -26 22 Z" fill="#F2E6C4" {...S} strokeWidth={3} /><path d="M -14 -6 L 2 4 L 14 -8" stroke="#C8282E" strokeWidth={3} fill="none" strokeDasharray="4 3" /></g>,
  crown: () => <path d="M -20 10 L -20 -10 L -10 0 L 0 -16 L 10 0 L 20 -10 L 20 10 Z" fill="#F2C440" {...S} />,
  torch: () => <g><rect x={-5} y={-40} width={10} height={70} fill="#6A4424" {...S} strokeWidth={3} /><path d="M 0 -78 Q 16 -58 8 -42 L -8 -42 Q -16 -58 0 -78 Z" fill="#FF9A2A" {...S} strokeWidth={3} /><path d="M 0 -66 Q 6 -54 3 -46 L -3 -46 Q -6 -54 0 -66 Z" fill="#FFE680" /></g>,
  canteen: () => <g><circle cx={0} cy={6} r={18} fill="#6A7A4A" {...S} /><rect x={-5} y={-20} width={10} height={10} fill="#3A3A3A" {...S} strokeWidth={3} /></g>,
  bottle: () => <g><rect x={-10} y={-16} width={20} height={34} rx={5} fill="#9AD8E8" fillOpacity={0.85} {...S} /><rect x={-5} y={-26} width={10} height={10} fill="#3A6AA8" {...S} strokeWidth={3} /></g>,
  fish: () => <g><path d="M -26 0 Q -6 -16 16 0 Q -6 16 -26 0 Z" fill="#8AB8D8" {...S} /><path d="M 16 0 L 28 -10 L 28 10 Z" fill="#8AB8D8" {...S} /><circle cx={-16} cy={-2} r={2.5} fill={INK} /></g>,
  rope: () => <g><ellipse cx={0} cy={4} rx={22} ry={14} fill="none" stroke="#8A5A2A" strokeWidth={8} /><ellipse cx={0} cy={4} rx={14} ry={8} fill="none" stroke="#A8744A" strokeWidth={6} /></g>,
  compass: () => <g><circle cx={0} cy={0} r={16} fill="#E8B830" {...S} /><circle cx={0} cy={0} r={11} fill="#F4F0E4" stroke={INK} strokeWidth={2} /><path d="M 0 -9 L 3 0 L 0 9 L -3 0 Z" fill="#C8282E" /></g>,
  paddle: () => <g><rect x={-4} y={-120} width={8} height={150} fill="#8A5A2A" {...S} strokeWidth={3} /><path d="M -14 30 L 14 30 L 10 80 L -10 80 Z" fill="#A8744A" {...S} strokeWidth={3} /></g>,
  axe: () => <g><rect x={-4} y={-90} width={8} height={120} fill="#7A5230" {...S} strokeWidth={3} /><path d="M 4 -90 L 30 -100 L 30 -64 L 4 -72 Z" fill="#B8C0C8" {...S} strokeWidth={3} /></g>,
  flare: () => <g><rect x={-6} y={-30} width={12} height={50} fill="#C8282E" {...S} strokeWidth={3} /><circle cx={0} cy={-40} r={12} fill="#FFB040" opacity={0.9} /><circle cx={0} cy={-40} r={6} fill="#FFF4C0" /></g>,
  binoculars: () => <g><rect x={-20} y={-10} width={16} height={24} rx={5} fill="#2A2A30" {...S} strokeWidth={3} /><rect x={4} y={-10} width={16} height={24} rx={5} fill="#2A2A30" {...S} strokeWidth={3} /><rect x={-4} y={-4} width={8} height={8} fill="#2A2A30" /></g>,
  coconut: () => <g><circle cx={0} cy={4} r={16} fill="#7A4A26" {...S} /><circle cx={-4} cy={-2} r={2.5} fill={INK} /><circle cx={4} cy={-2} r={2.5} fill={INK} /></g>,
  match: () => <g><rect x={-2} y={-30} width={4} height={36} fill="#E8D0A0" stroke={INK} strokeWidth={2} /><circle cx={0} cy={-34} r={6} fill="#FF7A2A" /><circle cx={0} cy={-36} r={3} fill="#FFE680" /></g>,
};
