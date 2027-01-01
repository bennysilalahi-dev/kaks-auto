// 3D storybook actor: ball head with a painted, lip-synced face, IK arms and legs, ink outline.
import { THREE, V, toon, flat, ink, inkMat, mesh, canvasTex, between, clamp, lerp, smooth, rng } from './core.js';

const FW = 640, FH = 560, DEG = FW / 150; // face canvas: 150 x 131 degrees of the head
const INK = '#1d1210';

function headPatch(R, hx = 75, hy = 65.6, nx = 40, ny = 34) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const a = THREE.MathUtils.degToRad(lerp(-hx, hx, i / nx)), b = THREE.MathUtils.degToRad(lerp(-hy, hy, j / ny));
    const d = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    pos.push(d[0] * R, d[1] * R, d[2] * R); nor.push(...d); uv.push(i / nx, j / ny);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}

// ---------- face painting (all numbers in degrees on the head) ----------
function drawFace(g, f, sp) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, FW, FH); g.setTransform(DEG, 0, 0, DEG, FW / 2, FH / 2); g.lineCap = g.lineJoin = 'round';
  const el = (x, y, a, b) => { g.beginPath(); g.ellipse(x, y, Math.max(a, 0.01), Math.max(b, 0.01), 0, 0, 7); };
  const ex = sp.ex ?? 18.5, ey = sp.ey ?? -1, k = (sp.eye ?? 1);
  // blush
  const bl = (sp.blush ?? 0.35) + (f.blush || 0);
  for (const s of [-1, 1]) { const gr = g.createRadialGradient(s * 33, 17, 0, s * 33, 17, 10); gr.addColorStop(0, `rgba(214,70,60,${bl})`); gr.addColorStop(1, 'rgba(214,70,60,0)'); g.fillStyle = gr; g.fillRect(s * 33 - 11, 6, 22, 22); }
  if (sp.beard) { g.fillStyle = sp.beard; g.beginPath(); g.moveTo(-76, 2); g.bezierCurveTo(-60, 6, -46, 12, -38, 17); g.bezierCurveTo(-28, 14, -14, 13.5, 0, 17); g.bezierCurveTo(14, 13.5, 28, 14, 38, 17); g.bezierCurveTo(46, 12, 60, 6, 76, 2); g.lineTo(76, 66); g.lineTo(-76, 66); g.closePath(); g.fill(); g.strokeStyle = 'rgba(20,8,6,.55)'; g.lineWidth = 1.3; for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(i * 10 + 4, 38 + (i % 2) * 5); g.quadraticCurveTo(i * 10 + 6, 47, i * 10 + 3, 54); g.stroke(); } }
  // eyes
  const L = f.look || [0, 0], lid = clamp(Math.max(f.lid ?? sp.lid ?? 0, f.blink || 0)), low = clamp(f.low || 0), wide = f.wide || 0;
  for (const s of [-1, 1]) {
    g.save(); g.translate(s * ex, ey);
    const rx = 10.2 * k * (1 + wide * 0.14), ry = 12.8 * k * (1 + wide * 0.16);
    if (f.eyes === 'x') { g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(-6, -6); g.lineTo(6, 6); g.moveTo(6, -6); g.lineTo(-6, 6); g.stroke(); } else if (f.eyes === 'none') { /* behind sunglasses */ } else if (f.eyes === 'happy') { g.strokeStyle = INK; g.lineWidth = 2.9; g.beginPath(); g.moveTo(-8 * k, 3); g.quadraticCurveTo(0, -9 * k, 8 * k, 3); g.stroke(); }
    else if (f.eyes === 'dizzy') { el(0, 0, rx, ry); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); g.beginPath(); for (let i = 0; i < 46; i++) { const a = i * 0.42 + (f.spin || 0) * s, r = i * 0.19 * k; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.lineWidth = 1.5; g.stroke(); }
    else if (lid > 0.93) { g.strokeStyle = INK; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-8.6 * k, 0); g.quadraticCurveTo(0, 6.5 * k, 8.6 * k, 0); g.stroke(); }
    else {
      el(0, 0, rx, ry); g.fillStyle = '#fffdf8'; g.fill(); g.save(); g.clip();
      const px = clamp(L[0], -1, 1) * rx * 0.42 - s * 0.9, py = clamp(L[1], -1, 1) * -ry * 0.42;
      const ir = 5.9 * k * (1 - wide * 0.28);
      el(px, py, ir, ir * 1.06); g.fillStyle = sp.iris || '#5b3520'; g.fill(); el(px, py, ir * 0.66, ir * 0.7); g.fillStyle = '#120b0a'; g.fill();
      el(px + ir * 0.34, py - ir * 0.42, ir * 0.27, ir * 0.27); g.fillStyle = '#fff'; g.fill();
      if (lid > 0.02) { g.fillStyle = sp.lidCol; const y = -ry + 2 * ry * lid; g.save(); g.rotate((f.lidTilt ?? sp.lidTilt ?? 0) * s); g.fillRect(-rx * 1.4, -ry * 1.6, rx * 2.8, ry * 0.6 + 2 * ry * lid); g.strokeStyle = INK; g.lineWidth = 2.3; g.beginPath(); g.moveTo(-rx * 1.4, y); g.lineTo(rx * 1.4, y); g.stroke(); g.restore(); }
      if (low > 0.02) { g.fillStyle = sp.lidCol; const y = ry - 2 * ry * low; g.beginPath(); g.moveTo(-rx * 1.3, ry * 1.4); g.lineTo(-rx * 1.3, y + 3); g.quadraticCurveTo(0, y - 4, rx * 1.3, y + 3); g.lineTo(rx * 1.3, ry * 1.4); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-rx * 1.3, y + 3); g.quadraticCurveTo(0, y - 4, rx * 1.3, y + 3); g.stroke(); }
      g.restore(); el(0, 0, rx, ry); g.strokeStyle = INK; g.lineWidth = 1.9; g.stroke();
    }
    g.restore();
    // brow: b = [raise, angle]  (+angle = angry)
    const b = f.brow || [0, 0], bb = s < 0 ? b : [b[0] + (f.browL || 0), b[1]];
    g.save(); g.translate(s * ex, ey - 13.2 * k - 6.2 - bb[0] * 6); g.rotate(-bb[1] * 0.42 * s); g.strokeStyle = sp.brow || '#2a1712'; g.lineWidth = sp.browW ?? 3.5; g.beginPath(); g.moveTo(-8.4, 1.2); g.quadraticCurveTo(0, -2.4, 8.4, 1.2); g.stroke(); g.restore();
  }
  // nose
  g.strokeStyle = sp.nose || 'rgba(70,30,20,.75)'; g.lineWidth = 1.9; g.beginPath(); g.moveTo(-1.5, 9.5); g.quadraticCurveTo(4.2, 12.5, -0.8, 14.6); g.stroke();
  if (sp.old) { g.strokeStyle = 'rgba(80,35,25,.42)'; g.lineWidth = 1.2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 13, 16); g.quadraticCurveTo(s * 19, 21, s * 17.5, 28); g.stroke(); g.beginPath(); g.moveTo(s * 33, 1); g.lineTo(s * 37, -1); g.moveTo(s * 33, 4); g.lineTo(s * 37.5, 4.5); g.stroke(); } }
  // mouth
  const my = 26, m = f.mouth || 'smile', talk = f.talk || 0; g.strokeStyle = INK; g.lineWidth = 2.5;
  if (f.tears) for (const s of [-1, 1]) { g.fillStyle = '#8fd8f2'; g.strokeStyle = '#2a6f8f'; g.lineWidth = 1.1; const len = 8 + 26 * clamp(f.tears); g.beginPath(); g.moveTo(s * ex - 3.2, ey + 10); g.lineTo(s * ex - 3.6, ey + 10 + len); g.quadraticCurveTo(s * ex, ey + 16 + len, s * ex + 3.6, ey + 10 + len); g.lineTo(s * ex + 3.2, ey + 10); g.closePath(); g.fill(); g.stroke(); g.strokeStyle = INK; g.lineWidth = 2.5; }
  if (m === 'stitch') { g.beginPath(); g.moveTo(-17, my - 3); g.quadraticCurveTo(0, my + 9, 17, my - 3); g.stroke(); g.lineWidth = 2; for (let i = -3; i <= 3; i++) { const x = i * 5, y = my + 3 - Math.abs(i) * 1.5; g.beginPath(); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke(); } }
  const teeth = (w, y0, h) => { g.fillStyle = '#fffaf0'; g.fillRect(-w, y0, w * 2, h); }, tongue = (y, r) => { el(0, y, r * 1.15, r); g.fillStyle = '#e2685f'; g.fill(); };
  if (m === 'stitch') { /* sewn */ } else if (talk > 0.06 || m === 'o') {
    const a = m === 'o' && talk <= 0.06 ? 0.85 : talk, w = lerp(7.5, m === 'o' ? 7 : 10, a), h = lerp(2.2, 11.5, a);
    el(0, my, w, h); g.fillStyle = '#5a1518'; g.fill(); g.save(); g.clip(); if (a > 0.35) teeth(w, my - h - 1, 3.4); tongue(my + h * 0.85, w * 0.66); g.restore(); el(0, my, w, h); g.stroke();
  } else if (m === 'laugh') {
    const o = f.open ?? 1; g.beginPath(); g.moveTo(-15, my - 6); g.quadraticCurveTo(0, my - 2, 15, my - 6); g.bezierCurveTo(14, my + 14 * o + 2, -14, my + 14 * o + 2, -15, my - 6); g.closePath(); g.fillStyle = '#5a1518'; g.fill(); g.save(); g.clip(); teeth(16, my - 8, 7.5); tongue(my + 10 * o, 8); g.restore(); g.beginPath(); g.moveTo(-15, my - 6); g.quadraticCurveTo(0, my - 2, 15, my - 6); g.bezierCurveTo(14, my + 14 * o + 2, -14, my + 14 * o + 2, -15, my - 6); g.closePath(); g.stroke();
  } else if (m === 'grin') { g.beginPath(); g.moveTo(-14, my - 5); g.quadraticCurveTo(0, my + 1, 14, my - 5); g.quadraticCurveTo(10, my + 8, 0, my + 8); g.quadraticCurveTo(-10, my + 8, -14, my - 5); g.closePath(); g.fillStyle = '#fffaf0'; g.fill(); g.stroke(); }
  else { g.beginPath();
    if (m === 'smile') { g.moveTo(-10, my - 3); g.quadraticCurveTo(0, my + 7, 10, my - 3); }
    else if (m === 'small') { g.moveTo(-6, my - 1); g.quadraticCurveTo(0, my + 3.5, 6, my - 1); }
    else if (m === 'flat') { g.moveTo(-8, my); g.lineTo(8, my); }
    else if (m === 'frown') { g.moveTo(-9.5, my + 4); g.quadraticCurveTo(0, my - 6, 9.5, my + 4); }
    else if (m === 'smirk') { g.moveTo(-8, my + 1); g.quadraticCurveTo(4, my + 5, 11.5, my - 5); }
    else if (m === 'wavy') { g.moveTo(-11, my); for (let i = 1; i <= 4; i++) g.quadraticCurveTo(-11 + i * 5.5 - 2.7, my + (i % 2 ? -5 : 5), -11 + i * 5.5, my); }
    g.stroke(); }
  if (sp.stache) { g.fillStyle = sp.stache; g.beginPath(); g.moveTo(0, 16.5); g.bezierCurveTo(8, 13.5, 14, 17, 15, 22.5); g.bezierCurveTo(9, 20, 4, 21.5, 0, 20.5); g.bezierCurveTo(-4, 21.5, -9, 20, -15, 22.5); g.bezierCurveTo(-14, 17, -8, 13.5, 0, 16.5); g.fill(); g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); }
  if (f.sweat) { for (const [x, y, z] of [[43, -14, 1], [-45, -8, 0.8]]) { g.save(); g.translate(x, y + f.sweat * 5); g.scale(z, z); g.beginPath(); g.moveTo(0, -7); g.bezierCurveTo(6, 2, 4, 6, 0, 6); g.bezierCurveTo(-4, 6, -6, 2, 0, -7); g.fillStyle = '#8fd8f2'; g.fill(); g.strokeStyle = '#2a6f8f'; g.lineWidth = 1.2; g.stroke(); g.restore(); } }
}

// ---------- cloth textures; u=.5 is the front ----------
const flower = (g, x, y, r, c, cc = '#ffd23f') => { g.fillStyle = c; for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.57; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, 0, 7); g.fill(); } g.fillStyle = cc; g.beginPath(); g.arc(x, y, r * 0.34, 0, 7); g.fill(); };
export const cloth = {
  kebaya: () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#c2267c'; g.fillRect(0, 0, w, h); const r = rng(5); for (let y = 0; y < 7; y++) for (let x = 0; x < 16; x++) flower(g, (x + (y % 2) * 0.5) * 64 + 14, y * 74 + 34, 12, '#f7b9d8', '#fff3c4'); g.fillStyle = '#f7ddd2'; g.beginPath(); g.moveTo(w / 2 - 92, 0); g.lineTo(w / 2 + 92, 0); g.lineTo(w / 2 + 40, h); g.lineTo(w / 2 - 40, h); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2 - 92, 0); g.lineTo(w / 2 - 40, h); g.moveTo(w / 2 + 92, 0); g.lineTo(w / 2 + 40, h); g.stroke(); g.strokeStyle = '#ffd76a'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 - 104, 0); g.lineTo(w / 2 - 52, h); g.moveTo(w / 2 + 104, 0); g.lineTo(w / 2 + 52, h); g.stroke(); }),
  batik: () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#5b2f18'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 16; x++) { const X = x * 64 + (y % 2) * 32, Y = y * 64 + 32; g.fillStyle = '#e4b071'; for (let i = 0; i < 4; i++) { g.save(); g.translate(X, Y); g.rotate(i * 1.5708 + 0.785); g.beginPath(); g.ellipse(0, -13, 5.5, 11, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#8c4a22'; g.beginPath(); g.arc(X, Y, 4, 0, 7); g.fill(); g.fillStyle = '#a8662f'; g.beginPath(); g.arc(X + 32, Y, 3.4, 0, 7); g.fill(); } g.fillStyle = 'rgba(25,10,5,.45)'; g.fillRect(w * 0.6, 0, 8, h); }),
  hawaii: () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#f7b51d'; g.fillRect(0, 0, w, h); const r = rng(12); for (let i = 0; i < 26; i++) { const x = (i % 13) * 79 + 30 + r() * 20, y = i < 13 ? 110 + r() * 90 : 330 + r() * 110; if (Math.abs(x - w / 2) < 62) continue; if (i % 2) flower(g, x, y, 44, '#e2482d'); else { g.fillStyle = '#1f8f86'; for (let k = -2; k <= 2; k++) { g.save(); g.translate(x, y + 30); g.rotate(k * 0.5); g.beginPath(); g.ellipse(0, -34, 9, 34, 0, 0, 7); g.fill(); g.restore(); } } } const sk = '#f0b27c'; g.fillStyle = sk; g.beginPath(); g.moveTo(w / 2 - 74, 0); g.lineTo(w / 2 + 74, 0); g.lineTo(w / 2, 190); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2 - 74, 0); g.lineTo(w / 2, 190); g.lineTo(w / 2 + 74, 0); g.moveTo(w / 2, 190); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = '#fff'; for (const y of [250, 340, 430]) { g.beginPath(); g.arc(w / 2 + 16, y, 8, 0, 7); g.fill(); } }),
  stripes: (a, b, n = 7) => () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect(0, (i + 0.5) * h / n, w, h / n / 2); }),
  plaid: (a, b) => () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; g.globalAlpha = 0.55; for (let i = 0; i < 10; i++) { g.fillRect(i * w / 10, 0, 10, h); g.fillRect(0, i * h / 10, w, 10); } }),
  dots: (a, b, n = 12) => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); for (let y = 0; y < 7; y++) for (let x = 0; x < n; x++) flower(g, (x + (y % 2) * 0.5) * w / n + 20, y * 74 + 34, 13, b, '#fff'); }),
  vstripes: (a, b, n = 22) => () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let i = 0; i < n; i++) g.fillRect((i + 0.3) * w / n, 0, w / n * 0.32, h); }),
  vest: (v, sh) => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = v; g.fillRect(0, 0, w, h); g.fillStyle = sh; g.fillRect(w * 0.455, 0, w * 0.09, h); g.strokeStyle = 'rgba(20,30,15,.7)'; g.lineWidth = 6; for (const x of [0.37, 0.63]) { g.strokeRect(w * x - 40, h * 0.5, 80, 70); g.beginPath(); g.moveTo(w * x - 40, h * 0.5 + 22); g.lineTo(w * x + 40, h * 0.5 + 22); g.stroke(); } }),
  raincoat: (a, b) => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = b; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + 22, h * (0.2 + i * 0.2), 11, 0, 7); g.fill(); } for (const x of [0.4, 0.6]) g.fillRect(w * x - 45, h * 0.62, 90, 10); }),
  pleats: (a) => () => canvasTex(512, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(8,10,35,.38)'; for (let i = 0; i < 20; i++) g.fillRect(i * w / 20, 0, w / 60, h); g.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 20; i++) g.fillRect((i + 0.45) * w / 20, 0, w / 50, h); }),
  uniform: (tie = '#2456b8', strap = '#9a6430') => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#fbfaf4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(30,30,50,.35)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); if (strap) { g.fillStyle = strap; for (const x of [0.41, 0.59]) { g.fillRect(w * x - 17, 0, 34, h * 0.86); g.strokeStyle = INK; g.lineWidth = 5; g.strokeRect(w * x - 17, -9, 34, h * 0.86 + 9); } } if (tie) { g.fillStyle = tie; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2 - 20, 16); g.lineTo(w / 2 + 20, 16); g.lineTo(w / 2 + 13, 58); g.lineTo(w / 2 + 34, 250); g.lineTo(w / 2, 292); g.lineTo(w / 2 - 34, 250); g.lineTo(w / 2 - 13, 58); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 6; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, 14); g.lineTo(w / 2 + s * 88, -8); g.lineTo(w / 2 + s * 62, 74); g.closePath(); g.fill(); g.stroke(); } }),
  jacket: (a, trim = '#f3c640', rows = 1) => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(8,8,24,.75)'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2 + (rows > 1 ? 40 : 0), 0); g.lineTo(w / 2 + (rows > 1 ? 40 : 0), h); g.stroke(); g.fillStyle = trim; g.strokeStyle = INK; g.lineWidth = 4; for (let i = 0; i < 4; i++) for (const x of rows > 1 ? [-30, 30] : [18]) { g.beginPath(); g.arc(w / 2 + x, 84 + i * 108, 12, 0, 7); g.fill(); g.stroke(); } g.strokeStyle = 'rgba(8,8,24,.6)'; for (const x of [0.38, 0.62]) { g.strokeRect(w * x - 40, h * 0.58, 80, 14); } g.fillStyle = 'rgba(8,8,24,.28)'; g.beginPath(); g.moveTo(w / 2 - 96, 0); g.lineTo(w / 2, 60); g.lineTo(w / 2 + 96, 0); g.fill(); }),
  suspenders: (a, st = '#22252e') => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = st; for (const x of [0.4, 0.6, 0.1, 0.9]) g.fillRect(w * x - 15, 0, 30, h); g.strokeStyle = 'rgba(10,30,25,.7)'; g.lineWidth = 5; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = '#f0dfb0'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2 + 13, 90 + i * 110, 9, 0, 7); g.fill(); } g.fillStyle = '#1f8a77'; g.beginPath(); g.moveTo(w / 2 - 100, 0); g.lineTo(w / 2, 70); g.lineTo(w / 2 + 100, 0); g.fill(); }),
  blazer: (a, sh = '#fdfbf5', tie = null) => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = sh; g.beginPath(); g.moveTo(w / 2 - 74, 0); g.lineTo(w / 2 + 74, 0); g.lineTo(w / 2, 300); g.fill(); if (tie) { g.fillStyle = tie; g.beginPath(); g.moveTo(w / 2 - 15, 0); g.lineTo(w / 2 + 15, 0); g.lineTo(w / 2 + 22, 190); g.lineTo(w / 2, 232); g.lineTo(w / 2 - 22, 190); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); } g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2 - 74, 0); g.lineTo(w / 2, 300); g.lineTo(w / 2 + 74, 0); g.moveTo(w / 2, 300); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = 'rgba(255,255,255,.12)'; g.strokeStyle = 'rgba(10,5,25,.75)'; g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 74, 0); g.lineTo(w / 2 + s * 128, 0); g.lineTo(w / 2 + s * 104, 130); g.lineTo(w / 2 + s * 122, 146); g.lineTo(w / 2, 300); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#e9e2cf'; for (const y of [345, 430]) { g.beginPath(); g.arc(w / 2 + 16, y, 9, 0, 7); g.fill(); } }),
  apron: (a, ap = '#fbf1d8') => () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = ap; g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.roundRect(w / 2 - 128, 96, 256, h, 26); g.fill(); g.stroke(); g.beginPath(); g.roundRect(w / 2 - 58, 280, 116, 100, 18); g.stroke(); g.lineWidth = 13; g.strokeStyle = ap; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 104, 100); g.lineTo(w / 2 + s * 74, 0); g.stroke(); } }),
  gito: () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#e39a24'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf8ef'; g.beginPath(); g.moveTo(w / 2 - 82, 0); g.lineTo(w / 2 + 82, 0); g.lineTo(w / 2, 200); g.fill(); g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2 - 82, 0); g.lineTo(w / 2, 200); g.lineTo(w / 2 + 82, 0); g.moveTo(w / 2, 200); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = '#fff3c9'; for (const y of [250, 330, 410]) { g.beginPath(); g.arc(w / 2 + 16, y, 9, 0, 7); g.fill(); } g.strokeStyle = '#6a3d20'; g.lineWidth = 32; g.beginPath(); g.moveTo(w * 0.36, -10); g.lineTo(w * 0.62, h * 0.98); g.stroke(); g.strokeStyle = INK; g.lineWidth = 4; for (const d of [-17, 17]) { g.beginPath(); g.moveTo(w * 0.36 + d, -10); g.lineTo(w * 0.62 + d, h * 0.98); g.stroke(); } }),
  trench: () => canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#7d5a36'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(25,12,5,.8)'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = '#6a4a2a'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, 90); g.lineTo(w / 2 + s * 30, 0); g.lineTo(w / 2 + s * 120, 0); g.lineTo(w / 2 + s * 96, 70); g.closePath(); g.fill(); g.stroke(); } g.fillStyle = '#e8c98a'; for (const y of [150, 250, 440]) for (const x of [-38, 38]) { g.beginPath(); g.arc(w / 2 + x, y, 9, 0, 7); g.fill(); } g.fillStyle = '#17100c'; g.beginPath(); g.ellipse(w / 2, 345, 62, 36, 0, 0, 7); g.fill(); g.lineWidth = 5; g.stroke(); for (const x of [-24, 24]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w / 2 + x, 345, 17, 22, 0, 0, 7); g.fill(); g.fillStyle = '#120b0a'; g.beginPath(); g.arc(w / 2 + x + 3, 347, 9, 0, 7); g.fill(); } }),
  shirt: (a, btn = '#fff') => () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,10,10,.8)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); g.fillStyle = btn; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(w / 2 + 12, 70 + i * 95, 7, 0, 7); g.fill(); } }),
};

export const lathe = (pts, sx = 1, sz = 0.82) => { const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 36, Math.PI); g.scale(sx, 1, sz); g.computeVertexNormals(); // weld the seam normals
  const n = g.attributes.normal, m = pts.length, c = n.count; for (let i = 0; i < m; i++) { const a = i, b = c - m + i; const x = (n.getX(a) + n.getX(b)) / 2, y = (n.getY(a) + n.getY(b)) / 2, z = (n.getZ(a) + n.getZ(b)) / 2; n.setXYZ(a, x, y, z); n.setXYZ(b, x, y, z); } return g; };
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true);
export const BALL = new THREE.SphereGeometry(1, 22, 16);
export const rbox2 = (w, h, d, r) => { const g = new THREE.BoxGeometry(w - r, h - r, d - r, 2, 2, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), c = V(clamp(v.x, -(w / 2 - r), w / 2 - r), clamp(v.y, -(h / 2 - r), h / 2 - r), clamp(v.z, -(d / 2 - r), d / 2 - r)); const n = v.clone().sub(c); if (n.lengthSq() > 1e-9) v.copy(c).addScaledVector(n.normalize(), r); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };

export class Actor {
  constructor(sp) {
    this.sp = sp; this.root = new THREE.Group(); const S = sp.scale ?? 1; this.root.scale.setScalar(S);
    const R = this.R = sp.R ?? 0.34; this.hip = sp.hip ?? 0.56; this.torsoH = sp.torsoH ?? 0.46;
    const skinM = toon(sp.skin); sp.face = { lidCol: sp.lidCol || sp.skin, ...sp.face };
    // ---- torso
    this.torso = new THREE.Group(); this.torso.position.y = this.hip; this.root.add(this.torso);
    const w = sp.w ?? 1, H = this.torsoH, tp = sp.top || 'shirt';
    const prof = tp === 'coat' ? [[0, -0.42], [0.27, -0.42], [0.275, -0.4], [0.235, -0.1], [0.215, 0.1], [0.2, H * 0.7], [0.17, H * 0.93], [0.08, H + 0.03], [0, H + 0.04]] : tp === 'dress' ? [[0, -0.3], [0.27, -0.3], [0.275, -0.28], [0.22, 0], [0.17, H * 0.6], [0.145, H * 0.9], [0.08, H + 0.03], [0, H + 0.04]]
      : tp === 'kebaya' ? [[0, -0.13], [0.232, -0.13], [0.236, -0.11], [0.205, 0.04], [0.188, H * 0.5], [0.18, H * 0.75], [0.15, H * 0.94], [0.08, H + 0.03], [0, H + 0.04]]
        : [[0, -0.07], [0.205, -0.07], [0.212, -0.05], [0.207, 0.12], [0.198, H * 0.7], [0.165, H * 0.93], [0.08, H + 0.03], [0, H + 0.04]];
    const dense = []; for (let i = 0; i < prof.length - 1; i++) for (let k = 0; k < 3; k++) dense.push([lerp(prof[i][0], prof[i + 1][0], k / 3), lerp(prof[i][1], prof[i + 1][1], k / 3)]); dense.push(prof[prof.length - 1]);
    mesh(lathe(dense, w), toon('#fff', { map: (cloth[sp.cloth] || sp.cloth)() }), { outline: 1, parent: this.torso });
    // ---- lower body
    if (sp.lower === 'sarong') {
      this.skirt = mesh(lathe([[0, 0.06], [0.185, 0.0], [0.2, -0.02], [0.205, -0.2], [0.2, -this.hip + 0.09], [0.19, -this.hip + 0.07], [0, -this.hip + 0.07]].reverse(), w), toon('#fff', { map: (cloth[sp.lowerCloth] || sp.lowerCloth)() }), { outline: 1, parent: this.root }); this.skirt.position.y = this.hip;
    } else { this.pelvis = mesh(lathe([[0, 0.02], [0.19, 0.0], [0.195, -0.06], [0.15, -0.13], [0, -0.15]].reverse(), w), sp.lowerColor || '#3f6d8e', { outline: 1, parent: this.root }); this.pelvis.position.y = this.hip; }
    if (sp.skirt) mesh(lathe([[0.12, 0.07], [0.196, 0.055], [0.205, 0.02], [0.24, -0.1], [0.285, -0.235], [0.275, -0.24], [0.18, -0.05]].reverse(), w), toon('#fff', { map: cloth.pleats(sp.skirt)(), side: THREE.DoubleSide }), { outline: 1, parent: this.pelvis });
    // ---- limbs
    this.arms = [-1, 1].map((s) => this._limb(sp.sleeve || sp.skin, sp.sleeveLong ? (sp.sleeve || sp.skin) : sp.skin, sp.armR ?? 0.046, sp.armR ?? 0.043, this.torso, s));
    this.arms.forEach((A, i) => { const s = i ? 1 : -1; A.s = s; A.sh = V(s * (0.165 * w + 0.01), H * 0.84, 0); A.l1 = sp.arm ?? 0.235; A.l2 = sp.arm ?? 0.235;
      if (!sp.sleeveLong) { A.cuff = mesh(new THREE.CylinderGeometry(0.058, 0.078, 0.15, 16, 1), sp.sleeve || sp.skin, { outline: 1, parent: this.torso }); }
      A.hand = new THREE.Group(); this.torso.add(A.hand); mesh(BALL, skinM, { outline: 1, parent: A.hand, scale: 0.056 });
      A.fin = [0, 1].map((k) => { const f = mesh(new THREE.CapsuleGeometry(0.0165, 0.075, 4, 8), skinM, { outline: 0.9, parent: A.hand }); f.position.set(k * 0.03 - 0.012, 0.08, 0); f.rotation.z = k ? -0.28 : 0.12; f.visible = false; return f; }); A.thumb = mesh(new THREE.CapsuleGeometry(0.0175, 0.045, 4, 8), skinM, { outline: 0.9, parent: A.hand, pos: [0.055, 0.03, 0.0], rot: [0, 0, -1.0] }); A.thumb.visible = false; });
    if (!(sp.lower === 'sarong')) this.legs = [-1, 1].map((s) => { const L = this._limb(sp.lowerColor || sp.skin, sp.trousers ? sp.lowerColor : sp.skin, 0.066, sp.trousers ? 0.052 : 0.045, this.root, s); L.s = s; L.l1 = L.l2 = (this.hip - 0.125) * 0.5; return L; });
    this.feet = [-1, 1].map((s) => { const g = new THREE.Group(); this.root.add(g); mesh(BALL, sp.shoe || '#4a2c1c', { outline: 1, parent: g, scale: [0.066, 0.042, 0.108], pos: [0, 0.035, 0.04] }); return g; });
    // ---- head
    this.head = new THREE.Group(); this.head.position.set(0, H + R * 0.83, 0.005); this.torso.add(this.head);
    this.skull = new THREE.Group(); this.head.add(this.skull);
    mesh(new THREE.SphereGeometry(R, 44, 32), skinM, { outline: 1.1, parent: this.skull });
    this.fc = document.createElement('canvas'); this.fc.width = FW; this.fc.height = FH; this.fg = this.fc.getContext('2d'); this.ft = new THREE.CanvasTexture(this.fc); this.ft.colorSpace = THREE.SRGBColorSpace; this.ft.anisotropy = 4;
    const fm = mesh(headPatch(R * 1.004), toon('#fff', { map: this.ft, transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), { cast: false, parent: this.skull }); fm.renderOrder = 2;
    if (!sp.noEars) for (const s of [-1, 1]) mesh(BALL, skinM, { outline: 1, parent: this.skull, pos: [s * R * 0.985, -R * 0.12, -0.01], scale: [0.045, 0.07, 0.055] });
    if (sp.hair) sp.hair(this);
    this.key = ''; this.r = rng(sp.seed || 3); this.blinkPhase = this.r() * 3; this.held = {};
    this.set({});
  }
  _limb(c1, c2, r1, r2, parent) { const L = { a: mesh(CYL, c1, { outline: 1, parent }), b: mesh(CYL, c2, { outline: 1, parent }), j: mesh(BALL, c1, { outline: 1, parent }), k: mesh(BALL, c1, { outline: 1, parent }), r1, r2 }; return L; }
  _solve(L, A, T, pole) {
    const d = V().subVectors(T, A); let D = d.length(); const max = (L.l1 + L.l2) * 0.999; if (D > max) { d.multiplyScalar(max / D); D = max; T = A.clone().add(d); }
    const n = d.clone().normalize(), x = (L.l1 * L.l1 - L.l2 * L.l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, L.l1 * L.l1 - x * x));
    const p = pole.clone().addScaledVector(n, -pole.dot(n)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
    const E = A.clone().addScaledVector(n, x).addScaledVector(p, h);
    between(L.a, A, E, L.r1); between(L.b, E, T, L.r2); L.j.position.copy(E); L.j.scale.setScalar(L.r1); L.k.position.copy(A); L.k.scale.setScalar(L.r1); return [E, T];
  }
  // hold a prop in a hand: a.hold('R', object, [offset], [rot])
  hold(side, obj, p = [0, 0.03, 0], r = [0, 0, 0]) { const A = this.arms[side === 'R' ? 0 : 1]; if (this.held[side]) A.hand.remove(this.held[side]); this.held[side] = obj; if (obj) { obj.position.set(...p); obj.rotation.set(...r); A.hand.add(obj); } }
  set(o) {
    const t = o.t ?? 0, sp = this.sp, br = Math.sin(t * 2.1 + this.blinkPhase) * 0.006;
    this.root.visible = o.visible !== false; this.root.position.set(o.x || 0, o.y || 0, o.z || 0); this.root.rotation.set(0, o.yaw || 0, 0);
    const wk = o.walk, amp = o.stride ?? 0.17, hipDrop = o.sit ? this.hip - (o.sitH ?? 0.17) : (o.crouch || 0);
    const bob = wk != null ? Math.abs(Math.cos(wk)) * 0.026 - 0.013 : 0, hy = this.hip - hipDrop + bob + (o.jump || 0);
    const sq = 1 + (o.squash || 0); this.root.scale.set(sp.scale ?? 1, (sp.scale ?? 1) * sq, sp.scale ?? 1).multiplyScalar(1); this.root.scale.x = this.root.scale.z = (sp.scale ?? 1) / Math.sqrt(sq);
    this.torso.position.set(0, hy, 0); this.torso.rotation.set(o.lean || 0, (o.twist || 0) + (wk != null ? Math.sin(wk) * 0.07 : 0), (o.roll || 0) + (wk != null ? Math.sin(wk) * 0.03 : 0)); this.torso.scale.y = 1 + br;
    if (this.skirt) { this.skirt.position.y = hy; this.skirt.rotation.set(wk != null ? Math.sin(wk * 2) * 0.03 : 0, wk != null ? Math.sin(wk) * 0.1 : 0, wk != null ? Math.sin(wk) * 0.045 : 0); this.skirt.scale.y = (this.hip - hipDrop) / this.hip; }
    if (this.pelvis) { this.pelvis.position.y = hy; this.pelvis.rotation.x = (o.lean || 0) * 0.5; }
    // legs
    [0, 1].forEach((i) => { const s = i ? 1 : -1, F = this.feet[i]; let fx = s * (sp.stance ?? 0.09), fy = 0, fz = 0, fr = 0;
      if (wk != null) { const ph = wk + (i ? Math.PI : 0); fz = Math.sin(ph) * amp; fy = Math.max(0, Math.cos(ph)) * 0.09 * (amp / 0.17); fr = -Math.max(0, Math.cos(ph)) * 0.35; }
      if (o.sit) { fz = o.sitZ ?? 0.36; fx = s * (o.sitX ?? 0.13); }
      if (o.feet) { fx += o.feet[i][0]; fy += o.feet[i][1]; fz += o.feet[i][2]; }
      fy += (o.jump || 0);
      F.position.set(fx, fy, fz); F.rotation.x = -fr; F.rotation.y = s * 0.16; F.visible = !o.noFeet;
      if (this.legs) { const [, T] = this._solve(this.legs[i], V(s * 0.085, hy - 0.06, 0), V(fx, fy + 0.07, fz), o.sit ? V(0, 1, 0.5) : V(s * 0.1, 0, 1)); F.position.set(T.x, T.y - 0.07, T.z); } }); // a step longer than the leg: the foot stays on the leg
    // arms
    const P = o.pose || {}; [0, 1].forEach((i) => { const A = this.arms[i], s = A.s, q = (i ? P.L : P.R) || {};
      let h = q.h ? V(...q.h) : V(0.255, -0.03, 0.05); if (wk != null && !q.h) h = V(0.24, -0.02 + Math.abs(Math.sin(wk)) * 0.02, Math.sin(wk + (i ? 0 : Math.PI)) * 0.17);
      h.x *= s; const pole = q.p ? V(q.p[0] * s, q.p[1], q.p[2]) : V(0.5 * s, -0.4, -0.75);
      const [E, T] = this._solve(A, A.sh, h, pole); A.hand.position.copy(T); const dir = V().subVectors(T, E).normalize(); A.hand.quaternion.setFromUnitVectors(V(0, 1, 0), dir); if (q.roll) A.hand.rotateY(q.roll); if (q.up) A.hand.quaternion.identity();
      if (A.cuff) { const d = V().subVectors(E, A.sh).normalize(); A.cuff.position.copy(A.sh).addScaledVector(d, 0.055); A.cuff.quaternion.setFromUnitVectors(V(0, -1, 0), d); }
      A.fin[0].visible = !!q.point; A.fin[1].visible = q.point === 2; A.thumb.visible = !!q.point; });
    // head
    const H = o.head || [0, 0, 0]; this.head.rotation.order = 'YXZ'; this.head.rotation.set((H[1] || 0) - (o.lean || 0) * 0.55, (H[0] || 0), (H[2] || 0) + (wk != null ? Math.sin(wk) * 0.025 : 0));
    if (o.headAt) { this.head.position.set(...o.headAt); this.head.rotation.set(...(o.headRot || [0, 0, 0])); } else this.head.position.set(0, this.torsoH + this.R * 0.83, 0.005);
    // face
    const f = { ...(o.face || {}) }; if (o.shades === 'eyes') f.eyes = 'none'; if (this.legs) this.legs.forEach((L) => { L.a.visible = L.b.visible = L.j.visible = L.k.visible = !o.noFeet; }); const cyc = (t + this.blinkPhase * 1.37) % 3.4; if (f.blink == null && cyc < 0.16) f.blink = 1 - Math.abs(cyc - 0.08) / 0.08;
    if (f.talk) f.talk = Math.round(f.talk * 6) / 6; if (f.blink != null) f.blink = Math.round(f.blink * 4) / 4;
    const key = JSON.stringify(f, (k, v) => typeof v === 'number' ? Math.round(v * 40) / 40 : v); if (key !== this.key) { this.key = key; drawFace(this.fg, f, sp.face); this.ft.needsUpdate = true; }
    if (this.skirt) this.skirt.visible = !o.noLow; if (this.onSet) this.onSet(o); return this;
  }
  // world position of the head centre
  headPos(out = V()) { this.root.updateMatrixWorld(true); return this.head.getWorldPosition(out); }
}

// ---------- hair / headgear ----------
export const cap = (R, k, theta, tiltBack, mat, parent, o = 1) => { const m = mesh(new THREE.SphereGeometry(R * k, 44, 26, 0, Math.PI * 2, 0, theta), mat, { outline: o, parent }); m.material.side = THREE.DoubleSide; m.rotation.x = -tiltBack; return m; };
export const strandTex = (base, line, n = 26) => canvasTex(1024, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); g.strokeStyle = line; g.lineWidth = 5; const r = rng(4); for (let i = 0; i < n; i++) { const x = (i + r() * 0.5) * w / n; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); g.moveTo(x, 30 + r() * 60); g.quadraticCurveTo(x + 16, h * 0.5, x + (r() - 0.5) * 30, h - r() * 90); g.stroke(); } g.globalAlpha = 1; });
export const tube = (pts, r, mat, parent, outline = 0) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), 24, r, 8), mat, { outline, parent });
export function glasses(a, r = 0.088, x = 0.105, y = 0.004, col = '#241613') {
  const R = a.R, g = new THREE.Group(); a.skull.add(g);
  for (const s of [-1, 1]) { const t = mesh(new THREE.TorusGeometry(r, 0.0085, 10, 36), col, { parent: g, recv: false }); const an = Math.asin(s * x / R); t.position.set(Math.sin(an) * R * 1.1, y, Math.cos(an) * R * 1.075); t.rotation.y = an * 0.75; tube([[s * (x + r * 0.93), y + 0.02, R * 0.93], [s * R * 1.0, y + 0.03, R * 0.5], [s * R * 1.03, y, 0.0]], 0.007, col, g); }
  tube([[-x + r * 0.96, y + 0.01, R * 1.075], [0, y + 0.028, R * 1.12], [x - r * 0.96, y + 0.01, R * 1.075]], 0.0085, col, g); return g;
}
export const hair = {
  mbah: (a) => { const R = a.R, m = toon('#fff', { map: strandTex('#c9c7cd', '#8f8b98') }); cap(R, 1.045, 1.42, 0.62, m, a.skull);
    const ax = V(0, Math.cos(0.62), -Math.sin(0.62)); const b = mesh(new THREE.SphereGeometry(0.135, 24, 18), toon('#fff', { map: strandTex('#d3d1d7', '#94909c', 14) }), { outline: 1, parent: a.skull }); b.position.copy(ax).multiplyScalar(R * 1.29); b.scale.set(1, 0.86, 1); b.rotation.x = -0.62;
    const p = new THREE.Group(); p.position.copy(b.position); p.rotation.set(-0.25, 0, 1.12); a.skull.add(p); mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.46, 8), '#e9b32a', { outline: 0.9, parent: p }); mesh(BALL, '#f4c73c', { outline: 0.9, parent: p, scale: 0.032, pos: [0, 0.24, 0] });
    for (const s of [-1, 1]) mesh(BALL, '#f2bf3a', { outline: 0.7, parent: a.skull, scale: 0.021, pos: [s * R * 1.05, -R * 0.4, 0.01] });
    a.glasses = glasses(a); },
  bram: (a) => { const R = a.R, col = '#251a3a', m = toon(col); cap(R, 1.04, 1.5, 0.5, m, a.skull);
    for (const s of [-1, 1]) mesh(BALL, m, { outline: 1, parent: a.skull, pos: [s * R * 0.9, R * 0.02, R * 0.2], scale: [0.05, 0.13, 0.075] });
    // pompadour: hair lifted off the forehead and rolled back, a little to one side
    const g = new THREE.SphereGeometry(1, 48, 32).rotateZ(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = clamp((z + 1) / 2), top = Math.max(0, y); y = (y > 0 ? y * lerp(0.35, 1.3, smooth(f)) : y * lerp(0.8, 0.5, f)) + 0.24 * f; z = z * lerp(1, 1.12, top) + top * 0.16; x = x * lerp(0.9, 1.0, f) - 0.16 * f * (0.4 + top); p.setXYZ(i, x, y, z); } g.computeVertexNormals();
    const pm = toon('#fff', { map: canvasTex(1024, 512, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.strokeStyle = '#7d679a'; c.lineCap = 'round'; for (const [y, a0, a1, lw] of [[0.36, 0.27, 0.47, 9], [0.5, 0.24, 0.52, 11], [0.63, 0.28, 0.45, 8]]) { c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 20; i++) { const u = a0 + (a1 - a0) * i / 20; c[i ? 'lineTo' : 'moveTo'](u * w, (y + Math.sin(u * 7) * 0.012) * h); } c.stroke(); } }) });
    mesh(g, pm, { outline: 1.1, parent: a.skull, pos: [0.0, R * 0.9, R * 0.24], scale: [R * 0.94, R * 0.6, R * 0.9] });
    // sunglasses (on the hair or on the eyes)
    const s = a.shades = new THREE.Group(); a.skull.add(s); for (const k of [-1, 1]) { const L = mesh(new THREE.CapsuleGeometry(0.062, 0.05, 6, 16), '#17131a', { outline: 0.9, parent: s, pos: [k * 0.115, 0, R * 1.02], rot: [0, k * 0.34, 1.57], scale: [0.92, 1, 0.34] }); const sh = mesh(new THREE.PlaneGeometry(0.012, 0.07), flat('#e8eef5'), { parent: s, cast: false, pos: [k * 0.115 + 0.012, 0, R * 1.105], rot: [0, k * 0.34, -0.6] }); tube([[k * 0.2, 0.01, R * 0.9], [k * R * 1.02, 0.02, R * 0.45], [k * R * 1.04, 0, 0]], 0.008, '#17131a', s); } tube([[-0.05, 0.01, R * 1.08], [0, 0.025, R * 1.11], [0.05, 0.01, R * 1.08]], 0.01, '#17131a', s);
    a.onSet = (o) => { const e = o.shades ?? 'head'; s.visible = e !== 'none'; if (e === 'eyes') { s.position.set(0, 0.0, 0.012); s.rotation.set(0, 0, 0); s.scale.setScalar(1); } else { s.position.set(0, R * 0.5, 0.016); s.rotation.set(-0.3, 0, 0); s.scale.setScalar(0.92); } };
    // gold chain
    const c = mesh(new THREE.TorusGeometry(0.105, 0.0125, 8, 30), '#f3c02f', { outline: 0.8, parent: a.torso, pos: [0, a.torsoH * 0.9, 0.05], rot: [1.1, 0, 0] }); c.scale.set(1, 1.18, 1); },
  hijab: (col, dark) => (a) => { const R = a.R, m = toon(col, { side: THREE.DoubleSide }); const c = mesh(new THREE.SphereGeometry(R * 1.09, 44, 30, 0, Math.PI * 2, 0, 2.12), m, { outline: 1.1, parent: a.skull }); c.rotation.x = -Math.PI / 2 + 0.06; c.scale.set(0.98, 1, 1.05); const rim = mesh(new THREE.TorusGeometry(R * 1.09 * Math.sin(2.12), 0.017, 8, 40), dark || col, { outline: 0.8, parent: a.skull, pos: [0, 0.018, R * 0.575] }); rim.scale.set(0.98, 1.05, 1); rim.rotation.x = 0.06;
    mesh(lathe([[0, 0.2], [0.13, 0.19], [0.2, 0.1], [0.265, -0.02], [0.275, -0.1], [0.255, -0.105], [0.17, 0.02], [0, 0.05]].reverse(), 1, 0.92), m, { outline: 1, parent: a.torso, pos: [0, a.torsoH * 0.86, 0] }); },
  caping: (a) => { const R = a.R; cap(R, 1.03, 1.3, 0.45, toon('#2b1a14'), a.skull); const h = mesh(new THREE.ConeGeometry(R * 1.5, R * 0.82, 40, 6), toon('#fff', { map: canvasTex(512, 256, (g, w, hh) => { g.fillStyle = '#e2b45c'; g.fillRect(0, 0, w, hh); g.strokeStyle = '#a87a30'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(0, i * hh / 12); g.lineTo(w, i * hh / 12); g.stroke(); } for (let i = 0; i < 28; i++) { g.beginPath(); g.moveTo(i * w / 28, 0); g.lineTo(i * w / 28, hh); g.stroke(); } }) }), { outline: 1.1, parent: a.skull, pos: [0, R * 0.98, -0.02], rot: [-0.12, 0, 0] }); },
  curly: (a) => { const R = a.R, m = toon('#2a1a1c'); cap(R, 1.05, 1.42, 0.5, m, a.skull); const r = rng(8); for (let i = 0; i < 46; i++) { const u = r() * 6.283, th = Math.acos(1 - r() * 0.92), d = V(Math.sin(th) * Math.cos(u), Math.cos(th), Math.sin(th) * Math.sin(u)).applyAxisAngle(V(1, 0, 0), -0.42); mesh(BALL, m, { outline: 1, parent: a.skull, scale: 0.075 + r() * 0.03 }).position.copy(d.multiplyScalar(R * 1.08)); } },
  bald: (a) => { const R = a.R, m = toon('#ececec'); for (const s of [-1, 1]) for (const [y, z, k] of [[0.05, -0.02, 0.095], [-0.05, -0.08, 0.09], [0.0, -0.16, 0.1]]) mesh(BALL, m, { outline: 1, parent: a.skull, pos: [s * R * 0.93, y, z], scale: [k * 0.7, k, k] }); },
  boy: (a) => { cap(a.R, 1.045, 1.36, 0.52, toon('#241614'), a.skull); for (const [x, z] of [[-0.06, 0.02], [0.02, 0], [0.09, 0.03]]) mesh(new THREE.ConeGeometry(0.035, 0.1, 10), '#241614', { outline: 0.9, parent: a.skull, pos: [x, a.R * 1.06, z], rot: [0.25, 0, -x * 3] }); },
  girl: (a) => { const m = toon('#241614'), R = a.R; cap(R, 1.045, 1.42, 0.55, m, a.skull); for (const s of [-1, 1]) { mesh(BALL, m, { outline: 1, parent: a.skull, pos: [s * R * 1.12, R * 0.42, -0.06], scale: [0.1, 0.12, 0.1] }); mesh(BALL, '#ef4f6b', { outline: 0.8, parent: a.skull, pos: [s * R * 0.94, R * 0.45, -0.04], scale: 0.036 }); } },
  sariKid: (a) => { const m = toon('#241614'), R = a.R; cap(R, 1.045, 1.42, 0.55, m, a.skull); for (const s of [-1, 1]) { mesh(BALL, m, { outline: 1, parent: a.skull, pos: [s * R * 1.17, R * 0.08, -0.05], scale: [0.085, 0.14, 0.085], rot: [0, 0, s * 0.5] }); mesh(BALL, '#ffd23f', { outline: 0.8, parent: a.skull, pos: [s * R * 1.02, R * 0.26, -0.05], scale: 0.034 }); } a.glasses = glasses(a, 0.084, 0.105, 0.0); },
  spiky: (a) => { const R = a.R, m = toon('#1b1213'); cap(R, 1.05, 1.38, 0.5, m, a.skull); const r = rng(21);
    for (let i = 0; i < 15; i++) { const u = -2.4 + i / 14 * 4.8 + (r() - 0.5) * 0.2, th = 0.5 + r() * 0.75, d = V(Math.sin(th) * Math.sin(u) * 0.9, Math.cos(th), Math.sin(th) * Math.cos(u) * 0.55 - 0.32).normalize(); const c = mesh(new THREE.ConeGeometry(0.058, 0.19 + r() * 0.06, 8), m, { outline: 1, parent: a.skull }); c.position.copy(d).multiplyScalar(R * 1.04); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); } },
  bob: (a) => { const R = a.R, m = toon('#1b1213', { side: THREE.DoubleSide }); cap(R, 1.06, 1.32, 0.12, m, a.skull, 1.1); mesh(BALL, m, { outline: 1.1, parent: a.skull, pos: [0, -R * 0.12, -R * 0.2], scale: [R * 1.13, R * 0.92, R * 0.98] }); mesh(BALL, '#e8402e', { outline: 0.8, parent: a.skull, pos: [R * 0.72, R * 0.62, R * 0.3], scale: 0.045 }); },
  slick: (a) => { const R = a.R, m = toon('#16111a'); cap(R, 1.045, 1.36, 0.42, m, a.skull); mesh(BALL, m, { outline: 1, parent: a.skull, pos: [R * 0.22, R * 0.9, R * 0.28], scale: [R * 0.62, R * 0.2, R * 0.62], rot: [0.35, 0, -0.32] }); for (const k of [-1, 1]) mesh(BALL, m, { outline: 0.9, parent: a.skull, pos: [k * R * 0.93, -R * 0.02, R * 0.12], scale: [0.04, 0.1, 0.06] }); a.glasses = glasses(a, 0.085, 0.105, 0.01, '#3a2a1e'); },
  ponytail: (col = '#2a1914') => (a) => { const R = a.R, m = toon(col); cap(R, 1.05, 1.5, 0.36, m, a.skull); for (const k of [-1, 1]) mesh(BALL, m, { outline: 1, parent: a.skull, pos: [k * R * 0.92, -R * 0.12, R * 0.05], scale: [0.06, 0.17, 0.08], rot: [0, 0, k * 0.12] }); mesh(BALL, m, { outline: 1, parent: a.skull, pos: [-R * 0.3, R * 0.78, R * 0.5], scale: [R * 0.5, R * 0.2, R * 0.35], rot: [0.6, 0, 0.5] }); mesh(BALL, '#e8402e', { outline: 0.8, parent: a.skull, pos: [0, R * 0.62, -R * 0.98], scale: 0.05 }); const t = mesh(BALL, m, { outline: 1, parent: a.skull, pos: [0, R * 0.2, -R * 1.25], scale: [0.085, 0.2, 0.08] }); t.rotation.x = 0.45; },
  hijabG: (col, dark) => (a) => { hair.hijab(col, dark)(a); a.glasses = glasses(a, 0.084, 0.105, 0.012, '#3a2a1e'); },
  backpack: (a, col = '#d63a2a') => { const H = a.torsoH; mesh(rbox2(0.3, 0.34, 0.15, 0.06), col, { outline: 1, parent: a.torso, pos: [0, H * 0.5, -0.25] }); mesh(rbox2(0.2, 0.12, 0.06, 0.03), '#b02a1e', { outline: 0.8, parent: a.torso, pos: [0, H * 0.36, -0.34] }); for (const k of [-1, 1]) { const st = mesh(new THREE.TorusGeometry(0.15, 0.016, 6, 20, 2.6), '#9e2318', { outline: 0.7, parent: a.torso, pos: [k * 0.09, H * 0.62, -0.02] }); st.rotation.set(0, Math.PI / 2, -1.0); } },
  ayah: (a) => { const R = a.R; cap(R, 1.04, 1.45, 0.5, toon('#241614'), a.skull); const b = mesh(new THREE.TorusGeometry(R * 0.985, 0.045, 12, 50), '#d8311f', { outline: 1, parent: a.skull, pos: [0, R * 0.42, 0], rot: [1.36, 0, 0] }); b.scale.set(0.96, 0.96, 1.3); for (const [y, r] of [[0.03, 0.9], [-0.05, 0.4]]) mesh(new THREE.ConeGeometry(0.05, 0.17, 4), '#d8311f', { outline: 1, parent: a.skull, pos: [0.04, R * 0.42 + y, -R * 1.12], rot: [-1.2, 0, r], scale: [1, 1, 0.4] }); },
};
