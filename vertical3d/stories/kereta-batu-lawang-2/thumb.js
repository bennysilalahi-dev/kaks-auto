import { ENV, H, PI, F, umb, nt } from '../../src/kereta.js'; import { glow } from '../../src/thumbfx.js';
export default {
  t: 1, shot: { set: 'jurang', env: { ...ENV.badai, amb: 1.5, rain: 1, top: '#141c4a', mid: '#4a5aa8', fog: '#2c3a72', fogD: 0.02 }, o: { night: true, wet: true, train: nt(6.0, { beam: 0.12, smoke: 0.6 }) }, dry: [-1.7, 1.7, 4, -15.4, 0.2], lamp: [0.1, 1.5, 0.2], lampI: 7,
    cam: { p: [0.15, 0.95, -0.95], l: [0.02, 1.62, 2.0], fov: 46, raw: true, dof: 0.35 },
    act: () => ({ sekar: { x: 0.16, y: 0.2, z: 2.1, yaw: PI + 0.06, lean: 0.03, face: { wide: 1, mouth: 'o', open: 1, brow: [1.3, -0.8], lid: 0, sweat: 1 }, head: [0.05, 0, -0.06], pose: { R: H(0.3, 0.42, 0.3, { p: [1, -0.5, 0] }), L: H(0.1, 0.5, 0.4, { p: [1, -0.5, 0] }) }, props: umb({ d: [0.2, 1, 0.16], fade: 0.1 }) } }) },
  hero: ['sekar'],
  look: { sat: 1.25, bri: 0.95, top: 'rgba(6,8,40,0.78)', topH: 900, rim: '#ffe2a0', rimA: 0.6, vig: 0.6 },
  behind: (g, k, { proj }) => { for (const [x, y, r] of [[-0.82, 1.28, 430], [0.82, 1.28, 430], [0, 3.3, 260]]) { const [a, b] = proj(x, y + 0.2, 5.95); glow(g, k, a, b, r, 'rgba(255,226,150,0.85)'); glow(g, k, a, b, r * 0.3, 'rgba(255,255,240,1)'); } const [a, b] = proj(-0.82, 1.48, 5.95); g.save(); g.globalCompositeOperation = 'screen'; g.translate(a * k, b * k); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const L = (i % 2 ? 250 : 420) * k, q = g.createLinearGradient(0, 0, L, 0); q.addColorStop(0, 'rgba(255,238,180,0.55)'); q.addColorStop(1, 'rgba(255,238,180,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -11 * k); g.lineTo(L, 0); g.lineTo(0, 11 * k); g.fill(); } g.restore(); },
  text: { font: 'abril-fatface', x: 540, y: 268, gap: 60, lines: [['HADANG', 900, 1.25, 0, ['#ffffff', '#cfe0ff']], ['KERETA!', 900, 1.35, 0, ['#ffe55c', '#ff8408']]], face: ['#ffffff', '#ffd98a'], edge: '#fff8dc', side: '#2f55c8', side2: '#0a1040', glow: '#5f8cff', glowA: 0.55, fat: 2, shadow: '#03040f' },
  kicker: { t: 'CUMA BAWA PAYUNG!', y: 158, size: 74, bg: ['#e02a22', '#8e1016'], w: 880 }, badge: { n: '2', x: 945, y: 905, r: 96 },
};
