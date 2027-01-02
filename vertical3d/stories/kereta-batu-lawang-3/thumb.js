import { THREE, rng, toon, mesh } from '../../src/core.js'; import { ENV, H, PI, LAMP, lamp, nt } from '../../src/kereta.js'; import { glow } from '../../src/thumbfx.js';
const at = (x, z, yaw, o) => ({ x, y: 0.2, z, yaw, ...o }), OH = { wide: 1, mouth: 'o', open: 1, brow: [1.4, -0.6], lid: 0, sweat: 1 };
// the last planks of the bridge, falling into the gorge in front of them
let planks; const fallen = (q) => { if (!planks) { planks = new THREE.Group(); const r = rng(9); [[1.02, -0.02, -21.5, 1.0], [-0.72, -0.3, -21.6, -0.6], [0.35, -0.42, -21.9, 0.3], [0.98, -0.62, -22.2, -0.5], [-0.35, -0.78, -22.2, 0.7]].forEach(([x, y, z, a], i) => { mesh(new THREE.BoxGeometry(0.95, 0.1, 0.24), ['#8a5634', '#6f4329', '#9a6440'][i % 3], { outline: 1.1, parent: planks, pos: [x, y, z], rot: [r() * 2 - 1, r() - 0.5, a] }); }); } q.D.st.scene.add(planks); };
export default {
  t: 1, shot: { set: 'jurang', env: { ...ENV.badai, amb: 1.6, rain: 1, top: '#141a44', mid: '#4a58a0', fog: '#28346c', fogD: 0.018 }, o: { night: true, wet: true, bridge: 'gone', train: nt(-13.2, { beam: 0.12 }) }, dry: [-1.7, 1.7, 4, -15.4, 0.2], lamp: [0.2, 1.1, -21.6], lampI: 6,
    cam: { p: [0.55, 0.1, -24.0], l: [-0.08, 1.72, -19.5], fov: 45, raw: true, dof: 0.3 },
    act: (q) => { fallen(q); return { toni: at(0.42, -19.6, PI + 0.0, { face: OH, pose: { R: H(0.34, 0.5, 0.24, { p: [1, -0.4, 0] }), L: H(0.34, 0.5, 0.24, { p: [1, -0.4, 0] }) }, head: [0, 0.06, 0.06] }), sekar: at(-0.42, -19.85, PI - 0.1, { face: OH, pose: { R: H(0.36, 0.3, 0.3, { p: [0.6, -0.8, 0] }), L: LAMP.R }, props: lamp(0.5, 'L'), head: [0, 0.05, -0.05] }) }; } },
  hero: (q) => [q.D.actors.toni.root, q.D.actors.sekar.root, planks],
  look: { sat: 1.25, bri: 0.98, top: 'rgba(6,8,40,0.74)', topH: 900, rim: '#ffd890', rimA: 0.5, vig: 0.6 },
  behind: (g, k, { proj }) => { for (const [x, y, r] of [[-0.82, 1.28, 330], [0.82, 1.28, 330]]) { const [a, b] = proj(x, y + 0.2, -13.3); glow(g, k, a, b, r, 'rgba(255,226,150,0.85)'); glow(g, k, a, b, r * 0.3, 'rgba(255,255,240,1)'); } },
  text: { font: 'abril-fatface', x: 540, y: 268, gap: 60, lines: [['JEMBATAN', 920, 1.42, 0, ['#ffffff', '#cfe0ff']], ['HILANG!', 900, 1.22, 0, ['#ffc23a', '#f02c0c']]], edge: '#fff4dc', side: '#a8261c', side2: '#2c0a1c', glow: '#ff7a3a', glowA: 0.45, fat: 2, shadow: '#03040f' },
  kicker: { t: 'KERETA NYARIS JATUH!', y: 158, size: 74, bg: ['#f2a51e', '#b8560c'], fg: '#2a1004', line: 'rgba(60,20,0,.45)', w: 880 }, badge: { n: '3', x: 940, y: 905, r: 96 },
};
