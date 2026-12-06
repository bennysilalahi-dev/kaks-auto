import * as THREE from "three";
import { rng } from "../three/common";

/* Canvas textures made once and cached (deterministic, no network). */
const cache = new Map<string, THREE.Texture>();

const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  if (cache.has(key)) return cache.get(key)!;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  cache.set(key, t);
  return t;
};

/** Sun-baked mud brick: horizontal courses, soft mortar, speckle. */
export const mudBrick = (tone = "#D9A55A", repeat: [number, number] = [6, 6]) =>
  make(`mud-${tone}-${repeat}`, 512, 512, (ctx) => {
    const r = rng(31);
    const base = new THREE.Color(tone);
    ctx.fillStyle = tone;
    ctx.fillRect(0, 0, 512, 512);
    const rows = 16, cols = 6;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols + 1; x++) {
        const ox = (y % 2) * (512 / cols / 2);
        const c = base.clone().offsetHSL(0, (r() - 0.5) * 0.06, (r() - 0.5) * 0.08);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(x * (512 / cols) - ox + 3, y * 32 + 3, 512 / cols - 6, 26);
      }
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = r() > 0.5 ? "#6B4A26" : "#FFF0D0";
      ctx.fillRect(r() * 512, r() * 512, 2, 2);
    }
    ctx.globalAlpha = 1;
  }, repeat);

/** Frosted ice: milky core, cracks, bright bevel edges. */
export const frost = () =>
  make("frost", 256, 256, (ctx) => {
    const r = rng(8);
    const g = ctx.createRadialGradient(128, 128, 20, 128, 128, 180);
    g.addColorStop(0, "#F4FCFF");
    g.addColorStop(0.6, "#CFEFFB");
    g.addColorStop(1, "#9ED6EC");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalAlpha = 0.35;
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(r() * 256, r() * 256, 1.5, 1.5);
    }
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 7; i++) {
      let x = r() * 256, y = r() * 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 60;
        y += (r() - 0.5) * 60;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 10;
    ctx.strokeRect(4, 4, 248, 248);
    ctx.strokeStyle = "rgba(120,190,220,0.6)";
    ctx.lineWidth = 3;
    ctx.strokeRect(13, 13, 230, 230);
  });

/** Soft round glow sprite (sun halo, light motes). */
export const glow = () =>
  make("glow", 128, 128, (ctx) => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,250,230,0.6)");
    g.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
