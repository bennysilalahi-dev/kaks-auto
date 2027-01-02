import { ENV, H, PI, F, umb, UMB, P, train, parked } from '../../src/kereta.js';
const FAJAR = { ...ENV.morning, top: '#7f9be0', mid: '#ffd0a8', fog: '#f9cfae', fogD: 0.016, sun: '#ffc88c', sunI: 2.7, amb: 1.6, el: 26, az: 40 };
export default {
  t: 1, shot: { set: 'stasiun', env: FAJAR, o: { train: { ...train(8.6), door: 0, smoke: 1.2, lights: 1, beam: 0.25 } }, lamp: [2.6, 2.3, 14.0], lampI: 2.5,
    cam: { p: [2.35, 1.7, 15.15], l: [1.72, 2.05, 12.1], fov: 46, raw: true, dof: 0.6 },
    act: () => ({ sekar: P(1.95, 12.1, 0.12, { face: { mouth: 'smile', brow: [0.7, -0.35], wide: 0.3, blush: 1 }, head: [0.02, -0.02, 0.06], pose: { R: H(0.16, 0.24, 0.3, { p: [1, -0.5, 0] }), L: H(0.3, 0.72, 0.18, { p: [1, 0, 0.1] }) }, props: umb({ d: [-0.16, 1, -0.16] }) }) }) },
  hero: ['sekar'],
  look: { sat: 1.2, bri: 0.95, top: 'rgba(70,22,40,0.66)', topH: 900, glows: [[540, 1150, 60, 760, 'rgba(255,214,140,0.5)', 'screen']], rim: '#ffe0a8', rimA: 0.35, vig: 0.45 },
  text: { font: 'abril-fatface', x: 540, y: 268, gap: 60, lines: [['SATU', 820, 1.02, 0, ['#ffffff', '#ffe6c0']], ['ANAK', 900, 1.02, 0, ['#ffe066', '#ff8a0a']]], face: ['#ffffff', '#ffd98a'], edge: '#fff6da', side: '#c02a1e', side2: '#4a0c14', glow: '#ffb060', glowA: 0.45, fat: 2 },
  kicker: { t: 'KERETA BERHENTI DEMI', y: 158, size: 74, bg: ['#d8281f', '#8a1014'], w: 880 }, badge: { n: '1', x: 945, y: 905, r: 96 },
};
