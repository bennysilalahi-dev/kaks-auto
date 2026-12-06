import { useLoader, useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { INK } from "./common";
import type { Expr, Who } from "./Character";
import { Medal3D } from "./Medal3D";
import { Crown } from "./Crown";

/* ------------------------------------------------------------------------ *
 *  Actor: a fully 3D stickman (round head, coat, stick limbs) in the scene. *
 *  - sphere head with the drawn face projected on the front, 3D hats/hair   *
 *  - lathe-turned coat, 3D stick arms (2-bone IK) and legs, shoes           *
 *  - casts real shadows (needs <Lights shadowAt> + <Stage> shadows)         *
 *  - feet snap to any ground fn, walks along paths (legs swing in depth)    *
 *  - turns toward the camera (blending toward the walk direction)           *
 *  - keyframed poses, held props, optional medal on the chest               *
 * ------------------------------------------------------------------------ */

export type Pose = "idle" | "shade" | "carry" | "reach" | "point" | "pointL" | "cheer" | "wave" | "hips" | "bowl" | "shrug" | "lap";
type V2 = [number, number];
type V3 = [number, number, number];

const HEAD_R = 0.31;
const HEAD_Y = 1.17;
const SHOULDER: { L: V2; R: V2 } = { L: [-0.13, 0.84], R: [0.13, 0.84] };
const UPPER = 0.2;
const LOWER = 0.2;
const HIP_Y = 0.46;
const SIT_LIFT = 0.06; // coat hem (0.42) up onto a chair cushion (~0.48, chairs scaled 0.8)
const EXPRS: Expr[] = ["neutral", "smug", "shocked", "laughing", "worried", "deadpan", "determined", "teary"];

/** Hand targets (x, y) in the body's front plane, plus how far forward (z) the hands are. */
const POSES: Record<Pose, { L: V2; R: V2; z: number }> = {
  idle: { L: [-0.21, 0.52], R: [0.21, 0.52], z: 0.03 },
  shade: { L: [-0.21, 0.52], R: [0.2, 1.24], z: 0.2 },
  carry: { L: [-0.15, 0.66], R: [0.15, 0.66], z: 0.18 },
  reach: { L: [-0.11, 0.84], R: [0.11, 0.84], z: 0.22 },
  point: { L: [-0.21, 0.52], R: [0.46, 0.98], z: 0.08 },
  pointL: { L: [-0.46, 0.98], R: [0.21, 0.52], z: 0.08 },
  cheer: { L: [-0.28, 1.2], R: [0.28, 1.2], z: 0.02 },
  wave: { L: [-0.21, 0.52], R: [0.32, 1.12], z: 0.05 },
  hips: { L: [-0.22, 0.64], R: [0.22, 0.64], z: -0.02 },
  bowl: { L: [-0.04, 0.72], R: [0.16, 1.02], z: 0.2 },
  shrug: { L: [-0.34, 0.88], R: [0.34, 0.88], z: 0.06 },
  lap: { L: [-0.11, 0.5], R: [0.11, 0.5], z: 0.2 },
};

/* --------------------------- character specs ---------------------------- */
type Hat = "field" | "flatcap" | "felt" | "bicorne" | "beanie" | "tophat" | "crown" | "straw" | "pith" | "visor" | "railcap" | "bowler" | "helm" | "maidcap" | "mask" | "furcap" | "none";
type Spec = {
  face?: Who; // reuse another character's drawn face set (same head, new costume)
  tall?: boolean; // tall top hat
  coat: string;
  coatDark: string;
  scarf?: string;
  belt?: string;
  hat: Hat;
  hatColor?: string;
  hair?: "sideburns" | "sidetufts" | "bun" | "pigtails";
  stamps?: boolean; // parcel-post stamps on the coat
  shawl?: string;
  bows?: string;
  hairColor?: string;
  beard?: "long" | "short";
  beardColor?: string;
  buttons?: string;
  pockets?: boolean;
  shirt?: boolean;
  stripes?: string;
  apron?: string; // white apron panel on the front of the coat
  cross?: boolean; // red cross on the apron (nurse)
};
const SPECS: Record<Who, Spec> = {
  bretz: { coat: "#6F7A3A", coatDark: "#4E5726", scarf: "#C8402F", belt: "#3E2A18", hat: "field", hatColor: "#B8925A", hair: "sideburns", hairColor: "#5A3A22", pockets: true },
  bretzold: { coat: "#6F7A3A", coatDark: "#4E5726", scarf: "#C8402F", belt: "#3E2A18", hat: "field", hatColor: "#B8925A", hair: "sideburns", hairColor: "#E9E4DC", pockets: true },
  elder: { coat: "#3A3F4A", coatDark: "#262A33", scarf: "#7A1F2B", hat: "none", hair: "sidetufts", hairColor: "#D9D4CC", beard: "long", beardColor: "#E9E5DC", shirt: true },
  pardee: { coat: "#7A2E3A", coatDark: "#5A1E28", scarf: "#D9B25A", hat: "flatcap", hatColor: "#6B5640", hair: "sideburns", hairColor: "#3A2A1E" },
  keeper: { coat: "#1F6F78", coatDark: "#14515A", scarf: "#E9DFC8", belt: "#D9A441", hat: "felt", hatColor: "#8A5A36", beard: "short", beardColor: "#2B1E1A", buttons: "#D9A441" },
  captain: { coat: "#24427A", coatDark: "#172C55", scarf: "#C8402F", hat: "bicorne", hatColor: "#2B1E1A", hair: "sideburns", hairColor: "#5A3A22", buttons: "#E2B23C" },
  gus: { coat: "#E0A526", coatDark: "#B07E14", scarf: "#2E6E8E", hat: "beanie", hatColor: "#C8402F", stripes: "#B07E14" },
  prof: { coat: "#6E3B6B", coatDark: "#4E2650", scarf: "#B8342E", hat: "none", hair: "sidetufts", hairColor: "#BFB6AE", shirt: true },
  // --- Ice King cast: same heads, new costumes ---
  tudor: { face: "bretz", coat: "#22365E", coatDark: "#16243F", scarf: "#C8402F", hat: "tophat", hatColor: "#24201E", hair: "sideburns", hairColor: "#5A3A22", shirt: true, buttons: "#D9B25A" },
  tudorking: { face: "bretz", coat: "#22365E", coatDark: "#16243F", scarf: "#C8402F", hat: "crown", hatColor: "#E2B23C", hair: "sideburns", hairColor: "#8A7A6A", shirt: true, buttons: "#E2B23C" },
  critic: { face: "elder", coat: "#5B2A4E", coatDark: "#3E1A35", scarf: "#D9B25A", hat: "tophat", tall: true, hatColor: "#3A3A40", hair: "sidetufts", hairColor: "#D9D4CC", beard: "long", beardColor: "#E9E5DC", shirt: true },
  dockhand: { face: "gus", coat: "#8A5A36", coatDark: "#6B4228", scarf: "#2E6E8E", hat: "flatcap", hatColor: "#4A4A52", stripes: "#E9DFC8", belt: "#2B1E1A" },
  islander: { face: "keeper", coat: "#E9DFC8", coatDark: "#C9BC9F", scarf: "#D9532F", hat: "straw", hatColor: "#E0C27A", beard: "short", beardColor: "#2B1E1A", belt: "#8A5A36" },
  colonist: { face: "prof", coat: "#EDE6D6", coatDark: "#CFC6B2", scarf: "#2E6E8E", hat: "pith", hatColor: "#E6DCC2", hair: "sidetufts", hairColor: "#BFB6AE", shirt: true, buttons: "#B89B5A" },
  towns1: { face: "pardee", coat: "#4B5563", coatDark: "#353C47", scarf: "#9A7B4F", hat: "tophat", hatColor: "#2E2A28", hair: "sideburns", hairColor: "#3A2A1E", shirt: true },
  towns2: { face: "gus", coat: "#6B4A3A", coatDark: "#4E3428", scarf: "#C8A050", hat: "felt", hatColor: "#4A3A2E" },
  towns3: { face: "captain", coat: "#3E5A4A", coatDark: "#2A4034", scarf: "#E9DFC8", hat: "tophat", hatColor: "#3A3530", hair: "sideburns", hairColor: "#6B4A2E", shirt: true },
  towns4: { face: "keeper", coat: "#5A4A6E", coatDark: "#3F3350", scarf: "#B8342E", hat: "flatcap", hatColor: "#5A5048", beard: "short", beardColor: "#4A3426" },
  towns5: { face: "elder", coat: "#2F3B52", coatDark: "#202939", scarf: "#C8402F", hat: "none", hair: "sidetufts", hairColor: "#A89E92", beard: "short", beardColor: "#C9C2B8", shirt: true },
  // --- Mailing May (1914): same heads, new costumes ---
  may: { face: "gus", coat: "#C8402F", coatDark: "#9A2E22", scarf: "#F2E6C8", hat: "none", hair: "pigtails", hairColor: "#7A4A26", bows: "#F2C94C", buttons: "#F2E6C8", stamps: true },
  papa: { face: "bretz", coat: "#6B5638", coatDark: "#4E3E28", scarf: "#B8342E", hat: "flatcap", hatColor: "#4A4038", hair: "sideburns", hairColor: "#5A3A22", pockets: true },
  mama: { face: "keeper", coat: "#3E6A5A", coatDark: "#2C4E42", scarf: "#E9DFC8", hat: "none", hair: "bun", hairColor: "#5A3A22", buttons: "#E9DFC8", shawl: "#D9C8A0" },
  clerk: { face: "pardee", coat: "#5A6070", coatDark: "#40465A", scarf: "#7A1E2A", hat: "visor", hatColor: "#2E9A62", hair: "sidetufts", hairColor: "#3A2A1E", shirt: true, buttons: "#C9B07A" },
  mochel: { face: "captain", coat: "#24345E", coatDark: "#18244A", scarf: "#C8A050", hat: "railcap", hatColor: "#1F2A44", hair: "sideburns", hairColor: "#4A3020", shirt: true, buttons: "#E2B23C" },
  conductor: { face: "bretzold", coat: "#1E1E26", coatDark: "#121218", scarf: "#C8A050", hat: "railcap", hatColor: "#141418", hair: "sidetufts", hairColor: "#D8D2C8", shirt: true, buttons: "#E2B23C" },
  boss: { face: "elder", coat: "#4A4A52", coatDark: "#34343A", scarf: "#8A1E1E", hat: "bowler", hatColor: "#2B2420", hair: "sidetufts", hairColor: "#9A9088", beard: "short", beardColor: "#A8A098", shirt: true },
  postmaster: { face: "prof", coat: "#1E1E22", coatDark: "#121214", scarf: "#C8402F", hat: "tophat", tall: true, hatColor: "#141416", hair: "sidetufts", hairColor: "#E6E0D8", shirt: true, buttons: "#C9B07A" },
  grandma: { face: "keeper", coat: "#7A4A6E", coatDark: "#5A3450", scarf: "#E8D8B0", hat: "none", hair: "bun", hairColor: "#DCD6CC", shawl: "#E8D8B0" },
  // --- Château Gaillard (1196-1204): same heads, medieval costumes ---
  richard: { face: "captain", coat: "#B8282E", coatDark: "#8A1A20", scarf: "#F4F0E8", hat: "crown", hatColor: "#E2B23C", hair: "sideburns", hairColor: "#C8642E", buttons: "#E2B23C", belt: "#E2B23C" },
  john: { face: "keeper", coat: "#3E6A3A", coatDark: "#2A4E28", scarf: "#F4F0E8", hat: "crown", hatColor: "#D8A83A", hair: "sidetufts", hairColor: "#3A2414", buttons: "#D8A83A", belt: "#5A3A20" },
  philip: { face: "bretz", coat: "#2A4A9A", coatDark: "#1A3274", scarf: "#F4F0E8", hat: "crown", hatColor: "#E2B23C", hair: "sideburns", hairColor: "#5A3A22", buttons: "#E2B23C", belt: "#E2B23C" },
  bogis: { face: "gus", coat: "#2E4A8A", coatDark: "#1E3466", scarf: "#E8C84A", hat: "helm", hatColor: "#9AA4B0", belt: "#5A3A20", pockets: true },
  frsold1: { face: "bretzold", coat: "#2E4A8A", coatDark: "#1E3466", scarf: "#E8C84A", hat: "helm", hatColor: "#8A949E", belt: "#5A3A20" },
  frsold2: { face: "keeper", coat: "#3A5AA0", coatDark: "#26407A", scarf: "#E8C84A", hat: "helm", hatColor: "#A8B0B8", belt: "#5A3A20" },
  ensold1: { face: "captain", coat: "#A8222A", coatDark: "#7A161C", scarf: "#E8C84A", hat: "helm", hatColor: "#8A949E", belt: "#5A3A20" },
  ensold2: { face: "bretzold", coat: "#B8343A", coatDark: "#8A2228", scarf: "#E8C84A", hat: "helm", hatColor: "#A8B0B8", belt: "#5A3A20" },
  // --- The man who sold the Eiffel Tower (1925): same heads, 1920s Paris costumes ---
  lustig: { face: "bretz", coat: "#1B1B24", coatDark: "#101016", scarf: "#B8282E", hat: "tophat", tall: true, hatColor: "#121216", hair: "sideburns", hairColor: "#2A1E16", shirt: true, buttons: "#D9B25A" },
  lustigcon: { face: "bretz", coat: "#3E5A86", coatDark: "#2C4268", scarf: "#E8E4DA", hat: "none", hair: "sideburns", hairColor: "#8A8480", shirt: true, buttons: "#C8C8C8", pockets: true },
  poisson: { face: "gus", coat: "#8A6440", coatDark: "#664628", scarf: "#2E6E8E", hat: "bowler", hatColor: "#3A2E24", shirt: true, pockets: true },
  dealer1: { face: "pardee", coat: "#4E5A66", coatDark: "#38424C", scarf: "#C8A050", hat: "flatcap", hatColor: "#3E3A36", hair: "sidetufts", hairColor: "#3A2A1E", shirt: true },
  dealer2: { face: "elder", coat: "#5A3A4A", coatDark: "#402836", scarf: "#E9DFC8", hat: "bowler", hatColor: "#2A2420", hair: "sidetufts", hairColor: "#B8B0A6", beard: "short", beardColor: "#C9C2B8", shirt: true },
  dealer3: { face: "keeper", coat: "#3E5A48", coatDark: "#2A4034", scarf: "#B8342E", hat: "felt", hatColor: "#5A4632", beard: "short", beardColor: "#3A2A1E", shirt: true },
  dealer4: { face: "prof", coat: "#6A5A3E", coatDark: "#4C402A", scarf: "#7A1E2A", hat: "tophat", hatColor: "#2E2A26", hair: "sidetufts", hairColor: "#BFB6AE", shirt: true },
  buyer2: { face: "bretzold", coat: "#2E4E5E", coatDark: "#1E3644", scarf: "#E2B23C", hat: "bowler", hatColor: "#1E2420", hair: "sidetufts", hairColor: "#E6E0D8", shirt: true, buttons: "#C9B07A" },
  gendarme: { face: "captain", coat: "#1E2A4E", coatDark: "#141C36", scarf: "#B8282E", hat: "railcap", hatColor: "#1A2244", hair: "sideburns", hairColor: "#3A2A1E", buttons: "#E2B23C", belt: "#ECE6DA" },
  guard: { face: "keeper", coat: "#4A5260", coatDark: "#343A46", scarf: "#2B2E36", hat: "railcap", hatColor: "#2A2E36", buttons: "#C8CCD2", belt: "#2B1E1A", beard: "short", beardColor: "#2B1E1A" },
  doorman: { face: "captain", coat: "#7A1E28", coatDark: "#5A141C", scarf: "#E2B23C", hat: "railcap", hatColor: "#5A141C", hair: "sideburns", hairColor: "#2A1E16", buttons: "#E2B23C", shirt: true },
  // --- Violet Jessop (1911-1916): same heads, White Star crew and Red Cross costumes ---
  violet: { face: "gus", coat: "#1E2640", coatDark: "#141A30", scarf: "#F4F0E8", hat: "maidcap", hatColor: "#F6F4EE", hair: "bun", hairColor: "#5A3420", apron: "#F6F4EE", shirt: true },
  violetnurse: { face: "gus", coat: "#6E8EB8", coatDark: "#4E6E98", scarf: "#F4F0E8", hat: "maidcap", hatColor: "#F6F4EE", hair: "bun", hairColor: "#5A3420", apron: "#F6F4EE", cross: true },
  officer: { face: "captain", coat: "#141A2E", coatDark: "#0C1020", scarf: "#F4F0E8", hat: "railcap", hatColor: "#141A2E", hair: "sideburns", hairColor: "#4A3020", buttons: "#E2B23C", shirt: true },
  capsmith: { face: "elder", coat: "#141A2E", coatDark: "#0C1020", scarf: "#F4F0E8", hat: "railcap", hatColor: "#F4F2EC", hair: "sidetufts", hairColor: "#E9E5DC", beard: "short", beardColor: "#EDEAE2", buttons: "#E2B23C", shirt: true },
  mother: { face: "keeper", coat: "#6A3A5A", coatDark: "#4C2840", scarf: "#E8D8B0", hat: "none", hair: "bun", hairColor: "#3A2418", shawl: "#C8B48A" },
  steward: { face: "pardee", coat: "#EDEAE2", coatDark: "#CFCAC0", scarf: "#141A2E", hat: "none", hair: "sideburns", hairColor: "#3A2A1E", buttons: "#C9A040", shirt: true },
  // --- Gribshunden (1495-2026): same heads, Danish court, landsknechts, divers, Swedish archaeologists ---
  hans: { face: "captain", coat: "#8A1E26", coatDark: "#641420", scarf: "#F4F0E6", hat: "crown", hatColor: "#E2B23C", hair: "sideburns", hairColor: "#4A2E1A", beard: "short", beardColor: "#4A2E1A", shawl: "#F4F0E6", buttons: "#E2B23C" },
  hansarmor: { face: "captain", coat: "#8E969E", coatDark: "#6A727A", scarf: "#8A1E26", hat: "crown", hatColor: "#E2B23C", hair: "sideburns", hairColor: "#4A2E1A", beard: "short", beardColor: "#4A2E1A", belt: "#5A3A22", buttons: "#C8CCD2" },
  sten: { face: "elder", coat: "#1E3A8A", coatDark: "#142A66", scarf: "#E2B23C", hat: "felt", hatColor: "#2A2A3A", hair: "sidetufts", hairColor: "#B8B0A6", beard: "short", beardColor: "#C9C2B8", buttons: "#E2B23C" },
  merc1: { face: "keeper", coat: "#B8282E", coatDark: "#8A1E22", scarf: "#E2B23C", hat: "felt", hatColor: "#1A1A1E", stripes: "#E2B23C", hair: "sideburns", hairColor: "#6A4A2A", beard: "short", beardColor: "#6A4A2A" },
  merc2: { face: "gus", coat: "#2E4A8A", coatDark: "#1E3466", scarf: "#F4F0E6", hat: "felt", hatColor: "#7A1E26", stripes: "#F4F0E6", hair: "sidetufts", hairColor: "#C8A060" },
  sailor: { face: "pardee", coat: "#7A5A3A", coatDark: "#5A4028", scarf: "#C8B48A", hat: "beanie", hatColor: "#B8282E", hair: "sideburns", hairColor: "#3A2A1E" },
  diver: { face: "prof", coat: "#16191E", coatDark: "#0E1014", scarf: "#E2B23C", hat: "mask", hatColor: "#E2B23C", hair: "sidetufts", hairColor: "#3A2A1E" },
  arch1: { face: "pardee", coat: "#E8681E", coatDark: "#B84E14", scarf: "#1E2A44", hat: "beanie", hatColor: "#1E2A44", hair: "sidetufts", hairColor: "#C8A060", beard: "short", beardColor: "#B8905A" },
  arch2: { face: "keeper", coat: "#E8681E", coatDark: "#B84E14", scarf: "#F4F0E6", hat: "none", hair: "bun", hairColor: "#D8B878" },
  arch3: { face: "gus", coat: "#F2C232", coatDark: "#C89A1E", scarf: "#1E3A8A", hat: "beanie", hatColor: "#1E3A8A", hair: "sideburns", hairColor: "#5A3A22" },
  // Loetschen Pass: Bronze Age traveller (leather tunic, fur cap, fur cape), the 2011 warden, Bern archaeologists
  otz: { face: "keeper", coat: "#7A5634", coatDark: "#5A3E24", scarf: "#A8946A", belt: "#3A2616", hat: "furcap", hatColor: "#7A5E42", hair: "sideburns", hairColor: "#4A3020", beard: "short", beardColor: "#4A3020" },
  otzcape: { face: "keeper", coat: "#7A5634", coatDark: "#5A3E24", scarf: "#A8946A", belt: "#3A2616", hat: "furcap", hatColor: "#7A5E42", hair: "sideburns", hairColor: "#4A3020", beard: "short", beardColor: "#4A3020", shawl: "#8E7A5E" },
  warden: { face: "pardee", coat: "#C8282E", coatDark: "#961C22", scarf: "#24262C", hat: "beanie", hatColor: "#24262C", hair: "sideburns", hairColor: "#5A3A22", pockets: true, buttons: "#E4E4E4" },
  swiss1: { face: "bretz", coat: "#2E5E7A", coatDark: "#1E4258", scarf: "#E8681E", hat: "beanie", hatColor: "#E8681E", hair: "sideburns", hairColor: "#6A4A2E", pockets: true },
  swiss2: { face: "gus", coat: "#E8681E", coatDark: "#B84E14", scarf: "#2E5E7A", hat: "none", hair: "bun", hairColor: "#8A5A2E", pockets: true },
  seacaptain: { face: "captain", coat: "#24427A", coatDark: "#172C55", scarf: "#C8402F", hat: "bicorne", hatColor: "#2B1E1A", hair: "sideburns", hairColor: "#5A3A22", buttons: "#E2B23C" },
};

/* ------------------------------ helpers -------------------------------- */
export type PoseKey = { at: number; pose: Pose };
export type ExprKey = { at: number; expr: Expr };
const lerp2 = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

const handTargets = (keys: PoseKey[], frame: number) => {
  const ks = [...keys].sort((a, b) => a.at - b.at);
  let cur = ks[0], prev = ks[0];
  for (const k of ks) if (frame >= k.at) { prev = cur; cur = k; }
  const t = prev === cur ? 1 : interpolate(frame, [cur.at, cur.at + 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const a = POSES[prev.pose], b = POSES[cur.pose];
  const out = { L: lerp2(a.L, b.L, t), R: lerp2(a.R, b.R, t), z: a.z + (b.z - a.z) * t, pose: cur.pose };
  if (cur.pose === "wave") out.R = [out.R[0] + Math.sin(frame * 0.5) * 0.05, out.R[1]];
  return out;
};

const solveArm = (s: V2, target: V2, side: 1 | -1) => {
  const dx = target[0] - s[0], dy = target[1] - s[1];
  const d = Math.min(Math.hypot(dx, dy), UPPER + LOWER - 1e-3);
  const th = Math.atan2(dy, dx);
  const al = Math.acos(Math.min(1, Math.max(-1, (UPPER * UPPER + d * d - LOWER * LOWER) / (2 * UPPER * d))));
  const cand = [th + al, th - al].map((a) => [s[0] + Math.cos(a) * UPPER, s[1] + Math.sin(a) * UPPER] as V2);
  const score = (e: V2) => side * e[0] - 0.5 * e[1];
  const elbow = score(cand[0]) > score(cand[1]) ? cand[0] : cand[1];
  const hand: V2 = [s[0] + Math.cos(th) * d, s[1] + Math.sin(th) * d];
  return { elbow, hand };
};

const UP = new THREE.Vector3(0, 1, 0);
/** A stick (cylinder) between two 3D points. */
const Stick: React.FC<{ a: V3; b: V3; r: number; color?: string }> = ({ a, b, r, color = INK }) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const dir = vb.clone().sub(va);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize());
  const mid = va.add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, dir.length(), 10]} />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
};
const Ball: React.FC<{ p: V3; r: number; color?: string; s?: V3 }> = ({ p, r, color = INK, s = [1, 1, 1] }) => (
  <mesh position={p} scale={s} castShadow>
    <sphereGeometry args={[r, 16, 12]} />
    <meshStandardMaterial color={color} roughness={0.6} />
  </mesh>
);

/** Coat profile (lathe), from hem to shoulders. */
const coatGeo = (() => {
  let g: THREE.LatheGeometry | null = null;
  return () => {
    if (g) return g;
    const pts = [
      [0.0, 0.42], [0.172, 0.42], [0.168, 0.5], [0.155, 0.64], [0.145, 0.76], [0.13, 0.84], [0.1, 0.885], [0.05, 0.9], [0.0, 0.902],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    g = new THREE.LatheGeometry(pts, 40);
    return g;
  };
})();
const coatR = (y: number) => (y < 0.5 ? 0.17 : y < 0.64 ? 0.168 - ((y - 0.5) / 0.14) * 0.013 : y < 0.76 ? 0.155 - ((y - 0.64) / 0.12) * 0.01 : 0.145 - ((y - 0.76) / 0.08) * 0.015);

/** Front-hemisphere sphere whose UVs project the drawn face (head circle at 200,158 r118 in a 400x660 layer). */
const faceGeo = (() => {
  let g: THREE.SphereGeometry | null = null;
  return () => {
    if (g) return g;
    g = new THREE.SphereGeometry(HEAD_R * 1.006, 48, 32, 0, Math.PI);
    const p = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / HEAD_R, y = p.getY(i) / HEAD_R;
      uv.setXY(i, (200 + x * 118) / 400, 1 - (158 - y * 118) / 660);
    }
    uv.needsUpdate = true;
    return g;
  };
})();

const HatMesh: React.FC<{ spec: Spec }> = ({ spec }) => {
  const r = HEAD_R, c = spec.hatColor ?? "#8A5A36";
  const mat = <meshStandardMaterial color={c} roughness={0.85} />;
  switch (spec.hat) {
    case "field":
      return (
        <group position={[0, r * 0.52, 0]} rotation={[-0.08, 0, 0.03]}>
          <mesh castShadow>
            <cylinderGeometry args={[r * 1.5, r * 1.5, r * 0.05, 40]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.33, 0]} castShadow>
            <cylinderGeometry args={[r * 0.6, r * 0.8, r * 0.64, 32]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.1, 0]}>
            <cylinderGeometry args={[r * 0.805, r * 0.805, r * 0.16, 32]} />
            <meshStandardMaterial color="#5A3A22" roughness={0.8} />
          </mesh>
        </group>
      );
    case "flatcap":
      return (
        <group position={[0, r * 0.38, 0]}>
          <mesh scale={[1, 0.5, 1.04]} castShadow>
            <sphereGeometry args={[r * 1.05, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.02, r * 0.82]} rotation={[0.28, 0, 0]} castShadow>
            <cylinderGeometry args={[r * 0.55, r * 0.55, r * 0.05, 24, 1, false, -Math.PI / 2, Math.PI]} />
            {mat}
          </mesh>
        </group>
      );
    case "felt":
      return (
        <group position={[0, r * 0.7, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[r * 0.74, r * 0.94, r * 0.56, 32]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.28, 0]} scale={[1, 0.35, 1]} castShadow>
            <sphereGeometry args={[r * 0.74, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh position={[0, -r * 0.22, 0]}>
            <cylinderGeometry args={[r * 0.95, r * 0.95, r * 0.12, 32]} />
            <meshStandardMaterial color="#6B4228" roughness={0.8} />
          </mesh>
        </group>
      );
    case "bicorne":
      return (
        <group position={[0, r * 0.62, 0]}>
          <mesh scale={[1.35, 0.6, 0.38]} castShadow>
            <sphereGeometry args={[r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.3, r * 0.36]}>
            <sphereGeometry args={[r * 0.12, 12, 8]} />
            <meshStandardMaterial color="#C8402F" roughness={0.6} />
          </mesh>
        </group>
      );
    case "beanie":
      return (
        <group position={[0, r * 0.12, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[r * 1.04, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r * 1.02, r * 0.1, 10, 32]} />
            <meshStandardMaterial color="#A3301F" roughness={0.8} />
          </mesh>
          <mesh position={[r * 0.55, r * 0.95, -r * 0.1]} rotation={[0, 0, -1.0]} castShadow>
            <coneGeometry args={[r * 0.35, r * 0.9, 16]} />
            {mat}
          </mesh>
          <Ball p={[r * 1.0, r * 1.15, -r * 0.1]} r={r * 0.17} color="#FBF6EE" />
        </group>
      );
    case "tophat": {
      const h = spec.tall ? r * 1.25 : r * 0.95;
      return (
        <group position={[0, r * 0.62, 0]} rotation={[-0.06, 0, 0.04]}>
          <mesh castShadow>
            <cylinderGeometry args={[r * 1.18, r * 1.18, r * 0.06, 40]} />
            {mat}
          </mesh>
          <mesh position={[0, h / 2, 0]} castShadow>
            <cylinderGeometry args={[r * 0.66, r * 0.6, h, 32]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.14, 0]}>
            <cylinderGeometry args={[r * 0.615, r * 0.615, r * 0.16, 32]} />
            <meshStandardMaterial color="#7A1F2B" roughness={0.7} />
          </mesh>
        </group>
      );
    }
    case "crown":
      return (
        <group position={[0, r * 0.62, 0]} rotation={[-0.06, 0, 0.05]}>
          <Crown r={r} color={c} />
        </group>
      );
    case "straw":
      return (
        <group position={[0, r * 0.55, 0]} rotation={[-0.1, 0, -0.05]}>
          <mesh castShadow>
            <cylinderGeometry args={[r * 1.65, r * 1.7, r * 0.05, 40]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.22, 0]} castShadow>
            <cylinderGeometry args={[r * 0.66, r * 0.8, r * 0.44, 32]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.1, 0]}>
            <cylinderGeometry args={[r * 0.81, r * 0.81, r * 0.12, 32]} />
            <meshStandardMaterial color="#C8402F" roughness={0.8} />
          </mesh>
        </group>
      );
    case "helm":
      return (
        <group position={[0, r * 0.38, 0]} rotation={[-0.06, 0, 0.03]}>
          <mesh scale={[1, 0.86, 1]} castShadow>
            <sphereGeometry args={[r * 1.06, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={c} metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[0, r * 0.02, 0]} castShadow>
            <cylinderGeometry args={[r * 1.38, r * 1.42, r * 0.06, 40]} />
            <meshStandardMaterial color={c} metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh position={[0, r * 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r * 1.07, r * 0.035, 6, 40]} />
            <meshStandardMaterial color={c} metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[0, r * 0.9, 0]}>
            <sphereGeometry args={[r * 0.07, 10, 8]} />
            <meshStandardMaterial color={c} metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );
    case "visor":
      return (
        <group position={[0, r * 0.42, 0]} rotation={[-0.12, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
            <torusGeometry args={[r * 0.95, r * 0.035, 6, 40]} />
            <meshStandardMaterial color="#2B2420" roughness={0.6} />
          </mesh>
          <mesh position={[0, -r * 0.02, r * 0.95]} rotation={[0.55, 0, 0]} castShadow>
            <cylinderGeometry args={[r * 0.75, r * 0.75, r * 0.03, 32, 1, false, -Math.PI / 2 - 1.0, 2.0]} />
            <meshStandardMaterial color={c} roughness={0.3} transparent opacity={0.82} />
          </mesh>
        </group>
      );
    case "mask":
      // dive mask over the eyes with a strap and a snorkel
      return (
        <group>
          <mesh position={[0, r * 0.12, r * 0.86]} scale={[1, 0.62, 0.45]}>
            <sphereGeometry args={[r * 0.5, 20, 12]} />
            <meshPhysicalMaterial color="#9FD8E8" transparent opacity={0.45} roughness={0.05} clearcoat={1} />
          </mesh>
          <mesh position={[0, r * 0.12, r * 0.8]} rotation={[0, 0, 0]} scale={[1, 0.62, 0.5]}>
            <torusGeometry args={[r * 0.5, r * 0.07, 8, 28]} />
            <meshStandardMaterial color="#1A1A1E" roughness={0.6} />
          </mesh>
          <mesh position={[0, r * 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r * 1.0, r * 0.05, 6, 32]} />
            <meshStandardMaterial color="#1A1A1E" roughness={0.6} />
          </mesh>
          <mesh position={[r * 0.75, r * 0.5, r * 0.3]} rotation={[0, 0, -0.15]}>
            <cylinderGeometry args={[r * 0.07, r * 0.07, r * 1.1, 10]} />
            <meshStandardMaterial color={c} roughness={0.5} />
          </mesh>
        </group>
      );
    case "furcap":
      // shaggy fur cap: a dome above the brow with a thick rolled brim and small side flaps
      return (
        <group position={[0, r * 0.12, 0]}>
          <mesh castShadow scale={[1, 1.12, 1]}>
            <sphereGeometry args={[r * 1.07, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={c} roughness={1} flatShading />
          </mesh>
          <mesh position={[0, r * 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[r * 1.05, r * 0.17, 8, 28]} />
            <meshStandardMaterial color={new THREE.Color(c).multiplyScalar(0.8).getStyle()} roughness={1} flatShading />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[sd * r * 0.95, -r * 0.32, -r * 0.18]} rotation={[0, 0, sd * 0.12]} scale={[0.3, 0.7, 0.55]} castShadow>
              <sphereGeometry args={[r * 0.42, 10, 8]} />
              <meshStandardMaterial color={c} roughness={1} flatShading />
            </mesh>
          ))}
        </group>
      );
    case "maidcap":
      return (
        <group position={[0, r * 0.82, -r * 0.18]} rotation={[-0.5, 0, 0]}>
          <mesh scale={[1, 0.32, 0.8]} castShadow>
            <sphereGeometry args={[r * 0.42, 20, 12]} />
            <meshStandardMaterial color={c} roughness={0.8} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
            <torusGeometry args={[r * 0.42, r * 0.07, 6, 24]} />
            <meshStandardMaterial color={c} roughness={0.8} />
          </mesh>
        </group>
      );
    case "railcap":
      return (
        <group position={[0, r * 0.7, 0]} rotation={[-0.08, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[r * 0.82, r * 0.78, r * 0.42, 32]} />
            {mat}
          </mesh>
          <mesh position={[0, -r * 0.13, 0]}>
            <cylinderGeometry args={[r * 0.79, r * 0.79, r * 0.1, 32]} />
            <meshStandardMaterial color="#C8A050" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, -r * 0.2, r * 0.72]} rotation={[0.3, 0, 0]} scale={[1, 1, 0.55]} castShadow>
            <cylinderGeometry args={[r * 0.62, r * 0.62, r * 0.04, 24, 1, false, -Math.PI / 2 - 1.2, 2.4]} />
            <meshStandardMaterial color="#111114" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.0, r * 0.8]}>
            <boxGeometry args={[r * 0.36, r * 0.2, r * 0.03]} />
            <meshStandardMaterial color="#E2B23C" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      );
    case "bowler":
      return (
        <group position={[0, r * 0.62, 0]} rotation={[-0.06, 0, 0.05]}>
          <mesh castShadow>
            <sphereGeometry args={[r * 0.8, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh scale={[1, 1, 1.08]} castShadow>
            <cylinderGeometry args={[r * 1.12, r * 1.15, r * 0.05, 40]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.06, 0]}>
            <cylinderGeometry args={[r * 0.805, r * 0.805, r * 0.1, 32]} />
            <meshStandardMaterial color="#5A1E1E" roughness={0.7} />
          </mesh>
        </group>
      );
    case "pith":
      return (
        <group position={[0, r * 0.36, 0]} rotation={[-0.08, 0, 0]}>
          <mesh scale={[1, 0.78, 1.08]} castShadow>
            <sphereGeometry args={[r * 1.02, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            {mat}
          </mesh>
          <mesh position={[0, 0.0, 0]} scale={[1, 1, 1.15]} castShadow>
            <cylinderGeometry args={[r * 1.38, r * 1.42, r * 0.05, 40]} />
            {mat}
          </mesh>
          <mesh position={[0, r * 0.08, 0]}>
            <cylinderGeometry args={[r * 1.03, r * 1.03, r * 0.1, 32]} />
            <meshStandardMaterial color="#8A6A3A" roughness={0.8} />
          </mesh>
        </group>
      );
    default:
      return null;
  }
};

/* -------------------------------- Actor -------------------------------- */
export const pathAt = (pts: V2[], from: number, to: number, frame: number) => {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let dist = interpolate(frame, [from, to], [0, total], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  for (let i = 0; i < lens.length; i++) {
    if (dist <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? Math.min(1, dist / lens[i]) : 0;
      const dir = Math.atan2(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      return { p: lerp2(pts[i], pts[i + 1], t), moving: frame > from && frame < to, dir };
    }
    dist -= lens[i];
  }
  return { p: pts[pts.length - 1], moving: false, dir: 0 };
};

const angLerp = (a: number, b: number, t: number) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

export const Actor: React.FC<{
  who: Who;
  expr?: Expr | ExprKey[];
  at?: V2;
  y?: number;
  ground?: (x: number, z: number) => number;
  path?: { pts: V2[]; from: number; to: number };
  face?: "camera" | number;
  yawOffset?: number;
  pose?: Pose | PoseKey[];
  hold?: React.ReactNode;
  holdWith?: "both" | "right" | "left";
  scale?: number;
  squashAt?: number;
  medal?: boolean;
  sit?: boolean; // seated on a chair (cushion top ~0.6): body rests on the seat, thighs forward, shins down
  noLegs?: boolean; // hide legs (inside a boat)
}> = ({ who, expr = "neutral", at = [0, 0], y = 0, ground, path, face = "camera", yawOffset = 0, pose = "idle", hold, holdWith = "both", scale = 1, squashAt, medal, sit = false, noLegs = false }) => {
  const frame = useCurrentFrame();
  const camera = useThree((s) => s.camera);
  const root = useRef<THREE.Group>(null);
  const spec = SPECS[who];

  const urls = useMemo(() => EXPRS.map((e) => staticFile(`chars/${spec.face ?? who}_face_${e}.png`)), [who, spec.face]);
  const faces = useLoader(THREE.TextureLoader, urls);
  useLayoutEffect(() => {
    faces.forEach((t) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
    });
  }, [faces]);

  const { p, moving, dir } = path ? pathAt(path.pts, path.from, path.to, frame) : { p: at, moving: false, dir: 0 };
  const gy = ground ? ground(p[0], p[1]) : y;

  useLayoutEffect(() => {
    if (!root.current) return;
    const camYaw = Math.atan2(camera.position.x - p[0], camera.position.z - p[1]);
    const base = face === "camera" ? camYaw : face;
    root.current.rotation.y = (moving && face === "camera" ? angLerp(camYaw, dir, 0.28) : base) + yawOffset;
  });

  const exprNow: Expr = Array.isArray(expr) ? [...expr].sort((a, b) => a.at - b.at).reduce((e, k) => (frame >= k.at ? k.expr : e), expr[0].expr) : expr;
  const faceTex = faces[EXPRS.indexOf(exprNow)];

  const phase = frame * 0.33;
  const swing = moving ? Math.sin(phase) * 0.5 : 0;
  const bob = moving ? Math.abs(Math.sin(phase)) * 0.03 : Math.sin(frame * 0.08 + p[0]) * 0.005;
  const headTilt = Math.sin(frame * 0.06 + p[1]) * 0.03;
  const sq = squashAt === undefined ? 1 : interpolate(frame - squashAt, [0, 2, 4, 7], [1, 0.9, 1.05, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const keys: PoseKey[] = Array.isArray(pose) ? pose : [{ at: 0, pose }];
  const tg = handTargets(keys, frame);
  const carrying = tg.pose === "carry" || tg.pose === "reach" || tg.pose === "bowl";
  let zL = tg.z, zR = tg.z;
  if (moving && !carrying) {
    zL += Math.sin(phase) * 0.12;
    zR -= Math.sin(phase) * 0.12;
  }
  const L = solveArm(SHOULDER.L, tg.L, -1);
  const R = solveArm(SHOULDER.R, tg.R, 1);
  const holdPos: V3 = holdWith === "both" ? [(L.hand[0] + R.hand[0]) / 2, (L.hand[1] + R.hand[1]) / 2, Math.max(zL, zR) + 0.06] : holdWith === "right" ? [R.hand[0], R.hand[1], zR + 0.04] : [L.hand[0], L.hand[1], zL + 0.04];

  const coat = <meshStandardMaterial color={spec.coat} roughness={0.85} />;
  const r = HEAD_R;

  return (
    <group position={[p[0], gy, p[1]]} scale={scale}>
      {/* soft contact shadow under the feet (the cast shadow comes from the key light) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} scale={[0.26, 0.2, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#1A1018" transparent opacity={0.22} depthWrite={false} />
      </mesh>
      <group ref={root}>
        <group scale={[1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)]}>
          {/* legs swing forward/back in depth */}
          {noLegs ? null : sit
            ? ([-1, 1] as const).map((s) => {
                const hy = HIP_Y + SIT_LIFT, kx = s * 0.075;
                const knee: V3 = [kx, hy - 0.02, 0.3];
                const footP: V3 = [kx * 1.1, 0.05, 0.33 + Math.sin(frame * 0.07 + s) * 0.004];
                return (
                  <group key={s}>
                    <Stick a={[s * 0.055, hy, 0.05]} b={knee} r={0.013} />
                    <Ball p={knee} r={0.016} />
                    <Stick a={knee} b={footP} r={0.013} />
                    <Ball p={[footP[0], 0.035, footP[2] + 0.03]} r={0.05} s={[0.9, 0.55, 1.35]} />
                  </group>
                );
              })
            : ([-1, 1] as const).map((s) => (
                <group key={s} position={[s * 0.055, HIP_Y, 0]} rotation={[s * swing, 0, 0]}>
                  <Stick a={[0, 0, 0]} b={[0, -HIP_Y + 0.05, 0]} r={0.013} />
                  <Ball p={[s * 0.005, -HIP_Y + 0.035, 0.03]} r={0.05} s={[0.9, 0.55, 1.35]} />
                </group>
              ))}
          <group position={[0, bob + (sit ? SIT_LIFT : 0), 0]}>
            {/* coat */}
            <mesh geometry={coatGeo()} castShadow receiveShadow>
              {coat}
            </mesh>
            <mesh geometry={coatGeo()} scale={[1.035, 1.0, 1.035]}>
              <meshBasicMaterial color={INK} side={THREE.BackSide} />
            </mesh>
            {spec.stripes
              ? [0.5, 0.58, 0.66, 0.74].map((yy) => (
                  <mesh key={yy} position={[0, yy, 0]}>
                    <cylinderGeometry args={[coatR(yy) + 0.004, coatR(yy) + 0.004, 0.035, 32, 1, true]} />
                    <meshStandardMaterial color={spec.stripes} roughness={0.85} />
                  </mesh>
                ))
              : null}
            {spec.belt ? (
              <mesh position={[0, 0.56, 0]}>
                <cylinderGeometry args={[coatR(0.56) + 0.006, coatR(0.56) + 0.006, 0.035, 32, 1, true]} />
                <meshStandardMaterial color={spec.belt} roughness={0.7} side={THREE.DoubleSide} />
              </mesh>
            ) : null}
            {spec.scarf && !spec.shirt ? (
              <mesh position={[0, 0.875, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[0.085, 0.026, 10, 24]} />
                <meshStandardMaterial color={spec.scarf} roughness={0.8} />
              </mesh>
            ) : null}
            {spec.shirt ? (
              <group position={[0, 0.78, coatR(0.78) - 0.004]}>
                <mesh rotation={[-0.12, 0, Math.PI]}>
                  <coneGeometry args={[0.06, 0.2, 3]} />
                  <meshStandardMaterial color="#F2EEE6" roughness={0.8} />
                </mesh>
                <mesh position={[-0.025, 0.07, 0.02]} rotation={[0, 0, Math.PI / 2]}>
                  <coneGeometry args={[0.02, 0.05, 8]} />
                  <meshStandardMaterial color={spec.scarf} />
                </mesh>
                <mesh position={[0.025, 0.07, 0.02]} rotation={[0, 0, -Math.PI / 2]}>
                  <coneGeometry args={[0.02, 0.05, 8]} />
                  <meshStandardMaterial color={spec.scarf} />
                </mesh>
              </group>
            ) : null}
            {spec.pockets
              ? [-0.055, 0.055].map((x) => (
                  <mesh key={x} position={[x, 0.71, coatR(0.71) - 0.004]} rotation={[-0.1, x * 2.5, 0]}>
                    <boxGeometry args={[0.06, 0.05, 0.012]} />
                    <meshStandardMaterial color={spec.coatDark} roughness={0.85} />
                  </mesh>
                ))
              : null}
            {spec.apron ? (
              <group>
                <mesh position={[0, 0.6, 0]}>
                  <cylinderGeometry args={[coatR(0.6) + 0.006, coatR(0.42) + 0.008, 0.36, 32, 1, true, -0.75, 1.5]} />
                  <meshStandardMaterial color={spec.apron} roughness={0.85} side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0.82, coatR(0.82) - 0.002]} rotation={[-0.25, 0, 0]}>
                  <boxGeometry args={[0.12, 0.1, 0.008]} />
                  <meshStandardMaterial color={spec.apron} roughness={0.85} />
                </mesh>
                {spec.cross
                  ? [[0.06, 0.018], [0.018, 0.06]].map(([w, h], i) => (
                      <mesh key={i} position={[0, 0.66, coatR(0.66) + 0.009]}>
                        <boxGeometry args={[w, h, 0.004]} />
                        <meshStandardMaterial color="#C8282E" roughness={0.7} />
                      </mesh>
                    ))
                  : null}
              </group>
            ) : null}
            {spec.buttons && !spec.apron
              ? [0.62, 0.69, 0.76].map((yy) => <Ball key={yy} p={[0, yy, coatR(yy) + 0.002]} r={0.011} color={spec.buttons} />)
              : null}
            {spec.stamps
              ? ([[-0.06, 0.74, "#C0302A"], [0.05, 0.72, "#2E7A4A"], [-0.03, 0.63, "#2E5AA8"], [0.07, 0.62, "#C0302A"], [0.0, 0.54, "#8A3AA0"]] as [number, number, string][]).map(([x, yy, col], i) => (
                  <group key={i} position={[x, yy, coatR(yy) + 0.004 - Math.abs(x) * 0.25]} rotation={[0, x * 4, (i - 2) * 0.12]}>
                    <mesh>
                      <boxGeometry args={[0.052, 0.062, 0.006]} />
                      <meshStandardMaterial color="#F6F0E2" roughness={0.8} />
                    </mesh>
                    <mesh position={[0, 0, 0.0035]}>
                      <boxGeometry args={[0.038, 0.046, 0.002]} />
                      <meshStandardMaterial color={col} roughness={0.7} />
                    </mesh>
                  </group>
                ))
              : null}
            {spec.shawl ? (
              <mesh position={[0, 0.84, 0]} rotation={[Math.PI / 2 + 0.12, 0, 0]} scale={[1, 1, 0.7]} castShadow>
                <torusGeometry args={[0.12, 0.05, 10, 28]} />
                <meshStandardMaterial color={spec.shawl} roughness={0.9} />
              </mesh>
            ) : null}
            {medal ? (
              <group position={[0, 0.7, coatR(0.7) + 0.012]} scale={0.9}>
                <Medal3D radius={0.055} />
              </group>
            ) : null}

            {/* head */}
            <group position={[0, HEAD_Y, 0]} rotation={[0, 0, headTilt]}>
              <mesh castShadow receiveShadow>
                <sphereGeometry args={[r, 48, 32]} />
                <meshStandardMaterial color="#F6F0E6" roughness={0.6} emissive="#7A6C5E" emissiveIntensity={0.5} />
              </mesh>
              <mesh scale={1.035}>
                <sphereGeometry args={[r, 32, 24]} />
                <meshBasicMaterial color={INK} side={THREE.BackSide} />
              </mesh>
              <mesh geometry={faceGeo()}>
                <meshBasicMaterial map={faceTex} alphaTest={0.45} toneMapped={false} />
              </mesh>
              {spec.hair === "sideburns"
                ? [-1, 1].map((s) => <Ball key={s} p={[s * r * 0.95, -r * 0.18, -r * 0.08]} r={r * 0.2} s={[0.28, 1.1, 0.6]} color={spec.hairColor} />)
                : null}
              {spec.hair === "sidetufts"
                ? [-1, 1].map((s) => <Ball key={s} p={[s * r * 0.9, r * 0.05, -r * 0.1]} r={r * 0.3} s={[0.7, 1, 1]} color={spec.hairColor} />)
                : null}
              {spec.hair === "bun" || spec.hair === "pigtails" ? (
                <group>
                  {/* back of the head + crown, face stays clear */}
                  <mesh castShadow>
                    <sphereGeometry args={[r * 1.04, 40, 24, Math.PI, Math.PI, 0, Math.PI * 0.78]} />
                    <meshStandardMaterial color={spec.hairColor} roughness={0.75} side={THREE.DoubleSide} />
                  </mesh>
                  <mesh castShadow>
                    <sphereGeometry args={[r * 1.045, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.2]} />
                    <meshStandardMaterial color={spec.hairColor} roughness={0.75} />
                  </mesh>
                  {spec.hair === "bun" ? (
                    <Ball p={[0, r * 0.95, -r * 0.42]} r={r * 0.34} color={spec.hairColor} />
                  ) : (
                    [-1, 1].map((s) => (
                      <group key={s}>
                        <Ball p={[s * r * 1.12, -r * 0.1, -r * 0.15]} r={r * 0.28} s={[0.8, 1.25, 0.8]} color={spec.hairColor} />
                        <Ball p={[s * r * 1.02, r * 0.22, -r * 0.1]} r={r * 0.14} s={[1.3, 0.8, 0.8]} color={spec.bows ?? "#F2C94C"} />
                      </group>
                    ))
                  )}
                </group>
              ) : null}
              {spec.beard === "long" ? <Ball p={[0, -r * 1.0, r * 0.42]} r={r} s={[0.6, 0.56, 0.42]} color={spec.beardColor} /> : null}
              {spec.beard === "short" ? <Ball p={[0, -r * 0.84, r * 0.5]} r={r} s={[0.58, 0.32, 0.34]} color={spec.beardColor} /> : null}
              <HatMesh spec={spec} />
            </group>

            {/* 3D stick arms */}
            {[L, R].map((arm, i) => {
              const s = i === 0 ? SHOULDER.L : SHOULDER.R;
              const z = i === 0 ? zL : zR;
              const S: V3 = [s[0], s[1], 0];
              const E: V3 = [arm.elbow[0], arm.elbow[1], z * 0.45];
              const H: V3 = [arm.hand[0], arm.hand[1], z];
              return (
                <group key={i}>
                  <Stick a={S} b={E} r={0.012} />
                  <Stick a={E} b={H} r={0.012} />
                  <Ball p={E} r={0.013} />
                  <Ball p={H} r={0.026} />
                </group>
              );
            })}
            {hold ? <group position={holdPos}>{hold}</group> : null}
          </group>
        </group>
      </group>
    </group>
  );
};
