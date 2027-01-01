// node still.mjs <any story> 1 out/cast.jpg "sheet(['sekar','warso'], 0)"  with entry castsheet.js (see still.mjs ENTRY)
import { THREE, V, mesh } from './core.js';
import { Stage, ENV } from './stage.js';
import { cast, useCast, castKereta } from './cast.js';
import { castLapangan } from './cast_lapangan.js'; useCast(castKereta); useCast(castLapangan);
window.init = () => 1;
window.sheet = (names, yaw = 0.25, env = 'day', h = 0.85, dist = 6.4) => { const st = new Stage(1); st.env(ENV[env]); st.dof = 0; st.scene.add(mesh(new THREE.PlaneGeometry(60, 60), '#c79a62', { rot: [-Math.PI / 2, 0, 0], cast: false }));
  names.forEach((n, i) => { const a = cast[n](); st.scene.add(a.root); const row = Math.floor(i / 3), c = i % 3; a.set({ t: 1, x: (c - 1) * 0.86, z: -row * 0.1, y: names.length > 3 ? (1 - row) * 1.75 - 0.1 : 0.5, yaw: yaw * (1 - c), face: { mouth: 'smile' } }); }); st.camera(V(0.1, 1.7, dist), V(0, 1.45, 0), 32); st.finish(); return st.out.toDataURL('image/jpeg', 0.9); };
