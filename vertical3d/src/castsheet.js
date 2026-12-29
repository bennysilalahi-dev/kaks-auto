import { THREE, V, toon, mesh, rng } from './core.js';
import { Stage, ENV } from './stage.js';
import { cast } from './cast.js';
window.sheet = (which = 0) => {
  const st = new Stage(1); st.env(ENV.sore); const g = mesh(new THREE.PlaneGeometry(60, 60), '#c79a62', { rot: [-Math.PI / 2, 0, 0], cast: false }); st.scene.add(g);
  const names = Object.keys(cast); const A = {}; const pick = [['mbah', 'bram'], ['tani', 'hijau', 'keriting', 'tua'], ['bocah', 'cilik', 'penjual', 'ayah', 'sari']][which];
  pick.forEach((n, i) => { const a = A[n] = cast[n](); st.scene.add(a.root); });
  if (which === 0) { A.mbah.set({ x: -0.55, yaw: 0.35, pose: { R: { h: [0.12, 0.12, 0.3] }, L: { h: [0.34, 0.5, 0.2], point: 2 } }, face: { mouth: 'smile', look: [0.4, 0] } }); A.bram.set({ x: 0.5, yaw: -0.4, walk: 0.9, pose: { R: { h: [0.4, 0.4, 0.35], point: 1 } }, face: { lid: 0.34, lidTilt: 0.12, brow: [0, 0.8], mouth: 'smirk', look: [-0.5, 0] } }); st.camera(V(0.1, 1.15, 5.2), V(0, 0.92, 0), 26); }
  else { pick.forEach((n, i) => A[n].set({ x: (i - (pick.length - 1) / 2) * 0.72, z: -(i % 2) * 0.4, yaw: 0.1 * (i - 1.5), pose: { R: { h: [0.1, 0.18, 0.24] } }, face: { eyes: i % 2 ? 'happy' : 'open', mouth: ['laugh', 'laugh', 'o', 'frown', 'smile'][i] } })); st.camera(V(0.1, 1.2, 7), V(0, 0.8, 0), 26); }
  st.finish(); return st.out.toDataURL('image/jpeg', 0.92);
};
