import { ENV, H, POSE, F } from '../../src/kereta.js'; import { useCast } from '../../src/cast.js'; import { castLapangan } from '../../src/cast_lapangan.js'; useCast(castLapangan);
const UP = { R: H(0.5, 0.78, 0.16, { p: [1, 0, 0.1] }), L: H(0.5, 0.78, 0.16, { p: [1, 0, 0.1] }) };
export default { // along the edge of the floating pitch: boards on the left, open sea on the right, and the ball on its way out
  t: 1, shot: { set: 'apung', env: { ...ENV.day, fogD: 0.005, sunI: 2.9, amb: 1.65, el: 42, az: 62 }, o: { noBoats: 1, crowd: 'shock', sway: 0, ball: [5.3, 0.93, 3.75] },
    lamp: [5.0, 1.5, 3.9], lampI: 2.2, cam: { p: [5.45, 1.62, 5.75], l: [4.78, 1.34, 2.35], fov: 46, raw: true, dof: 0.4 },
    act: () => ({ bayu: { x: 4.42, z: 2.35, yaw: 0.32, lean: 0.08, face: { wide: 1, mouth: 'o', open: 1, brow: [1.4, -0.5], lid: 0 }, pose: POSE.cheeks, head: [0.05, 0.02, 0.06] }, gendon: { x: 4.35, z: -2.6, yaw: 0.3, face: F.shock, pose: UP } }) },
  hero: (q) => [q.D.actors.bayu.root, q.S.ball],
  look: { sat: 1.18, bri: 0.98, top: 'rgba(4,40,90,0.7)', topH: 980, rim: '#fff2c0', rimA: 0.3, vig: 0.42 },
  front: (g, k, { proj, hero }) => { const a = proj(4.7, 0.1, 2.75), b = proj(5.3, 0.93, 3.75); g.save(); g.globalCompositeOperation = 'destination-over'; g.restore(); g.save(); g.lineCap = 'round'; for (const [d, w, al] of [[-46, 10, 0.5], [0, 22, 0.75], [46, 10, 0.5]]) { const q = g.createLinearGradient(a[0] * k, a[1] * k, b[0] * k, b[1] * k); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.75, `rgba(255,255,255,${al})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = q; g.lineWidth = w * k; g.beginPath(); g.moveTo(a[0] * k, (a[1] + d * 0.3) * k); g.quadraticCurveTo((a[0] * 0.55 + b[0] * 0.45) * k, (b[1] + 150 + d) * k, (b[0] - 120) * k, (b[1] + 40 + d) * k); g.stroke(); } g.restore(); },
  text: { font: 'abril-fatface', x: 540, y: 268, track: 9, gap: 50, lines: [['LAPANGAN', 920, 1.15, 0, ['#ffffff', '#cdeeff']], ['TANPA', 440, 0.95, 0, ['#ffffff', '#cdeeff'], 190], ['TANAH', 920, 0.98, 0, ['#ffe25a', '#ff8608']]], edge: '#ffffff', side: '#0f6fa8', side2: '#06204a', glow: '#5fd8ff', glowA: 0.4, fat: 2, shadow: '#04122a' },
  kicker: { t: 'BOLANYA HILANG DI LAUT!', y: 158, size: 74, bg: ['#e8382a', '#9c1418'], w: 880 },
};
